"""GitHub Actions receives a job ID and public domain only."""
import json
import os
import subprocess
import sys
import urllib.request


def rpc(**args):
    body = json.dumps(dict(worker_key=os.environ["WORKER_KEY"], **args)).encode()
    req = urllib.request.Request(os.environ["BACKEND_URL"] + "/rest/v1/rpc/portfolio_work",
        data=body, headers={"apikey": os.environ["PUBLIC_KEY"], "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=15) as response:
        return json.load(response)


def main():
    for _ in range(5):
        job = rpc()
        if not job:
            return
        report = None
        try:
            # Never pass secrets or real contact details to the scraper.
            data = dict(name="Worker", company="Portfolio", email="worker@example.org",
                        consent=True, competitor=job["domain"])
            proc = subprocess.run([sys.executable, "brief.py"], input=json.dumps(data),
                text=True, capture_output=True, timeout=145, check=True,
                env={k:os.environ[k] for k in ("PATH","HOME","LANG") if k in os.environ})
            value = json.loads(proc.stdout.splitlines()[-1])
            if value.get("domain") == job["domain"]:
                report = value
        finally:
            rpc(finished=job["id"], output=report)
        if report is None:
            raise RuntimeError("Research failed")


if __name__ == "__main__":
    main()
