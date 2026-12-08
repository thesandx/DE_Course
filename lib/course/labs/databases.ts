/**
 * The database foundations track's Docker lab: a Postgres primary and a
 * streaming replica, to see MVCC, the WAL, isolation, replication, B-tree
 * splits, partition pruning and logical decoding with your own eyes.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-databases
services:
  primary:
    image: postgres:18.7
    environment:
      POSTGRES_USER: lab
      POSTGRES_PASSWORD: lab
      POSTGRES_DB: lab
    # logical: the WAL also carries what logical decoding (CDC) needs.
    command: ["postgres", "-c", "wal_level=logical", "-c", "max_wal_senders=10", "-c", "max_replication_slots=10"]
    volumes:
      - ./primary-init.sh:/docker-entrypoint-initdb.d/01-replication.sh:ro
      - ./:/lab:ro
      - primary:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U lab -d lab"]
      interval: 2s
      timeout: 3s
      retries: 60
  replica:
    image: postgres:18.7
    depends_on:
      primary:
        condition: service_healthy
    user: postgres
    environment:
      PGPASSWORD: replpass
    entrypoint: ["bash", "/replica-start.sh"]
    volumes:
      - ./replica-start.sh:/replica-start.sh:ro
      - replica:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U lab -d lab"]
      interval: 2s
      timeout: 3s
      retries: 60
volumes:
  primary:
  replica:`;

const PRIMARY_INIT = `# Runs once, on the primary's first start: a role that may replicate,
# and a pg_hba.conf line that lets it connect for replication.
psql -v ON_ERROR_STOP=1 -U lab -d lab -c "CREATE ROLE replicator WITH REPLICATION LOGIN PASSWORD 'replpass'"
echo "host replication replicator all scram-sha-256" >> "$PGDATA/pg_hba.conf"`;

const REPLICA_START = `#!/bin/bash
# On the first start, copy the primary with pg_basebackup. -R writes
# standby.signal and primary_conninfo, so this copy starts as a replica.
set -e
DATA=/var/lib/postgresql/18/docker
if [ ! -s "$DATA/PG_VERSION" ]; then
  echo "Cloning the primary with pg_basebackup"
  pg_basebackup -h primary -U replicator -D "$DATA" -X stream -R
  chmod 700 "$DATA"
fi
exec postgres -D "$DATA"`;

const Q = `#!/usr/bin/env sh
# Runs psql in one of the lab's containers.
#   ./q primary -c "SELECT 1"
#   ./q replica <<'SQL' ... SQL
svc=$1; shift
exec docker compose exec -T "$svc" psql -U lab -d lab -X -P pager=off "$@"`;

const LOST_UPDATE = `-- One "app" that reads a balance, thinks for a moment, then writes it back.
-- Run two of these at once to see a lost update. Variables: name, amt, iso.
BEGIN ISOLATION LEVEL :iso;
SELECT balance AS b FROM accounts WHERE id = 2 \\gset
\\echo session :name read :b
SELECT pg_sleep(1.5) \\gset
UPDATE accounts SET balance = :b + :amt WHERE id = 2;
COMMIT;
\\echo session :name done`;

export const LAB: DockerLab = {
  track: 'databases',
  title: 'Inside Postgres: MVCC, the WAL and a live replica',
  scenario:
    'Your team extracts data from a production Postgres and keeps hitting odd problems: a lost update, a replica that lags, a disk that fills up overnight. You run a primary and a streaming replica, then make each problem happen on purpose and explain it from the system catalogue.',
  minutes: 80,
  images: [{ ref: 'postgres:18.7', why: 'The primary and the replica, both PostgreSQL 18.' }],
  memoryGb: 1,
  ports: [],
  files: [
    {
      name: 'compose.yaml',
      about: 'A primary with logical WAL, and a replica that clones it on first start.',
      content: COMPOSE,
    },
    {
      name: 'primary-init.sh',
      about: 'Creates the «replicator» role and allows it in «pg_hba.conf».',
      content: PRIMARY_INIT,
    },
    {
      name: 'replica-start.sh',
      about: 'Runs «pg_basebackup -R» once, then starts Postgres as a standby.',
      content: REPLICA_START,
    },
    {
      name: 'q',
      about: 'Runs «psql» in the container you name: «./q primary» or «./q replica».',
      content: Q,
    },
    {
      name: 'lost-update.sql',
      about: 'A read, a pause and a write: half of a lost-update race.',
      content: LOST_UPDATE,
    },
  ],
  steps: [
    {
      title: 'Start a primary and a streaming replica',
      body: 'The replica starts only when the primary is healthy. On its first start it copies the primary with «pg_basebackup -R» and then streams the write-ahead log (WAL) from it. «pg_stat_replication» on the primary lists every connected standby.',
      lessons: ['replication-and-consistency'],
      shell: `chmod +x q
docker compose up -d --wait
./q primary -c "SELECT application_name, state, sync_state FROM pg_stat_replication"
./q replica -c "SELECT pg_is_in_recovery()"`,
      check:
        'Both containers report «Healthy». The primary shows one row: «walreceiver | streaming | async». The replica answers «t»: it is in recovery, which means it replays WAL and does not accept writes.',
    },
    {
      title: 'Read a query plan from the bottom up',
      body: 'A plan is a tree. Rows flow from the leaves (scans) up through joins and aggregates. Read it from the most indented line upwards. Here Postgres scans both tables, builds a hash table on the smaller one, and joins by probing it.',
      lessons: ['query-execution'],
      shell: `./q primary <<'SQL'
CREATE TABLE accounts (id int PRIMARY KEY, owner text, balance int NOT NULL);
INSERT INTO accounts SELECT g, 'user' || g, 100 FROM generate_series(1, 100000) g;
CREATE TABLE transfers (id bigserial PRIMARY KEY, account_id int, amount int);
INSERT INTO transfers (account_id, amount) SELECT 1 + g % 1000, g % 50 FROM generate_series(1, 200000) g;
ANALYZE;
EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF)
SELECT a.owner, sum(t.amount) FROM transfers t JOIN accounts a ON a.id = t.account_id
GROUP BY a.owner ORDER BY 2 DESC LIMIT 3;
SQL`,
      check:
        'A tree with «Limit» at the top, then «Sort», an aggregate, a «Hash Join» and two scans at the bottom. The scan of «accounts» feeds the «Hash» node: Postgres hashes the table it expects to be smaller and probes it with each transfer.',
    },
    {
      title: 'MVCC: an UPDATE writes a new row version',
      body: 'Postgres never changes a row in place. An «UPDATE» writes a new version and marks the old one dead with «xmax». «ctid» is the physical place of a row version, and «xmin» is the transaction that wrote it. Readers see the version that matches their snapshot, so readers never block writers. Dead versions stay until «VACUUM» clears them.',
      lessons: ['transactions-mvcc-wal'],
      predict: 'After the update, will the row with «id = 1» still be at the same «ctid»?',
      shell: `./q primary <<'SQL'
SELECT ctid, xmin, xmax, balance FROM accounts WHERE id = 1;
UPDATE accounts SET balance = balance + 1 WHERE id = 1;
SELECT ctid, xmin, xmax, balance FROM accounts WHERE id = 1;
UPDATE accounts SET balance = balance + 1 WHERE id <= 20000;
SELECT pg_stat_force_next_flush();
SELECT n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname = 'accounts';
VACUUM accounts;
SELECT pg_stat_force_next_flush();
SELECT n_live_tup, n_dead_tup, pg_size_pretty(pg_relation_size('accounts')) AS size FROM pg_stat_user_tables WHERE relname = 'accounts';
SQL`,
      check:
        'The «ctid» changes, in our run from «(0,1)» to «(635,155)», a page near the end of the table, and «xmin» becomes a new transaction id. After the bulk update, «n_dead_tup» is 20001. After «VACUUM» it is 0, but the table size does not shrink: «VACUUM» makes the space reusable, while «VACUUM FULL» rewrites the table under a heavy lock.',
    },
    {
      title: 'Break it: a lost update between two sessions',
      kind: 'break',
      body: 'Two sessions read the same balance (100), wait, and write back what they read plus their amount. Under the default «READ COMMITTED», session B waits for A’s row lock and then overwrites A’s change. Under «REPEATABLE READ», Postgres refuses B’s write, and the application must retry.',
      lessons: ['transactions-mvcc-wal'],
      predict:
        'A adds 10 and B adds 20 to a balance of 100. What is the final balance under READ COMMITTED?',
      shell: `./q primary -c "UPDATE accounts SET balance = 100 WHERE id = 2"
./q primary -v name=A -v amt=10 -v iso='READ COMMITTED' -f /lab/lost-update.sql &
sleep 0.5
./q primary -v name=B -v amt=20 -v iso='READ COMMITTED' -f /lab/lost-update.sql
wait
./q primary -c "SELECT balance AS read_committed FROM accounts WHERE id = 2"

./q primary -c "UPDATE accounts SET balance = 100 WHERE id = 2"
./q primary -v name=A -v amt=10 -v iso='REPEATABLE READ' -f /lab/lost-update.sql &
sleep 0.5
./q primary -v name=B -v amt=20 -v iso='REPEATABLE READ' -f /lab/lost-update.sql
wait
./q primary -c "SELECT balance AS repeatable_read FROM accounts WHERE id = 2"`,
      check:
        'Under READ COMMITTED the final balance is 120, not 130: A’s +10 is lost and no error was raised. Under REPEATABLE READ, B fails with «could not serialize access due to concurrent update» and the balance is 110: the error is the database telling you to retry. Better still, write «SET balance = balance + 10» or lock with «SELECT … FOR UPDATE».',
    },
    {
      title: 'Measure the WAL a load writes',
      body: 'Every change goes to the write-ahead log before it reaches the table, so a crash can be replayed and a replica can follow. A log sequence number (LSN) is a byte position in the WAL. The difference of two LSNs is how many bytes a load wrote.',
      lessons: ['transactions-mvcc-wal'],
      shell: `./q primary <<'SQL'
SELECT pg_current_wal_lsn() AS before \\gset
CREATE TABLE events (id bigint, payload text);
INSERT INTO events SELECT g, repeat('x', 100) FROM generate_series(1, 100000) g;
SELECT pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), :'before')) AS wal_written,
       pg_size_pretty(pg_relation_size('events')) AS table_size;
SQL`,
      check:
        'The WAL written is a little larger than the table itself (around 14 to 16 MB for a table of about 13 MB). The log holds every row plus its own headers. That is the price of durability and of replication.',
    },
    {
      title: 'B-trees: random keys split pages',
      body: 'A B-tree keeps keys in order. A key that is always the largest goes on the rightmost page, which Postgres fills almost full before it splits. A random key lands in the middle of a full page and splits it in half, so the index grows bigger and the WAL grows too. Postgres 18 adds «uuidv7()», a UUID that starts with the time.',
      lessons: ['btree-vs-lsm'],
      predict:
        'Both tables hold 200,000 UUIDs. Which primary key index is bigger: random UUIDs (v4) or time-ordered UUIDs (v7)?',
      shell: `./q primary <<'SQL'
CREATE TABLE ids_v4 (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), n int);
CREATE TABLE ids_v7 (id uuid PRIMARY KEY DEFAULT uuidv7(), n int);
INSERT INTO ids_v4 (n) SELECT g FROM generate_series(1, 200000) g;
INSERT INTO ids_v7 (n) SELECT g FROM generate_series(1, 200000) g;
SELECT relname, pg_size_pretty(pg_relation_size(oid)) AS index_size
FROM pg_class WHERE relname IN ('ids_v4_pkey', 'ids_v7_pkey') ORDER BY relname;
SQL`,
      check:
        'The v4 index is clearly bigger: 8384 kB against 6184 kB in our run. Random inserts leave pages about 70% full. An LSM-tree (RocksDB, Cassandra) avoids in-place page splits altogether: it appends to memory and sorted files and merges them later, trading read work and compaction for fast writes.',
    },
    {
      title: 'Partition pruning',
      body: 'A partitioned table is one logical table made of several physical tables. With a filter on the partition key, the planner skips the partitions that cannot match. This is how a time-partitioned fact table answers «last 7 days» without reading a year.',
      lessons: ['partitioning-and-sharding'],
      shell: `./q primary <<'SQL'
CREATE TABLE rides (id bigint, ride_date date NOT NULL, fare int) PARTITION BY RANGE (ride_date);
CREATE TABLE rides_2026_01 PARTITION OF rides FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
CREATE TABLE rides_2026_02 PARTITION OF rides FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');
CREATE TABLE rides_2026_03 PARTITION OF rides FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');
INSERT INTO rides SELECT g, DATE '2026-01-01' + (g % 90), g % 40 FROM generate_series(1, 90000) g;
EXPLAIN (COSTS OFF) SELECT sum(fare) FROM rides WHERE ride_date >= '2026-02-10' AND ride_date < '2026-02-17';
SQL`,
      check:
        'The plan scans only «rides_2026_02». The January and March partitions do not appear at all: the planner pruned them. A filter on another column, or a function on «ride_date», would scan all three.',
    },
    {
      title: 'Read your write on the replica',
      body: 'Replication here is asynchronous: the primary commits first and ships the WAL after. Usually the replica is milliseconds behind. The lag views show how far, in bytes and in time.',
      lessons: ['replication-and-consistency', 'extracting-from-production'],
      shell: `./q primary -c "INSERT INTO accounts VALUES (100001, 'new user', 50)"
sleep 1
./q replica -c "SELECT id, owner, balance FROM accounts WHERE id = 100001"
./q primary -c "SELECT application_name, pg_wal_lsn_diff(sent_lsn, replay_lsn) AS bytes_behind, replay_lag FROM pg_stat_replication"`,
      check:
        'The replica returns the new row. «bytes_behind» is 0 or close to it, and «replay_lag» is a few milliseconds or empty when idle. Read replicas are how you extract from production without loading the primary.',
    },
    {
      title: 'Break it: write to the replica, then stop it',
      kind: 'break',
      body: 'A standby refuses writes. Then you stop the replica, keep writing to the primary, and start it again: it catches up by replaying the WAL it missed. While it is down, a read from it would be stale. That is the read-your-writes problem behind many «the report is missing my order» bugs.',
      lessons: ['replication-and-consistency'],
      shell: `./q replica -c "INSERT INTO accounts VALUES (100002, 'nope', 1)"
docker compose stop replica
./q primary -c "INSERT INTO accounts SELECT g, 'late' || g, 1 FROM generate_series(200001, 250000) g"
docker compose start replica
sleep 5
./q replica -c "SELECT count(*) AS late_rows FROM accounts WHERE id > 200000"`,
      check:
        'The insert fails with «cannot execute INSERT in a read-only transaction». After the restart, the replica shows «late_rows» 50000: it replayed the WAL it missed. The primary kept that WAL because the replica was still connected recently; a replica away for too long needs a replication slot or a fresh copy.',
    },
    {
      title: 'Break it: synchronous replication chooses consistency',
      kind: 'break',
      body: 'With «synchronous_standby_names», a commit waits until a standby confirms it. No committed write can be lost with the primary, but when the standby is down, every write waits. That is the C-or-A choice of CAP, and the latency half of PACELC, on one setting. «timeout» stops the client after 5 seconds.',
      lessons: ['cap-and-pacelc'],
      predict: 'The only synchronous standby is stopped. What happens to an INSERT on the primary?',
      shell: `./q primary -c "ALTER SYSTEM SET synchronous_standby_names = '*'" -c "SELECT pg_reload_conf()"
docker compose stop replica
timeout 5 ./q primary -c "INSERT INTO accounts VALUES (300000, 'waits', 1)" || echo "INSERT still waiting after 5 s"
./q primary -c "ALTER SYSTEM RESET synchronous_standby_names" -c "SELECT pg_reload_conf()"
docker compose start replica
sleep 3
./q primary -c "SELECT owner FROM accounts WHERE id = 300000"`,
      check:
        '«INSERT still waiting after 5 s»: the primary chose consistency over availability. After the setting is reset, the waiting commit finishes, and the row «waits» exists. It was written locally all along, and only the acknowledgement was held back.',
    },
    {
      title: 'CDC: read changes straight from the WAL',
      body: 'Logical decoding turns WAL records into row changes. A replication slot remembers how far a consumer has read, so no change is missed between runs. Debezium and every CDC tool do exactly this, with a nicer output plugin than «test_decoding».',
      lessons: ['extracting-from-production'],
      shell: `./q primary <<'SQL'
SELECT 'slot created' FROM pg_create_logical_replication_slot('cdc', 'test_decoding');
INSERT INTO accounts VALUES (400000, 'cdc user', 10);
UPDATE accounts SET balance = 20 WHERE id = 400000;
DELETE FROM accounts WHERE id = 400000;
SELECT data FROM pg_logical_slot_get_changes('cdc', NULL, NULL);
SQL`,
      check:
        'Nine lines: each statement ran in its own transaction, so you get three «BEGIN … COMMIT» pairs around an «INSERT» with every column, an «UPDATE» with the new balance 20, and a «DELETE» with only the key. Reading again returns nothing new: the slot moved forward.',
    },
    {
      title: 'Break it: a forgotten slot holds the WAL',
      kind: 'break',
      body: 'A slot keeps every WAL file its consumer has not read yet. If the consumer dies and nobody notices, the WAL grows until the disk is full and the primary stops. Monitor the bytes each slot retains, and set «max_slot_wal_keep_size» as a safety limit.',
      lessons: ['extracting-from-production'],
      shell: `./q primary <<'SQL'
INSERT INTO events SELECT g, repeat('y', 200) FROM generate_series(1, 100000) g;
SELECT slot_name, active, pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS retained
FROM pg_replication_slots;
SELECT pg_drop_replication_slot('cdc');
SELECT count(*) AS slots_left FROM pg_replication_slots;
SQL`,
      check:
        'The slot «cdc» is not active and retains about 26 MB, which grows with every write. After «pg_drop_replication_slot», «slots_left» is 0. In an incident review, a stale slot is a common root cause of a full disk.',
    },
  ],
  cleanup: [
    {
      title: 'Remove both databases, the network and the volumes',
      body: '«down -v» removes the primary’s and the replica’s data volumes, so nothing of the lab stays on disk.',
      lessons: [],
      shell: `cd ~/de-labs/databases
docker compose down -v`,
      check:
        '«Container delab-databases-replica-1 Removed», «Container delab-databases-primary-1 Removed», both volumes and the network removed.',
    },
    {
      title: 'Check what Docker still holds on disk',
      body: 'Other labs use «postgres:18.7» too, so the image stays. Remove it with the commented line when you are done with the labs.',
      lessons: [],
      shell: `docker system df
# docker image rm postgres:18.7`,
      check: '«docker system df» shows no containers and no volumes from this lab.',
    },
  ],
  verify: verifyNothingLeft('databases'),
};
