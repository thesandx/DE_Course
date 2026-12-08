/**
 * The dbt track's Docker lab: dbt Core 1.12 on Postgres 18. Incremental models
 * and late rows, a replayed feed, an enforced contract, a unit test, snapshot
 * gaps, slim CI with state selection, source freshness and the docs site.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-dbt
services:
  warehouse:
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
  dbt:
    build: .
    image: delab-dbt-runner
    # Your WSL user, so the files dbt writes (target/, logs/) stay yours to delete.
    user: "\${LAB_UID:-1000}:\${LAB_GID:-1000}"
    working_dir: /project
    environment:
      HOME: /tmp
      DBT_PROFILES_DIR: /project
      DBT_SEND_ANONYMOUS_USAGE_STATS: "false"
    volumes:
      - ./project:/project
    depends_on:
      warehouse:
        condition: service_healthy
    profiles: ["tools"]
  docs:
    image: delab-dbt-runner
    working_dir: /project
    user: "\${LAB_UID:-1000}:\${LAB_GID:-1000}"
    command: dbt docs serve --host 0.0.0.0 --port 8080 --no-browser
    environment:
      HOME: /tmp
      DBT_PROFILES_DIR: /project
      DBT_SEND_ANONYMOUS_USAGE_STATS: "false"
    volumes:
      - ./project:/project
    ports:
      - "18081:8080"
    profiles: ["docs"]
volumes:
  pgdata:`;

const DOCKERFILE = `FROM python:3.13-slim
RUN pip install --no-cache-dir dbt-core==1.12.8 dbt-postgres==1.11.0
WORKDIR /project`;

const SEED = `SELECT setseed(0.42);
CREATE SCHEMA raw;

CREATE TABLE raw.drivers (driver_id int PRIMARY KEY, name text, city text, updated_at timestamptz);
INSERT INTO raw.drivers
SELECT g, 'driver_' || g, (ARRAY['BLR','SF','LDN','NYC'])[1 + g % 4], TIMESTAMPTZ '2026-02-01 00:00+00'
FROM generate_series(1, 40) g;

CREATE TABLE raw.trips (trip_id int, driver_id int, city text, fare numeric(8,2), status text, requested_at timestamptz, updated_at timestamptz);
INSERT INTO raw.trips
SELECT g, 1 + floor(random() * 40)::int, NULL, round((5 + random() * 45)::numeric, 2),
       CASE WHEN random() < 0.85 THEN 'COMPLETED' ELSE 'cancelled' END,
       TIMESTAMPTZ '2026-03-01 00:00+00' + random() * INTERVAL '7 days', NULL
FROM generate_series(1, 2000) g;
UPDATE raw.trips t SET city = d.city, updated_at = t.requested_at + INTERVAL '40 minutes'
FROM raw.drivers d WHERE d.driver_id = t.driver_id;`;

const LATE_ROWS = `-- Day 8 arrives: 100 new trips, one status change, and one trip from 5 March
-- that the partner sent three days late.
INSERT INTO raw.trips
SELECT 2000 + g, 1 + (g % 40), NULL, 20.00, 'COMPLETED',
       TIMESTAMPTZ '2026-03-08 06:00+00' + g * INTERVAL '5 minutes', NULL
FROM generate_series(1, 100) g;
UPDATE raw.trips t SET city = d.city, updated_at = t.requested_at + INTERVAL '40 minutes'
FROM raw.drivers d WHERE d.driver_id = t.driver_id AND t.trip_id > 2000;
UPDATE raw.trips SET status = 'refunded', updated_at = '2026-03-08 15:00+00' WHERE trip_id = 5;
INSERT INTO raw.trips VALUES (2101, 7, 'BLR', 33.00, 'COMPLETED', '2026-03-05 22:10+00', '2026-03-05 22:50+00');`;

const Q = `#!/usr/bin/env sh
# Runs psql inside the warehouse container.
exec docker compose exec -T warehouse psql -U lab -d lab -X -P pager=off "$@"`;

const DBT = `#!/usr/bin/env sh
# Runs dbt in its container, against the project folder. Hides Compose's own
# progress lines and the banner about dbt v2, so dbt's output is what you see.
docker compose run --rm -T dbt dbt --no-use-colors "$@" 2>&1 \\
  | grep -v " Container \\|dbt v2 is available\\|New project - install v2\\|Existing v1 project - upgrade guide"`;

const PROJECT = `name: rides
version: "1.0.0"
profile: rides
model-paths: ["models"]
snapshot-paths: ["snapshots"]
test-paths: ["tests"]
macro-paths: ["macros"]
models:
  rides:
    staging:
      +materialized: view
      +schema: staging
    marts:
      +materialized: table
      +schema: marts`;

const PROFILES = `rides:
  target: dev
  outputs:
    dev:
      type: postgres
      host: warehouse
      port: 5432
      user: lab
      password: lab
      dbname: lab
      schema: analytics
      threads: 4`;

const SCHEMA_MACRO = `{#- Use the folder's schema name as it is ("staging", "marts"), not "analytics_staging". -#}
{% macro generate_schema_name(custom_schema_name, node) -%}
  {{ custom_schema_name if custom_schema_name is not none else target.schema }}
{%- endmacro %}`;

const SOURCES = `version: 2
sources:
  - name: raw
    schema: raw
    loaded_at_field: updated_at
    freshness:
      warn_after: {count: 12, period: hour}
      error_after: {count: 24, period: hour}
    tables:
      - name: trips
      - name: drivers`;

const STAGING_YML = `version: 2
models:
  - name: stg_trips
    columns:
      - name: trip_id
        data_tests: [unique, not_null]
      - name: status
        data_tests:
          - accepted_values:
              arguments:
                values: [completed, cancelled, refunded]
      - name: driver_id
        data_tests:
          - relationships:
              arguments:
                to: ref('stg_drivers')
                field: driver_id
  - name: stg_drivers
    columns:
      - name: driver_id
        data_tests: [unique, not_null]`;

const STG_TRIPS = `-- One row per trip, cleaned: lower-case status, typed columns, nothing else.
select
    trip_id,
    driver_id,
    city,
    fare,
    lower(status) as status,
    requested_at,
    updated_at
from {{ source('raw', 'trips') }}`;

const STG_DRIVERS = `select driver_id, name, city, updated_at
from {{ source('raw', 'drivers') }}`;

const FCT_TRIPS = `{{ config(materialized='incremental', unique_key='trip_id', incremental_strategy='delete+insert') }}

-- On an incremental run, take only rows changed since the newest row we already have,
-- minus a look-back window for late rows. The look-back starts at 0 hours.
select trip_id, driver_id, city, fare, status, requested_at, updated_at
from {{ ref('stg_trips') }}
{% if is_incremental() %}
where updated_at > (
    select max(updated_at) - interval '{{ var("lookback_hours", 0) }} hours' from {{ this }}
)
{% endif %}`;

const EARNINGS = `-- Drivers keep 80% of the fare of a completed trip. Cancelled and refunded trips pay nothing.
select
    driver_id,
    requested_at::date as day,
    count(*) as trips,
    round(sum(fare * 0.80), 2)::numeric(10, 2) as earnings
from {{ ref('fct_trips') }}
where status = 'completed'
group by 1, 2`;

const MARTS_YML = `version: 2
models:
  - name: driver_daily_earnings
    description: What each driver earned each day. Finance pays drivers from this table.
    config:
      contract:
        enforced: true
    columns:
      - name: driver_id
        data_type: int
        constraints: [{type: not_null}]
      - name: day
        data_type: date
        constraints: [{type: not_null}]
      - name: trips
        data_type: bigint
      - name: earnings
        data_type: numeric(10,2)

unit_tests:
  - name: earnings_pay_only_completed_trips
    model: driver_daily_earnings
    given:
      - input: ref('fct_trips')
        rows:
          - {trip_id: 1, driver_id: 7, fare: 10.00, status: completed, requested_at: "2026-03-01 09:00:00+00"}
          - {trip_id: 2, driver_id: 7, fare: 20.00, status: completed, requested_at: "2026-03-01 18:00:00+00"}
          - {trip_id: 3, driver_id: 7, fare: 50.00, status: cancelled, requested_at: "2026-03-01 19:00:00+00"}
          - {trip_id: 4, driver_id: 7, fare: 30.00, status: refunded, requested_at: "2026-03-01 20:00:00+00"}
    expect:
      rows:
        - {driver_id: 7, day: "2026-03-01", trips: 2, earnings: 24.00}`;

const SNAPSHOT = `snapshots:
  - name: drivers_snapshot
    relation: ref('stg_drivers')
    config:
      schema: snapshots
      unique_key: driver_id
      strategy: timestamp
      updated_at: updated_at`;

export const LAB: DockerLab = {
  track: 'dbt',
  title: 'dbt on Postgres: late rows, a replayed feed, contracts and history',
  scenario:
    'You own the dbt project that pays drivers. It builds trips into a fact table and a daily earnings table that finance reads. In one week a late row goes missing, the partner feed replays a trip, a teammate changes a column type, another changes the earnings logic, and a driver moves city twice in one day. You catch each one with the right dbt tool, then set up the checks that run in production.',
  minutes: 75,
  images: [
    {
      ref: 'postgres:18.7',
      why: 'The warehouse: raw trips and drivers, and the schemas dbt builds.',
    },
    {
      ref: 'python:3.13-slim',
      why: 'The base of the dbt image: dbt Core 1.12.8 with the Postgres adapter 1.11.0.',
    },
  ],
  memoryGb: 1,
  ports: [
    { port: 18081, what: 'the dbt docs site with the lineage graph, at http://localhost:18081' },
  ],
  standIn:
    'dbt now installs v2, the Rust engine, by default. v2 does not support Postgres, and dbt Labs keeps v1.x fully supported, so this lab uses dbt Core 1.12. Everything you do here (ref, incremental models, tests, unit tests, contracts, snapshots, state selection) works the same on v2 with Snowflake, Databricks, BigQuery or DuckDB.',
  files: [
    {
      name: 'compose.yaml',
      about: 'The warehouse, the dbt runner and the docs site.',
      content: COMPOSE,
    },
    {
      name: 'Dockerfile',
      about: 'Python 3.13 with dbt Core and the Postgres adapter pinned.',
      content: DOCKERFILE,
    },
    {
      name: 'seed.sql',
      about: '40 drivers and 2,000 trips for 1–7 March 2026, in the «raw» schema.',
      content: SEED,
    },
    {
      name: 'late_rows.sql',
      about: 'Day 8: new trips, a refund, and one trip that arrives three days late.',
      content: LATE_ROWS,
    },
    { name: 'q', about: 'Runs psql in the warehouse.', content: Q },
    {
      name: 'dbt',
      about: 'Runs dbt in its container and hides Compose’s own progress lines.',
      content: DBT,
    },
    {
      name: 'project/dbt_project.yml',
      about: 'The project: staging as views, marts as tables.',
      content: PROJECT,
    },
    { name: 'project/profiles.yml', about: 'The connection to the warehouse.', content: PROFILES },
    {
      name: 'project/macros/generate_schema_name.sql',
      about: 'Uses «staging» and «marts» as schema names, not «analytics_staging».',
      content: SCHEMA_MACRO,
    },
    {
      name: 'project/models/staging/_sources.yml',
      about: 'The raw tables, with freshness rules.',
      content: SOURCES,
    },
    {
      name: 'project/models/staging/_staging.yml',
      about: 'Data tests: unique, not null, accepted values, relationships.',
      content: STAGING_YML,
    },
    { name: 'project/models/staging/stg_trips.sql', about: 'Cleaned trips.', content: STG_TRIPS },
    {
      name: 'project/models/staging/stg_drivers.sql',
      about: 'Cleaned drivers.',
      content: STG_DRIVERS,
    },
    {
      name: 'project/models/marts/fct_trips.sql',
      about: 'An incremental fact table with a look-back variable.',
      content: FCT_TRIPS,
    },
    {
      name: 'project/models/marts/driver_daily_earnings.sql',
      about: 'What finance pays: 80% of each completed fare.',
      content: EARNINGS,
    },
    {
      name: 'project/models/marts/_marts.yml',
      about: 'The enforced contract and a unit test for the earnings table.',
      content: MARTS_YML,
    },
    {
      name: 'project/snapshots/drivers_snapshot.yml',
      about: 'Keeps the history of each driver’s city.',
      content: SNAPSHOT,
    },
  ],
  steps: [
    {
      title: 'Build the dbt image and check the connection',
      body: 'dbt runs in its own container and talks to the warehouse over the Compose network, with the host name «warehouse». The container runs as your WSL user, so the files dbt writes in «project/target» stay yours. «debug --connection» checks only the profile and the connection.',
      lessons: ['dbt-in-one-picture'],
      shell: `chmod +x q dbt
docker compose build dbt
docker compose up -d --wait warehouse
./dbt debug --connection | tail -3`,
      check:
        '«Connection test: [OK connection ok]» and «All checks passed!». The build step ends with the image «delab-dbt-runner» built.',
    },
    {
      title: 'Build the whole project once',
      body: '«dbt build» runs models, tests, snapshots and unit tests in dependency order. A test on a model runs right after that model and before its children, so a bad staging table never reaches the marts. Read the order in the output: views, then their tests, then the incremental model, then the unit test, then the table.',
      lessons: ['dbt-in-one-picture', 'materializations-and-incremental'],
      predict:
        'The project has 4 models, 6 data tests, 1 snapshot and 1 unit test. Which runs first, and which runs last?',
      shell: `./dbt build | grep -E "OK created|OK snapshotted|PASS|Done"`,
      check:
        'Twelve lines and «Done. PASS=12 WARN=0 ERROR=0 SKIP=0». The two staging views come first, then their six tests, then the snapshot («SELECT 40») and «fct_trips» («SELECT 2000»: the first incremental run builds the whole table). The unit test passes just before «driver_daily_earnings» is created with «INSERT 0 279»: 279 driver-days.',
    },
    {
      title: 'See what ref() turns into',
      body: '«ref()» is how dbt knows the lineage, and it compiles to the full table name in the target schema. «+driver_daily_earnings» selects the model and everything upstream of it. The compiled SQL in «target/compiled» is what ran in the warehouse: read it when a model surprises you.',
      lessons: ['dbt-in-one-picture'],
      shell: `./dbt ls --select +driver_daily_earnings --resource-type model | grep "^rides"
cat project/target/compiled/rides/models/marts/driver_daily_earnings.sql`,
      check:
        'Three models: «driver_daily_earnings», «fct_trips» and «stg_trips». «stg_drivers» is not upstream of earnings, so it is not listed. The compiled SQL reads «from "lab"."marts"."fct_trips"»: «ref()» became a full table name.',
    },
    {
      title: 'Break it: an incremental model misses a late row',
      kind: 'break',
      body: 'Day 8 lands: 100 new trips, a refund of trip 5, and trip 2101 from 5 March, sent three days late. The incremental model takes rows newer than the newest «updated_at» it already holds. The late row is older than that, so the filter skips it, and nothing reports a problem.',
      lessons: ['materializations-and-incremental'],
      predict:
        'Raw will have 2,101 trips. How many will «fct_trips» have after the incremental run?',
      shell: `./q < late_rows.sql
./dbt run --select fct_trips | grep -E "OK created|Done"
./q -c "SELECT (SELECT count(*) FROM raw.trips) AS raw, (SELECT count(*) FROM marts.fct_trips) AS fct, (SELECT status FROM marts.fct_trips WHERE trip_id = 5) AS trip_5, (SELECT count(*) FROM marts.fct_trips WHERE trip_id = 2101) AS late_trip"`,
      check:
        'The run says «INSERT 0 101»: 100 new trips and the refund. Then «raw» 2101, «fct» 2100, «trip_5» refunded, «late_trip» 0. The run was green and one trip is missing: its driver is not paid.',
    },
    {
      title: 'Fix it with a look-back window',
      body: 'Re-read the last few days on every run, and let «unique_key» with «delete+insert» replace rows that are already there. The window is a trade-off: wider catches later rows but re-processes more each run. Set the default in «dbt_project.yml» from how late your source really gets, and keep «--full-refresh» for the rare rebuild.',
      lessons: ['materializations-and-incremental'],
      shell: `./dbt run --select fct_trips --vars '{lookback_hours: 96}' | grep -E "OK created|Done"
./q -c "SELECT (SELECT count(*) FROM raw.trips) AS raw, (SELECT count(*) FROM marts.fct_trips) AS fct, (SELECT count(*) FROM marts.fct_trips WHERE trip_id = 2101) AS late_trip"`,
      check:
        '«INSERT 0 1050»: the 96-hour window re-read 1,050 rows to catch one late trip. Now «raw» and «fct» are both 2101 and «late_trip» is 1. The refund of trip 5 is still right, because «delete+insert» replaced the old row.',
    },
    {
      title: 'Break it: the feed replays a trip',
      kind: 'break',
      body: 'The partner’s loader retries and writes trip 42 twice. The «unique» test on «stg_trips» fails, and dbt skips every model downstream of it. Finance keeps yesterday’s correct table instead of a table with double pay. That skip is the point of «dbt build» over «dbt run» then «dbt test».',
      lessons: ['tests-and-contracts'],
      predict: 'Which nodes will dbt skip?',
      shell: `./q -c "INSERT INTO raw.trips SELECT * FROM raw.trips WHERE trip_id = 42"
./dbt build | grep -E "FAIL|SKIP|Got|Done"`,
      check:
        '«FAIL 1 unique_stg_trips_trip_id» and «Got 1 result, configured to fail if != 0». Then «SKIP» for «marts.fct_trips», the unit test and «marts.driver_daily_earnings». «Done. PASS=8 … ERROR=1 SKIP=3».',
    },
    {
      title: 'Fix it in staging: keep the newest version of each trip',
      body: 'Staging is the place to absorb a messy source. «DISTINCT ON (trip_id)» with «ORDER BY updated_at DESC» keeps one row per trip, the newest. On Snowflake, BigQuery or Databricks you write the same thing with «QUALIFY row_number() … = 1».',
      lessons: ['tests-and-contracts', 'dbt-in-one-picture'],
      shell: `cat > project/models/staging/stg_trips.sql <<'SQL'
-- One row per trip, cleaned. The feed can replay a trip, so keep only its newest version.
select distinct on (trip_id)
    trip_id,
    driver_id,
    city,
    fare,
    lower(status) as status,
    requested_at,
    updated_at
from {{ source('raw', 'trips') }}
order by trip_id, updated_at desc
SQL
./dbt build | grep -E "Done"`,
      check:
        '«Done. PASS=12 WARN=0 ERROR=0 SKIP=0». The unique test passes on the cleaned view, and the marts are built again.',
    },
    {
      title: 'Break it: a type change hits the contract',
      kind: 'break',
      body: 'A teammate casts «trips» to «int» to save space. The earnings table has an enforced contract: dbt compares the model’s columns and types with the YAML before it creates the table, and stops. The table finance reads is not touched. Then put the model back.',
      lessons: ['tests-and-contracts'],
      shell: `cp project/models/marts/driver_daily_earnings.sql earnings.orig
sed -i 's/count(\\*) as trips,/count(*)::int as trips,/' project/models/marts/driver_daily_earnings.sql
./dbt build --select driver_daily_earnings | grep -E "ERROR|contract|\\| trips|Done"
cp earnings.orig project/models/marts/driver_daily_earnings.sql`,
      check:
        '«ERROR creating sql table model marts.driver_daily_earnings», «This model has an enforced contract that failed», and the row «| trips | INTEGER | LONGINTEGER | data type mismatch |». The unit test before it passed: the logic was fine, the shape was not.',
    },
    {
      title: 'Break it: a logic change fails the unit test',
      kind: 'break',
      body: "Another teammate changes the filter to «status <> 'cancelled'», which also pays refunded trips. A unit test runs the model’s SQL on four fixed input rows and compares the result with the expected row. It needs no real data, so it catches logic bugs before any table is built. Then put the model back.",
      lessons: ['tests-and-contracts'],
      predict:
        'The fixture has two completed trips (10 and 20), one cancelled (50) and one refunded (30). What does the broken model pay?',
      shell: `sed -i "s/where status = 'completed'/where status <> 'cancelled'/" project/models/marts/driver_daily_earnings.sql
./dbt test --select test_type:unit | grep -E "FAIL|differs|@@|→|Done"
cp earnings.orig project/models/marts/driver_daily_earnings.sql && rm earnings.orig`,
      check:
        '«FAIL 1» for the unit test and a diff: «trips 2→3» and «earnings 24.00→48.00». The refunded 30.00 trip was paid at 80%. No table was built, and no driver was overpaid.',
    },
    {
      title: 'Snapshots keep history, but only what they see',
      body: 'Driver 3 moves from NYC to SF, and the snapshot records it. Then the driver moves to LDN and, the same day, to BLR, before the next snapshot. A snapshot compares the source with its last copy, so it sees only the final state: the LDN period is lost. If every change matters, capture changes at the source (CDC) instead.',
      lessons: ['snapshots-and-history'],
      predict: 'How many rows will the snapshot hold for driver 3?',
      shell: `./q -c "UPDATE raw.drivers SET city = 'SF', updated_at = '2026-03-02 09:00+00' WHERE driver_id = 3"
./dbt snapshot | grep -E "OK snapshotted"
./q -c "UPDATE raw.drivers SET city = 'LDN', updated_at = '2026-03-03 09:00+00' WHERE driver_id = 3" -c "UPDATE raw.drivers SET city = 'BLR', updated_at = '2026-03-03 17:00+00' WHERE driver_id = 3"
./dbt snapshot | grep -E "OK snapshotted"
./q -c "SELECT driver_id, city, dbt_valid_from, dbt_valid_to FROM snapshots.drivers_snapshot WHERE driver_id = 3 ORDER BY dbt_valid_from"`,
      check:
        'Three rows for driver 3: NYC until 2 March 09:00, SF from 2 March 09:00 to 3 March 17:00, and BLR from 3 March 17:00 with an empty «dbt_valid_to». LDN never appears: a trip on 3 March at noon is attributed to SF.',
    },
    {
      title: 'Slim CI: build only what a change touches',
      body: 'In production, CI compares a pull request with the manifest of the last production run. «state:modified+» selects the changed models and everything downstream. On a project of 2,000 models, that is the difference between a 5-minute check and a 2-hour one.',
      lessons: ['dbt-in-production', 'dbt-at-scale-and-ai'],
      shell: `./dbt compile -q > /dev/null
mkdir -p project/prod-state && cp project/target/manifest.json project/prod-state/
sed -i 's/select driver_id, name, city/select driver_id, name, upper(name) as display_name, city/' project/models/staging/stg_drivers.sql
./dbt ls --select state:modified+ --state prod-state | grep "^rides"`,
      check:
        'Five nodes: «stg_drivers», «drivers_snapshot» and the three tests that read «stg_drivers», including the relationships test on trips. The trips models and the earnings table are not selected: the change cannot affect them.',
    },
    {
      title: 'Break it: stale sources',
      kind: 'break',
      body: 'Source freshness checks when each raw table last changed, using «loaded_at_field». The rules warn after 12 hours and fail after 24. The lab data is from March, so both sources are stale. In production this runs before the build, and a stale source stops the build from publishing old numbers as today’s.',
      lessons: ['dbt-in-production'],
      shell: `./dbt source freshness | grep -E "STALE|WARN|PASS"`,
      check:
        '«ERROR STALE freshness of raw.drivers» and «ERROR STALE freshness of raw.trips». The newest row is months old, past the 24-hour «error_after».',
    },
    {
      title: 'Generate the docs and look at the lineage',
      body: 'The docs site is built from the same manifest and the warehouse catalog. The lineage graph is what you draw on a whiteboard in a design round: sources on the left, marts on the right, tests attached to models.',
      lessons: ['dbt-in-production', 'dbt-at-scale-and-ai'],
      shell: `./dbt docs generate | grep -E "Catalog written"
docker compose --profile docs up -d docs
sleep 3; curl -s -o /dev/null -w "docs site: HTTP %{http_code}\\n" localhost:18081`,
      check: '«Catalog written to /project/target/catalog.json» and «docs site: HTTP 200».',
      ui: 'Open http://localhost:18081, choose «driver_daily_earnings», then the lineage button at the bottom right. The graph runs from the two raw sources through staging to the two marts.',
    },
  ],
  cleanup: [
    {
      title: 'Remove the containers, the volume and the dbt image',
      body: 'The two profiles include the dbt runner and the docs site. «--rmi local» removes the image Compose built. The project folder stays, with your changes, in case you want to run it again.',
      lessons: [],
      shell: `cd ~/de-labs/dbt
docker compose --profile tools --profile docs down -v --rmi local`,
      check:
        'The containers, the volume «delab-dbt_pgdata», the network and the image «delab-dbt-runner» are removed.',
    },
  ],
  verify: verifyNothingLeft('dbt'),
};
