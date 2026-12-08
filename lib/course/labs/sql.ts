/**
 * The SQL track's Docker lab: every pattern of the track on a real
 * PostgreSQL 18, with data that is the same on every machine.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-sql
services:
  db:
    image: postgres:18.7
    environment:
      POSTGRES_USER: lab
      POSTGRES_PASSWORD: lab
      POSTGRES_DB: lab
    ports:
      - "18432:5432"
    volumes:
      - ./schema.sql:/docker-entrypoint-initdb.d/01-schema.sql:ro
      - pgdata:/var/lib/postgresql
    healthcheck:
      # TCP, not the socket: during the first start the init server listens
      # on the socket only, so this turns healthy once the data is loaded.
      test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U lab -d lab"]
      interval: 2s
      timeout: 3s
      retries: 60
volumes:
  pgdata:`;

const Q = `#!/usr/bin/env sh
# Runs psql inside the lab's Postgres container.
#   ./q -c "SELECT 1"      one statement
#   ./q <<'SQL' ... SQL    a block of SQL
exec docker compose exec -T db psql -U lab -d lab -X -P pager=off "$@"`;

const SCHEMA = `-- Same seed, same data on every machine.
SELECT setseed(0.42);

-- 300,000 rides over 12 weeks in four cities.
CREATE TABLE rides (
  ride_id      bigint PRIMARY KEY,
  rider_id     int NOT NULL,
  driver_id    int NOT NULL,
  city         text NOT NULL,
  requested_at timestamptz NOT NULL,
  status       text NOT NULL,
  fare         numeric(8,2) NOT NULL
);
INSERT INTO rides
SELECT g,
       1 + floor(random() * 20000)::int,
       1 + floor(random() * 800)::int,
       (ARRAY['SF','NYC','LON','BLR'])[1 + floor(random() * 4)::int],
       TIMESTAMPTZ '2026-01-05 00:00+00' + random() * INTERVAL '84 days',
       CASE WHEN random() < 0.9 THEN 'completed' ELSE 'cancelled' END,
       round((5 + random() * 45)::numeric, 2)
FROM generate_series(1, 300000) AS g;
ANALYZE rides;

-- Small, hand-made tables: you can check every answer by eye.
CREATE TABLE sales (day date, amount int);
INSERT INTO sales VALUES ('2026-03-01', 10), ('2026-03-02', 20), ('2026-03-02', 30), ('2026-03-03', 40);

CREATE TABLE logins (user_id int, login_date date);
INSERT INTO logins VALUES
  (1,'2026-03-01'),(1,'2026-03-02'),(1,'2026-03-03'),(1,'2026-03-05'),(1,'2026-03-06'),
  (2,'2026-03-01'),(2,'2026-03-03'),(2,'2026-03-04'),(2,'2026-03-05'),(2,'2026-03-06'),(2,'2026-03-10'),
  (3,'2026-03-02'),(3,'2026-03-02'),(3,'2026-03-03');

CREATE TABLE payments_raw (payment_id text, amount numeric(8,2), status text, loaded_at timestamptz);
INSERT INTO payments_raw VALUES
  ('p1', 12.00, 'pending',  '2026-03-01 10:00+00'),
  ('p1', 12.00, 'captured', '2026-03-01 11:00+00'),
  ('p2', 30.50, 'captured', '2026-03-01 10:00+00'),
  ('p3',  8.25, 'pending',  '2026-03-01 10:00+00'),
  ('p3',  8.25, 'refunded', '2026-03-02 09:00+00'),
  ('p3',  8.25, 'refunded', '2026-03-02 09:00+00');

CREATE TABLE driver_revenue (city text, driver text, revenue int);
INSERT INTO driver_revenue VALUES
  ('SF','ana',900),('SF','bo',700),('SF','cy',700),('SF','di',500),
  ('NYC','ed',800),('NYC','fu',600),('NYC','gi',400);

CREATE TABLE employees (id int PRIMARY KEY, name text, manager_id int);
INSERT INTO employees VALUES
  (1,'Asha',NULL),(2,'Ben',1),(3,'Chen',1),(4,'Dev',2),(5,'Eli',2),(6,'Fay',4),(7,'Gus',6);

CREATE TABLE promos (code text, rider_id int);
INSERT INTO promos VALUES ('WELCOME', 1), ('SPRING', 2), ('UNUSED', NULL);
CREATE TABLE riders (rider_id int PRIMARY KEY);
INSERT INTO riders SELECT generate_series(1, 5);

-- An app funnel: open, search, request, complete. Fewer users at each stage.
CREATE TABLE app_events (user_id int, event text, ts timestamptz);
INSERT INTO app_events
SELECT u, e.event, TIMESTAMPTZ '2026-03-01 08:00+00' + (u || ' minutes')::interval + (e.n || ' seconds')::interval
FROM generate_series(1, 5000) AS u
CROSS JOIN LATERAL (
  SELECT 'open' AS event, 0 AS n
  UNION ALL SELECT 'search', 10 WHERE u % 10 < 7
  UNION ALL SELECT 'request', 20 WHERE u % 10 < 4
  UNION ALL SELECT 'complete', 30 WHERE u % 10 < 3
) AS e;
-- Some users open the app twice: count users, not events.
INSERT INTO app_events SELECT user_id, 'open', ts + interval '1 hour' FROM app_events WHERE event = 'open' AND user_id % 3 = 0;`;

export const LAB: DockerLab = {
  track: 'sql',
  title: 'Every SQL pattern on a real PostgreSQL 18',
  scenario:
    'You join the rides team. The analysts ask for streaks, deduplicated payments, top drivers, retention and a funnel, and one dashboard query is slow. You answer each on a real Postgres with 300,000 rides, read the plans, and fall into the traps on purpose so you can name them in a loop.',
  minutes: 75,
  images: [{ ref: 'postgres:18.7', why: 'PostgreSQL 18, the same engine as the runnable editor.' }],
  memoryGb: 1,
  ports: [
    {
      port: 18432,
      what: 'Postgres, for a desktop client such as DBeaver (user and password «lab»)',
    },
  ],
  files: [
    {
      name: 'compose.yaml',
      about: 'One Postgres 18 service that loads «schema.sql» on its first start.',
      content: COMPOSE,
    },
    { name: 'q', about: 'A small wrapper that runs «psql» inside the container.', content: Q },
    {
      name: 'schema.sql',
      about: 'The tables: 300,000 generated rides and small hand-made tables.',
      content: SCHEMA,
    },
  ],
  steps: [
    {
      title: 'Start Postgres and load the data',
      body: '«docker compose up --wait» starts the database and waits until its health check passes. On the first start the official image runs every file in «/docker-entrypoint-initdb.d», so «schema.sql» builds the tables. The data lives in a named volume, so it survives a restart until you remove the volume.',
      lessons: [],
      shell: `chmod +x q
docker compose up -d --wait
./q -c "SELECT count(*) AS rides, count(DISTINCT rider_id) AS riders, min(requested_at)::date AS first_day, max(requested_at)::date AS last_day FROM rides"`,
      check: `«Container delab-sql-db-1 Healthy», then one row: «300000» rides, «20000» riders, from «2026-01-05» to «2026-03-29». If the wait times out on a slow disk, run «docker compose logs db» and look for «database system is ready to accept connections».`,
    },
    {
      title: 'Window functions: a running total and the previous ride',
      body: 'A window function computes over related rows without collapsing them. Here each city gets a running revenue total by day, and each day is compared with the day before using «LAG». The «PARTITION BY» restarts the total for every city.',
      lessons: ['window-functions'],
      shell: `./q <<'SQL'
WITH daily AS (
  SELECT city, requested_at::date AS day, sum(fare) AS revenue
  FROM rides
  WHERE status = 'completed' AND requested_at < '2026-01-08'
  GROUP BY city, requested_at::date
)
SELECT city, day, revenue,
       sum(revenue) OVER (PARTITION BY city ORDER BY day) AS running,
       revenue - lag(revenue) OVER (PARTITION BY city ORDER BY day) AS vs_yesterday
FROM daily
WHERE city IN ('SF', 'NYC')
ORDER BY city, day;
SQL`,
      check:
        'Six rows: three days for NYC, then three for SF. «running» grows inside each city and starts again for the next city. «vs_yesterday» is empty on the first day of each city, because «LAG» has no row before it.',
    },
    {
      title: 'Break it: two rows on the same day',
      kind: 'break',
      body: 'With «ORDER BY» and no frame, a window uses «RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW». «RANGE» treats rows with the same sort key as peers and adds them together. «ROWS» counts physical rows. The table «sales» has two rows on 2 March.',
      lessons: ['window-functions'],
      predict:
        'The sales are 10, 20, 30 and 40, and 20 and 30 are both on 2 March. What does the default running total show on the second row?',
      shell: `./q <<'SQL'
SELECT day, amount,
       sum(amount) OVER (ORDER BY day) AS default_range,
       sum(amount) OVER (ORDER BY day ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS rows_frame
FROM sales
ORDER BY day, amount;
SQL`,
      check:
        '«default_range» is 10, 60, 60, 100: both 2 March rows see each other. «rows_frame» is 10, 30, 60, 100. In an interview, say which frame you mean, and add a tie-breaker to «ORDER BY» when you need one row at a time.',
    },
    {
      title: 'Gaps and islands: login streaks',
      body: 'Subtract a row number from each date. Consecutive dates give the same result, so that result names the island. Remove duplicate days first: two logins on one day would give two row numbers for the same date and split the streak.',
      lessons: ['gaps-and-islands'],
      predict:
        'User 3 logged in twice on 2 March and once on 3 March. Without «DISTINCT», how many streaks would user 3 get?',
      shell: `./q <<'SQL'
WITH days AS (
  SELECT DISTINCT user_id, login_date FROM logins
), grouped AS (
  SELECT user_id, login_date,
         login_date - (row_number() OVER (PARTITION BY user_id ORDER BY login_date))::int AS island
  FROM days
)
SELECT user_id, min(login_date) AS streak_start, max(login_date) AS streak_end, count(*) AS days
FROM grouped
GROUP BY user_id, island
ORDER BY user_id, streak_start;
SQL`,
      check:
        'User 1 has streaks of 3 and 2 days. User 2 has 1, 4 and 1. User 3 has one streak of 2 days. Without «DISTINCT», user 3 shows two streaks, because the duplicate row shifts the row numbers.',
    },
    {
      title: 'Deduplicate, then top N per group with ties',
      body: 'The payment feed loads some payments more than once, and a later load can correct the status. Keep the latest row per «payment_id» with «ROW_NUMBER». Then rank drivers per city: «ROW_NUMBER», «RANK» and «DENSE_RANK» differ only on ties, and SF has a tie at 700.',
      lessons: ['dedup-and-top-n'],
      shell: `./q <<'SQL'
SELECT payment_id, amount, status
FROM (
  SELECT *, row_number() OVER (PARTITION BY payment_id ORDER BY loaded_at DESC) AS rn
  FROM payments_raw
) AS latest
WHERE rn = 1
ORDER BY payment_id;

SELECT city, driver, revenue,
       row_number() OVER w AS row_number,
       rank()       OVER w AS rank,
       dense_rank() OVER w AS dense_rank
FROM driver_revenue
WINDOW w AS (PARTITION BY city ORDER BY revenue DESC)
ORDER BY city, revenue DESC, driver;
SQL`,
      check:
        'Three payments: «p1 captured», «p2 captured», «p3 refunded». In SF, «bo» and «cy» both earn 700: «row_number» gives them 2 and 3, «rank» gives both 2 and then jumps to 4, «dense_rank» gives both 2 and then 3. «Top 2 drivers» has three answers for SF. Ask which one the business wants.',
    },
    {
      title: 'Break it: NOT IN meets a NULL',
      kind: 'break',
      body: 'One promo code is not assigned yet, so its «rider_id» is NULL. «x NOT IN (list)» is true only when «x» differs from every value, and comparing with NULL is unknown, never true. So one NULL in the list makes the whole filter return nothing.',
      lessons: ['query-performance'],
      predict:
        'Riders 1 to 5 exist, and riders 1 and 2 have a promo code. How many riders have no promo code, by «NOT IN»?',
      shell: `./q <<'SQL'
SELECT count(*) AS not_in FROM riders WHERE rider_id NOT IN (SELECT rider_id FROM promos);
SELECT count(*) AS not_exists FROM riders r WHERE NOT EXISTS (SELECT 1 FROM promos p WHERE p.rider_id = r.rider_id);
SQL`,
      check:
        '«not_in» is 0, which is wrong. «not_exists» is 3, which is right. Prefer «NOT EXISTS» or a «LEFT JOIN … WHERE p.rider_id IS NULL». An anti-join with NULLs is a classic follow-up question.',
    },
    {
      title: 'Funnel and weekly retention',
      body: 'A funnel counts distinct users at each stage, not events: some users open the app twice. Retention groups riders by the week of their first ride (the cohort) and asks what share rode again in later weeks.',
      lessons: ['cohorts-and-funnels'],
      shell: `./q <<'SQL'
SELECT count(*) FILTER (WHERE event = 'open') AS open_events,
       count(DISTINCT user_id) FILTER (WHERE event = 'open') AS opened,
       count(DISTINCT user_id) FILTER (WHERE event = 'search') AS searched,
       count(DISTINCT user_id) FILTER (WHERE event = 'request') AS requested,
       count(DISTINCT user_id) FILTER (WHERE event = 'complete') AS completed
FROM app_events;

WITH firsts AS (
  SELECT rider_id, date_trunc('week', min(requested_at))::date AS cohort
  FROM rides GROUP BY rider_id
), activity AS (
  SELECT DISTINCT r.rider_id, f.cohort,
         ((date_trunc('week', r.requested_at)::date - f.cohort) / 7) AS week_n
  FROM rides r JOIN firsts f USING (rider_id)
)
SELECT cohort, count(*) FILTER (WHERE week_n = 0) AS riders,
       round(100.0 * count(*) FILTER (WHERE week_n = 1) / count(*) FILTER (WHERE week_n = 0), 1) AS w1_pct,
       round(100.0 * count(*) FILTER (WHERE week_n = 2) / count(*) FILTER (WHERE week_n = 0), 1) AS w2_pct
FROM activity
GROUP BY cohort
ORDER BY cohort
LIMIT 4;
SQL`,
      check:
        'The funnel shows «open_events» 6666 against «opened» 5000: counting events would inflate the top by a third. The users drop from 5000 to 3500, 2000 and 1500. Retention shows four cohorts: 14321, 4071, 1144 and 331 riders, each with about 71 to 73% riding again in week 1. The first cohort is the largest because most riders take a first ride early in a 12-week window, so compare percentages, never raw counts.',
    },
    {
      title: 'Recursive CTE: the chain of command',
      body: 'A recursive CTE has an anchor row and a part that joins back to the CTE until no new rows come. Here it walks up from Gus to the CEO and builds the path.',
      lessons: ['recursive-ctes'],
      shell: `./q <<'SQL'
WITH RECURSIVE chain AS (
  SELECT id, name, manager_id, 0 AS depth, name AS path
  FROM employees WHERE name = 'Gus'
  UNION ALL
  SELECT e.id, e.name, e.manager_id, c.depth + 1, c.path || ' -> ' || e.name
  FROM employees e JOIN chain c ON e.id = c.manager_id
)
SELECT depth, name, path FROM chain ORDER BY depth;
SQL`,
      check: 'Five rows, ending at depth 4 with the path «Gus -> Fay -> Dev -> Ben -> Asha».',
    },
    {
      title: 'Break it: a cycle in the hierarchy',
      kind: 'break',
      body: 'Bad source data makes Ben report to Gus. Now the walk goes Gus, Fay, Dev, Ben, Gus and never ends. The time-out stops it after two seconds. The «CYCLE» clause (Postgres 14 and later) marks the row that closes the loop and stops there.',
      lessons: ['recursive-ctes'],
      predict:
        'What happens to the first query when the data has a loop and the query has no guard?',
      shell: `./q -c "UPDATE employees SET manager_id = 7 WHERE name = 'Ben'"
./q <<'SQL'
SET statement_timeout = '2s';
WITH RECURSIVE chain AS (
  SELECT id, name, manager_id FROM employees WHERE name = 'Gus'
  UNION ALL
  SELECT e.id, e.name, e.manager_id FROM employees e JOIN chain c ON e.id = c.manager_id
)
SELECT count(*) FROM chain;
SQL
./q <<'SQL'
WITH RECURSIVE chain AS (
  SELECT id, name, manager_id FROM employees WHERE name = 'Gus'
  UNION ALL
  SELECT e.id, e.name, e.manager_id FROM employees e JOIN chain c ON e.id = c.manager_id
) CYCLE id SET is_cycle USING seen
SELECT name, is_cycle FROM chain;
SQL
./q -c "UPDATE employees SET manager_id = 1 WHERE name = 'Ben'"`,
      check:
        'The first query fails with «canceling statement due to statement timeout». The second lists Gus, Fay, Dev, Ben and then Gus again with «is_cycle» true. The last line puts Ben back under Asha.',
    },
    {
      title: 'GROUPING SETS and ROLLUP: totals in one pass',
      body: '«ROLLUP (city, status)» gives each city and status, a subtotal per city, and a grand total, in one scan. «GROUPING(col)» is 1 on rows where that column was rolled up, so you can label totals instead of showing NULL.',
      lessons: ['grouping-sets-rollup-cube'],
      shell: `./q <<'SQL'
SELECT CASE WHEN grouping(city) = 1 THEN 'ALL' ELSE city END AS city,
       CASE WHEN grouping(status) = 1 THEN 'ALL' ELSE status END AS status,
       count(*) AS rides
FROM rides
WHERE city IN ('SF', 'LON')
GROUP BY ROLLUP (city, status)
ORDER BY grouping(city), city, grouping(status), status;
SQL`,
      check:
        'Seven rows: «cancelled», «completed» and «ALL» for LON (74708), the same for SF (75141), and one «ALL / ALL» row of 149849, the two city totals added.',
    },
    {
      title: 'Read a plan, then add an index',
      body: '«EXPLAIN ANALYZE» runs the query and shows the plan with real row counts and time. Without an index, Postgres reads every row («Seq Scan») and throws most away («Rows Removed by Filter»). With a B-tree index on «rider_id», it jumps to the few matching rows.',
      lessons: ['indexes-and-procedures', 'execution-plans-and-cbo'],
      shell: `./q -c "EXPLAIN (ANALYZE, COSTS OFF) SELECT ride_id, fare FROM rides WHERE rider_id = 4242"
./q -c "CREATE INDEX rides_rider_idx ON rides (rider_id)"
./q -c "EXPLAIN (ANALYZE, COSTS OFF) SELECT ride_id, fare FROM rides WHERE rider_id = 4242"`,
      check:
        'The first plan shows «Parallel Seq Scan on rides» with «Rows Removed by Filter: 99997» in each of three processes, about 300,000 rows read to find 9. After the index, the plan shows «Bitmap Index Scan on rides_rider_idx» and «Execution Time» drops from about 11 ms to about 0.1 ms. Your times differ; the ratio is the point.',
    },
    {
      title: 'Break it: a function on the indexed column',
      kind: 'break',
      body: 'An index on «requested_at» stores timestamps in order. «requested_at::date» is a different value: it even depends on the session time zone. So Postgres cannot use the index for it and scans everything. A range on the raw column is «sargable»: the planner can search the index for it.',
      lessons: ['query-performance', 'indexes-and-procedures'],
      predict: 'Both queries return the same rides. Which one can use the index on «requested_at»?',
      shell: `./q -c "CREATE INDEX rides_requested_idx ON rides (requested_at)"
./q -c "EXPLAIN (ANALYZE, COSTS OFF) SELECT count(*) FROM rides WHERE requested_at::date = DATE '2026-02-01'"
./q -c "EXPLAIN (ANALYZE, COSTS OFF) SELECT count(*) FROM rides WHERE requested_at >= '2026-02-01' AND requested_at < '2026-02-02'"`,
      check:
        'The cast version shows a «Seq Scan» with «Filter: ((requested_at)::date = …)». The range version shows an index scan on «rides_requested_idx» and runs many times faster. Rewrite the predicate, or build an expression index on exactly the expression you query.',
    },
    {
      title: 'Break it: stale statistics fool the planner',
      kind: 'break',
      body: 'The planner chooses plans from statistics that «ANALYZE» collects. A new table with automatic «ANALYZE» turned off has none, so the planner falls back to a fixed guess. Compare its estimate («rows=») with the real count («actual rows=»), then analyse and look again.',
      lessons: ['execution-plans-and-cbo'],
      shell: `./q <<'SQL'
CREATE TABLE rides_stage (LIKE rides) WITH (autovacuum_enabled = off);
INSERT INTO rides_stage SELECT * FROM rides;
EXPLAIN (ANALYZE, TIMING OFF) SELECT * FROM rides_stage WHERE city = 'SF';
ANALYZE rides_stage;
EXPLAIN (ANALYZE, TIMING OFF) SELECT * FROM rides_stage WHERE city = 'SF';
SQL`,
      check:
        'Before «ANALYZE», the plan says «rows=959» against «actual rows=75141»: a guess that is 78 times too low. After it, the estimate is «rows=75140», and the plan changes too (a plain «Seq Scan» instead of a parallel one). Bad estimates are how a planner picks a nested loop over a hash join. After a big load, analyse before you query.',
    },
  ],
  cleanup: [
    {
      title: 'Remove the containers, the network and the data volume',
      body: '«down -v» removes the volume too, so the next «up» starts from an empty database and loads the schema again.',
      lessons: [],
      shell: `cd ~/de-labs/sql
docker compose down -v`,
      check:
        '«Container delab-sql-db-1 Removed», «Volume delab-sql_pgdata Removed» and «Network delab-sql_default Removed».',
    },
    {
      title: 'Check what Docker still holds on disk',
      body: 'The lab image stays on disk so the next lab starts fast: many labs use «postgres:18.7». To free the space, remove it with the commented line.',
      lessons: [],
      shell: `docker system df
# docker image rm postgres:18.7`,
      check:
        '«docker system df» shows the images, and «0» active containers and volumes for this lab.',
    },
  ],
  verify: verifyNothingLeft('sql'),
};
