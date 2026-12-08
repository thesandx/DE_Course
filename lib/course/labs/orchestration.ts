/**
 * The orchestration track's Docker lab: Airflow 3.4 in one container with a
 * Postgres warehouse. Wrong-day loads, a zero-width window, a double load,
 * a backfill, mapping, retries, trigger rules, a sensor, CI checks for DAGs,
 * and the same job in Prefect 3.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-orchestration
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
  airflow:
    image: apache/airflow:3.4.0
    command: standalone
    environment:
      AIRFLOW__CORE__LOAD_EXAMPLES: "false"
      AIRFLOW__CORE__SIMPLE_AUTH_MANAGER_ALL_ADMINS: "true"
      AIRFLOW__DAG_PROCESSOR__REFRESH_INTERVAL: "10"
      AIRFLOW__DAG_PROCESSOR__MIN_FILE_PROCESS_INTERVAL: "10"
      AIRFLOW_CONN_WAREHOUSE: postgresql://lab:lab@warehouse:5432/lab
      AIRFLOW_CONN_LANDING: '{"conn_type": "fs", "extra": {"path": "/opt/airflow/landing"}}'
    volumes:
      - ./dags:/opt/airflow/dags
      - ./landing:/opt/airflow/landing
      - ./tests:/opt/airflow/tests
    ports:
      - "18080:8080"
    depends_on:
      warehouse:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-fs", "http://localhost:8080/api/v2/monitor/health"]
      interval: 5s
      timeout: 5s
      retries: 60
      start_period: 20s
  prefect:
    build: ./prefect
    image: delab-orchestration-prefect
    working_dir: /lab
    volumes:
      - ./prefect:/lab:ro
    profiles: ["tools"]
volumes:
  pgdata:`;

const SEED = `SELECT setseed(0.7);
CREATE TABLE raw_rides (ride_id bigserial PRIMARY KEY, city text, fare numeric(8,2), completed_at timestamptz);
INSERT INTO raw_rides (city, fare, completed_at)
SELECT (ARRAY['BLR','SF','LDN','NYC'])[1 + floor(random() * 4)::int],
       round((5 + random() * 45)::numeric, 2),
       TIMESTAMPTZ '2026-03-01 00:00:00+00' + random() * INTERVAL '7 days'
FROM generate_series(1, 7000);
CREATE TABLE rev_v1 (day date, city text, rides int, revenue numeric);
CREATE TABLE rev_v2 (day date, city text, rides int, revenue numeric);
CREATE TABLE rev_v3 (day date, city text, rides int, revenue numeric);
CREATE TABLE rev_v4 (day date, city text, rides int, revenue numeric, PRIMARY KEY (day, city));
CREATE TABLE city_report (day date, city text, rides int, built_at timestamptz DEFAULT now(), PRIMARY KEY (day, city));`;

const AF = `#!/usr/bin/env sh
exec docker compose exec -T airflow airflow "$@"`;

const Q = `#!/usr/bin/env sh
exec docker compose exec -T warehouse psql -U lab -d lab -X -P pager=off "$@"`;

const RUN_DAY = `#!/usr/bin/env sh
# Runs one DAG for one logical date in a single process, and prints only what matters.
# Usage: ./run_day.sh <dag_id> <date> [json conf]. The full log is in last-run.log.
docker compose exec -T airflow airflow dags test "$1" "$2" \${3:+--conf "$3"} > last-run.log 2>&1
grep -oE "Executing: .{0,50}|Rows affected: [0-9]+|(SUMMARY|ALERT|LOADED|BLR|LDN|NYC|SF): [^\\"]{0,70}|Poking for file [^ ]+|Sensor has timed out[^;]*" last-run.log | awk '!seen[$0]++'
grep "DagRun Finished" last-run.log | grep -oE "(state|data_interval_start|data_interval_end)=[^,]+"
run_id=$(grep -oE "run_id=manual__[^ ,]+" last-run.log | head -1 | cut -d= -f2)
[ -n "$run_id" ] && docker compose exec -T airflow airflow tasks states-for-dag-run "$1" "$run_id" -o plain 2>/dev/null | awk 'NR > 1 {print "  " $3 ": " $4}'
true`;

const WAIT_RUNS = `#!/usr/bin/env sh
# Waits until a DAG has no queued or running runs, then prints each run's type, date and state.
while docker compose exec -T airflow airflow dags list-runs "$1" -o plain 2>/dev/null | grep -qE " (queued|running) "; do
  sleep 5
done
docker compose exec -T airflow airflow dags list-runs "$1" -o plain 2>/dev/null \\
  | awk 'NR > 1 { split($2, kind, "__"); print "  " kind[1] " " substr($5, 1, 10) ": " $3 }' | sort -k2`;

const REVENUE = `"""Four versions of one daily job: revenue per city per day.

v1 and v2 load the wrong day. v3 loads the right day but doubles on a
re-run. v4 is the one to copy: the right window, replaced in one transaction.
"""

import pendulum
from airflow.providers.common.sql.operators.sql import SQLExecuteQueryOperator
from airflow.sdk import DAG
from airflow.timetables.interval import CronDataIntervalTimetable

START = pendulum.datetime(2026, 3, 1, tz="UTC")
WINDOW = """completed_at >= '{{ data_interval_start }}'
            AND completed_at < '{{ data_interval_end }}'"""
SELECT = "SELECT '{{ data_interval_start | ds }}'::date, city, count(*), sum(fare) FROM raw_rides WHERE " + WINDOW + " GROUP BY city"

VERSIONS = {
    # v1: the wall clock decides the day, not the run. A backfill loads "yesterday" seven times.
    "revenue_v1_wallclock": ("@daily", [
        "INSERT INTO rev_v1 SELECT CURRENT_DATE - 1, city, count(*), sum(fare) FROM raw_rides "
        "WHERE completed_at::date = CURRENT_DATE - 1 GROUP BY city",
    ]),
    # v2: the right idea, but "@daily" on Airflow 3 is a trigger timetable: the window has zero width.
    "revenue_v2_zero_width": ("@daily", ["INSERT INTO rev_v2 " + SELECT]),
    # v3: an interval timetable gives a real one-day window. INSERT appends on every re-run.
    "revenue_v3_append": (CronDataIntervalTimetable("0 0 * * *", timezone="UTC"), ["INSERT INTO rev_v3 " + SELECT]),
    # v4: delete the run's own day, then insert it, in one transaction. Safe to re-run.
    "revenue_v4_idempotent": (CronDataIntervalTimetable("0 0 * * *", timezone="UTC"), [
        "DELETE FROM rev_v4 WHERE day = '{{ data_interval_start | ds }}'",
        "INSERT INTO rev_v4 " + SELECT,
    ]),
}

for dag_id, (schedule, sql) in VERSIONS.items():
    with DAG(dag_id=dag_id, schedule=schedule, start_date=START, catchup=False, tags=["lab"],
             default_args={"retries": 1}):
        SQLExecuteQueryOperator(task_id="build", conn_id="warehouse", sql=sql)`;

const CITY_REPORTS = `"""TaskFlow, dynamic task mapping, retries and trigger rules.

One mapped task per city. NYC fails once with a transient error, and its
retry succeeds. Run it with {"fail_city": "SF"} and SF fails every time:
then the summary never runs, and the alert does.
"""

import pendulum
from airflow.providers.postgres.hooks.postgres import PostgresHook
from airflow.sdk import dag, get_current_context, task


@dag(schedule=None, start_date=pendulum.datetime(2026, 3, 1, tz="UTC"), catchup=False,
     params={"fail_city": ""}, tags=["lab"])
def city_reports():
    @task
    def list_cities() -> list[str]:
        rows = PostgresHook(postgres_conn_id="warehouse").get_records(
            "SELECT DISTINCT city FROM raw_rides ORDER BY city")
        return [row[0] for row in rows]

    @task(retries=2, retry_delay=pendulum.duration(seconds=3))
    def build(city: str) -> int:
        context = get_current_context()
        attempt = context["ti"].try_number
        if city == context["params"]["fail_city"]:
            raise RuntimeError(f"{city}: source table is locked (attempt {attempt})")
        if city == "NYC" and attempt == 1:
            raise ConnectionError("NYC: connection reset by peer (attempt 1)")
        hook = PostgresHook(postgres_conn_id="warehouse")
        (rides,) = hook.get_first("SELECT count(*) FROM raw_rides WHERE city = %s", parameters=(city,))
        hook.run("INSERT INTO city_report (day, city, rides) VALUES (%s, %s, %s) "
                 "ON CONFLICT (day, city) DO UPDATE SET rides = EXCLUDED.rides, built_at = now()",
                 parameters=(context["ds"], city, rides))
        print(f"{city}: {rides} rides (attempt {attempt})")
        return rides

    @task
    def summarize(counts: list[int]) -> None:
        print(f"SUMMARY: {len(counts)} cities, {sum(counts)} rides")

    @task(trigger_rule="one_failed")
    def alert() -> None:
        print("ALERT: a city report failed after its retries. Paging the on-call.")

    counts = build.expand(city=list_cities())
    summarize(counts)
    counts >> alert()


city_reports()`;

const BRANCH_JOIN = `"""A branch and two joins. Only one branch runs; the other is skipped.

join_default keeps the default trigger rule, all_success, so a skipped
parent skips it too. join_fixed waits for none_failed_min_one_success.
"""

import pendulum
from airflow.providers.standard.operators.empty import EmptyOperator
from airflow.sdk import dag, get_current_context, task


@dag(schedule=None, start_date=pendulum.datetime(2026, 3, 1, tz="UTC"), catchup=False,
     params={"mode": "incremental"}, tags=["lab"])
def branch_join():
    @task.branch
    def choose() -> str:
        return "full_load" if get_current_context()["params"]["mode"] == "full" else "incremental_load"

    full = EmptyOperator(task_id="full_load")
    incremental = EmptyOperator(task_id="incremental_load")
    join_default = EmptyOperator(task_id="join_default")
    join_fixed = EmptyOperator(task_id="join_fixed", trigger_rule="none_failed_min_one_success")

    choose() >> [full, incremental]
    [full, incremental] >> join_default
    [full, incremental] >> join_fixed


branch_join()`;

const WAIT_FOR_FILE = `"""A sensor waits for the partner's file for the run's day, then loads it."""

import pendulum
from airflow.providers.standard.sensors.filesystem import FileSensor
from airflow.sdk import dag, task


@dag(schedule=None, start_date=pendulum.datetime(2026, 3, 1, tz="UTC"), catchup=False, tags=["lab"])
def wait_for_file():
    wait = FileSensor(
        task_id="wait_for_partner_file",
        fs_conn_id="landing",
        filepath="rides_{{ ds }}.csv",
        poke_interval=5,
        timeout=40,
        mode="reschedule",
    )

    @task
    def load(ds: str | None = None) -> None:
        with open(f"/opt/airflow/landing/rides_{ds}.csv") as f:
            print(f"LOADED: {sum(1 for _ in f) - 1} rows from rides_{ds}.csv")

    wait >> load()


wait_for_file()`;

const CHECK_DAGS = `"""DAG checks that CI runs before a deploy: plain asserts, no scheduler needed.

Run inside the Airflow container: python /opt/airflow/tests/check_dags.py
"""

import os
import sys
import time

os.environ["AIRFLOW__LOGGING__LOGGING_LEVEL"] = "CRITICAL"  # Print the report, not the parse log.

from airflow.dag_processing.dagbag import DagBag  # noqa: E402  (after the log level is set)

started = time.monotonic()
bag = DagBag(dag_folder="/opt/airflow/dags")
seconds = time.monotonic() - started

problems = [f"{path}: {error.strip().splitlines()[-1]}" for path, error in bag.import_errors.items()]
for dag_id, dag in sorted(bag.dags.items()):
    if "lab" not in dag.tags:
        problems.append(f"{dag_id}: needs the 'lab' tag, so the on-call can filter it")
    if dag.catchup:
        problems.append(f"{dag_id}: catchup=True starts one run per missed day on unpause")
if seconds > 5:
    problems.append(f"parsing took {seconds:.1f}s: move slow work out of top-level code")

print(f"{len(bag.dags)} DAGs parsed in {seconds:.1f}s")
for problem in problems:
    print("FAIL", problem)
print("OK" if not problems else f"{len(problems)} problem(s)")
sys.exit(1 if problems else 0)`;

const LANDING = `The partner drops one CSV per day here: rides_<YYYY-MM-DD>.csv.`;

const PREFECT_DOCKERFILE = `FROM python:3.13-slim
RUN pip install --no-cache-dir prefect==3.9.6
WORKDIR /lab`;

const PREFECT_FLOW = `"""The city report again, as a Prefect 3 flow: plain Python with decorators.

No DAG file and no scheduler: the flow is a function you call. Prefect starts
a temporary local server to record the run.
"""

import sys

from prefect import flow, task

ATTEMPTS: dict[str, int] = {}
RIDES = {"BLR": 1714, "LDN": 1743, "NYC": 1704, "SF": 1839}


@task(retries=2, retry_delay_seconds=1)
def build(city: str, fail_city: str) -> int:
    ATTEMPTS[city] = ATTEMPTS.get(city, 0) + 1
    if city == fail_city:
        raise RuntimeError(f"{city}: source table is locked")
    if city == "NYC" and ATTEMPTS[city] == 1:
        raise ConnectionError("NYC: connection reset by peer")
    return RIDES[city]


@flow(log_prints=True)
def city_reports(fail_city: str = "") -> int:
    cities = sorted(RIDES)  # In Airflow this needed its own task; here it is a line.
    futures = build.map(cities, fail_city=fail_city)  # One task run per city, like expand().
    counts = [future.result() for future in futures]
    print(f"SUMMARY: {len(counts)} cities, {sum(counts)} rides, attempts {dict(sorted(ATTEMPTS.items()))}")
    return sum(counts)


if __name__ == "__main__":
    city_reports(fail_city=sys.argv[1] if len(sys.argv) > 1 else "")`;

export const LAB: DockerLab = {
  track: 'orchestration',
  title: 'Airflow 3 and Prefect: load the right day, exactly once',
  scenario:
    'You inherit a daily revenue job in Airflow 3. Finance says some days are empty and others are double. You find the two classic wrong-day bugs, make the job safe to re-run, backfill a week, then add retries, a fan-out per city, a branch, a sensor and CI checks for DAG files. Last, you write the same job in Prefect 3 and compare.',
  minutes: 90,
  images: [
    { ref: 'postgres:18.7', why: 'The warehouse: 7,000 rides over the first week of March 2026.' },
    {
      ref: 'apache/airflow:3.4.0',
      why: 'Airflow in one container: API server and UI, scheduler, DAG processor and triggerer.',
    },
    { ref: 'python:3.13-slim', why: 'The base of the Prefect image.' },
  ],
  memoryGb: 4,
  ports: [{ port: 18080, what: 'the Airflow UI, at http://localhost:18080' }],
  files: [
    {
      name: 'compose.yaml',
      about: 'The warehouse, Airflow standalone with two connections, and the Prefect toolbox.',
      content: COMPOSE,
    },
    { name: 'seed.sql', about: 'Rides for 1–7 March 2026 and the output tables.', content: SEED },
    { name: 'af', about: 'Runs the «airflow» command line inside the container.', content: AF },
    { name: 'q', about: 'Runs psql in the warehouse.', content: Q },
    {
      name: 'run_day.sh',
      about: 'Runs one DAG for one date in one process and prints only what matters.',
      content: RUN_DAY,
    },
    {
      name: 'wait_runs.sh',
      about: 'Waits until a DAG has no queued or running runs, then lists them.',
      content: WAIT_RUNS,
    },
    {
      name: 'dags/revenue.py',
      about: 'Four versions of the daily revenue job: two wrong days, one double load, one safe.',
      content: REVENUE,
    },
    {
      name: 'dags/city_reports.py',
      about: 'TaskFlow, a mapped task per city, retries and a «one_failed» alert.',
      content: CITY_REPORTS,
    },
    {
      name: 'dags/branch_join.py',
      about: 'A branch with two joins: one keeps the default trigger rule.',
      content: BRANCH_JOIN,
    },
    {
      name: 'dags/wait_for_file.py',
      about: 'A file sensor in reschedule mode, then a load.',
      content: WAIT_FOR_FILE,
    },
    {
      name: 'tests/check_dags.py',
      about: 'The DAG checks CI runs before a deploy.',
      content: CHECK_DAGS,
    },
    {
      name: 'landing/README.txt',
      about: 'Creates the landing folder that the sensor watches.',
      content: LANDING,
    },
    {
      name: 'prefect/Dockerfile',
      about: 'Python 3.13 with Prefect 3.9.6.',
      content: PREFECT_DOCKERFILE,
    },
    { name: 'prefect/flow.py', about: 'The city report as a Prefect flow.', content: PREFECT_FLOW },
  ],
  steps: [
    {
      title: 'Start the warehouse and Airflow',
      body: 'Airflow «standalone» runs every Airflow component in one container, with SQLite for its own metadata. That is right for a laptop and wrong for production. The lab also turns off the login, because the UI listens only on your machine. The first start takes about a minute. Then «reserialize» parses the DAG folder at once instead of waiting for the next scan.',
      lessons: ['what-orchestrators-do', 'airflow-internals'],
      shell: `chmod +x af q run_day.sh wait_runs.sh
docker compose up -d --wait
./af dags reserialize > /dev/null 2>&1
./af dags list -o plain 2>/dev/null | awk '{print $1, $4}'`,
      check:
        'The two containers are «Healthy». The list shows seven DAGs, each with «True» under «is_paused»: new DAGs start paused, so nothing runs until you say so.',
      ui: 'Open http://localhost:18080. The DAG list shows the same seven DAGs, all paused, tagged «lab».',
    },
    {
      title: 'Break it: the wall clock picks the day',
      kind: 'break',
      body: 'Version 1 filters on «CURRENT_DATE - 1»: yesterday by the clock of the machine that runs it. «dags test» runs one DAG run for the date you give, in one process, with no scheduler. The run is for 4 March, but the query asks for whatever yesterday is today.',
      lessons: ['airflow-internals', 'idempotency-and-backfills'],
      predict: 'The run is for 4 March 2026. How many rows does it load?',
      shell: `./run_day.sh revenue_v1_wallclock 2026-03-04`,
      check:
        '«Rows affected: 0» and «state=success». The run succeeded and loaded nothing: the query asked for yesterday by the clock, and the data is from March. In a backfill, every day would load the same wrong day. Green is not correct.',
    },
    {
      title: 'Break it: a window of zero width',
      kind: 'break',
      body: 'Version 2 uses the run’s own window, «data_interval_start» to «data_interval_end». That is the right idea. But on Airflow 3, «schedule="@daily"» means a trigger timetable: a run happens at a moment, and its interval has no width. The filter asks for rides at or after midnight and before the same midnight.',
      lessons: ['airflow-internals'],
      predict:
        'Look at «revenue_v2_zero_width» in dags/revenue.py. What are its start and end on 4 March?',
      shell: `./run_day.sh revenue_v2_zero_width 2026-03-04`,
      check:
        '«Rows affected: 0» again, and «data_interval_start» and «data_interval_end» are both «2026-03-04 00:00:00». A window from midnight to the same midnight holds no rides. The fix is not in the SQL; it is in the timetable.',
    },
    {
      title: 'Fix the window with an interval timetable',
      body: 'Version 3 asks for «CronDataIntervalTimetable». Now each run owns one day, and the run that starts at midnight on 4 March covers 3 March. The second fix, used in many teams, is to keep the trigger timetable and compute the day before the logical date yourself.',
      lessons: ['airflow-internals', 'what-orchestrators-do'],
      shell: `./run_day.sh revenue_v3_append 2026-03-04
./q -c "SELECT * FROM rev_v3 ORDER BY city"`,
      check:
        '«Rows affected: 4», with «data_interval_start=2026-03-03» and «data_interval_end=2026-03-04»: the run at midnight on 4 March owns 3 March. The table has four cities for 3 March: BLR 255, LDN 281, NYC 227 and SF 274 rides.',
    },
    {
      title: 'Break it: a re-run appends again',
      kind: 'break',
      body: 'Retries, clears and backfills all run a task again. Version 3 does a plain INSERT, so every extra run adds the day again. Nothing fails: the dashboard just doubles.',
      lessons: ['idempotency-and-backfills'],
      predict: 'You run the same date again. How many rows for 3 March now?',
      shell: `./run_day.sh revenue_v3_append 2026-03-04
./q -c "SELECT day, count(*) AS rows, sum(rides) AS rides FROM rev_v3 GROUP BY day"`,
      check:
        'The run succeeds again with «Rows affected: 4». Now 3 March has 8 rows and 2,074 rides: exactly twice the 1,037 that happened.',
    },
    {
      title: 'Backfill a week with the idempotent version',
      body: 'Version 4 deletes its own day and inserts it again, in one transaction: a re-run replaces, it never adds. Airflow 3 backfills through the scheduler, so the DAG must be unpaused. Unpausing also starts one scheduled run for yesterday; «catchup=False» stops it from running every day since 1 March.',
      lessons: ['idempotency-and-backfills', 'airflow-internals'],
      shell: `./af dags unpause revenue_v4_idempotent > /dev/null 2>&1
./af backfill create --dag-id revenue_v4_idempotent --from-date 2026-03-01 --to-date 2026-03-07 > /dev/null 2>&1
./wait_runs.sh revenue_v4_idempotent
./q -c "SELECT day, count(*) AS cities, sum(rides) AS rides, sum(revenue) AS revenue FROM rev_v4 GROUP BY day ORDER BY day"`,
      check:
        'Seven «backfill» runs, 1 to 7 March, and one «scheduled» run for yesterday, all «success». Seven days with 4 cities each; 3 March has 1,037 rides, as it should, and the week adds up to the 7,000 rides in the source.',
      ui: 'In the UI, open «revenue_v4_idempotent». The grid shows seven backfill runs and one scheduled run, all green.',
    },
    {
      title: 'Re-run the whole week: nothing changes',
      body: 'This is the test an interviewer wants to hear about: run the backfill again over finished days and compare. «--reprocess-behavior completed» re-runs days that already succeeded.',
      lessons: ['idempotency-and-backfills'],
      predict: 'After a second backfill of the same week, how many rows does «rev_v4» hold?',
      shell: `./af backfill create --dag-id revenue_v4_idempotent --from-date 2026-03-01 --to-date 2026-03-07 --reprocess-behavior completed > /dev/null 2>&1
./wait_runs.sh revenue_v4_idempotent
./q -c "SELECT count(*) AS rows, sum(rides) AS rides FROM rev_v4 WHERE day <= '2026-03-07'"`,
      check:
        'The same seven backfill runs, «success» again, and «rev_v4» still holds 28 rows and 7,000 rides. Twice the work, the same answer: that is idempotency.',
    },
    {
      title: 'TaskFlow, one task per city, and a retry',
      body: '«build.expand(city=...)» maps one task instance per city that «list_cities» returns at run time: the fan-out follows the data. NYC fails once with a connection reset, and its retry succeeds. «summarize» receives all four counts through XCom. «alert» has «trigger_rule="one_failed"», so it is skipped when nothing fails.',
      lessons: ['airflow-taskflow-and-trigger-rules', 'sensors-operators-hooks'],
      shell: `./run_day.sh city_reports 2026-03-04
./q -c "SELECT city, rides FROM city_report ORDER BY city"`,
      check:
        '«NYC: connection reset by peer (attempt 1)», then «NYC: 1704 rides (attempt 2)». «SUMMARY: 4 cities, 7000 rides». The states show four «build» instances (one per city), «summarize: success» and «alert: skipped». The table has BLR 1714, LDN 1743, NYC 1704 and SF 1839.',
    },
    {
      title: 'Break it: a task that keeps failing',
      kind: 'break',
      body: 'Pass «fail_city» to make SF fail on every attempt. After two retries the task fails. «summarize» needs all its parents to succeed, so it becomes «upstream_failed». «alert» runs because one parent failed: that is where a page or a Slack message goes.',
      lessons: ['airflow-taskflow-and-trigger-rules'],
      predict: 'Which tasks run, which fail, and which never start?',
      shell: `./run_day.sh city_reports 2026-03-05 '{"fail_city": "SF"}'`,
      check:
        '«SF: source table is locked» for attempts 1, 2 and 3, then «ALERT: a city report failed after its retries». The run ends «state=failed»: one «build» failed and three succeeded, «summarize: upstream_failed» and «alert: success».',
    },
    {
      title: 'Break it: a branch skips the join',
      kind: 'break',
      body: 'A branch runs one path and skips the other. A skip spreads downstream: «join_default» keeps the default rule, «all_success», so one skipped parent skips it too, and everything after it. «join_fixed» uses «none_failed_min_one_success».',
      lessons: ['airflow-taskflow-and-trigger-rules'],
      predict: 'The branch chooses «incremental_load». What state does each join end in?',
      shell: `./run_day.sh branch_join 2026-03-04`,
      check:
        '«incremental_load: success» and «full_load: skipped». «join_default: skipped», although nothing failed. «join_fixed: success». The run still says «state=success», which is why a skipped join is easy to miss.',
    },
    {
      title: 'A sensor waits for the partner’s file',
      body: 'The sensor checks for «rides_<day>.csv» every 5 seconds. In «reschedule» mode it gives its worker slot back between checks, so a hundred waiting sensors do not block a hundred slots. The first command drops the file 12 seconds later, in the background, the way a partner upload arrives.',
      lessons: ['sensors-operators-hooks'],
      shell: `(sleep 12; printf 'ride_id,city,fare\\nr1,BLR,12.50\\nr2,SF,30.00\\n' > landing/rides_2026-03-04.csv) &
./run_day.sh wait_for_file 2026-03-04`,
      check:
        '«Poking for file /opt/airflow/landing/rides_2026-03-04.csv», then about 12 seconds later «LOADED: 2 rows from rides_2026-03-04.csv». Both tasks end in «success».',
    },
    {
      title: 'Break it: the file never comes',
      kind: 'break',
      body: 'No file arrives for 6 March. The sensor’s «timeout» is 40 seconds, so the run fails instead of waiting for ever and holding up the next day. In production, set the timeout from the partner’s SLA and alert on it.',
      lessons: ['sensors-operators-hooks'],
      shell: `./run_day.sh wait_for_file 2026-03-06`,
      check:
        '«Poking for file …rides_2026-03-06.csv», then «Sensor has timed out» after about 40 seconds. «wait_for_partner_file: failed», «load: upstream_failed», and the run «state=failed».',
    },
    {
      title: 'Break it: an Airflow 2 DAG reaches CI',
      kind: 'break',
      body: 'A teammate copies a DAG from an Airflow 2 project. Airflow 3 removed «schedule_interval», so the file does not even import. The CI check parses the folder with «DagBag», the same way the DAG processor does, and fails the build. Fix the import, and the check finds the next problem: «catchup=True». Fix that too.',
      lessons: ['testing-and-deploying-airflow'],
      predict: 'How many problems will the check find before and after the first fix?',
      shell: `cat > dags/legacy_export.py <<'PY'
"""Copied from an Airflow 2 project without changes."""

import pendulum
from airflow import DAG
from airflow.providers.standard.operators.empty import EmptyOperator

with DAG(dag_id="legacy_export", schedule_interval="@daily",
         start_date=pendulum.datetime(2026, 3, 1, tz="UTC"), catchup=True, tags=["lab"]):
    EmptyOperator(task_id="export")
PY
docker compose exec -T airflow python /opt/airflow/tests/check_dags.py 2>/dev/null; echo "exit code $?"
sed -i 's/schedule_interval=/schedule=/' dags/legacy_export.py
docker compose exec -T airflow python /opt/airflow/tests/check_dags.py 2>/dev/null; echo "exit code $?"
sed -i 's/catchup=True/catchup=False/' dags/legacy_export.py
docker compose exec -T airflow python /opt/airflow/tests/check_dags.py 2>/dev/null; echo "exit code $?"`,
      check:
        "First run: «FAIL /opt/airflow/dags/legacy_export.py: TypeError: DAG.__init__() got an unexpected keyword argument 'schedule_interval'» and «exit code 1». Second run: «8 DAGs parsed», «FAIL legacy_export: catchup=True starts one run per missed day on unpause», «exit code 1». Third run: «OK» and «exit code 0».",
    },
    {
      title: 'The same job in Prefect 3',
      body: 'A Prefect flow is a Python function. «.map» is the fan-out, «retries» is on the task, and there is no DAG file, no scheduler and no metadata database to run it once: Prefect starts a temporary local server to record the run. Compare what you wrote in both tools, then run it with SF failing.',
      lessons: ['prefect-3', 'choosing-an-orchestrator'],
      shell: `docker compose build prefect
docker compose run --rm prefect python flow.py 2>&1 | grep -E "Retry|SUMMARY|Flow run .* Finished"
docker compose run --rm prefect python flow.py SF 2>&1 | grep -E "exhausted|Flow run .* Finished"`,
      check:
        "The first run prints «Retry 1/2 will start 1 second(s) from now» for NYC, then «SUMMARY: 4 cities, 7000 rides, attempts {'BLR': 1, 'LDN': 1, 'NYC': 2, 'SF': 1}» and «Finished in state Completed()». The SF run prints «Retries are exhausted» and «Finished in state Failed(…)». Prefect has no trigger rules: you write the «if» in Python.",
    },
  ],
  cleanup: [
    {
      title: 'Remove the containers, the volume and the Prefect image',
      body: '«--profile tools» includes the Prefect service, so Compose removes its image too. Airflow keeps its metadata inside the container, so removing the container removes the run history. The base images stay for other labs.',
      lessons: [],
      shell: `cd ~/de-labs/orchestration
docker compose --profile tools down -v --rmi local`,
      check:
        'The containers, the volume «delab-orchestration_pgdata», the network and the image «delab-orchestration-prefect» are removed.',
    },
  ],
  verify: verifyNothingLeft('orchestration'),
};
