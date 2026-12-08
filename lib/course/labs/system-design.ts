/**
 * The system-design track's Docker lab: Postgres, Redis and Python. Capacity estimates
 * checked against real row sizes, a rollup for the dashboard, a hot counter row, counting
 * under redelivery, cache-aside and staleness, and sizing at 1x and 10x from measurements.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-system-design
services:
  db:
    image: postgres:18.7
    environment:
      POSTGRES_USER: lab
      POSTGRES_PASSWORD: lab
      POSTGRES_DB: rides
    volumes:
      - ./initdb:/docker-entrypoint-initdb.d:ro
      - dbdata:/var/lib/postgresql
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "lab", "-d", "rides"]
      interval: 2s
      retries: 30
  redis:
    image: redis:8.6.9-alpine
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 2s
      retries: 30
  tools:
    build: .
    image: delab-system-design-tools
    working_dir: /work
    volumes:
      - ./work:/work:ro
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy
    profiles: ["tools"]
volumes:
  dbdata:`;

const DOCKERFILE = `FROM python:3.13-slim
# psycopg for Postgres, redis-py for Redis.
RUN pip install --no-cache-dir "psycopg[binary]==3.3.10" redis==8.2.0`;

const RUN = `#!/usr/bin/env sh
# Runs one of the scripts in work/: ./run estimate.py
exec docker compose --progress quiet run --rm -T tools python "$@"`;

const SCHEMA = `-- Completed trips, the hourly rollup a dashboard reads, and the numbers the lab measures.
CREATE TABLE trips (
  trip_id     bigint PRIMARY KEY,
  rider_id    int NOT NULL,
  driver_id   int NOT NULL,
  city        text NOT NULL,
  started_at  timestamptz NOT NULL,
  ended_at    timestamptz NOT NULL,
  distance_km numeric(6, 2) NOT NULL,
  fare        numeric(8, 2) NOT NULL,
  status      text NOT NULL
);
CREATE INDEX trips_started ON trips (started_at);
CREATE INDEX trips_driver ON trips (driver_id, started_at);
CREATE TABLE trips_hourly (
  city text, hour timestamptz, trips bigint, revenue numeric,
  PRIMARY KEY (city, hour)
);
CREATE TABLE measurements (name text PRIMARY KEY, value double precision NOT NULL);`;

const LAB_PY = `"""Shared helpers: connections, and a table of the numbers each step measures."""

import psycopg
import redis


def db():
    return psycopg.connect("postgresql://lab:lab@db:5432/rides", autocommit=True)


def cache():
    return redis.Redis(host="redis", decode_responses=True)


def record(name, value):
    """Keep a measured number for the last step, which sizes the system from them."""
    with db() as conn:
        conn.execute("""INSERT INTO measurements VALUES (%s, %s)
                        ON CONFLICT (name) DO UPDATE SET value = excluded.value""", [name, value])`;

const ESTIMATE = `"""Back-of-the-envelope numbers for trip analytics, then the same numbers measured.

The requirements are the ones an interviewer gives: 25 million trips a day, a location
ping every 4 seconds during an 18-minute trip, peak traffic 3 times the average.
"""

import time

from lab import db, record

TRIPS_PER_DAY = 25_000_000
PINGS_PER_TRIP = 18 * 60 // 4
PING_BYTES, TRIP_BYTES, PEAK = 200, 500, 3

print("1. The estimate")
trips_s = TRIPS_PER_DAY / 86_400
pings_day = TRIPS_PER_DAY * PINGS_PER_TRIP
print(f"   trips: {trips_s:,.0f}/s on average, {trips_s * PEAK:,.0f}/s at peak")
print(f"   pings: {pings_day / 86_400:,.0f}/s on average, {pings_day / 86_400 * PEAK:,.0f}/s at peak")
print(f"   storage a day: trips {TRIPS_PER_DAY * TRIP_BYTES / 1e9:,.1f} GB, pings {pings_day * PING_BYTES / 1e12:,.2f} TB")

print("\\n2. The same trip row, measured in Postgres (200,000 rows)")
with db() as conn:
    conn.execute("TRUNCATE trips, trips_hourly")
    start = time.time()
    conn.execute("""INSERT INTO trips
        SELECT n, (random() * 2e6)::int, (random() * 50000)::int,
               (ARRAY['BLR','LDN','NYC','SF'])[1 + n % 4],
               timestamptz '2026-03-01' + n * interval '3 seconds',
               timestamptz '2026-03-01' + n * interval '3 seconds' + interval '18 minutes',
               round((random() * 20)::numeric, 2), round((5 + random() * 45)::numeric, 2), 'completed'
        FROM generate_series(1, 200000) AS n""")
    seconds = time.time() - start
    heap = conn.execute("SELECT pg_relation_size('trips')").fetchone()[0]
    total = conn.execute("SELECT pg_total_relation_size('trips')").fetchone()[0]
print(f"   inserted at {200_000 / seconds:,.0f} rows/s in one statement")
print(f"   bytes per row: {heap / 200_000:,.0f} in the table, {total / 200_000:,.0f} with its 3 indexes")
print(f"   so trips take {TRIPS_PER_DAY * total / 200_000 / 1e9:,.1f} GB a day in Postgres, not "
      f"{TRIPS_PER_DAY * TRIP_BYTES / 1e9:,.1f}")
record("bytes_per_trip", total / 200_000)`;

const ROLLUP = `"""Pre-aggregation: the dashboard query on raw rows, and on an hourly rollup.

Load 2 million trips (a week), keep trips_hourly up to date as they arrive, then time the
two queries a city dashboard sends.
"""

import time

from lab import db, record


def best_of_three(conn, sql):
    times = []
    for _ in range(3):
        start = time.time()
        rows = conn.execute(sql).fetchall()
        times.append(time.time() - start)
    return min(times) * 1000, len(rows)


with db() as conn:
    conn.execute("TRUNCATE trips, trips_hourly")
    conn.execute("""INSERT INTO trips
        SELECT n, (random() * 2e6)::int, (random() * 50000)::int,
               (ARRAY['BLR','LDN','NYC','SF'])[1 + n % 4],
               timestamptz '2026-03-01' + n * interval '0.3 seconds',
               timestamptz '2026-03-01' + n * interval '0.3 seconds' + interval '18 minutes',
               round((random() * 20)::numeric, 2), round((5 + random() * 45)::numeric, 2), 'completed'
        FROM generate_series(1, 2000000) AS n""")
    # In production the consumer that writes each trip also adds it to its hour, in the same transaction.
    conn.execute("""INSERT INTO trips_hourly
        SELECT city, date_trunc('hour', started_at), count(*), sum(fare) FROM trips GROUP BY 1, 2""")
    conn.execute("VACUUM ANALYZE trips")
    conn.execute("VACUUM ANALYZE trips_hourly")
    print("trips:", conn.execute("SELECT count(*) FROM trips").fetchone()[0],
          " rollup rows:", conn.execute("SELECT count(*) FROM trips_hourly").fetchone()[0])

    queries = {
        "last 24 hours by city and hour": (
            """SELECT city, date_trunc('hour', started_at), count(*), sum(fare) FROM trips
               WHERE started_at >= timestamptz '2026-03-07' GROUP BY 1, 2""",
            """SELECT city, hour, trips, revenue FROM trips_hourly WHERE hour >= timestamptz '2026-03-07'"""),
        "whole week by city and day": (
            """SELECT city, date_trunc('day', started_at), count(*), sum(fare) FROM trips GROUP BY 1, 2""",
            """SELECT city, date_trunc('day', hour), sum(trips), sum(revenue) FROM trips_hourly GROUP BY 1, 2"""),
    }
    for label, (raw, rolled) in queries.items():
        raw_ms, rows = best_of_three(conn, raw)
        rolled_ms, _ = best_of_three(conn, rolled)
        print(f"\\n{label} ({rows} result rows)")
        print(f"   raw trips:    {raw_ms:8.1f} ms")
        print(f"   hourly rollup: {rolled_ms:7.1f} ms   ({raw_ms / rolled_ms:,.0f} times faster)")
        record(f"raw_ms_{label.split()[0]}", raw_ms)`;

const HOTROW = `"""A hot row: every trip in BLR updates one counter row, in the same transaction as the trip.

8 writers run at once. Each transaction updates the counter, does 2 ms of other work (here
pg_sleep stands in for it), saves the trip and commits. The row lock is held until the
commit. With one row per city, the writers queue for it. With 16 rows per city (a sharded
counter), they rarely meet, and a read sums the 16 rows.
"""

import random
import threading
import time

import psycopg

from lab import db, record

WRITERS, TRIPS_EACH = 8, 300


def run(shards):
    with db() as conn:
        conn.execute("DROP TABLE IF EXISTS city_counter")
        conn.execute("CREATE TABLE city_counter (city text, shard int, trips bigint, PRIMARY KEY (city, shard))")
        conn.execute("INSERT INTO city_counter SELECT 'BLR', s, 0 FROM generate_series(0, %s) s", [shards - 1])
        conn.execute("DELETE FROM trips WHERE trip_id >= 10000000")
    waits = []

    def writer(number):
        rng = random.Random(number)
        with psycopg.connect("postgresql://lab:lab@db:5432/rides") as conn:
            for i in range(TRIPS_EACH):
                start = time.time()
                with conn.transaction():
                    conn.execute("UPDATE city_counter SET trips = trips + 1 WHERE city = 'BLR' AND shard = %s",
                                 [rng.randrange(shards)])
                    conn.execute("SELECT pg_sleep(0.002)")  # other work in the same transaction
                    conn.execute("""INSERT INTO trips VALUES (%s, 1, 1, 'BLR', now(), now(), 3.2, 12.5, 'completed')""",
                                 [10_000_000 + number * TRIPS_EACH + i])
                waits.append(time.time() - start)

    start = time.time()
    threads = [threading.Thread(target=writer, args=(n,)) for n in range(WRITERS)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    seconds = time.time() - start
    with db() as conn:
        total = conn.execute("SELECT sum(trips) FROM city_counter WHERE city = 'BLR'").fetchone()[0]
    waits.sort()
    rate = WRITERS * TRIPS_EACH / seconds
    print(f"{shards:>2} counter row(s): {rate:6,.0f} trips/s, p99 commit {waits[int(len(waits) * 0.99)] * 1000:5.1f} ms,"
          f" counted {total}")
    return rate


one = run(1)
sharded = run(16)
with db() as conn:
    conn.execute("DELETE FROM trips WHERE trip_id >= 10000000")  # leave the week of trips as it was
record("trips_per_s_hot_row", one)
record("trips_per_s_sharded", sharded)`;

const DEDUPE = `"""Counting under at-least-once delivery: the same event can arrive twice.

10,000 trip-completed events; 3% are delivered again after a consumer restart. The naive
consumer adds every delivery to Redis. The idempotent one first records the event id with
SET NX, and counts the event only if the id was new, in one atomic script.
"""

import random

from lab import cache, record

r = cache()
r.flushdb()
rng = random.Random(3)
events = [{"id": f"t{n}", "city": rng.choice(["BLR", "LDN", "NYC", "SF"]), "fare": round(rng.uniform(5, 50), 2)}
          for n in range(10_000)]
deliveries = events + rng.sample(events, 300)  # redelivered after a restart
truth = round(sum(e["fare"] for e in events), 2)

COUNT_ONCE = r.register_script("""
if redis.call('SET', KEYS[1], 1, 'NX', 'EX', 86400) then
  redis.call('INCRBYFLOAT', KEYS[2], ARGV[1])
  return 1
end
return 0
""")

before = r.info("memory")["used_memory"]
for event in deliveries:
    r.incrbyfloat("naive:revenue", event["fare"])
    COUNT_ONCE(keys=[f"seen:{event['id']}", "exact:revenue"], args=[event["fare"]])
per_key = (r.info("memory")["used_memory"] - before) / len(events)

print(f"deliveries: {len(deliveries):,} for {len(events):,} events")
print(f"true revenue:      {truth:>12,.2f}")
print(f"naive consumer:    {float(r.get('naive:revenue')):>12,.2f}")
print(f"idempotent:        {float(r.get('exact:revenue')):>12,.2f}")
print(f"memory for the seen-ids: about {per_key:.0f} bytes per event id, kept for 24 hours")
record("redis_bytes_per_seen_id", per_key)`;

const CACHE = `"""Cache-aside in front of Postgres for «a driver's earnings today», and a stale read.

Reads follow real traffic: a few busy drivers get most of the requests.
"""

import random
import time

from lab import cache, db, record

r = cache()
r.flushdb()
rng = random.Random(9)
drivers = [int(rng.paretovariate(1.2)) % 50_000 for _ in range(3000)]  # skewed: popular drivers repeat
SQL = "SELECT coalesce(sum(fare), 0) FROM trips WHERE driver_id = %s AND started_at >= timestamptz '2026-03-07'"


def percentiles(times):
    times = sorted(times)
    return times[len(times) // 2] * 1000, times[int(len(times) * 0.99)] * 1000


with db() as conn:
    direct = []
    for driver in drivers:
        start = time.time()
        conn.execute(SQL, [driver]).fetchone()
        direct.append(time.time() - start)

    cached, hits = [], 0
    for driver in drivers:
        start = time.time()
        value = r.get(f"earnings:{driver}")
        if value is None:
            value = conn.execute(SQL, [driver]).fetchone()[0]
            r.set(f"earnings:{driver}", str(value), ex=60)
        else:
            hits += 1
        cached.append(time.time() - start)

    p50, p99 = percentiles(direct)
    print(f"Postgres every time: {len(drivers):>5,} queries reach Postgres, p50 {p50:5.2f} ms, p99 {p99:5.2f} ms")
    c50, c99 = percentiles(cached)
    print(f"cache-aside (60 s):  {len(drivers) - hits:>5,} queries reach Postgres, p50 {c50:5.2f} ms, p99 {c99:5.2f} ms,"
          f" hit ratio {hits / len(drivers):.0%}")
    record("cache_hit_ratio", hits / len(drivers))

    driver = drivers[0]
    print(f"\\ndriver {driver} gets a 20.00 tip on a trip")
    before = r.get(f"earnings:{driver}")
    conn.execute("""UPDATE trips SET fare = fare + 20 WHERE trip_id =
                    (SELECT trip_id FROM trips WHERE driver_id = %s AND started_at >= timestamptz '2026-03-07' LIMIT 1)""",
                 [driver])
    print(f"   database: {conn.execute(SQL, [driver]).fetchone()[0]}, cache: {r.get(f'earnings:{driver}')}"
          f" (stale for up to 60 s)")
    r.delete(f"earnings:{driver}")  # the fix: the write path deletes the key
    value = r.get(f"earnings:{driver}") or conn.execute(SQL, [driver]).fetchone()[0]
    print(f"   after the write deletes the key: {value} (was {before})")`;

const SCALE = `"""Size the design from the numbers you measured, not from guesses, and name what breaks first
when traffic grows ten times. This is the reasoning a staff-level answer shows.
"""

from lab import db



def verdict(load):
    """Load as a share of what one measured unit handled."""
    if load < 0.5:
        return "fine"
    if load < 1:
        return "no room for a spike"
    return "breaks"


TRIPS_PEAK = 868  # trips/s at peak, from step 2
PINGS_PEAK = 234_375
PING_BYTES = 200
PARTITION_MB_S = 10  # a safe write rate for one Kafka partition

with db() as conn:
    m = dict(conn.execute("SELECT name, value FROM measurements"))

print("measured:", ", ".join(f"{k}={v:,.2f}" for k, v in sorted(m.items())))
for growth in [1, 10]:
    trips, pings = TRIPS_PEAK * growth, PINGS_PEAK * growth
    print(f"\\nat {growth}x today's peak: {trips:,} trips/s, {pings:,} pings/s")
    hot = trips / 4 / m["trips_per_s_hot_row"]  # one city's share against one counter row
    sharded = trips / 4 / m["trips_per_s_sharded"]
    print(f"   one counter row per city: BLR needs {hot:.1f}x what one row took: {verdict(hot)}")
    print(f"   16 rows per city: {sharded:.1f}x what they took: {verdict(sharded)}")
    mb_s = pings * PING_BYTES / 1e6
    print(f"   pings: {mb_s:,.0f} MB/s -> at least {mb_s / PARTITION_MB_S:,.0f} Kafka partitions, "
          f"{2 * mb_s / PARTITION_MB_S:,.0f} with room for catch-up")
    print(f"   trips in Postgres: {trips / 3 * 86_400 * m['bytes_per_trip'] / 1e9:,.0f} GB a day "
          f"(average is a third of peak)")
    events_day = trips / 3 * 86_400
    print(f"   dedupe ids in Redis for 24 hours: {events_day * m['redis_bytes_per_seen_id'] / 1e9:,.1f} GB")
    print(f"   dashboard from raw rows: about {m['raw_ms_whole'] * growth / 1000:,.1f} s per query;"
          f" from the rollup it stays under a millisecond")`;

export const LAB: DockerLab = {
  track: 'system-design',
  title: 'Design trip analytics with numbers you measured',
  scenario:
    'An interviewer asks you to design trip analytics for a ride platform. Instead of guessing, you measure: the real size of a trip row, how much a rollup speeds up the dashboard, how many writes one hot counter row can take, how far at-least-once delivery inflates a total, and what a cache does to latency and freshness. Then you size the design at today’s peak and at ten times it, from your own numbers.',
  minutes: 40,
  images: [
    { ref: 'postgres:18.7', why: 'The trips database and the dashboard’s rollup.' },
    { ref: 'redis:8.6.9-alpine', why: 'Live counters, event-id dedupe and a cache.' },
    { ref: 'python:3.13-slim', why: 'The base of the tools image: psycopg and redis-py.' },
  ],
  memoryGb: 1,
  ports: [],
  files: [
    { name: 'compose.yaml', about: 'Postgres, Redis and the tools container.', content: COMPOSE },
    { name: 'Dockerfile', about: 'Python with psycopg and redis-py.', content: DOCKERFILE },
    { name: 'run', about: 'Runs a script from work/ in the tools container.', content: RUN },
    {
      name: 'initdb/01_schema.sql',
      about: 'Trips, the hourly rollup and the measurements table.',
      content: SCHEMA,
    },
    {
      name: 'work/lab.py',
      about: 'Connections, and a place to keep each measured number.',
      content: LAB_PY,
    },
    {
      name: 'work/estimate.py',
      about: 'The back-of-the-envelope numbers, then the trip row measured.',
      content: ESTIMATE,
    },
    {
      name: 'work/rollup.py',
      about: 'Dashboard queries on raw trips and on an hourly rollup.',
      content: ROLLUP,
    },
    {
      name: 'work/hotrow.py',
      about: 'One counter row per city against 16, with 8 writers.',
      content: HOTROW,
    },
    {
      name: 'work/dedupe.py',
      about: 'Revenue under redelivery: naive and idempotent counting.',
      content: DEDUPE,
    },
    {
      name: 'work/cache.py',
      about: 'Cache-aside latency, hit ratio and a stale read.',
      content: CACHE,
    },
    {
      name: 'work/scale.py',
      about: 'Sizes the design at 1x and 10x from the measurements.',
      content: SCALE,
    },
  ],
  steps: [
    {
      title: 'Start Postgres and Redis',
      body: 'Two building blocks most designs use: a relational store for the source of truth, and an in-memory store for counters and caching. Each step records what it measures in a «measurements» table, and the last step sizes the design from it.',
      lessons: ['building-blocks'],
      shell: `chmod +x run
docker compose up -d --wait
docker compose build tools`,
      check:
        '«delab-system-design-db-1» and the Redis container are «Healthy», and the build ends with «Image delab-system-design-tools Built».',
    },
    {
      title: 'Estimate, then measure',
      body: 'Start every design with the numbers: requests per second at average and at peak, and storage per day. Then check one number you can check. A trip row was estimated at 500 bytes; Postgres says what it really takes, indexes included. Both mistakes are common in interviews: forgetting indexes, and forgetting that the pings, not the trips, are the big stream.',
      lessons: ['design-framework', 'worked-trip-analytics'],
      predict: 'Is a trip row with 3 indexes bigger or smaller than 500 bytes?',
      shell: `./run estimate.py`,
      check:
        'The estimate: 289 trips/s on average and 868 at peak, 78,125 pings/s on average and 234,375 at peak, 12.5 GB of trips and 1.35 TB of pings a day. Measured: about 93 bytes per row in the table and about 180 with its 3 indexes (182 in our run), so trips take about 4.6 GB a day, not 12.5. The pings are 300 times bigger than the trips.',
    },
    {
      title: 'Pre-aggregate for the dashboard',
      body: 'A city dashboard asks for trips and revenue by hour. On raw trips every refresh scans the rows again. A rollup with one row per city and hour, kept up to date as trips arrive, answers from a few hundred rows. You pay at write time, once, instead of at read time, on every refresh.',
      lessons: ['building-blocks', 'worked-trip-analytics'],
      predict: 'For a whole week, how many times faster is the rollup: 10, 100 or 1,000?',
      shell: `./run rollup.py`,
      check:
        '2,000,000 trips and 668 rollup rows. Last 24 hours: about 100 ms on raw trips against well under 1 ms on the rollup, a few hundred times faster. Whole week: about 600 ms against under 1 ms, more than 1,000 times faster in our run (1,243). Your times differ; the ratio is what matters.',
    },
    {
      title: 'Break it: one hot counter row',
      kind: 'break',
      body: 'Each trip updates its city’s counter in the same transaction, and the row stays locked until the commit. Eight writers for one city queue behind one lock. Split the counter into 16 rows, pick one at random for each write, and sum them on read: the writers stop meeting. A hot key in Redis, Kafka or DynamoDB is the same problem, and has the same fix.',
      lessons: ['correctness-at-scale', 'building-blocks'],
      shell: `./run hotrow.py`,
      check:
        'With 1 counter row: about 340 trips/s and a p99 commit near 90 ms. With 16 rows: about 1,300 to 1,500 trips/s and a p99 near 12 ms. Both count all 2,400 trips: the hot row is slow, not wrong.',
    },
    {
      title: 'Break it: count twice under at-least-once delivery',
      kind: 'break',
      body: 'A consumer that restarts reads some events again. Adding every delivery to a counter inflates it, and nothing errors. The fix is idempotence: remember each event id, and count an event only when its id is new, in one atomic step. Remembering costs memory, so the ids expire after the longest redelivery window.',
      lessons: ['correctness-at-scale'],
      predict:
        'With 3% of events delivered twice, by how much does the naive total overstate revenue?',
      shell: `./run dedupe.py`,
      check:
        '«deliveries: 10,300 for 10,000 events». True revenue 274,897.43; the naive consumer says 282,903.35, about 3% too much; the idempotent one says 274,897.43 exactly. Each remembered id costs about 83 bytes of Redis memory.',
    },
    {
      title: 'A cache in front of the database, and a stale read',
      body: 'Cache-aside: read the cache, and on a miss read the database and fill the cache with a time to live. Popular drivers repeat, so most reads hit. On a laptop the database is close and holds the table in memory, so look less at latency and more at how many queries still reach it: that is what lets one database serve many app servers. The price is freshness: a tip changes the database, and the cache shows the old total until the key expires. Deleting the key on every write fixes the common case.',
      lessons: ['building-blocks', 'correctness-at-scale'],
      shell: `./run cache.py`,
      check:
        'Without the cache all 3,000 reads reach Postgres; with it only about 67 do, a hit ratio of 98%. The latencies are close on a laptop (both around 0.1 ms at p50). After the tip: «database: 207.93, cache: 187.93 (stale for up to 60 s)», and after the write deletes the key the read returns 207.93. Your amounts differ.',
    },
    {
      title: 'Size the design from your numbers, at 1x and 10x',
      body: 'A staff-level answer does not stop at boxes and arrows. It says which part breaks first as traffic grows, and why. This step takes every number you measured and works out the counters, Kafka partitions, storage, dedupe memory and dashboard latency at today’s peak and at ten times it. Your numbers differ from ours: the method is the point.',
      lessons: ['staff-level-design', 'worked-trip-analytics'],
      predict: 'At 10x, does the sharded counter still hold?',
      shell: `./run scale.py`,
      check:
        'At 1x: one counter row per city runs at about 0.6x of what it can take, «no room for a spike»; 16 rows are «fine»; pings need at least 5 Kafka partitions (9 with room); about 5 GB of trips a day; 2.1 GB of dedupe ids. At 10x: one row «breaks» (6.4x), and even 16 rows «break» (about 1.5x): count in the stream instead. 47 Kafka partitions at least, about 46 GB of trips a day, 20.7 GB of dedupe ids, and 6 s per raw dashboard query.',
    },
  ],
  cleanup: [
    {
      title: 'Remove the containers, the volume and the tools image',
      body: 'The trips live in the «dbdata» volume. Redis keeps its keys in memory.',
      lessons: [],
      shell: `cd ~/de-labs/system-design
docker compose --profile tools down -v --rmi local`,
      check:
        'The containers, the network, the volume «delab-system-design_dbdata» and the image «delab-system-design-tools» are removed.',
    },
  ],
  verify: verifyNothingLeft('system-design'),
};
