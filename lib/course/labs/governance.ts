/**
 * The governance track's Docker lab: a classification scan, access roles and
 * functional roles, a masking view, row-level security, a view that leaks
 * around it, pgaudit, an access review, and retention with a legal hold. All
 * on one PostgreSQL 18 with the pgaudit extension.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-governance
services:
  db:
    build: .
    command:
      - postgres
      - -c
      - shared_preload_libraries=pgaudit
      - -c
      - pgaudit.role=auditor
      - -c
      - pgaudit.log=role,ddl
      - -c
      - "log_line_prefix=%m user=%u "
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
volumes:
  pgdata:`;

const DOCKERFILE = `FROM postgres:18.7
# pgaudit writes structured audit lines to the server log. Managed Postgres (Cloud SQL, RDS, Azure) offers the same extension.
RUN apt-get update \\
 && apt-get install -y --no-install-recommends postgresql-18-pgaudit \\
 && rm -rf /var/lib/apt/lists/*`;

const Q = `#!/usr/bin/env sh
# Runs psql as the lab owner (a superuser): ./q -c "SELECT 1"
exec docker compose exec -T db psql -U lab -d lab -X -P pager=off "$@"`;

const PSQL_AS = `#!/usr/bin/env sh
# Runs psql as another database user: ./psql-as priya -c "SELECT 1"
user="$1"
shift
exec docker compose exec -T db psql -U "$user" -d lab -X -P pager=off "$@"`;

const SEED = `SELECT setseed(0.42);
CREATE EXTENSION pgaudit;
CREATE SCHEMA rides;
CREATE SCHEMA gov;

-- 600 riders in three regions.
CREATE TABLE rides.riders (
  rider_id int PRIMARY KEY,
  name text NOT NULL,
  email text,
  phone text,
  region text NOT NULL
);
INSERT INTO rides.riders
SELECT n,
       (ARRAY['Asha', 'Ravi', 'Meera', 'Bruno', 'Lucia', 'Sam', 'Zoya', 'Arjun', 'Ana', 'Jo'])[1 + n % 10] || ' ' || n,
       lower((ARRAY['asha', 'ravi', 'meera', 'bruno', 'lucia', 'sam', 'zoya', 'arjun', 'ana', 'jo'])[1 + n % 10])
         || n || '@' || (ARRAY['corp.in', 'mail.com.br', 'mail.com'])[1 + n % 3],
       CASE n % 3
         WHEN 0 THEN '+91 9' || lpad(((n * 7919) % 1000000000)::text, 9, '0')
         WHEN 1 THEN '+55 11 9' || lpad(((n * 7919) % 100000000)::text, 8, '0')
         ELSE '+1 415 5' || lpad(((n * 7919) % 1000000)::text, 6, '0')
       END,
       (ARRAY['IN', 'BR', 'US'])[1 + n % 3]
FROM generate_series(1, 600) AS n;

-- 10 trips per rider over two years. A quarter of the pickup notes hold a phone number.
CREATE TABLE rides.trips (
  trip_id bigserial PRIMARY KEY,
  rider_id int NOT NULL REFERENCES rides.riders,
  region text NOT NULL,
  trip_date date NOT NULL,
  fare_usd numeric(8,2) NOT NULL,
  pickup_note text
);
INSERT INTO rides.trips (rider_id, region, trip_date, fare_usd, pickup_note)
SELECT r.rider_id, r.region,
       DATE '2024-07-01' + (g * 73 + r.rider_id * 11) % 730,
       round((3 + random() * 30)::numeric, 2),
       CASE g % 4 WHEN 0 THEN 'call me on ' || r.phone WHEN 1 THEN 'gate 2, blue car' END
FROM rides.riders r, generate_series(1, 10) AS g;

-- Governance metadata: tags, who may see which region, and legal holds.
CREATE TABLE gov.column_tags (
  table_name text, column_name text, tag text, source text,
  PRIMARY KEY (table_name, column_name, tag)
);
CREATE TABLE gov.region_access (role_name text NOT NULL, region text NOT NULL);
INSERT INTO gov.region_access VALUES ('priya', 'IN'), ('bruno', 'BR'), ('sam', 'US'), ('fraud', '*');
CREATE TABLE gov.legal_holds (
  hold_id int PRIMARY KEY, case_ref text, rider_id int, from_date date, to_date date, released_at date
);
INSERT INTO gov.legal_holds VALUES
  (1, 'CASE-2025-114', 7, '2024-07-01', '2024-12-31', NULL),
  (2, 'CASE-2025-114', 8, '2024-07-01', '2024-12-31', NULL),
  (3, 'CASE-2024-009', 9, '2024-07-01', '2024-12-31', '2025-03-01');`;

const SCAN = `-- A classification scan: for each text column, the share of non-empty values
-- that contain an email or a phone number. At 80% or more, tag it pii.
-- From 30% to 80%, ask a steward to review it.
CREATE OR REPLACE FUNCTION gov.scan(schema_name text)
RETURNS TABLE (table_name text, column_name text, email_share numeric, phone_share numeric, verdict text)
LANGUAGE plpgsql AS $$
DECLARE c record;
BEGIN
  FOR c IN SELECT k.table_name AS t, k.column_name AS col
           FROM information_schema.columns k
           WHERE k.table_schema = schema_name AND k.data_type = 'text'
           ORDER BY 1, 2 LOOP
    RETURN QUERY EXECUTE format(
      'SELECT %L::text, %L::text,
              round(avg((v ~ ''[^@ ]+@[^@ ]+[.][a-z]{2,}'')::int), 2),
              round(avg((v ~ ''[+][0-9][0-9 ]{8,16}[0-9]'')::int), 2),
              NULL::text
       FROM (SELECT %I AS v FROM %I.%I WHERE %I IS NOT NULL AND %I <> '''' LIMIT 1000) s',
      c.t, c.col, c.col, schema_name, c.t, c.col, c.col);
  END LOOP;
END $$;

CREATE TEMP TABLE scan_result AS
SELECT s.table_name, s.column_name, s.email_share, s.phone_share,
       CASE WHEN greatest(s.email_share, s.phone_share) >= 0.8 THEN 'pii'
            WHEN greatest(s.email_share, s.phone_share) >= 0.3 THEN 'review'
            ELSE '-' END AS verdict
FROM gov.scan('rides') s;

INSERT INTO gov.column_tags
SELECT table_name, column_name, verdict, 'scanner' FROM scan_result WHERE verdict <> '-';

SELECT * FROM scan_result ORDER BY 1, 2;`;

const ROLES = `-- Access roles say WHAT: privileges on objects.
CREATE ROLE trips_read NOLOGIN;
CREATE ROLE pii_read NOLOGIN;
GRANT USAGE ON SCHEMA rides, gov TO trips_read, pii_read;
GRANT SELECT ON rides.trips, gov.region_access TO trips_read;
GRANT SELECT ON rides.riders TO pii_read;

-- Functional roles say WHO: jobs. They hold access roles, never object grants.
CREATE ROLE analyst NOLOGIN IN ROLE trips_read;
CREATE ROLE support NOLOGIN IN ROLE trips_read, pii_read;
CREATE ROLE fraud NOLOGIN IN ROLE trips_read, pii_read;

-- People get functional roles only.
CREATE ROLE priya LOGIN IN ROLE analyst;
CREATE ROLE bruno LOGIN IN ROLE analyst;
CREATE ROLE sam LOGIN IN ROLE support;
CREATE ROLE farah LOGIN IN ROLE fraud;

-- The role that pgaudit watches: every read of a table it may read is logged.
CREATE ROLE auditor NOLOGIN;
GRANT SELECT ON rides.riders TO auditor;`;

const MASK = `-- Masks run on every read and decide per user what a column shows.
CREATE FUNCTION gov.mask_email(email text) RETURNS text
LANGUAGE sql STABLE AS $$
  SELECT CASE WHEN pg_has_role(current_user, 'pii_read', 'MEMBER') THEN email
              ELSE left(email, 1) || '***@' || split_part(email, '@', 2) END
$$;

CREATE FUNCTION gov.mask_phone(phone text) RETURNS text
LANGUAGE sql STABLE AS $$
  SELECT CASE WHEN pg_has_role(current_user, 'pii_read', 'MEMBER') THEN phone
              ELSE '******' || right(phone, 4) END
$$;

-- Everyone reads riders through this view; only pii_read may read the table.
CREATE VIEW rides.riders_v AS
SELECT rider_id, name, region, gov.mask_email(email) AS email, gov.mask_phone(phone) AS phone
FROM rides.riders;
GRANT SELECT ON rides.riders_v TO trips_read;`;

const RLS = `-- One row policy, driven by the mapping table gov.region_access.
-- A role sees a trip when it is, or is a member of, a role mapped to the
-- trip's region or to '*'.
ALTER TABLE rides.trips ENABLE ROW LEVEL SECURITY;

CREATE POLICY trips_by_region ON rides.trips FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM gov.region_access a
    JOIN pg_roles r ON r.rolname = a.role_name
    WHERE pg_has_role(current_user, r.oid, 'MEMBER')
      AND (a.region = trips.region OR a.region = '*')
  )
);`;

const RETENTION = `-- Retention: trips are kept 365 days. The review date is fixed so the
-- numbers do not depend on today's date.
\\set cutoff '''2025-06-30'''

SELECT count(*) AS expired_trips FROM rides.trips WHERE trip_date < :cutoff;
SELECT count(*) AS expired_but_held
FROM rides.trips t
WHERE t.trip_date < :cutoff
  AND EXISTS (SELECT 1 FROM gov.legal_holds h
              WHERE h.released_at IS NULL AND h.rider_id = t.rider_id
                AND t.trip_date BETWEEN h.from_date AND h.to_date);

-- The job: delete what expired, except what an open legal hold covers.
DELETE FROM rides.trips t
WHERE t.trip_date < :cutoff
  AND NOT EXISTS (SELECT 1 FROM gov.legal_holds h
                  WHERE h.released_at IS NULL AND h.rider_id = t.rider_id
                    AND t.trip_date BETWEEN h.from_date AND h.to_date);

-- Deleted is not gone: the old row versions stay in the file until VACUUM.
DO $$ BEGIN PERFORM pg_stat_force_next_flush(); END $$;
SELECT n_live_tup AS live_rows, n_dead_tup AS dead_rows
FROM pg_stat_user_tables WHERE relid = 'rides.trips'::regclass;
VACUUM rides.trips;
DO $$ BEGIN PERFORM pg_stat_force_next_flush(); END $$;
SELECT n_live_tup AS live_rows, n_dead_tup AS dead_rows
FROM pg_stat_user_tables WHERE relid = 'rides.trips'::regclass;

-- Prove it: nothing older than the cut-off is left outside a hold.
SELECT count(*) AS too_old_and_not_held
FROM rides.trips t
WHERE t.trip_date < :cutoff
  AND NOT EXISTS (SELECT 1 FROM gov.legal_holds h
                  WHERE h.released_at IS NULL AND h.rider_id = t.rider_id
                    AND t.trip_date BETWEEN h.from_date AND h.to_date);`;

export const LAB: DockerLab = {
  track: 'governance',
  title: 'Classify, mask, filter, audit and expire a rides warehouse',
  scenario:
    'You join a ride-hailing company two weeks before an audit. Every analyst can read every rider’s email and phone, nobody knows which columns hold personal data, there is no record of who reads what, and trips from 2024 are still here although legal has a hold on some of them. You scan for personal data, build access roles, mask columns, filter rows by region, find the view that leaks around it, switch on audit logging, run an access review, and expire old data without breaking the legal hold.',
  minutes: 60,
  images: [
    {
      ref: 'postgres:18.7',
      why: 'The warehouse. The lab builds it again with the pgaudit extension added.',
    },
  ],
  memoryGb: 1,
  ports: [],
  standIn:
    'PostgreSQL stands in for Snowflake, BigQuery and Databricks. Its roles, row-level security, views and pgaudit show the same ideas as their access roles, row access policies, masking policies and access history, with different syntax. The lessons give the syntax of each platform. What it cannot show: tag-based masking that attaches a policy to a tag, and a managed access history view; here you build both by hand.',
  files: [
    {
      name: 'compose.yaml',
      about:
        'PostgreSQL 18 with pgaudit loaded, the seed data, and a log line that names the user.',
      content: COMPOSE,
    },
    {
      name: 'Dockerfile',
      about: 'Adds the pgaudit extension to the official PostgreSQL image.',
      content: DOCKERFILE,
    },
    { name: 'q', about: 'Runs «psql» as the lab owner, a superuser.', content: Q },
    { name: 'psql-as', about: 'Runs «psql» as another database user.', content: PSQL_AS },
    {
      name: 'seed.sql',
      about: 'Riders, trips, the region mapping and the legal holds.',
      content: SEED,
    },
    {
      name: 'scan.sql',
      about: 'A classification scan that scores each text column and writes tags.',
      content: SCAN,
    },
    { name: 'roles.sql', about: 'Access roles, functional roles and people.', content: ROLES },
    {
      name: 'mask.sql',
      about: 'Masking functions and the riders view that applies them.',
      content: MASK,
    },
    { name: 'rls.sql', about: 'The row policy on trips, driven by a mapping table.', content: RLS },
    {
      name: 'retention.sql',
      about: 'The retention job with the legal hold check, and its proof.',
      content: RETENTION,
    },
  ],
  steps: [
    {
      title: 'Start the warehouse',
      body: 'Compose builds PostgreSQL with pgaudit, then loads 600 riders and 6,000 trips over two years on the first start. Right now there is one user, the owner, and no rule about who may read what.',
      lessons: ['governance-foundations'],
      shell: `chmod +x q psql-as
docker compose up -d --build --wait
./q -c "SELECT region, count(*) AS riders FROM rides.riders GROUP BY 1 ORDER BY 1"
./q -c "SELECT count(*) AS trips, min(trip_date), max(trip_date) FROM rides.trips"
./q -c "SELECT extname, extversion FROM pg_extension WHERE extname = 'pgaudit'"`,
      check:
        'The build adds pgaudit to «postgres:18.7» and the container turns «Healthy». Then 200 riders in each of «BR», «IN» and «US», «6000» trips from «2024-07-01» to «2026-06-30», and «pgaudit | 18.1» (a newer 18.x is fine).',
    },
    {
      title: 'Find the personal data with a scan',
      body: 'Nobody labelled these tables. The scan reads up to 1,000 non-empty values of each text column and scores the share that holds an email or a phone number. At 80% or more it tags the column «pii»; from 30% to 80% it asks a steward to review. Then a steward looks at the review column and decides.',
      lessons: ['classification-and-tags'],
      predict:
        'The pickup notes are free text, and some of them say «call me on» and a number. Will the scan tag the column, ignore it, or ask a person?',
      shell: `./q < scan.sql
./q <<'SQL'
-- The steward reads a sample and confirms: free text with phone numbers is personal data.
SELECT pickup_note FROM rides.trips WHERE pickup_note LIKE 'call%' LIMIT 2;
UPDATE gov.column_tags SET tag = 'pii', source = 'steward'
WHERE table_name = 'trips' AND column_name = 'pickup_note' AND tag = 'review';
SELECT * FROM gov.column_tags ORDER BY 1, 2;
SQL`,
      check:
        'The scan prints six rows. «riders.email» has an email share of «1.00» and «riders.phone» a phone share of «1.00»: both tagged «pii» by the scanner. «trips.pickup_note» has a phone share of «0.40», in the review band, so the scanner did not decide. The steward sees notes such as «call me on +55 11 900007919», changes the tag to «pii» with the source «steward», and the tags table ends with three «pii» columns. Free text is where personal data hides from schema-based rules.',
    },
    {
      title: 'Access roles, functional roles, people',
      body: 'Grant privileges to access roles (what), access roles to functional roles (which job), and functional roles to people. Nobody gets a grant on a table directly. Then ask the question every auditor asks: who can read the raw rider table?',
      lessons: ['access-control-models'],
      shell: `./q < roles.sql > /dev/null
./psql-as priya -c "SELECT count(*) FROM rides.riders"
./q <<'SQL'
SELECT r.rolname AS person,
       has_table_privilege(r.rolname, 'rides.riders', 'SELECT') AS raw_riders,
       has_table_privilege(r.rolname, 'rides.trips', 'SELECT') AS trips,
       r.rolsuper AS superuser
FROM pg_roles r WHERE r.rolcanlogin ORDER BY 1;
SQL`,
      check:
        'Priya gets «ERROR: permission denied for table riders»: default deny works. The review table shows «farah» and «sam» with «raw_riders» true through their functional roles, «priya» and «bruno» with trips only, and «lab» with everything because it is a superuser. Superusers skip every permission check, so keep them out of daily work.',
    },
    {
      title: 'Mask the columns',
      body: 'Analysts still need riders, without the email and the phone. A masking function decides on every read what each user sees, and a view applies it. Only «pii_read» may read the table itself. This view runs with its owner’s rights on purpose, so analysts can read through it without a grant on the table: that is also why it must do the masking itself.',
      lessons: ['masking-and-row-policies'],
      shell: `./q < mask.sql > /dev/null
./psql-as priya -c "SELECT rider_id, region, email, phone FROM rides.riders_v ORDER BY rider_id LIMIT 3"
./psql-as sam -c "SELECT rider_id, region, email, phone FROM rides.riders_v ORDER BY rider_id LIMIT 3"`,
      check:
        'Priya sees «r***@mail.com.br» and «******7919»; Sam, in support, sees «ravi1@mail.com.br» and «+55 11 900007919». Same view, same query, different answers by role. The rule lives in one function, so a new tool or a new dashboard gets it too.',
    },
    {
      title: 'One row policy for every region',
      body: 'Each analyst may see trips of their own region only. Instead of one view per region, one row policy reads the mapping table «gov.region_access», which names people or functional roles and a region, or «*» for all. Adding a region or a person is an insert, not a new view.',
      lessons: ['masking-and-row-policies', 'access-control-models'],
      shell: `./q < rls.sql
for u in priya bruno sam farah; do
  echo "== $u"
  ./psql-as $u -At -c "SELECT region || ' ' || count(*) FROM rides.trips GROUP BY region ORDER BY region"
done`,
      check:
        '«priya» sees «IN 2000», «bruno» «BR 2000», «sam» «US 2000», and «farah» all three regions, because her functional role «fraud» maps to «*». One policy and four rows of mapping replace four views.',
    },
    {
      title: 'Break it: the dashboard view that leaks',
      kind: 'break',
      body: 'An admin builds a daily summary view for the ops dashboard and grants it to everyone who reads trips. A plain PostgreSQL view checks permissions as its owner, and here the owner is a superuser, which row policies never apply to. A table owner skips them too, unless the table forces them.',
      lessons: ['masking-and-row-policies'],
      predict: 'Priya may see India only. How many regions will she see through the new view?',
      shell: `./q <<'SQL'
CREATE VIEW rides.trips_daily AS
SELECT region, trip_date, count(*) AS trips, sum(fare_usd) AS revenue
FROM rides.trips GROUP BY region, trip_date;
GRANT SELECT ON rides.trips_daily TO trips_read;
SQL
./psql-as priya -c "SELECT region, sum(trips) AS trips FROM rides.trips_daily GROUP BY 1 ORDER BY 1"
./q -c "ALTER VIEW rides.trips_daily SET (security_invoker = true)"
./psql-as priya -c "SELECT region, sum(trips) AS trips FROM rides.trips_daily GROUP BY 1 ORDER BY 1"`,
      check:
        'Through the plain view Priya sees «BR», «IN» and «US», 2000 trips each: the view read the table as its superuser owner and the row policy never ran. After «security_invoker = true» she sees «IN 2000» only. Test every view as a restricted user before you grant it.',
    },
    {
      title: 'Turn on the audit trail',
      body: 'pgaudit has two modes. Session audit logs classes of statements for everyone: here, role changes and DDL. Object audit logs every statement that touches a table that the role «auditor» may read: here, the raw riders table. Each line names the user, the object and the statement. In production the log goes to a separate account that the database admins cannot delete from.',
      lessons: ['audit-trails'],
      shell: `./psql-as sam -c "SELECT email FROM rides.riders_v WHERE rider_id = 42"
./psql-as farah -c "SELECT count(*) FROM rides.riders WHERE region = 'IN'"
./psql-as bruno -c "SELECT count(*) FROM rides.trips"
docker compose logs --no-log-prefix db | grep 'AUDIT: OBJECT' | tail -3
docker compose logs --no-log-prefix db | grep -c 'AUDIT: SESSION'`,
      check:
        'Sam gets «meera42@corp.in», Farah «200», Bruno «2000». The last three object lines are Sam’s two reads through «rides.riders_v» and Farah’s direct read, each as «AUDIT: OBJECT,…,READ,SELECT,TABLE,rides.riders» with «user=sam» or «user=farah» and the statement. Reads through the masking view count as reads of the table, even when the values were masked: the trail records what was touched, not what was shown. Bruno’s read of trips is not there, because «auditor» has no grant on trips: you choose what to watch. The last number counts the session lines for DDL and grants, a few dozen.',
    },
    {
      title: 'Run an access review',
      body: 'Each quarter the owner of the rider data gets three facts: who can read the raw table, through which role, and when each person last used it. Then they act. Here Sam moved from support to marketing analytics, so his access to raw personal data must end, and the change itself lands in the audit trail.',
      lessons: ['audit-trails', 'access-control-models'],
      shell: `./q <<'SQL'
-- Who reaches pii_read, and through which chain of roles?
WITH RECURSIVE chain AS (
  SELECT r.oid AS role_oid, r.rolname::text AS person, r.rolname::text AS path
  FROM pg_roles r WHERE r.rolcanlogin AND NOT r.rolsuper
  UNION ALL
  SELECT m.roleid, c.person, c.path || ' > ' || g.rolname
  FROM chain c
  JOIN pg_auth_members m ON m.member = c.role_oid
  JOIN pg_roles g ON g.oid = m.roleid
)
SELECT person, path FROM chain WHERE role_oid = 'pii_read'::regrole ORDER BY person;
SQL
echo "-- reads of raw rider data, per user, from the audit log:"
docker compose logs --no-log-prefix db | grep 'AUDIT: OBJECT' | grep -o 'user=[a-z]*' | sort | uniq -c
./q -c "REVOKE support FROM sam" -c "GRANT analyst TO sam"
./q -At -c "SELECT 'sam can read raw riders: ' || has_table_privilege('sam', 'rides.riders', 'SELECT')"
docker compose logs --no-log-prefix db | grep -E 'ROLE,(REVOKE|GRANT) ROLE' | cut -d' ' -f4-`,
      check:
        'The chains are «farah > fraud > pii_read» and «sam > support > pii_read». The read counts come from the audit log, for example «1 user=farah», «1 user=priya» and «2 user=sam»; your numbers grow with each query you ran. After the change, «sam can read raw riders: false», and the trail holds «ROLE,REVOKE ROLE,,,REVOKE support FROM sam» and «ROLE,GRANT ROLE,,,GRANT analyst TO sam», with «user=lab» as the author. That is the evidence an auditor asks for.',
    },
    {
      title: 'Expire old trips, but keep the legal hold',
      body: 'The retention schedule keeps trips for 365 days. Legal has an open hold on riders 7 and 8 for the second half of 2024, and a released hold on rider 9. The job deletes what expired, skips what an open hold covers, and then proves that nothing too old is left. Watch what a delete leaves behind until VACUUM: the same is true of table-format snapshots, time travel and backups.',
      lessons: ['retention-and-legal-hold'],
      predict: 'How many expired trips must the job keep, and why is rider 9 not one of them?',
      shell: `./q < retention.sql`,
      check:
        '«expired_trips» is «2992» and «expired_but_held» is «6»: the trips of riders 7 and 8 in late 2024. Rider 9’s hold was released in March 2025, so those trips expire normally. «DELETE 2986», then «live_rows 3014» and «dead_rows 2986»: the deleted rows are still in the table file. After «VACUUM», «dead_rows» is «0». The proof query returns «0». Snapshots, time travel and backups behave like the dead rows: deletion is done only when they are gone too.',
    },
  ],
  cleanup: [
    {
      title: 'Remove the containers, the volume and the built image',
      body: 'The roles, policies and audit settings live in the database volume. The built image is local to this lab.',
      lessons: [],
      shell: `cd ~/de-labs/governance
docker compose down -v --rmi local`,
      check:
        'Docker removes the container, the network, the volume «delab-governance_pgdata» and the image «delab-governance-db». The verify commands print «No containers left», «No volumes left», «No networks left» and «No lab images left».',
    },
  ],
  verify: verifyNothingLeft('governance'),
};
