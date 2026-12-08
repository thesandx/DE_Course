/**
 * The Python track's Docker lab: ingest a flaky, paginated API with retries,
 * stream a file that does not fit in memory, measure the GIL, and catch a bug
 * with pytest. Two containers: a Python toolbox and a fake API.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-python
services:
  api:
    image: python:3.13-slim
    command: ["python", "-u", "/lab/fake_api.py"]
    ports:
      - "18000:8000"
    volumes:
      - ./:/lab:ro
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')"]
      interval: 2s
      timeout: 3s
      retries: 30
  app:
    build: .
    image: delab-python-toolbox
    working_dir: /lab
    environment:
      API: http://api:8000
    volumes:
      - ./:/lab:ro
      - data:/data
    profiles: ["tools"]
  # The same toolbox with only 100 MB of memory and no swap.
  small:
    image: delab-python-toolbox
    working_dir: /lab
    mem_limit: 100m
    memswap_limit: 100m
    volumes:
      - ./:/lab:ro
      - data:/data
    profiles: ["tools"]
volumes:
  data:`;

const DOCKERFILE = `FROM python:3.13-slim
RUN pip install --no-cache-dir pandas==3.1.2 pytest==9.2.0
WORKDIR /lab`;

const FAKE_API = `"""A fake rides API that behaves like a real one on a bad day.

GET /rides?cursor=N&limit=M  pages of rides, with a next_cursor
  - every third request answers 429 with Retry-After: 1
  - the page at cursor 200 fails once with a 500
  - each page repeats the last ride of the page before (overlap)
GET /slow                     answers after 0.2 seconds
GET /health                   ok
"""

import json
import threading
import time
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

BASE = datetime(2026, 3, 1, 8, 0, tzinfo=timezone.utc)
CITIES = ["SF", "NYC", "LON", "BLR"]
RIDES = [
    {
        "id": f"r{i:04d}",
        "city": CITIES[i % 4],
        "start": (BASE + timedelta(minutes=7 * i)).isoformat(),
        "end": (BASE + timedelta(minutes=7 * i + 10 + (i * 13) % 40)).isoformat(),
        "fare": round(5 + ((i * 37) % 450) / 10, 2),
    }
    for i in range(500)
]
lock = threading.Lock()
state = {"requests": 0, "failed_200": False}


class Handler(BaseHTTPRequestHandler):
    def reply(self, code, body, headers=None):
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        for key, value in (headers or {}).items():
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        url = urlparse(self.path)
        if url.path == "/health":
            return self.reply(200, {"ok": True})
        if url.path == "/slow":
            time.sleep(0.2)
            return self.reply(200, {"ok": True})
        if url.path != "/rides":
            return self.reply(404, {"error": "not found"})
        query = parse_qs(url.query)
        cursor = int(query.get("cursor", ["0"])[0])
        limit = min(int(query.get("limit", ["100"])[0]), 100)
        with lock:
            state["requests"] += 1
            throttled = state["requests"] % 3 == 0
            fail = cursor == 200 and not state["failed_200"]
            if fail:
                state["failed_200"] = True
        if throttled:
            return self.reply(429, {"error": "slow down"}, {"Retry-After": "1"})
        if fail:
            return self.reply(500, {"error": "internal error"})
        start = max(cursor - 1, 0) if cursor > 0 else 0
        page = RIDES[start : cursor + limit]
        next_cursor = cursor + limit if cursor + limit < len(RIDES) else None
        return self.reply(200, {"data": page, "next_cursor": next_cursor})

    def log_message(self, *args):
        pass


ThreadingHTTPServer(("0.0.0.0", 8000), Handler).serve_forever()`;

const INGEST = `"""Pull every ride from the API, page by page, and write /data/rides.ndjson.

python ingest.py             retries 429 and 5xx, honours Retry-After
python ingest.py --no-retry  fails on the first error
"""

import functools
import json
import os
import sys
import time
import urllib.error
import urllib.request
from contextlib import contextmanager

API = os.environ.get("API", "http://api:8000")
OUT = "/data/rides.ndjson"


def retry(times=5, base=0.5):
    """Retry on 429 and 5xx. Wait Retry-After when the server sends it, else back off exponentially."""

    def decorate(fn):
        @functools.wraps(fn)
        def inner(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return fn(*args, **kwargs)
                except urllib.error.HTTPError as err:
                    if err.code != 429 and err.code < 500 or attempt == times:
                        raise
                    wait = float(err.headers.get("Retry-After") or base * 2 ** (attempt - 1))
                    print(f"  HTTP {err.code} on {args[0]}: attempt {attempt}, waiting {wait:.1f}s")
                    time.sleep(wait)

        return inner

    return decorate


@contextmanager
def timed(label):
    started = time.perf_counter()
    yield
    print(f"{label} took {time.perf_counter() - started:.1f}s")


def fetch(cursor):
    url = f"{API}/rides?cursor={cursor}&limit=100"
    with urllib.request.urlopen(url, timeout=10) as response:
        return json.load(response)


def main():
    get_page = fetch if "--no-retry" in sys.argv else retry()(fetch)
    rides, cursor, pages = {}, 0, 0
    with timed("ingest"):
        while cursor is not None:
            page = get_page(cursor)
            pages += 1
            for ride in page["data"]:
                rides[ride["id"]] = ride  # the key makes an overlap harmless
            cursor = page["next_cursor"]
    tmp = OUT + ".tmp"
    with open(tmp, "w") as handle:
        for ride in rides.values():
            handle.write(json.dumps(ride) + "\\n")
    os.replace(tmp, OUT)  # readers see the old file or the new one, never half of one
    print(f"{pages} pages, {sum(1 for _ in open(OUT))} unique rides written to {OUT}")


if __name__ == "__main__":
    main()`;

const MAKE_BIG = `"""Write /data/events.csv: 3 million lines, about 120 MB."""

import random

random.seed(7)
with open("/data/events.csv", "w") as handle:
    handle.write("event_id,city,amount\\n")
    cities = ["SF", "NYC", "LON", "BLR"]
    for i in range(3_000_000):
        handle.write(f"e{i:08d},{cities[i % 4]},{random.randint(1, 500)}\\n")
print("wrote /data/events.csv")`;

const LOAD_ALL = `"""Sum amounts per city by reading the whole file into a list first."""

import resource

lines = open("/data/events.csv").readlines()  # every line in memory at once
totals = {}
for line in lines[1:]:
    _, city, amount = line.rstrip("\\n").split(",")
    totals[city] = totals.get(city, 0) + int(amount)
print(totals)
print(f"peak memory {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss // 1024} MB")`;

const STREAM = `"""Sum amounts per city with a generator: one line in memory at a time."""

import csv
import resource
from collections import Counter


def rows(path):
    with open(path, newline="") as handle:
        yield from csv.DictReader(handle)


totals = Counter()
for row in rows("/data/events.csv"):
    totals[row["city"]] += int(row["amount"])
print(dict(sorted(totals.items())))
print(f"peak memory {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss // 1024} MB")`;

const PEAK = `"""Peak number of rides in progress at once: a sweep over start and end events."""

import json
from datetime import datetime

events = []
with open("/data/rides.ndjson") as handle:
    for line in handle:
        ride = json.loads(line)
        events.append((datetime.fromisoformat(ride["start"]), 1))
        events.append((datetime.fromisoformat(ride["end"]), -1))

# At the same instant, process ends (-1) before starts (+1): a ride that ends
# at 09:00 and one that starts at 09:00 do not overlap.
events.sort()
running = peak = 0
peak_at = None
for at, delta in events:
    running += delta
    if running > peak:
        peak, peak_at = running, at
print(f"peak {peak} rides in progress at {peak_at:%Y-%m-%d %H:%M}")`;

const TRANSFORM = `"""Small pure functions that the pipeline uses, and the tests check."""


def latest_by_id(records):
    """Keep the record with the newest 'version' for each 'id'."""
    best = {}
    for record in records:
        current = best.get(record["id"])
        if current is None or record["version"] > current["version"]:
            best[record["id"]] = record
    return sorted(best.values(), key=lambda r: r["id"])


def fare_band(fare):
    """'low' under 10, 'mid' under 30, else 'high'."""
    if fare < 10:
        return "low"
    if fare < 30:
        return "mid"
    return "high"`;

const TESTS = `import pytest

from transform import fare_band, latest_by_id


def test_latest_wins():
    rows = [{"id": "a", "version": 1}, {"id": "a", "version": 3}, {"id": "a", "version": 2}]
    assert latest_by_id(rows) == [{"id": "a", "version": 3}]


def test_tie_keeps_first_seen():
    rows = [{"id": "a", "version": 1, "src": "x"}, {"id": "a", "version": 1, "src": "y"}]
    assert latest_by_id(rows)[0]["src"] == "x"


def test_empty_input():
    assert latest_by_id([]) == []


@pytest.mark.parametrize("fare,band", [(0, "low"), (9.99, "low"), (10, "mid"), (29.99, "mid"), (30, "high")])
def test_fare_band_edges(fare, band):
    assert fare_band(fare) == band`;

const CONCURRENCY = `"""I/O-bound work loves threads. CPU-bound work needs processes (the GIL)."""

import os
import time
import urllib.request
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

API = os.environ.get("API", "http://api:8000")


def call(_):
    with urllib.request.urlopen(f"{API}/slow", timeout=5) as response:
        return response.status


def burn(n):
    return sum(i * i for i in range(n))


def timed(label, fn):
    started = time.perf_counter()
    fn()
    print(f"{label:<28} {time.perf_counter() - started:5.2f}s")


timed("20 API calls, one by one", lambda: [call(i) for i in range(20)])
with ThreadPoolExecutor(10) as pool:
    timed("20 API calls, 10 threads", lambda: list(pool.map(call, range(20))))

work = [3_000_000] * 4
timed("4 CPU jobs, one by one", lambda: [burn(n) for n in work])
with ThreadPoolExecutor(4) as pool:
    timed("4 CPU jobs, 4 threads", lambda: list(pool.map(burn, work)))
with ProcessPoolExecutor(4) as pool:
    timed("4 CPU jobs, 4 processes", lambda: list(pool.map(burn, work)))`;

const REPORT = `"""The small part of pandas an interview needs: group, merge, pivot."""

import pandas as pd

rides = pd.read_json("/data/rides.ndjson", lines=True)
rides["start"] = pd.to_datetime(rides["start"])
rides["hour"] = rides["start"].dt.hour

by_city = rides.groupby("city", as_index=False).agg(rides=("id", "count"), revenue=("fare", "sum"))
targets = pd.DataFrame({"city": ["SF", "NYC", "LON", "BLR"], "target": [3000, 3000, 2500, 2000]})
report = by_city.merge(targets, on="city", how="left")
report["vs_target"] = (report["revenue"] / report["target"]).round(2)
print(report.sort_values("revenue", ascending=False).to_string(index=False))

pivot = rides.pivot_table(index="hour", columns="city", values="fare", aggfunc="count", fill_value=0)
print(pivot.head(3))`;

export const LAB: DockerLab = {
  track: 'python',
  title: 'Python for pipelines: a flaky API, a file too big, and the GIL',
  scenario:
    'You own the ingestion job for a partner’s rides API. The API rate-limits you, fails now and then, and repeats rows across pages. A second job runs out of memory on a big file. You build the ingester with retries, prove a generator fixes the memory problem in a 100 MB container, measure threads against processes, and let pytest catch a bug before it ships.',
  minutes: 70,
  images: [
    { ref: 'python:3.13-slim', why: 'Runs the fake API, and is the base of the toolbox image.' },
  ],
  memoryGb: 1,
  ports: [{ port: 18000, what: 'the fake rides API, for «curl» from your terminal' }],
  files: [
    {
      name: 'compose.yaml',
      about: 'The fake API, the toolbox, and the toolbox again with a 100 MB memory limit.',
      content: COMPOSE,
    },
    {
      name: 'Dockerfile',
      about: 'The toolbox: Python 3.13 with pandas and pytest pinned.',
      content: DOCKERFILE,
    },
    {
      name: 'fake_api.py',
      about: 'A rides API that throttles, fails once and overlaps its pages.',
      content: FAKE_API,
    },
    {
      name: 'ingest.py',
      about:
        'The ingester: pagination, a retry decorator, a timing context manager, an atomic write.',
      content: INGEST,
    },
    {
      name: 'make_big.py',
      about: 'Writes a 3-million-line CSV into the data volume.',
      content: MAKE_BIG,
    },
    {
      name: 'load_all.py',
      about: 'Sums the CSV the naive way: the whole file in a list.',
      content: LOAD_ALL,
    },
    { name: 'stream.py', about: 'Sums the CSV with a generator.', content: STREAM },
    { name: 'peak.py', about: 'Peak rides in progress, with a sweep line.', content: PEAK },
    { name: 'transform.py', about: 'Two pure functions the tests check.', content: TRANSFORM },
    {
      name: 'test_transform.py',
      about: 'pytest tests, with a parametrised edge-case test.',
      content: TESTS,
    },
    {
      name: 'concurrency.py',
      about: 'Threads against processes, on I/O work and on CPU work.',
      content: CONCURRENCY,
    },
    { name: 'report.py', about: 'Group, merge and pivot with pandas.', content: REPORT },
  ],
  steps: [
    {
      title: 'Build the toolbox and start the fake API',
      body: 'Compose builds the toolbox image from the Dockerfile and starts the API. The toolbox services have the «tools» profile, so they start only when you run them. Try the API from your terminal: it is on port 18000.',
      lessons: ['production-python'],
      shell: `docker compose build app
docker compose up -d --wait api
curl -s "localhost:18000/rides?cursor=0&limit=2"; echo`,
      check:
        'The build ends with «Built» or «naming to docker.io/library/delab-python-toolbox». The API is «Healthy», and «curl» prints two rides, «r0000» and «r0001», and «"next_cursor": 2».',
    },
    {
      title: 'Ingest every page with retries',
      body: '«ingest.py» follows «next_cursor» until it is null. The «retry» decorator retries 429 and 5xx errors, waits for «Retry-After» when the server sends it, and backs off exponentially when it does not. A dict keyed by ride id absorbs the overlapping rows. The file is written to a temporary name and renamed, so a reader never sees half a file.',
      lessons: ['api-ingestion', 'decorators-and-context-managers'],
      shell: `docker compose run --rm app python ingest.py`,
      check:
        'Four retries: «HTTP 429 on 100: attempt 1, waiting 1.0s», «HTTP 500 on 200: attempt 1, waiting 0.5s» (no «Retry-After», so the back-off decides), then two more 429s. Then «ingest took 3.5s» and «5 pages, 500 unique rides written to /data/rides.ndjson». The five pages held 504 rows, and the dict kept 500.',
    },
    {
      title: 'Break it: no retries',
      kind: 'break',
      body: 'The same job without the decorator dies on the first throttle. Because the write is atomic, the good file from the last run is untouched: a crash costs a retry, not a corrupt output.',
      lessons: ['api-ingestion', 'production-python'],
      shell: `docker compose run --rm app python ingest.py --no-retry
docker compose run --rm app sh -c "wc -l /data/rides.ndjson; ls /data"`,
      check:
        'A traceback ending in «urllib.error.HTTPError: HTTP Error 429: Too Many Requests». Then «500 /data/rides.ndjson», and «ls» shows only «rides.ndjson»: no half-written «.tmp» file.',
    },
    {
      title: 'Break it: read a big file into memory',
      kind: 'break',
      body: 'First write a 3-million-line CSV. Then run the naive summing script in the «small» service, which has 100 MB of memory and no swap. A list of 3 million Python strings needs far more than that, so the kernel kills the process. Exit code 137 means «killed by signal 9»: the out-of-memory killer.',
      lessons: ['generators-and-files'],
      predict: 'The file is about 60 MB on disk. Will a list of its lines fit in 100 MB of memory?',
      shell: `docker compose run --rm app python make_big.py
docker compose run --rm small python load_all.py; echo "exit code $?"`,
      check:
        '«wrote /data/events.csv», then no totals, and «exit code 137». In Python each line is an object with about 50 bytes of overhead, so 3 million short lines need several hundred MB.',
    },
    {
      title: 'Fix it with a generator',
      body: 'A generator yields one row at a time, so memory stays flat however big the file is. «csv.DictReader» is itself lazy. The same pattern reads from S3, a database cursor or an API.',
      lessons: ['generators-and-files', 'core-structures'],
      shell: `docker compose run --rm small python stream.py; echo "exit code $?"`,
      check:
        'Totals for four cities (each about 188 million), «peak memory 12 MB» or close, and «exit code 0». Same file, same 100 MB limit.',
    },
    {
      title: 'A sweep line: peak rides in progress',
      body: 'Turn each ride into a +1 at its start and a -1 at its end, sort the events, and keep a running sum. The maximum of the sum is the peak. Sorting ties so that ends come before starts decides whether touching rides overlap. This is the same idea as meeting rooms and concurrent sessions.',
      lessons: ['intervals-and-windows'],
      shell: `docker compose run --rm app python peak.py`,
      check:
        'One line: «peak 6 rides in progress at 2026-03-01 08:49». It takes one sort and one pass: O(n log n).',
    },
    {
      title: 'Let pytest catch a bug',
      body: 'The tests pin down behaviour, edge cases included: ties, empty input, and the exact boundaries of each fare band. Then a one-character change breaks a boundary, and the parametrised test names the case that failed.',
      lessons: ['pytest-for-pipelines'],
      shell: `docker compose run --rm app python -m pytest -q -p no:cacheprovider
sed 's/if fare < 10:/if fare <= 10:/' transform.py > /tmp/transform_bug.py
docker compose run --rm -v /tmp/transform_bug.py:/lab/transform.py:ro app python -m pytest -q -p no:cacheprovider`,
      check:
        'The first run prints «8 passed». The run with the bug prints «1 failed, 7 passed» and names «test_fare_band_edges[10-mid]»: 10 became «low». The bug lived only in a copy mounted over the file, so your «transform.py» is unchanged.',
    },
    {
      title: 'Threads, processes and the GIL',
      body: 'Waiting on the network releases the Global Interpreter Lock, so threads overlap I/O well. Pure Python computation holds the lock, so threads take turns and gain nothing. Processes each have their own interpreter and run in parallel.',
      lessons: ['concurrency-and-packaging'],
      predict:
        'Four CPU jobs take about 1 second one by one. How long with four threads? With four processes?',
      shell: `docker compose run --rm app python concurrency.py`,
      check:
        'In our run: 4.06 s for the 20 calls one by one and 0.41 s with 10 threads. The CPU jobs took 0.86 s one by one, 0.86 s with 4 threads (no gain) and 0.31 s with 4 processes. Your times differ; compare the ratios.',
    },
    {
      title: 'pandas: group, merge and pivot',
      body: 'In an interview, pandas is usually three moves: a grouped aggregate with named outputs, a merge with an explicit «how», and a pivot. Name the join type out loud: a left merge keeps every city even without a target.',
      lessons: ['pandas-for-interviews'],
      shell: `docker compose run --rm app python report.py`,
      check:
        'A table of four cities with 125 rides each: SF first with 3545.0 of revenue and «vs_target» 1.18, BLR at 1.68 because its target is lower. Then the first three hours of the pivot: rides per hour per city.',
    },
  ],
  cleanup: [
    {
      title: 'Remove the containers, the network and the data volume',
      body: '«--rmi local» also removes the toolbox image that Compose built. The «python:3.13-slim» base stays, because other labs use it.',
      lessons: [],
      shell: `cd ~/de-labs/python
docker compose --profile tools down -v --rmi local
rm -f /tmp/transform_bug.py`,
      check:
        'The API container, the volume «delab-python_data», the network and the image «delab-python-toolbox» are removed.',
    },
  ],
  verify: verifyNothingLeft('python'),
};
