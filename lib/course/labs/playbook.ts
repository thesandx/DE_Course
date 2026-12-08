/**
 * The playbook track's Docker lab: calibrate the numbers you estimate with
 * on your own machine, then answer a product-sense question with metrics
 * before tables. Postgres for the rows, DuckDB for Parquet.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-playbook
services:
  db:
    image: postgres:18.7
    environment:
      POSTGRES_USER: lab
      POSTGRES_PASSWORD: lab
      POSTGRES_DB: lab
    volumes:
      - pgdata:/var/lib/postgresql
      - data:/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U lab -d lab"]
      interval: 2s
      timeout: 3s
      retries: 60
  duck:
    build: .
    image: delab-playbook-duckdb
    working_dir: /lab
    volumes:
      - ./:/lab:ro
      - data:/data
    profiles: ["tools"]
volumes:
  pgdata:
  data:`;

const DOCKERFILE = `FROM python:3.13-slim
RUN pip install --no-cache-dir duckdb==2.0.1
WORKDIR /lab`;

const Q = `#!/usr/bin/env sh
# Runs psql inside the lab's Postgres container.
exec docker compose exec -T db psql -U lab -d lab -X -P pager=off "$@"`;

const LOAD = `-- One million trips over four weeks. Weekend days are busier, and pricier.
\\timing on
SELECT setseed(0.7);
CREATE TABLE trips AS
WITH candidates AS (
  SELECT TIMESTAMPTZ '2026-02-02 00:00+00' + random() * INTERVAL '28 days' AS ts
  FROM generate_series(1, 1600000)
)
SELECT row_number() OVER () AS trip_id,
       1 + floor(random() * 50000)::int AS rider_id,
       ts AS requested_at,
       CASE WHEN random() < 0.08 THEN 'cancelled' ELSE 'completed' END AS status,
       (60 + random() * 540)::int AS wait_seconds,
       round(((4 + random() * 36) * CASE WHEN extract(isodow FROM ts) >= 6 THEN 1.5 ELSE 1 END)::numeric, 2) AS fare,
       (ARRAY['SF','NYC','LON','BLR'])[1 + floor(random() * 4)::int] AS city
FROM candidates
WHERE extract(isodow FROM ts) >= 6 OR random() < 0.6
LIMIT 1000000;
\\timing off`;

const FORMATS = `"""Write the same trips as Parquet with DuckDB, then compare sizes and scan time."""

import os
import time

import duckdb

con = duckdb.connect()
con.sql("COPY (SELECT * FROM read_csv('/data/trips.csv')) TO '/data/trips.parquet' (FORMAT parquet, COMPRESSION zstd)")
rows = con.execute("SELECT count(*) FROM '/data/trips.parquet'").fetchone()[0]
for name in ("trips.csv", "trips.parquet"):
    size = os.path.getsize(f"/data/{name}")
    print(f"{name:<14} {size / 1e6:7.1f} MB  {size / rows:6.1f} bytes per row")

started = time.perf_counter()
result = con.execute("SELECT city, count(*), round(avg(fare), 2) FROM '/data/trips.parquet' GROUP BY city ORDER BY city").fetchall()
print(f"DuckDB scan of Parquet: {1000 * (time.perf_counter() - started):.0f} ms -> {result}")`;

export const LAB: DockerLab = {
  track: 'playbook',
  title: 'Calibrate your estimation numbers, then size a design',
  scenario:
    'In every design round you say things like «a row is about 100 bytes» and «we can load a million rows in seconds». Today you measure them on your own machine: write a million trips, weigh them as a Postgres table, a CSV and a Parquet file, size a real system from your numbers, and answer a product question with metrics first.',
  minutes: 45,
  images: [
    { ref: 'postgres:18.7', why: 'A row store: the numbers of an OLTP database.' },
    {
      ref: 'python:3.13-slim',
      why: 'The base of a small DuckDB image: the numbers of a columnar file.',
    },
  ],
  memoryGb: 2,
  ports: [],
  files: [
    {
      name: 'compose.yaml',
      about: 'Postgres, and a DuckDB toolbox that shares a data volume with it.',
      content: COMPOSE,
    },
    { name: 'Dockerfile', about: 'Python 3.13 with DuckDB 2.0.1.', content: DOCKERFILE },
    { name: 'q', about: 'Runs «psql» inside the Postgres container.', content: Q },
    { name: 'load.sql', about: 'Generates one million trips, and times it.', content: LOAD },
    {
      name: 'formats.py',
      about: 'Writes Parquet with DuckDB and prints size per row and scan time.',
      content: FORMATS,
    },
  ],
  steps: [
    {
      title: 'Start Postgres and time a million-row load',
      body: 'Write down a guess first: how long does your laptop take to generate and insert one million rows? «\\timing» prints the real answer. This is your «writes per second» number for a single database node.',
      lessons: ['estimation-numbers'],
      predict:
        'Seconds to insert 1,000,000 generated rows into one Postgres table on your machine?',
      shell: `chmod +x q
docker compose up -d --wait db
./q < load.sql`,
      check:
        '«SELECT 1000000» and a «Time:» line. In our run it took about 3.5 seconds to generate 1.6 million candidate rows and keep one million: a few hundred thousand rows a second for a bulk insert on one node. Single-row inserts over the network are 100 to 1000 times slower.',
    },
    {
      title: 'Weigh a row in a row store',
      body: 'A Postgres row carries a 23-byte header and alignment padding, and the table also has free space for updates. Divide the table size by the row count to get bytes per row, the number you multiply in every estimate.',
      lessons: ['estimation-numbers'],
      shell: `./q -c "SELECT pg_size_pretty(pg_total_relation_size('trips')) AS table_size, round(pg_total_relation_size('trips')::numeric / count(*)) AS bytes_per_row FROM trips"`,
      check: '«table_size» 81 MB and «bytes_per_row» 85, for seven small columns.',
    },
    {
      title: 'The same rows as CSV and as Parquet',
      body: 'Export the table as CSV, then let DuckDB write it as Parquet with zstd. A columnar file stores each column together, so repeated values (four cities, two statuses) compress to almost nothing. Then DuckDB scans the Parquet file for a grouped average.',
      lessons: ['estimation-numbers', 'senior-signals'],
      predict: 'Parquet bytes per row: closer to 85, to 40, or to 15?',
      shell: `./q -c "\\copy trips TO '/data/trips.csv' CSV HEADER"
docker compose build duck
docker compose run --rm duck python formats.py`,
      check:
        '«COPY 1000000», then the CSV at 66.1 MB (66 bytes per row) and the Parquet file at 13.7 MB (about 14 bytes per row): six times smaller than the row store. DuckDB grouped a million rows by city in a few milliseconds (6 ms in our run).',
    },
    {
      title: 'Size a design from your own numbers',
      body: 'Now use the measurements. The prompt: «100 million trips a day, keep two years». Work it out on paper first, then let the database do the arithmetic with your measured bytes per row. Say the assumptions out loud: this is the senior signal, not the exact answer.',
      lessons: ['estimation-numbers', 'running-the-round'],
      predict: 'Roughly how many terabytes for two years of trips as Parquet?',
      shell: `./q <<'SQL'
WITH measured AS (
  SELECT pg_total_relation_size('trips')::numeric / count(*) AS pg_bytes FROM trips
)
SELECT round(100e6 * 730 * pg_bytes / 1e12, 1) AS postgres_tb,
       round(100e6 * 730 * 13 / 1e12, 1) AS parquet_tb_at_13_bytes,
       round(100e6 / 86400) AS avg_writes_per_sec,
       round(3 * 100e6 / 86400) AS peak_writes_per_sec_at_3x
FROM measured;
SQL`,
      check:
        '6.2 TB as a row store against 0.9 TB as Parquet, 1157 writes a second on average and 3472 at a 3x peak. So: one Postgres node can take the writes, but two years of history belong in columnar storage. That sentence is the answer an interviewer wants.',
    },
    {
      title: 'Metrics before tables',
      body: 'A product-sense question («is the new dispatch working?») starts with metrics, not tables. Pick one north-star metric, a few guardrails that must not get worse, and the grain each is computed at. Then compute them.',
      lessons: ['product-sense', 'senior-signals'],
      shell: `./q <<'SQL'
WITH weekly AS (
  SELECT date_trunc('week', requested_at)::date AS week,
         count(*) FILTER (WHERE status = 'completed') AS completed,
         count(DISTINCT rider_id) AS active_riders,
         avg((status = 'cancelled')::int) AS cancel_rate,
         percentile_cont(0.5) WITHIN GROUP (ORDER BY wait_seconds) AS median_wait
  FROM trips GROUP BY 1
)
SELECT week, round(completed::numeric / active_riders, 2) AS trips_per_active_rider,
       round(100 * cancel_rate, 1) AS cancel_pct, median_wait
FROM weekly ORDER BY week;
SQL`,
      check:
        'Four weeks, each with about 4.62 completed trips per active rider, a cancel rate of 8.0% and a median wait near 330 seconds. The data is flat because it is generated; with a real launch you would compare the weeks before and after. Say why each guardrail is there: a dispatch change that raises trips but also raises waits is not a win.',
    },
    {
      title: 'Break it: the average of averages',
      kind: 'break',
      body: 'Averaging daily averages gives every day the same weight, however many trips it had. When volume differs by day, the answer moves. State the grain of a metric before you compute it.',
      lessons: ['product-sense', 'how-loops-work'],
      predict: 'Will the average of daily average fares equal the average fare of all trips?',
      shell: `./q <<'SQL'
SELECT round(avg(fare), 4) AS per_trip_avg FROM trips WHERE city = 'SF' AND requested_at < '2026-02-09';
SELECT round(avg(day_avg), 4) AS avg_of_daily_avgs
FROM (SELECT requested_at::date AS day, avg(fare) AS day_avg FROM trips
      WHERE city = 'SF' AND requested_at < '2026-02-09' GROUP BY 1) AS d;
SELECT round(avg(fare) FILTER (WHERE extract(isodow FROM requested_at) < 6), 4) AS weekday_avg,
       round(avg(fare) FILTER (WHERE extract(isodow FROM requested_at) >= 6), 4) AS weekend_avg
FROM trips WHERE city = 'SF';
SQL`,
      check:
        '«per_trip_avg» 26.3909 against «avg_of_daily_avgs» 25.1000. Weekend fares average 33.02 and weekdays 21.97, and weekend days carry more trips, so weighting each day equally pulls the average down by 5%. Name the grain, «per trip» or «per day», before you write the query.',
    },
  ],
  cleanup: [
    {
      title: 'Remove the containers, the volumes and the DuckDB image',
      body: 'The million rows, the CSV and the Parquet file live in volumes, and «--rmi local» removes the image that Compose built.',
      lessons: [],
      shell: `cd ~/de-labs/playbook
docker compose --profile tools down -v --rmi local`,
      check: 'Both volumes, the network and the image «delab-playbook-duckdb» are removed.',
    },
  ],
  verify: verifyNothingLeft('playbook'),
};
