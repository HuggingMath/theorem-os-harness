"""Check both local HTTP paths and repair only confirmed, idle failures."""

import argparse
import contextlib
import datetime
import fcntl
import json
import re
import subprocess
import sys
import time
from pathlib import Path

import traffic


# The status CLI intentionally counts legacy workers on shared hosts. Use the
# same persisted queues here, then check every container with this data owner.
IDLE_CHECK = """
import fs from 'node:fs';
import { localOperations } from './scripts/web-operations';
import { readWebConfig } from './apps/web/config';
import { WorkerCapacity } from './apps/web/workerCapacity';
import { readWorkerOwner, workerOwnerLabel } from './apps/web/workerOwner';

const config = readWebConfig();
if (config.dataRoot !== '/var/lib/theorem-os') throw Error('unexpected_data_root');
const { queues, maintenance } = localOperations(config.dataRoot);
const capacity = new WorkerCapacity(config);
capacity.start();
const mode = capacity.status().mode;
capacity.close();
const idle = !maintenance && mode === 'normal' &&
  ['research', 'formalization', 'explanation', 'conversation', 'paper'].every(name => queues[name]) &&
  Object.values(queues).every(queue => queue.running === 0 && queue.queued === 0) &&
  (!config.workerScratchRoot || fs.readdirSync(config.workerScratchRoot).length === 0);
const owner = readWorkerOwner(config.dataRoot);
console.log(JSON.stringify({ idle, owner, workerOwnerLabel }));
"""

INSPECT = """{
    "id": {{json .Id}}, "name": {{json .Name}}, "state": {{json .State}},
    "service": {{json (index .Config.Labels "com.docker.compose.service")}},
    "bindings": {{json .HostConfig.PortBindings}},
    "ports": {{json .NetworkSettings.Ports}}, "test": {{json .Config.Healthcheck.Test}}
}"""


def run(*args, timeout=4):
    return subprocess.run(
        args, capture_output=True, timeout=timeout, check=True, text=True
    ).stdout.strip()


def probe(port, sock=None, path="healthz"):
    args = ["curl", "-q", "--noproxy", "*", "-fsS", "--max-time", "2"]
    if sock:
        args.extend(["--unix-socket", sock])
    try:
        body = json.loads(run(*args, f"http://127.0.0.1:{port}/{path}"))
    except subprocess.CalledProcessError as error:
        if error.returncode in (7, 28, 52, 56) or (path == "readyz" and error.returncode == 22):
            return False
        raise
    if path == "readyz":
        return body.get("ready") is True and body.get("maintenance") is False
    if body.get("ok") is not True:
        raise ValueError("invalid health response")
    return True


def timestamp(value):
    date = datetime.datetime.fromisoformat(value.replace("Z", "+00:00"))
    if date.tzinfo is None:
        raise ValueError("missing Docker time zone")
    return date.timestamp()


def unhealthy_web(container, port):
    # Never restart on a public probe, a readiness failure or an old health log.
    info = json.loads(run("docker", "inspect", "--format", INSPECT, container))
    state = info["state"]
    health = state["Health"]
    checks = (health["Log"] or [])[-3:]
    # Docker can reassign an ephemeral host port during restart.
    published = [{"HostIp": "127.0.0.1", "HostPort": str(port)}]
    if not (
        info["service"] == "web"
        and info["name"] == "/" + container
        and re.fullmatch("[0-9a-f]{64}", info["id"])
        and info["bindings"]["8787/tcp"] == info["ports"]["8787/tcp"] == published
        and info["test"][-1] == "http://127.0.0.1:8787/healthz"
        and state["Status"] == "running"
        and not state["Paused"]
        and not state["Restarting"]
        and health["Status"] == "unhealthy"
        and health["FailingStreak"] >= 3
        and len(checks) == 3
        and all(check["ExitCode"] != 0 for check in checks)
    ):
        return None
    first, middle, last = [timestamp(check["End"]) for check in checks]
    now = time.time()
    earliest = max(timestamp(state["StartedAt"]), now - 180)
    if earliest < first < middle < last <= now and now - last <= 75:
        return info["id"], state["StartedAt"]
    return None


def idle(container_id):
    output = run("docker", "exec", container_id, "bun", "-e", IDLE_CHECK)
    result = json.loads(output.splitlines()[-1])
    if result["idle"] is not True or not result.get("owner"):
        return False
    label = f"label={result['workerOwnerLabel']}={result['owner']}"
    workers = run("docker", "ps", "-a", "--filter", label, "--format", "{{.State}}")
    return all(state == "exited" for state in workers.splitlines())


def systemctl(*args):
    return run("systemctl", "--user", *args, timeout=7)


def active_state(unit):
    return systemctl("show", "--property=ActiveState", "--value", unit)


def restart_web(args, hold, admin):
    target = unhealthy_web(args.container, args.port)
    if not target:
        return "unconfirmed"
    stamp = args.state / "web-restart.at"
    if stamp.exists() and time.time() - stamp.stat().st_mtime < 1800:
        return "cooldown"
    if traffic.frontend(admin) != (1024, 0) or not idle(target[0]):
        return "busy"
    # Drain under both locks. Recheck everything after new accepts stop.
    started = time.monotonic()
    systemctl("start", hold)
    try:
        if probe(args.port):
            return "recovered-before-restart"
        if not idle(target[0]) or unhealthy_web(args.container, args.port) != target:
            return "changed"
        if active_state(hold) != "active" or traffic.frontend(admin) != (0, 0):
            return "not-drained"
        # Leave room inside the 30s hold for termination, startup and release.
        if time.monotonic() - started > 8:
            return "too-slow"
        stamp.touch(mode=0o600)
        run("docker", "restart", "-t", "8", target[0], timeout=14)
        until = time.monotonic() + 4
        while not probe(args.port, path="readyz"):
            if time.monotonic() >= until:
                raise TimeoutError("web not ready")
            time.sleep(0.2)
    finally:
        systemctl("stop", hold)
    return "restarted-web"


def check(args):
    sock = str(args.entry) + ".sock"
    admin = str(args.entry) + ".admin"
    hold = args.entry.name + "-hold.service"
    direct = probe(args.port)
    if direct and probe(args.port, sock):
        return "healthy"

    with contextlib.ExitStack() as stack:
        for path in (args.rollout_lock, args.state / "backup.lock"):
            lock = stack.enter_context(path.open("r+"))
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                return "locked"
        if any((args.state / name).exists() for name in ("backup-lease.json", "backup-work.json")):
            return "backup-pending"
        if active_state(hold) not in ("inactive", "failed"):
            return "holding"
        if direct:
            # A dead relay already has Restart=always. Only undo a stranded pause.
            if traffic.frontend(admin)[0] != 0 or not probe(args.port, path="readyz"):
                return "entry-unconfirmed"
            traffic.release(admin)
            outcome = "released-entry"
        else:
            outcome = restart_web(args, hold, admin)
            if outcome != "restarted-web":
                return outcome
        if not probe(args.port) or not probe(args.port, sock, "readyz"):
            raise RuntimeError("recovery failed")
        return outcome


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--container", required=True)
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--entry", type=Path, required=True)
    parser.add_argument("--rollout-lock", type=Path, required=True)
    parser.add_argument("--state", type=Path, required=True)
    try:
        outcome = check(parser.parse_args())
    except Exception as error:
        # Subprocess arguments and output can contain local deployment details.
        print("watchdog failed", type(error).__name__, file=sys.stderr)
        return 1
    print(outcome)
    if outcome in {"healthy", "recovered-before-restart", "restarted-web", "released-entry"}:
        return 0
    return 0 if outcome in {"locked", "backup-pending", "holding"} else 1


if __name__ == "__main__":
    sys.exit(main())
