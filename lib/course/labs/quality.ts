/**
 * The data quality track's Docker lab: a contract check that fails a
 * breaking change, tests written as SQL, an SLO with an error budget,
 * crypto-shredding for deletion, a real incident, and anomaly detection.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-quality
services:
  db:
    image: postgres:18.7
    environment:
      POSTGRES_USER: lab
      POSTGRES_PASSWORD: lab
      POSTGRES_DB: lab
    volumes:
      - ./seed.sql:/docker-entrypoint-initdb.d/01-seed.sql:ro
      - pgdata:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U lab -d lab"]
      interval: 2s
      timeout: 3s
      retries: 60
  py:
    image: python:3.13-slim
    working_dir: /lab
    volumes:
      - ./:/lab:ro
    profiles: ["tools"]
volumes:
  pgdata:`;

const Q = `#!/usr/bin/env sh
# Runs psql inside the lab's Postgres container.
exec docker compose exec -T db psql -U lab -d lab -X -P pager=off "$@"`;

const SEED = `SELECT setseed(0.3);
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Orders: 60 days. Day 20 has a marketing spike, day 45 a silent drop.
CREATE TABLE orders (order_id bigserial PRIMARY KEY, customer_id int, order_date date, amount numeric(8,2), status text);
INSERT INTO orders (customer_id, order_date, amount, status)
SELECT 1 + floor(random() * 500)::int, d, round((10 + random() * 90)::numeric, 2),
       (ARRAY['placed','shipped','delivered'])[1 + floor(random() * 3)::int]
FROM generate_series(DATE '2026-01-01', DATE '2026-03-01', INTERVAL '1 day') AS d,
LATERAL generate_series(1, CASE
  WHEN d = DATE '2026-01-20' THEN 1000
  WHEN d = DATE '2026-02-14' THEN 60
  ELSE 180 + (extract(doy FROM d)::int * 7) % 40 END) AS n;

-- Bad rows that the tests should catch.
INSERT INTO orders (customer_id, order_date, amount, status) VALUES
  (NULL, '2026-02-01', 25.00, 'placed'),
  (12, '2026-02-01', -5.00, 'refunded?');

CREATE TABLE customers (customer_id int PRIMARY KEY, country text);
INSERT INTO customers SELECT g, (ARRAY['IN','US','GB'])[1 + g % 3] FROM generate_series(1, 480) g;

-- When the nightly load finished, for 30 days. The SLO: done by 06:00.
CREATE TABLE load_log (run_date date PRIMARY KEY, finished_at timestamptz);
INSERT INTO load_log
SELECT d, d + INTERVAL '5 hours' + (CASE WHEN extract(day FROM d) IN (7, 21) THEN 110 ELSE 20 + (extract(day FROM d)::int * 3) % 30 END) * INTERVAL '1 minute'
FROM generate_series(DATE '2026-02-01', DATE '2026-03-02', INTERVAL '1 day') AS d;`;

const CONTRACT = `{
  "dataset": "rides.completed",
  "version": 1,
  "owner": "rides-platform",
  "fields": {
    "ride_id": {"type": "str", "required": true},
    "city": {"type": "str", "required": true},
    "fare": {"type": "float", "required": true},
    "promo_code": {"type": "str", "required": false}
  }
}`;

const CHECK_CONTRACT = `"""A consumer-side contract check, the kind that runs in the producer's CI.

python check_contract.py sample_v1.jsonl
"""

import json
import sys

TYPES = {"str": str, "float": (int, float), "int": int}
contract = json.load(open("contract.json"))
problems = []
for n, line in enumerate(open(sys.argv[1]), start=1):
    event = json.loads(line)
    for name, spec in contract["fields"].items():
        if name not in event or event[name] is None:
            if spec["required"]:
                problems.append(f"line {n}: required field '{name}' is missing")
        elif not isinstance(event[name], TYPES[spec["type"]]):
            problems.append(f"line {n}: '{name}' should be {spec['type']}, got {type(event[name]).__name__}")
    extra = set(event) - set(contract["fields"])
    if extra:
        print(f"line {n}: new fields {sorted(extra)} (allowed: additive change)")
if problems:
    print("CONTRACT BROKEN:")
    print("\\n".join(problems))
    sys.exit(1)
print(f"contract {contract['dataset']} v{contract['version']}: OK")`;

const SAMPLE_V1 = `{"ride_id": "r1", "city": "SF", "fare": 14.5}
{"ride_id": "r2", "city": "NYC", "fare": 22.0, "promo_code": "SPRING"}`;

const SAMPLE_V2_ADD = `{"ride_id": "r3", "city": "LON", "fare": 9.0, "tip": 1.5}`;

const SAMPLE_V2_RENAME = `{"ride_id": "r4", "city": "BLR", "fare_amount": 11.0}
{"ride_id": "r5", "city": "SF", "fare": "12.00"}`;

const TESTS = `-- Each test returns the rows that break it. No rows: the test passes.
\\echo '-- not_null: orders.customer_id'
SELECT order_id FROM orders WHERE customer_id IS NULL;
\\echo '-- accepted_values: orders.status'
SELECT DISTINCT status FROM orders WHERE status NOT IN ('placed', 'shipped', 'delivered');
\\echo '-- expression: amount >= 0'
SELECT order_id, amount FROM orders WHERE amount < 0;
\\echo '-- relationships: orders.customer_id -> customers'
SELECT count(*) AS orphan_orders FROM orders o
WHERE o.customer_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM customers c WHERE c.customer_id = o.customer_id);
\\echo '-- unique: orders.order_id'
SELECT order_id, count(*) FROM orders GROUP BY order_id HAVING count(*) > 1;`;

export const LAB: DockerLab = {
  track: 'quality',
  title: 'Contracts, tests, an SLO and a real data incident',
  scenario:
    'You run the orders platform. A producer wants to rename a field, the nightly load is sometimes late, a customer asks to be forgotten, and on Monday finance reports revenue that is twice too high. You put a contract in front of the producer, test the data in SQL, measure the SLO, shred a customer, run the incident, and build an anomaly detector that would have caught it.',
  minutes: 65,
  images: [
    { ref: 'postgres:18.7', why: 'The warehouse, with pgcrypto for crypto-shredding.' },
    { ref: 'python:3.13-slim', why: 'Runs the contract check, with no extra packages.' },
  ],
  memoryGb: 1,
  ports: [],
  files: [
    {
      name: 'compose.yaml',
      about: 'Postgres with the seed data, and a Python container for the contract check.',
      content: COMPOSE,
    },
    { name: 'q', about: 'Runs «psql» inside the Postgres container.', content: Q },
    {
      name: 'seed.sql',
      about: 'Orders with a spike, a drop and bad rows; customers; a load log.',
      content: SEED,
    },
    {
      name: 'contract.json',
      about: 'The data contract of «rides.completed», version 1.',
      content: CONTRACT,
    },
    {
      name: 'check_contract.py',
      about: 'Checks a sample of events against the contract.',
      content: CHECK_CONTRACT,
    },
    {
      name: 'sample_v1.jsonl',
      about: 'Events as the contract describes them.',
      content: SAMPLE_V1,
    },
    {
      name: 'sample_v2_add.jsonl',
      about: 'An additive change: a new optional field.',
      content: SAMPLE_V2_ADD,
    },
    {
      name: 'sample_v2_rename.jsonl',
      about: 'A breaking change: a renamed field and a changed type.',
      content: SAMPLE_V2_RENAME,
    },
    {
      name: 'tests.sql',
      about: 'Five data tests written as queries that return failing rows.',
      content: TESTS,
    },
  ],
  steps: [
    {
      title: 'Start the warehouse',
      body: 'Postgres loads 60 days of orders, customers and a log of nightly load times on its first start.',
      lessons: [],
      shell: `chmod +x q
docker compose up -d --wait db
./q -c "SELECT count(*) AS orders, min(order_date), max(order_date) FROM orders"`,
      check: '«12617» orders from «2026-01-01» to «2026-03-01».',
    },
    {
      title: 'A contract stops a breaking change',
      kind: 'break',
      body: 'A data contract names the fields, their types and whether each is required, and the producer’s CI runs a check against it. Adding an optional field is backward compatible. Renaming a field or changing a type is not, so the check fails and the change goes through a new version instead.',
      lessons: ['data-contracts'],
      predict:
        'Which of the three samples should fail: v1, the added «tip», or the renamed «fare_amount»?',
      shell: `docker compose run --rm py python check_contract.py sample_v1.jsonl
docker compose run --rm py python check_contract.py sample_v2_add.jsonl
docker compose run --rm py python check_contract.py sample_v2_rename.jsonl; echo "exit code $?"`,
      check:
        "v1 prints «contract rides.completed v1: OK». The additive sample prints «new fields ['tip'] (allowed: additive change)» and OK. The rename first notes «fare_amount» as a new field, then prints «CONTRACT BROKEN:» with «required field 'fare' is missing» on line 1 and «'fare' should be float, got str» on line 2, and «exit code 1»: CI blocks the merge.",
    },
    {
      title: 'Data tests as SQL',
      body: 'A data test is a query that returns the rows that break a rule. Zero rows means it passes. These five are the tests dbt generates for you: not null, accepted values, an expression, relationships and unique.',
      lessons: ['testing-pipelines'],
      shell: `./q -f /dev/stdin < tests.sql`,
      check:
        'Three tests fail: one order with a NULL «customer_id», the status «refunded?», and the amount -5.00. The relationships test finds 501 orphan orders: the customers table stops at 480 while orders use ids up to 500. «unique» passes. Each failure is a decision: fix the source, quarantine the rows, or change the rule.',
    },
    {
      title: 'An SLO and its error budget',
      body: 'An SLO is a promise with a number: «the nightly load is done by 06:00 on 95% of days». Over 30 days that allows 1.5 late days, the error budget. Measuring it turns «the data is often late» into a fact you can act on.',
      lessons: ['observability-and-slos'],
      shell: `./q <<'SQL'
SELECT count(*) AS days,
       count(*) FILTER (WHERE finished_at::time > TIME '06:00') AS late_days,
       round(100.0 * count(*) FILTER (WHERE finished_at::time <= TIME '06:00') / count(*), 1) AS on_time_pct,
       round(0.05 * count(*), 1) AS budget_days
FROM load_log;
SELECT run_date, finished_at::time AS finished FROM load_log WHERE finished_at::time > TIME '06:00';
SQL`,
      check:
        '30 days, 2 late days (7 and 21 February, both finishing at 06:50), 93.3% on time against a budget of 1.5 days. The budget is spent: freeze risky changes to the load and fix the cause of the slow nights first.',
    },
    {
      title: 'Forget a customer with crypto-shredding',
      body: 'Personal data gets copied into backups, snapshots and logs you cannot rewrite. Crypto-shredding encrypts each person’s data with their own key and stores the key in one place. Deleting the key makes every copy unreadable at once.',
      lessons: ['privacy-and-deletion'],
      shell: `./q <<'SQL'
CREATE TABLE customer_keys (customer_id int PRIMARY KEY, key text NOT NULL);
CREATE TABLE customer_pii (customer_id int PRIMARY KEY, email_enc bytea);
INSERT INTO customer_keys VALUES (7, encode(gen_random_bytes(32), 'hex')), (8, encode(gen_random_bytes(32), 'hex'));
INSERT INTO customer_pii
SELECT k.customer_id, pgp_sym_encrypt('user' || k.customer_id || '@example.com', k.key) FROM customer_keys k;

SELECT p.customer_id, pgp_sym_decrypt(p.email_enc, k.key) AS email
FROM customer_pii p LEFT JOIN customer_keys k USING (customer_id) ORDER BY 1;

DELETE FROM customer_keys WHERE customer_id = 7;   -- the erasure request

SELECT p.customer_id, CASE WHEN k.key IS NULL THEN '(shredded)' ELSE pgp_sym_decrypt(p.email_enc, k.key) END AS email
FROM customer_pii p LEFT JOIN customer_keys k USING (customer_id) ORDER BY 1;
SQL`,
      check:
        'First both emails decrypt. After the key of customer 7 is deleted, customer 7 shows «(shredded)» while the encrypted bytes are still in the table and in any backup, now useless. Customer 8 is untouched.',
    },
    {
      title: 'Break it: the double load',
      kind: 'break',
      body: 'Monday morning: a retried job appended the 25 February orders a second time. No test failed, because each row on its own is valid. Reconciliation against the source catches it: compare counts and sums per day with what the source system says it sent.',
      lessons: ['data-incidents', 'testing-pipelines'],
      shell: `./q <<'SQL'
CREATE TABLE source_daily AS SELECT order_date, count(*) AS n, sum(amount) AS amount FROM orders GROUP BY 1;
INSERT INTO orders (customer_id, order_date, amount, status)
SELECT customer_id, order_date, amount, status FROM orders WHERE order_date = '2026-02-25';
SELECT o.order_date, count(*) AS warehouse_rows, s.n AS source_rows
FROM orders o JOIN source_daily s USING (order_date)
GROUP BY o.order_date, s.n HAVING count(*) <> s.n;
SQL`,
      check:
        '«INSERT 0 212», then one day fails reconciliation: «2026-02-25» with 424 warehouse rows against 212 source rows. Unique tests on «order_id» could not see it, because the copies got new ids. Reconciliation is the test for duplicates by value.',
    },
    {
      title: 'Run the incident: contain, fix, prove',
      body: 'Contain first (stop the bad numbers from spreading), then fix, then prove the fix. Quarantine the extra copies instead of deleting them, so the decision can be reviewed. Keep the timeline as you go; the postmortem writes itself from it.',
      lessons: ['data-incidents'],
      shell: `./q <<'SQL'
CREATE TABLE quarantine_orders AS
SELECT * FROM (
  SELECT o.*, row_number() OVER (PARTITION BY customer_id, order_date, amount, status ORDER BY order_id) AS copy_n
  FROM orders o WHERE order_date = '2026-02-25'
) AS x WHERE copy_n > 1;
DELETE FROM orders WHERE order_id IN (SELECT order_id FROM quarantine_orders);
SELECT (SELECT count(*) FROM quarantine_orders) AS quarantined,
       (SELECT count(*) FROM orders WHERE order_date = '2026-02-25') AS rows_now,
       (SELECT n FROM source_daily WHERE order_date = '2026-02-25') AS source_rows;
SQL`,
      check:
        '«quarantined» 212, and «rows_now» 212 equals «source_rows» 212 again. The real fix is upstream: make the load idempotent (overwrite the day’s partition, or merge on a business key) so a retry cannot append twice.',
    },
    {
      title: 'Anomaly detection: z-score, and where it fails',
      kind: 'break',
      body: 'A z-score flags a day that is far from the mean, in standard deviations. But one huge spike inflates the standard deviation and hides a later drop. The median and the median absolute deviation (MAD) barely move with outliers, so a robust score catches both.',
      lessons: ['anomaly-detection'],
      predict:
        'On 14 February orders fell to a third. Will a z-score with a threshold of 3 flag it?',
      shell: `./q <<'SQL'
WITH daily AS (
  SELECT order_date, count(*) AS n FROM orders WHERE order_date < '2026-03-01' GROUP BY 1
), stats AS (
  SELECT avg(n) AS mean, stddev(n) AS sd,
         percentile_cont(0.5) WITHIN GROUP (ORDER BY n) AS median FROM daily
), mad AS (
  SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY abs(d.n - s.median)) AS mad FROM daily d, stats s
)
SELECT d.order_date, d.n,
       round((d.n - s.mean) / s.sd, 1) AS z,
       round((0.6745 * (d.n - s.median) / m.mad)::numeric, 1) AS robust_z
FROM daily d, stats s, mad m
WHERE abs((d.n - s.mean) / s.sd) > 3 OR abs(0.6745 * (d.n - s.median) / m.mad) > 3.5
ORDER BY d.order_date;
SQL`,
      check:
        'Two rows. The 20 January spike (1000 orders) has z 7.4 and robust z 54.1. The 14 February drop (60 orders) has z of only -1.4, so the plain z-score misses it, while its robust z is -9.3. Use robust statistics, or compare each day with the same weekday of recent weeks.',
    },
  ],
  cleanup: [
    {
      title: 'Remove the containers, the network and the volume',
      body: 'Everything the lab wrote, quarantine included, lives in the database volume.',
      lessons: [],
      shell: `cd ~/de-labs/quality
docker compose --profile tools down -v`,
      check: '«Container delab-quality-db-1 Removed», the volume and the network removed.',
    },
  ],
  verify: verifyNothingLeft('quality'),
};
