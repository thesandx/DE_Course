/**
 * The staff track's Docker lab: lead a zero-downtime schema migration under
 * live writes (expand, backfill, verify, contract), measure the cost of the
 * naive way, and review a flawed design document.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-staff
services:
  db:
    image: postgres:18.7
    environment:
      POSTGRES_USER: lab
      POSTGRES_PASSWORD: lab
      POSTGRES_DB: lab
    volumes:
      - ./schema.sql:/docker-entrypoint-initdb.d/01-schema.sql:ro
      - pgdata:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U lab -d lab"]
      interval: 2s
      timeout: 3s
      retries: 60
  # Live traffic: the old app inserts a trip every 0.1 s, in the old schema.
  writer:
    image: postgres:18.7
    depends_on:
      db:
        condition: service_healthy
    environment:
      PGHOST: db
      PGUSER: lab
      PGPASSWORD: lab
      PGDATABASE: lab
    entrypoint: ["bash", "-c", "while true; do psql -qX -c \\"INSERT INTO trips (city, fare) VALUES ('SF', 12.34)\\" || echo WRITE FAILED; sleep 0.1; done"]
  # The new app, after the cutover: it writes only the new columns.
  writer-v2:
    image: postgres:18.7
    environment:
      PGHOST: db
      PGUSER: lab
      PGPASSWORD: lab
      PGDATABASE: lab
    entrypoint: ["bash", "-c", "while true; do psql -qX -c \\"INSERT INTO trips (city_id, fare_cents) VALUES (2, 999)\\" || echo WRITE FAILED; sleep 0.1; done"]
    profiles: ["v2"]
volumes:
  pgdata:`;

const Q = `#!/usr/bin/env sh
# Runs psql inside the lab's Postgres container.
exec docker compose exec -T db psql -U lab -d lab -X -P pager=off "$@"`;

const SCHEMA = `-- The old schema: money as a float, the city as free text.
CREATE TABLE trips (
  id bigserial PRIMARY KEY,
  city text NOT NULL,
  fare double precision NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO trips (city, fare, created_at)
SELECT (ARRAY['SF','NYC','LON','BLR'])[1 + g % 4], round((5 + (g % 4000) / 100.0)::numeric, 2),
       now() - (g || ' seconds')::interval
FROM generate_series(1, 200000) AS g;`;

const EXPAND = `-- Expand: add the new shape next to the old one. Nothing reads it yet.
CREATE TABLE cities (city_id smallint PRIMARY KEY, name text UNIQUE NOT NULL);
INSERT INTO cities VALUES (1, 'SF'), (2, 'NYC'), (3, 'LON'), (4, 'BLR');

SET lock_timeout = '2s';   -- never queue behind a long transaction
ALTER TABLE trips ADD COLUMN fare_cents bigint, ADD COLUMN city_id smallint REFERENCES cities;

-- Dual write: every new or changed row fills the new columns too.
CREATE FUNCTION trips_dual_write() RETURNS trigger LANGUAGE plpgsql AS $fn$
BEGIN
  IF NEW.fare IS NOT NULL THEN NEW.fare_cents := round(NEW.fare * 100); END IF;
  IF NEW.city IS NOT NULL THEN NEW.city_id := (SELECT city_id FROM cities WHERE name = NEW.city); END IF;
  RETURN NEW;
END $fn$;
CREATE TRIGGER trips_dual_write BEFORE INSERT OR UPDATE OF fare, city ON trips
FOR EACH ROW EXECUTE FUNCTION trips_dual_write();

-- Backfill in small keyset batches, committing each one, with a pause.
CREATE PROCEDURE backfill(batch int, pause numeric) LANGUAGE plpgsql AS $pr$
DECLARE lo bigint; hi bigint; n bigint; total bigint := 0; started timestamptz := clock_timestamp(); secs numeric;
BEGIN
  SELECT min(id), max(id) INTO lo, hi FROM trips;
  WHILE lo <= hi LOOP
    UPDATE trips t SET fare_cents = round(t.fare * 100), city_id = c.city_id
    FROM cities c
    WHERE t.id >= lo AND t.id < lo + batch AND t.fare_cents IS NULL AND c.name = t.city;
    GET DIAGNOSTICS n = ROW_COUNT;
    total := total + n;
    COMMIT;
    lo := lo + batch;
    PERFORM pg_sleep(pause);
  END LOOP;
  secs := extract(epoch FROM clock_timestamp() - started);
  RAISE NOTICE 'backfilled % rows in % s: % rows/s', total, round(secs, 1), round(total / secs);
  RAISE NOTICE 'at this pace, 2 billion rows would take % hours', round(2e9 / (total / secs) / 3600);
END $pr$;`;

const DESIGN_DOC = `# Design: move trips to fare_cents and city_id

Author: a senior engineer on the rides team. Status: ready for approval.

## Goal
Make the trips table better and faster.

## Plan
1. Saturday 22:00: stop the API.
2. Run: UPDATE trips SET fare_cents = fare * 100, city_id = (lookup) -- one statement, 2 billion rows.
3. Drop the fare and city columns.
4. Deploy the new API. Start it again.

## Cost
No extra cost.

## Risks
None expected. We tested it on staging with 10,000 rows.`;

export const LAB: DockerLab = {
  track: 'staff',
  title: 'Lead a zero-downtime migration under live traffic',
  scenario:
    'Money is stored as a float and cities as free text in a table that takes writes all day. You are asked to «clean it up». You turn the ask into a plan, run expand and contract with live writes flowing, prove the naive way would have blocked every reader, verify the data with numbers, size the real job, and review a teammate’s design document that would have caused an outage.',
  minutes: 60,
  images: [
    { ref: 'postgres:18.7', why: 'The database, and the two writer apps, which use its «psql».' },
  ],
  memoryGb: 1,
  ports: [],
  files: [
    {
      name: 'compose.yaml',
      about: 'Postgres, the old writer app (always on) and the new one (profile «v2»).',
      content: COMPOSE,
    },
    { name: 'q', about: 'Runs «psql» inside the Postgres container.', content: Q },
    { name: 'schema.sql', about: 'The old table, with 200,000 trips.', content: SCHEMA },
    {
      name: 'expand.sql',
      about: 'The new columns, the dual-write trigger, and a batched backfill procedure.',
      content: EXPAND,
    },
    {
      name: 'design-doc.md',
      about: 'A teammate’s design document to review.',
      content: DESIGN_DOC,
    },
  ],
  steps: [
    {
      title: 'Start the database and the live writer',
      body: 'The writer inserts a trip every 0.1 seconds, in the old schema, and prints «WRITE FAILED» if an insert fails. It stands for the production app: whatever you do next, it must keep working.',
      lessons: ['what-staff-means'],
      shell: `chmod +x q
docker compose up -d --wait db
docker compose up -d writer
sleep 5
./q -c "SELECT count(*) AS trips, count(*) FILTER (WHERE created_at > now() - interval '5 seconds') AS last_5s FROM trips"`,
      check:
        'About 200,040 trips, and «last_5s» around 40: the writer is live, at about 8 to 10 writes a second.',
    },
    {
      title: 'Frame the ask before you touch anything',
      body: '«Clean up the trips table» is not a plan. A staff engineer turns it into a goal with a measure, the constraints, the options, and what «done» means, and agrees them with the owners first. Write your answers before you read the check.',
      lessons: ['framing-ambiguity', 'technical-strategy'],
      predict:
        'Write one line each: the goal, the measure of success, the hard constraint, the people you must talk to, and the rollback.',
      shell: `./q -c "SELECT sum(fare) AS float_sum, sum(fare::numeric) AS exact_sum, count(DISTINCT city) AS distinct_cities FROM trips"`,
      check:
        'A strong framing: goal, exact money and a city key for joins; measure, zero mismatches between old and new values; constraint, no write or read may fail or wait; people, every reader of «trips» (finance, the pricing team); rollback, the old columns stay until the end. The query shows why the change matters: the float sum is «4999481.259999987» while the exact sum of the same fares is «4999481.26» (your totals differ a little, because the writer keeps adding trips). Finance will notice that drift.',
    },
    {
      title: 'Expand: new columns and dual writes',
      body: 'Adding nullable columns is a catalogue change: no table rewrite, so it takes a lock for milliseconds. «lock_timeout» makes the DDL give up after 2 seconds rather than queue behind a long transaction and block everyone behind it. The trigger fills the new columns on every new write.',
      lessons: ['technical-strategy', 'cost-and-risk'],
      shell: `./q < expand.sql
sleep 2
./q -c "SELECT id, city, fare, city_id, fare_cents FROM trips ORDER BY id DESC LIMIT 3"
docker compose logs writer --since 30s | grep -c "WRITE FAILED"`,
      check:
        'The newest rows, written by the old app, already have «city_id» 1 and «fare_cents» 1234. The last line prints 0: no write failed during the change.',
    },
    {
      title: 'Backfill in batches while the writer runs',
      body: 'The old rows still have NULLs. One giant UPDATE would hold locks for a long time, bloat the table and flood the WAL and the replicas. Instead: batches of 5,000 rows by primary key ranges (keyset), a commit after each, and a short pause so replicas and other queries keep up.',
      lessons: ['cost-and-risk', 'technical-strategy'],
      shell: `./q -c "CALL backfill(5000, 0.02)"
docker compose logs writer --since 60s | grep -c "WRITE FAILED"`,
      check:
        'Two notices: «backfilled 200000 rows in … s: … rows/s» and «at this pace, 2 billion rows would take … hours». In our run: 200041 rows in 2.7 s, 73363 rows a second, which gives 8 hours for 2 billion. Then 0: the writer never failed.',
    },
    {
      title: 'Break it: the naive ALTER blocks readers too',
      kind: 'break',
      body: 'Adding a column with a volatile default (here a random surge factor per row) rewrites the whole table under an ACCESS EXCLUSIVE lock, which blocks writes and plain SELECTs alike. Changing a column’s type does the same. On 2 billion rows that is hours of downtime. Here a transaction holds that lock for 4 seconds while you try to read.',
      lessons: ['cost-and-risk', 'reviewing-design-docs'],
      predict:
        'While the ALTER holds its lock, will a simple «SELECT count(*)» on the table answer?',
      shell: `./q -c "BEGIN; ALTER TABLE trips ADD COLUMN surge numeric NOT NULL DEFAULT round((1 + random())::numeric, 2); SELECT pg_sleep(4); ROLLBACK;" &
sleep 1
timeout 2 ./q -c "SELECT count(*) FROM trips" || echo "READ BLOCKED for 2 s"
./q -c "SELECT count(*) AS sessions_waiting_on_a_lock FROM pg_stat_activity WHERE wait_event_type = 'Lock'"
wait`,
      check:
        '«READ BLOCKED for 2 s», and 2 or more sessions waiting on a lock: your read and the writer’s insert. After the rollback everything flows again. This is why the expand and contract pattern exists.',
    },
    {
      title: 'Verify with numbers, not with hope',
      body: 'Prove the new columns equal the old ones on every row, then make the rule permanent. «NOT VALID» adds the check without scanning, and «VALIDATE» scans with a lock that still allows reads and writes.',
      lessons: ['what-staff-means', 'cost-and-risk'],
      shell: `./q <<'SQL'
SELECT count(*) AS rows,
       count(*) FILTER (WHERE fare_cents IS NULL OR city_id IS NULL) AS missing,
       count(*) FILTER (WHERE fare_cents <> round(fare * 100)) AS mismatched
FROM trips;
SET lock_timeout = '2s';
ALTER TABLE trips ADD CONSTRAINT fare_cents_present CHECK (fare_cents IS NOT NULL AND city_id IS NOT NULL) NOT VALID;
ALTER TABLE trips VALIDATE CONSTRAINT fare_cents_present;
SQL`,
      check:
        '«missing» 0 and «mismatched» 0, then «ALTER TABLE» twice. From now on no row can lack the new columns.',
    },
    {
      title: 'Contract: cut over the writer, then drop the old shape',
      body: 'Readers move first (here a view stands for them), then the writer. Only when nothing uses the old columns do you drop them, which is again a catalogue change. Keep the old app’s code path for one release as the rollback.',
      lessons: ['influence-and-alignment', 'technical-strategy'],
      shell: `./q -c "CREATE VIEW trips_v2 AS SELECT id, city_id, fare_cents, created_at FROM trips"
docker compose stop writer
./q <<'SQL'
SET lock_timeout = '2s';
DROP TRIGGER trips_dual_write ON trips;
ALTER TABLE trips ALTER COLUMN city DROP NOT NULL, ALTER COLUMN fare DROP NOT NULL;
SQL
docker compose --profile v2 up -d writer-v2
sleep 3
./q -c "SELECT id, city, fare, city_id, fare_cents FROM trips ORDER BY id DESC LIMIT 2"`,
      check:
        'The newest rows come from the new app: «city» and «fare» empty, «city_id» 2 and «fare_cents» 999. The last step, dropping «city» and «fare», waits until every reader has moved to the new columns.',
    },
    {
      title: 'Review the design document',
      body: 'A teammate asks you to approve their plan for the same change on 2 billion rows. Read it as the reviewer who will be paged if it goes wrong. Find at least five problems, and for each one say what you would ask for instead.',
      lessons: ['reviewing-design-docs', 'influence-and-alignment'],
      shell: `cat design-doc.md`,
      check:
        'Six problems: (1) the goal has no measure («better and faster»); (2) it plans downtime that the business never agreed to; (3) one UPDATE of 2 billion rows holds locks for hours and floods the WAL and replicas, as your backfill showed; (4) dropping the columns before readers move breaks finance and pricing; (5) «no extra cost» ignores the double storage during the change; (6) no rollback, and a staging test at 10,000 rows proves nothing at this scale. Write it as questions, not orders: you want the author to own the fix.',
    },
  ],
  cleanup: [
    {
      title: 'Stop both writers and remove everything',
      body: '«--profile v2» makes Compose include the new writer, so «down» removes it too.',
      lessons: [],
      shell: `cd ~/de-labs/staff
docker compose --profile v2 down -v`,
      check: 'Three containers, the volume and the network are removed.',
    },
  ],
  verify: verifyNothingLeft('staff'),
};
