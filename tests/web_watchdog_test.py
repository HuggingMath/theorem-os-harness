import datetime
import fcntl
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import call, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "ops/haproxy"))
import watchdog


class WatchdogTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        root = Path(directory.name)
        self.args = SimpleNamespace(
            container="example-web", port=12345, entry=root / "entry",
            state=root, rollout_lock=root / "rollout.lock",
        )
        self.args.rollout_lock.touch()
        (root / "backup.lock").touch()
        self.hold = "entry-hold.service"
        self.target = ("a" * 64, "started")

    def test_requires_fresh_failures_on_the_current_instance(self):
        now = datetime.datetime.now(datetime.timezone.utc)

        def ago(seconds):
            zone = datetime.timezone(datetime.timedelta(hours=8))
            return (now - datetime.timedelta(seconds=seconds)).astimezone(zone).isoformat()

        checks = [{"ExitCode": -1, "End": ago(age)} for age in (66, 36, 6)]
        health = {"Status": "unhealthy", "FailingStreak": 3, "Log": checks}
        state = {
            "StartedAt": ago(120), "Status": "running", "Paused": False,
            "Restarting": False, "Health": health,
        }
        info = {
            "service": "web", "name": "/example-web", "state": state,
            "test": ["CMD", "curl", "http://127.0.0.1:8787/healthz"],
            "id": self.target[0],
            "bindings": {"8787/tcp": [{"HostIp": "127.0.0.1", "HostPort": "12345"}]},
            "ports": {"8787/tcp": [{"HostIp": "127.0.0.1", "HostPort": "12345"}]},
        }
        with patch.object(watchdog, "run", side_effect=lambda *args: json.dumps(info)):
            target = watchdog.unhealthy_web
            self.assertEqual(target("example-web", 12345), (info["id"], state["StartedAt"]))
            self.assertIsNone(target("example-web", 54321))
            self.assertIsNone(target("another-web", 12345))
            for obj, key, value in [
                (state, "Paused", True), (state, "StartedAt", ago(40)),
                (health, "FailingStreak", 2), (checks[0], "ExitCode", 0),
                (checks[-1], "End", ago(-1)), (checks[0], "End", ago(300)),
                (info, "bindings", {"8787/tcp": [{"HostIp": "127.0.0.1", "HostPort": ""}]}),
                (info, "service", "worker"), (health, "Status", "starting"),
            ]:
                with self.subTest(key=key), patch.dict(obj, {key: value}):
                    self.assertIsNone(target("example-web", 12345))

    @patch.object(watchdog, "probe", return_value=False)
    @patch.object(watchdog, "systemctl")
    def test_backup_and_rollout_exclude_recovery(self, systemctl, probe):
        for lock in [self.args.rollout_lock, self.args.state / "backup.lock"]:
            with lock.open() as stream:
                fcntl.flock(stream, fcntl.LOCK_EX)
                self.assertEqual(watchdog.check(self.args), "locked")
        (self.args.state / "backup-lease.json").touch()
        self.assertEqual(watchdog.check(self.args), "backup-pending")
        systemctl.assert_not_called()

    @patch.object(watchdog.traffic, "release")
    @patch.object(watchdog.traffic, "frontend", return_value=(0, 0))
    @patch.object(watchdog, "active_state", side_effect=["active", "failed"])
    @patch.object(watchdog, "probe", side_effect=[True, False, True, False, True, True, True])
    def test_only_release_orphaned_hold(self, probe, state, frontend, release):
        self.assertEqual(watchdog.check(self.args), "holding")
        release.assert_not_called()
        self.assertEqual(watchdog.check(self.args), "released-entry")
        release.assert_called_once_with(str(self.args.entry) + ".admin")

    @patch.object(watchdog, "probe", return_value=False)
    @patch.object(watchdog, "active_state", return_value="active")
    @patch.object(watchdog, "systemctl")
    @patch.object(watchdog.traffic, "frontend")
    @patch.object(watchdog, "idle")
    @patch.object(watchdog, "unhealthy_web")
    @patch.object(watchdog, "run")
    def test_recheck_after_drain_and_charge_failed_attempt(self, run, web, idle, front, ctl, state, probe):
        def restart():
            return watchdog.restart_web(self.args, self.hold, "entry.admin")

        web.return_value = self.target
        front.return_value = (1024, 1)
        self.assertEqual(restart(), "busy")
        ctl.assert_not_called()
        front.return_value = (1024, 0)
        idle.side_effect = [True, False]
        self.assertEqual(restart(), "changed")
        idle.side_effect = None
        idle.return_value = True
        web.side_effect = [self.target, (self.target[0], "new-start")]
        self.assertEqual(restart(), "changed")
        run.assert_not_called()
        web.side_effect = None
        front.side_effect = [(1024, 0), (0, 0)]
        run.side_effect = subprocess.TimeoutExpired("docker", 14)
        with self.assertRaises(subprocess.TimeoutExpired):
            restart()
        self.assertEqual(restart(), "cooldown")
        run.assert_called_once_with("docker", "restart", "-t", "8", self.target[0], timeout=14)
        self.assertEqual(ctl.call_args_list, [call("start", self.hold), call("stop", self.hold)] * 3)


if __name__ == "__main__":
    unittest.main()
