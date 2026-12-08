/**
 * The data modeling track's Docker lab: a ride-hailing star schema with an
 * SCD Type 2 dimension, late-arriving data, a wide table and a Data Vault,
 * built in SQL on Postgres from a small source you can check by eye.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-modeling
services:
  db:
    image: postgres:18.7
    environment:
      POSTGRES_USER: lab
      POSTGRES_PASSWORD: lab
      POSTGRES_DB: lab
    volumes:
      - ./source.sql:/docker-entrypoint-initdb.d/01-source.sql:ro
      - pgdata:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U lab -d lab"]
      interval: 2s
      timeout: 3s
      retries: 60
volumes:
  pgdata:`;

const Q = `#!/usr/bin/env sh
# Runs psql inside the lab's Postgres container.
exec docker compose exec -T db psql -U lab -d lab -X -P pager=off "$@"`;

const SOURCE = `-- The source system: a change log of riders and a table of trips.
-- Small on purpose, so you can check every number by hand.
CREATE SCHEMA src;

CREATE TABLE src.rider_changes (rider_id int, name text, tier text, home_city text, changed_at date);
INSERT INTO src.rider_changes VALUES
  (1, 'Asha', 'basic', 'SF',  '2026-01-01'),
  (1, 'Asha', 'gold',  'SF',  '2026-02-01'),
  (2, 'Ben',  'basic', 'NYC', '2026-01-05'),
  (2, 'Ben',  'basic', 'LON', '2026-03-01'),
  (3, 'Chen', 'gold',  'SF',  '2026-01-10');

CREATE TABLE src.trips (trip_id text, rider_id int, city text, completed_at timestamptz, fare numeric(8,2), status text);
INSERT INTO src.trips VALUES
  ('t1', 1,  'SF',  '2026-01-15 09:00+00', 20.00, 'completed'),
  ('t2', 1,  'SF',  '2026-02-10 18:30+00', 30.00, 'completed'),
  ('t3', 2,  'NYC', '2026-02-20 08:15+00', 15.00, 'completed'),
  ('t4', 2,  'LON', '2026-03-05 21:00+00', 25.00, 'completed'),
  ('t5', 3,  'SF',  '2026-02-01 07:45+00', 40.00, 'completed'),
  ('t6', 3,  'SF',  '2026-02-02 12:00+00', 10.00, 'cancelled'),
  ('t7', 99, 'BLR', '2026-03-06 10:00+00', 12.00, 'completed');

CREATE SCHEMA dw;
CREATE SCHEMA vault;`;

export const LAB: DockerLab = {
  track: 'modeling',
  title: 'A ride-hailing warehouse, from grain to Data Vault',
  scenario:
    'Finance asks for revenue by rider tier, as the tier was at the time of each trip. The source is a change log of riders and a trips table, and one rider is not in the change log yet. You declare the grain, build an SCD Type 2 dimension and the fact, fall into the fan-out trap, handle the late rider, and then model the same source as a Data Vault.',
  minutes: 70,
  images: [{ ref: 'postgres:18.7', why: 'The warehouse. Every model here is plain SQL.' }],
  memoryGb: 1,
  ports: [],
  files: [
    {
      name: 'compose.yaml',
      about: 'One Postgres 18 service that loads the source on first start.',
      content: COMPOSE,
    },
    { name: 'q', about: 'Runs «psql» inside the container.', content: Q },
    {
      name: 'source.sql',
      about: 'The source: five rider changes and seven trips, in schema «src».',
      content: SOURCE,
    },
  ],
  steps: [
    {
      title: 'Start Postgres and declare the grain',
      body: 'Before any table, say the grain in one sentence: **one row per completed trip**. The grain decides which facts belong (fare), which dimensions attach (rider, date, city), and what a cancelled trip is (not a row in this fact).',
      lessons: ['grain-facts-dimensions'],
      shell: `chmod +x q
docker compose up -d --wait
./q -c "SELECT * FROM src.rider_changes ORDER BY rider_id, changed_at"
./q -c "SELECT * FROM src.trips ORDER BY trip_id"`,
      check:
        'Five rider changes (Asha became «gold» on 1 February, Ben moved from NYC to LON on 1 March) and seven trips. «t6» is cancelled, and «t7» belongs to rider 99, who is not in the change log.',
    },
    {
      title: 'Build an SCD Type 2 rider dimension',
      body: 'Type 2 keeps history: each change becomes a new row with its own surrogate key and a validity range. «LEAD» finds when the next version starts, which is when this one ends. The current row gets an open end far in the future, so a range check never needs a NULL case.',
      lessons: ['slowly-changing-dimensions'],
      shell: `./q <<'SQL'
CREATE TABLE dw.dim_rider AS
SELECT row_number() OVER (ORDER BY rider_id, changed_at) AS rider_sk,
       rider_id, name, tier, home_city,
       changed_at AS valid_from,
       coalesce(lead(changed_at) OVER (PARTITION BY rider_id ORDER BY changed_at), DATE '9999-12-31') AS valid_to
FROM src.rider_changes;
ALTER TABLE dw.dim_rider ADD PRIMARY KEY (rider_sk);
ALTER TABLE dw.dim_rider ADD COLUMN is_current boolean GENERATED ALWAYS AS (valid_to = DATE '9999-12-31') STORED;
SELECT * FROM dw.dim_rider ORDER BY rider_sk;
SQL`,
      check:
        'Five rows. Asha has «rider_sk» 1 (basic, valid 2026-01-01 to 2026-02-01) and 2 (gold, current). Ben has 3 (NYC) and 4 (LON, current). Chen has 5. Each validity range ends where the next one starts.',
    },
    {
      title: 'Build the fact with a point-in-time lookup',
      body: 'Each trip gets the version of the rider that was valid when the trip happened: «completed_at» inside «[valid_from, valid_to)». The fact stores the surrogate key, so a later tier change never rewrites history.',
      lessons: ['grain-facts-dimensions', 'slowly-changing-dimensions'],
      shell: `./q <<'SQL'
CREATE TABLE dw.fact_trip AS
SELECT t.trip_id, d.rider_sk, t.city, t.completed_at, t.fare
FROM src.trips t
JOIN dw.dim_rider d
  ON d.rider_id = t.rider_id
 AND t.completed_at >= d.valid_from AND t.completed_at < d.valid_to
WHERE t.status = 'completed';

SELECT d.tier, sum(f.fare) AS revenue_at_trip_time
FROM dw.fact_trip f JOIN dw.dim_rider d USING (rider_sk)
GROUP BY d.tier ORDER BY d.tier;

SELECT cur.tier, sum(f.fare) AS revenue_by_current_tier
FROM dw.fact_trip f
JOIN dw.dim_rider d USING (rider_sk)
JOIN dw.dim_rider cur ON cur.rider_id = d.rider_id AND cur.is_current
GROUP BY cur.tier ORDER BY cur.tier;
SQL`,
      check:
        'At trip time: «basic» 60.00 and «gold» 70.00. By current tier: «basic» 40.00 and «gold» 90.00. The same fact answers both questions, and Type 2 is what makes the first one possible. Notice the total is 130.00: one completed trip is missing. The next steps find it.',
    },
    {
      title: 'Break it: join on the natural key only',
      kind: 'break',
      body: 'A common bug joins the fact source to a Type 2 dimension on «rider_id» alone. Every rider with two versions now matches twice, and the revenue silently multiplies. Reconcile a total with the source before you trust a model.',
      lessons: ['slowly-changing-dimensions', 'grain-facts-dimensions'],
      predict:
        'Asha and Ben each have two versions. What total does the broken join report instead of 130?',
      shell: `./q <<'SQL'
SELECT sum(t.fare) AS broken_total
FROM src.trips t JOIN dw.dim_rider d ON d.rider_id = t.rider_id
WHERE t.status = 'completed';
SELECT sum(fare) AS source_total FROM src.trips WHERE status = 'completed';
SQL`,
      check:
        '«broken_total» is 220.00: Asha’s and Ben’s trips are counted twice. «source_total» is 142.00, and it includes the trip of rider 99. Neither matches the fact’s 130.00. A row-count and sum check against the source catches both bugs.',
    },
    {
      title: 'Break it, then fix it: the late-arriving rider',
      kind: 'break',
      body: 'Trip «t7» arrived before its rider. The inner join dropped it, so 12.00 of revenue vanished with no error. The fix: an «unknown» member with key -1, so the fact keeps every row, and a later step that repoints the row when the rider finally arrives.',
      lessons: ['late-arriving-dimensions'],
      shell: `./q <<'SQL'
INSERT INTO dw.dim_rider (rider_sk, rider_id, name, tier, home_city, valid_from, valid_to)
VALUES (-1, -1, 'Unknown', 'unknown', 'unknown', DATE '1900-01-01', DATE '9999-12-31');

INSERT INTO dw.fact_trip
SELECT t.trip_id, -1, t.city, t.completed_at, t.fare
FROM src.trips t
WHERE t.status = 'completed' AND t.trip_id NOT IN (SELECT trip_id FROM dw.fact_trip);
SELECT sum(fare) AS fact_total, count(*) FILTER (WHERE rider_sk = -1) AS unknown_rows FROM dw.fact_trip;

-- Days later, the rider shows up in the source.
INSERT INTO src.rider_changes VALUES (99, 'Dev', 'basic', 'BLR', '2026-03-06');
INSERT INTO dw.dim_rider (rider_sk, rider_id, name, tier, home_city, valid_from, valid_to)
SELECT 6, 99, 'Dev', 'basic', 'BLR', DATE '2026-03-06', DATE '9999-12-31';
UPDATE dw.fact_trip f SET rider_sk = d.rider_sk
FROM src.trips t, dw.dim_rider d
WHERE f.rider_sk = -1 AND t.trip_id = f.trip_id AND d.rider_id = t.rider_id
  AND t.completed_at >= d.valid_from AND t.completed_at < d.valid_to;
SELECT d.name, d.tier, f.fare FROM dw.fact_trip f JOIN dw.dim_rider d USING (rider_sk) WHERE f.trip_id = 't7';
SQL`,
      check:
        'First «fact_total» is 142.00 with «unknown_rows» 1: nothing is lost, and the report shows the revenue under «Unknown». After the rider arrives, «t7» belongs to «Dev», «basic», 12.00. Say this pattern in a loop: inferred or unknown members, then repair.',
    },
    {
      title: 'Star schema or one big table',
      body: 'A wide table (OBT) copies the dimension columns into every fact row: no joins, fast scans in a column store, but a tier change means rewriting history or living with it. Nested data keeps a list inside a row, like the stops of a trip. Compare the two shapes on the same question.',
      lessons: ['layouts-star-to-obt'],
      shell: `./q <<'SQL'
CREATE TABLE dw.obt_trip AS
SELECT f.trip_id, f.completed_at, f.city, f.fare, d.name AS rider_name, d.tier AS rider_tier_at_trip,
       jsonb_build_array(jsonb_build_object('stop', 1, 'city', f.city)) AS stops
FROM dw.fact_trip f JOIN dw.dim_rider d USING (rider_sk);

SELECT rider_tier_at_trip, sum(fare) AS revenue FROM dw.obt_trip GROUP BY 1 ORDER BY 1;
SELECT trip_id, jsonb_array_length(stops) AS stop_count, stops->0->>'city' AS first_stop FROM dw.obt_trip ORDER BY trip_id LIMIT 3;
SQL`,
      check:
        'The wide table answers the tier question with no join: «basic» 72.00 (Dev’s trip now counts) and «gold» 70.00. The second query reads a nested list in place. In a design round, say when you would build each: a star for governed, shared marts, a wide table for one hot dashboard.',
    },
    {
      title: 'A Data Vault: hubs, links and satellites',
      body: 'A Data Vault splits the same source three ways: a hub holds each business key once, a link holds each relationship, and a satellite holds descriptive history. Keys are hashes of business keys, so loads can run in parallel. A hash of the attributes («hashdiff») detects change, so loading the same data twice adds nothing.',
      lessons: ['data-vault'],
      shell: `./q <<'SQL'
CREATE TABLE vault.hub_rider (rider_hk char(32) PRIMARY KEY, rider_id int, load_ts timestamptz DEFAULT now(), record_source text);
CREATE TABLE vault.sat_rider (rider_hk char(32), load_ts timestamptz DEFAULT now(), hashdiff char(32), name text, tier text, home_city text, PRIMARY KEY (rider_hk, hashdiff));
CREATE TABLE vault.link_trip_rider (link_hk char(32) PRIMARY KEY, trip_id text, rider_hk char(32), load_ts timestamptz DEFAULT now());

CREATE OR REPLACE PROCEDURE vault.load() LANGUAGE sql AS $proc$
  INSERT INTO vault.hub_rider (rider_hk, rider_id, record_source)
  SELECT DISTINCT md5(rider_id::text), rider_id, 'src.rider_changes' FROM src.rider_changes
  ON CONFLICT (rider_hk) DO NOTHING;
  INSERT INTO vault.sat_rider (rider_hk, hashdiff, name, tier, home_city)
  SELECT md5(rider_id::text), md5(concat_ws('|', name, tier, home_city)), name, tier, home_city FROM src.rider_changes
  ON CONFLICT (rider_hk, hashdiff) DO NOTHING;
  INSERT INTO vault.link_trip_rider (link_hk, trip_id, rider_hk)
  SELECT md5(trip_id || '|' || rider_id), trip_id, md5(rider_id::text) FROM src.trips
  ON CONFLICT (link_hk) DO NOTHING;
$proc$;

CALL vault.load();
SELECT (SELECT count(*) FROM vault.hub_rider) AS hubs, (SELECT count(*) FROM vault.sat_rider) AS sats, (SELECT count(*) FROM vault.link_trip_rider) AS links;
CALL vault.load();
SELECT (SELECT count(*) FROM vault.hub_rider) AS hubs, (SELECT count(*) FROM vault.sat_rider) AS sats, (SELECT count(*) FROM vault.link_trip_rider) AS links;
SQL`,
      check:
        'Both loads report 4 hubs, 6 satellites and 7 links. The second load adds nothing: the hash keys and the hashdiff make it idempotent. The vault keeps every change and every source row, and the star schema you built earlier is what you serve from it.',
    },
    {
      title: 'A date dimension and a role-playing view',
      body: 'A date dimension is generated, not loaded: one row per day with the attributes reports group by. The same table plays several roles, such as order date and ship date, through views or aliases. Its key is the date itself, or an integer like 20260315.',
      lessons: ['normalization-and-special-dimensions'],
      shell: `./q <<'SQL'
CREATE TABLE dw.dim_date AS
SELECT to_char(d, 'YYYYMMDD')::int AS date_key, d::date AS full_date,
       extract(isodow FROM d)::int AS iso_weekday, to_char(d, 'Dy') AS day_name,
       extract(isodow FROM d) IN (6, 7) AS is_weekend, date_trunc('month', d)::date AS month_start
FROM generate_series(DATE '2026-01-01', DATE '2026-12-31', INTERVAL '1 day') AS d;
CREATE VIEW dw.dim_trip_date AS SELECT date_key AS trip_date_key, full_date AS trip_date, is_weekend FROM dw.dim_date;

SELECT dd.is_weekend, count(*) AS trips, sum(f.fare) AS revenue
FROM dw.fact_trip f JOIN dw.dim_trip_date dd ON dd.trip_date = (f.completed_at AT TIME ZONE 'UTC')::date
GROUP BY dd.is_weekend ORDER BY dd.is_weekend;
SQL`,
      check:
        '365 days in «dim_date». Weekday trips are 5 with 102.00 of revenue, and the weekend has 1 trip with 40.00: «t5» on Sunday 1 February. Note the explicit «AT TIME ZONE»: a date key depends on the time zone you choose.',
    },
  ],
  cleanup: [
    {
      title: 'Remove the container, the network and the volume',
      body: 'Every model lives in the database volume, so «down -v» removes all of them.',
      lessons: [],
      shell: `cd ~/de-labs/modeling
docker compose down -v`,
      check:
        '«Container delab-modeling-db-1 Removed», «Volume delab-modeling_pgdata Removed», «Network delab-modeling_default Removed».',
    },
  ],
  verify: verifyNothingLeft('modeling'),
};
