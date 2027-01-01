"""Bounded HAProxy drain. systemd calls release even if the deployment client exits."""

import csv
import io
import os
import signal
import socket
import sys
import time


def command(path, request):
    with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as client:
        client.settimeout(1)
        client.connect(path)
        client.sendall((request + "\n").encode())
        with client.makefile("r") as stream:
            return stream.read().strip()


def frontend(path):
    response = command(path, "show stat")
    rows = csv.DictReader(io.StringIO(response.removeprefix("# ")))
    (row,) = [
        r for r in rows if r["pxname"] == "ingress" and r["svname"] == "FRONTEND"
    ]
    return int(row["slim"]), int(row["scur"])


def set_limit(path, limit):
    reply = command(path, f"set maxconn frontend ingress {limit}")
    if reply or frontend(path)[0] != limit:
        raise RuntimeError("HAProxy did not apply the ingress limit")


def hold(path):
    notify = os.environ["NOTIFY_SOCKET"]
    set_limit(path, 0)
    # A stream or long request must defer the rollout instead of getting cut off.
    until = time.monotonic() + 2
    while True:
        time.sleep(0.05)
        limit, active = frontend(path)
        if limit != 0 or time.monotonic() >= until:
            raise RuntimeError("Ingress did not drain")
        if active == 0:
            break
    with socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM) as client:
        address = "\0" + notify[1:] if notify.startswith("@") else notify
        client.sendto(b"READY=1", address)
    signal.pause()


def release(path):
    # A relay restart replaces the management socket. Its default limit is already open.
    for attempt in range(4):
        try:
            set_limit(path, 1024)
            return
        except (OSError, RuntimeError):
            if attempt == 3:
                raise
            time.sleep(0.25)


if __name__ == "__main__":
    action, address = sys.argv[1:]
    {"hold": hold, "release": release}[action](address)
