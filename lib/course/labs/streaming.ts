/**
 * The streaming track's Docker lab: three Kafka 4.4 brokers in KRaft mode,
 * Kafka UI, Python producers and consumers, and Debezium CDC from Postgres.
 * Keys, replication and min.insync.replicas, controller failover, delivery
 * guarantees, both rebalance protocols, watermarks and deduplication state.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-streaming
x-kafka: &kafka
  image: apache/kafka:4.4.0
  environment: &kafka-env
    CLUSTER_ID: MkU3OEVBNTcwNTJENDM2Qk
    KAFKA_PROCESS_ROLES: broker,controller
    KAFKA_CONTROLLER_QUORUM_VOTERS: 1@kafka-1:9093,2@kafka-2:9093,3@kafka-3:9093
    KAFKA_LISTENERS: PLAINTEXT://:9092,CONTROLLER://:9093
    KAFKA_CONTROLLER_LISTENER_NAMES: CONTROLLER
    KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT
    KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 3
    KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: 3
    KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: 2
    KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS: 0
    KAFKA_HEAP_OPTS: -Xmx400m -Xms400m
  healthcheck:
    test: ["CMD-SHELL", "/opt/kafka/bin/kafka-broker-api-versions.sh --bootstrap-server localhost:9092 > /dev/null 2>&1"]
    interval: 5s
    timeout: 10s
    retries: 30
services:
  kafka-1:
    <<: *kafka
    environment:
      <<: *kafka-env
      KAFKA_NODE_ID: 1
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://kafka-1:9092
  kafka-2:
    <<: *kafka
    environment:
      <<: *kafka-env
      KAFKA_NODE_ID: 2
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://kafka-2:9092
  kafka-3:
    <<: *kafka
    environment:
      <<: *kafka-env
      KAFKA_NODE_ID: 3
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://kafka-3:9092
  ui:
    image: kafbat/kafka-ui:v1.5.1
    environment:
      KAFKA_CLUSTERS_0_NAME: delab
      KAFKA_CLUSTERS_0_BOOTSTRAPSERVERS: kafka-1:9092,kafka-2:9092,kafka-3:9092
    ports:
      - "18084:8080"
    depends_on:
      kafka-1:
        condition: service_healthy
  app:
    build: .
    image: delab-streaming-app
    working_dir: /app
    volumes:
      - ./app:/app:ro
      - state:/state
    profiles: ["tools"]
  db:
    image: postgres:18.7
    command: postgres -c wal_level=logical
    environment:
      POSTGRES_USER: lab
      POSTGRES_PASSWORD: lab
      POSTGRES_DB: lab
    volumes:
      - ./cdc_seed.sql:/docker-entrypoint-initdb.d/01-seed.sql:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U lab -d lab"]
      interval: 2s
      timeout: 3s
      retries: 60
    profiles: ["cdc"]
  connect:
    image: quay.io/debezium/connect:3.7.1.Final
    environment:
      BOOTSTRAP_SERVERS: kafka-1:9092,kafka-2:9092,kafka-3:9092
      GROUP_ID: delab-connect
      CONFIG_STORAGE_TOPIC: connect_configs
      OFFSET_STORAGE_TOPIC: connect_offsets
      STATUS_STORAGE_TOPIC: connect_status
      HEAP_OPTS: -Xmx512m -Xms512m
    ports:
      - "18085:8083"
    depends_on:
      db:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-fs", "http://localhost:8083/connectors"]
      interval: 5s
      timeout: 5s
      retries: 40
    profiles: ["cdc"]
volumes:
  state:`;

const DOCKERFILE = `FROM python:3.13-slim
RUN pip install --no-cache-dir confluent-kafka==2.16.2`;

const KAFKA = `#!/usr/bin/env sh
# Runs a Kafka command-line tool inside the first running broker, connected to all three.
tool=$1; shift
broker=$(docker compose ps --status running --services | grep '^kafka-' | sort | head -1)
docker compose exec -T "$broker" /opt/kafka/bin/"$tool" --bootstrap-server kafka-1:9092,kafka-2:9092,kafka-3:9092 "$@" 2>&1 \\
  | grep -v "Couldn't resolve server"`;

const RUN = `#!/usr/bin/env sh
# Runs one of the lab's Python programs in the app container.
docker compose run --rm -T app python "$@" 2>&1 | grep --line-buffered -v " Container \\| Volume \\|GETPID\\|Coordinator load in progress\\|Failed to resolve"`;

const PRODUCE = `"""Produces ride events: requested, accepted and completed for each ride.

Usage: python produce.py <topic> <rides> [acks] [key]
  acks: all (default) or 1.   key: ride (default) or city.
Events of one ride share a key, so they land in one partition, in order.
"""

import json
import random
import sys

from confluent_kafka import Producer

topic, rides = sys.argv[1], int(sys.argv[2])
acks = sys.argv[3] if len(sys.argv) > 3 else "all"
key_by = sys.argv[4] if len(sys.argv) > 4 else "ride"
producer = Producer({
    "bootstrap.servers": "kafka-1:9092,kafka-2:9092,kafka-3:9092",
    "acks": acks,
    "enable.idempotence": acks == "all",  # The producer's own retries add no duplicates.
    "message.timeout.ms": 10000,
    "log_level": 3,  # Errors only.
})
random.seed(7)
cities = ["BLR", "SF", "LDN", "NYC"]
delivered, errors, partitions = 0, [], {}


def on_delivery(error, message) -> None:
    global delivered
    if error is not None:
        errors.append(error.str())
        return
    delivered += 1
    partitions.setdefault(message.partition(), 0)
    partitions[message.partition()] += 1


for i in range(rides):
    city = cities[i % 4]
    for step in ["requested", "accepted", "completed"]:
        event = {"event_id": f"r{i:05d}-{step}", "ride_id": f"r{i:05d}", "city": city, "step": step,
                 "fare": round(random.uniform(5, 50), 2)}
        key = event["ride_id"] if key_by == "ride" else city
        producer.produce(topic, key=key, value=json.dumps(event), on_delivery=on_delivery)
        producer.poll(0)
producer.flush(20)
print(f"acks={acks}, key={key_by}: delivered {delivered}, failed {len(errors)}")
if errors:
    print("first error:", errors[0])
print("messages per partition:", dict(sorted(partitions.items())))`;

const PROCESS = `"""Consumes ride events into a SQLite sink, commits offsets, and can crash on purpose.

Usage: python process.py <group> <commit: before|after> <sink: append|upsert> [crash_after]
The sink file lives in the «state» volume, so it survives a crash and a restart.
"""

import json
import os
import sqlite3
import sys

from confluent_kafka import Consumer

group, commit, sink = sys.argv[1], sys.argv[2], sys.argv[3]
crash_after = int(sys.argv[4]) if len(sys.argv) > 4 else -1
db = sqlite3.connect(f"/state/{group}.db")
db.execute("CREATE TABLE IF NOT EXISTS events (event_id TEXT" + (" PRIMARY KEY" if sink == "upsert" else "") + ")")

consumer = Consumer({
    "bootstrap.servers": "kafka-1:9092,kafka-2:9092,kafka-3:9092",
    "group.id": group,
    "auto.offset.reset": "earliest",
    "enable.auto.commit": False,  # This script decides when an offset counts as done.
    "session.timeout.ms": 6000,  # A crashed consumer keeps its partitions until this runs out.
    "log_level": 3,  # Errors only.
})
consumer.subscribe(["rides"])
handled, idle = 0, 0
while idle < (5 if handled else 30):  # Wait up to 30 s for partitions, then stop 5 s after the last event.
    batch = consumer.consume(num_messages=500, timeout=1.0)
    if not batch:
        idle += 1
        continue
    idle = 0
    if commit == "before":
        consumer.commit(asynchronous=False)  # At most once: the offsets move before the work is done.
    for message in batch:
        event = json.loads(message.value())
        verb = "INSERT OR IGNORE" if sink == "upsert" else "INSERT"
        db.execute(f"{verb} INTO events VALUES (?)", (event["event_id"],))
        db.commit()
        handled += 1
        if handled == crash_after:
            print(f"CRASH after {handled} events, in the middle of a batch", flush=True)
            os._exit(1)  # Like a pod killed by the out-of-memory killer: no cleanup, no commit.
    if commit == "after":
        consumer.commit(asynchronous=False)  # At least once: offsets move after the work is done.
consumer.close()
rows, distinct = db.execute("SELECT count(*), count(DISTINCT event_id) FROM events").fetchone()
print(f"handled {handled} events this run; sink has {rows} rows, {distinct} distinct; produced 30000")`;

const GROUP = `"""One consumer in the group «readers». Prints every change of its partitions.

Usage: python group.py <name> <seconds> [protocol]
  protocol: classic (default): every member stops while the group rebalances.
            consumer: Kafka 4's protocol (KIP-848): the broker moves only the partitions that change.
"""

import sys
import time

from confluent_kafka import Consumer

name, seconds = sys.argv[1], float(sys.argv[2])
protocol = sys.argv[3] if len(sys.argv) > 3 else "classic"
start = time.time()
config = {
    "bootstrap.servers": "kafka-1:9092,kafka-2:9092,kafka-3:9092",
    "group.id": f"readers-{protocol}",
    "auto.offset.reset": "earliest",
    "group.protocol": protocol,
    "log_level": 3,
}
if protocol == "classic":
    config["session.timeout.ms"] = 6000  # With the new protocol, the broker sets this.
consumer = Consumer(config)


def stamp() -> str:
    return f"{time.time() - start:4.1f}s {name}"


consumer.subscribe(
    ["rides"],
    on_assign=lambda c, parts: print(stamp(), "assigned", sorted(p.partition for p in parts), flush=True),
    on_revoke=lambda c, parts: print(stamp(), "revoked ", sorted(p.partition for p in parts), flush=True),
)
read = 0
while time.time() - start < seconds:
    read += len(consumer.consume(num_messages=500, timeout=0.5))
consumer.close()
print(stamp(), f"read {read} messages, then left the group", flush=True)`;

const WINDOWS = `"""Event time against arrival time, and a watermark that closes windows.

600 taps happen at one per second from 10:00:00 (10 one-minute windows of 60).
They arrive out of order: most up to 20 s late, six of them 150 s late.
"""

import json
import random
from datetime import datetime, timedelta

from confluent_kafka import Consumer, KafkaException, Producer
from confluent_kafka.admin import AdminClient, NewTopic

SERVERS = "kafka-1:9092,kafka-2:9092,kafka-3:9092"
START = datetime(2026, 3, 1, 10, 0, 0)
WATERMARK_DELAY = 30  # seconds: how long we wait for stragglers before we close a window

admin = AdminClient({"bootstrap.servers": SERVERS})
try:
    admin.create_topics([NewTopic("taps", 1, 3)])["taps"].result()  # One partition: one global order.
except KafkaException:
    pass  # The topic exists from an earlier run.
random.seed(11)
events = []
for i in range(600):
    delay = 150 if i in (55, 118, 179, 236, 300, 361) else random.uniform(0, 20)
    events.append({"tap": i, "event_time": i, "arrival": i + delay})
events.sort(key=lambda e: e["arrival"])
producer = Producer({"bootstrap.servers": SERVERS, "log_level": 3})
for event in events:
    producer.produce("taps", value=json.dumps(event))
producer.flush(10)

consumer = Consumer({"bootstrap.servers": SERVERS, "group.id": "windows", "auto.offset.reset": "earliest",
                     "log_level": 3})
consumer.subscribe(["taps"])
arrived = []
while len(arrived) < 600:
    arrived += [json.loads(m.value()) for m in consumer.consume(num_messages=600, timeout=2.0)]
consumer.close()

truth, by_arrival, by_event, emitted_at = {}, {}, {}, {}
watermark, late = -1.0, 0
for event in arrived:  # The stream, in the order it arrived.
    window = event["event_time"] // 60
    truth[window] = truth.get(window, 0) + 1
    by_arrival[int(event["arrival"] // 60)] = by_arrival.get(int(event["arrival"] // 60), 0) + 1
    if window in emitted_at:
        late += 1  # Its window was already closed and sent downstream.
    else:
        by_event[window] = by_event.get(window, 0) + 1
    watermark = max(watermark, event["event_time"] - WATERMARK_DELAY)
    for open_window in sorted(set(by_event) - set(emitted_at)):
        if watermark >= (open_window + 1) * 60:
            emitted_at[open_window] = event["arrival"]

print("window  truth  by arrival  by event time  closed at (arrival)")
for w in range(10):
    closed = f"{START + timedelta(seconds=emitted_at[w]):%H:%M:%S}" if w in emitted_at else "still open"
    print(f"{START + timedelta(minutes=w):%H:%M}   {truth[w]:>5}  {by_arrival.get(w, 0):>10}  "
          f"{by_event.get(w, 0):>13}  {closed}")
print(f"late events dropped: {late}")`;

const DEDUPE = `"""Drop duplicate payments with state that expires: the trade-off of a TTL.

5,000 payments. 10% are sent twice by a retrying client: most retries come within
30 s, but 50 come 10 minutes later. The deduper remembers each id for TTL seconds
of event time, then forgets it, so state stays small.
Usage: python dedupe.py <ttl_seconds>
"""

import json
import random
import sys

from confluent_kafka import Consumer, KafkaException, Producer
from confluent_kafka.admin import AdminClient, NewTopic

SERVERS = "kafka-1:9092,kafka-2:9092,kafka-3:9092"
ttl = int(sys.argv[1])
admin = AdminClient({"bootstrap.servers": SERVERS})
try:
    admin.create_topics([NewTopic("payments_raw", 1, 3)])["payments_raw"].result()
    random.seed(5)
    sends = []
    for i in range(5000):
        sends.append({"payment_id": f"p{i:05d}", "t": i * 0.5})
        if i % 10 == 0:
            retry_after = 600 if i % 100 == 0 else random.uniform(1, 30)
            sends.append({"payment_id": f"p{i:05d}", "t": i * 0.5 + retry_after})
    sends.sort(key=lambda s: s["t"])
    producer = Producer({"bootstrap.servers": SERVERS, "log_level": 3})
    for send in sends:
        producer.produce("payments_raw", key=send["payment_id"], value=json.dumps(send))
    producer.flush(10)
except KafkaException:
    pass  # Produced by an earlier run: read the same stream again.

consumer = Consumer({"bootstrap.servers": SERVERS, "group.id": f"dedupe-{ttl}", "auto.offset.reset": "earliest",
                     "log_level": 3})
consumer.subscribe(["payments_raw"])
seen: dict[str, float] = {}  # payment_id -> event time last seen: the operator's state
passed, dropped, peak, idle = [], 0, 0, 0
while idle < 3:
    batch = consumer.consume(num_messages=1000, timeout=1.0)
    idle = 0 if batch else idle + 1
    for message in batch:
        send = json.loads(message.value())
        now = send["t"]
        seen = {pid: t for pid, t in seen.items() if now - t <= ttl}  # Expire old state.
        if send["payment_id"] in seen:
            dropped += 1
        else:
            passed.append(send["payment_id"])
        seen[send["payment_id"]] = now
        peak = max(peak, len(seen))
consumer.close()
print(f"TTL {ttl:>4} s: received {len(passed) + dropped}, dropped {dropped} duplicates, "
      f"passed {len(passed)} ({len(passed) - len(set(passed))} duplicates slipped through), "
      f"state peaked at {peak} ids")`;

const CDC = `"""Prints the change events Debezium wrote for the drivers table."""

import json

from confluent_kafka import Consumer

consumer = Consumer({"bootstrap.servers": "kafka-1:9092,kafka-2:9092,kafka-3:9092", "group.id": "cdc-reader",
                     "auto.offset.reset": "earliest", "log_level": 3})
consumer.subscribe(["cdc.public.drivers"])
OPS = {"r": "snapshot", "c": "insert", "u": "update", "d": "delete"}
idle = 0
while idle < 3:
    message = consumer.poll(2.0)
    if message is None:
        idle += 1
        continue
    key = json.loads(message.key()) if message.key() else None
    if message.value() is None:
        print(f"tombstone  key={key}  (lets a compacted topic forget this driver)")
        continue
    change = json.loads(message.value())
    before, after = change.get("before"), change.get("after")
    print(f"{OPS[change['op']]:<9} before={before and {k: before[k] for k in ('city', 'rating')}}  "
          f"after={after and {k: after[k] for k in ('city', 'rating')}}  lsn={change['source']['lsn']}")
consumer.close()`;

const CDC_SEED = `CREATE TABLE drivers (driver_id int PRIMARY KEY, name text, city text, rating numeric(3,2));
ALTER TABLE drivers REPLICA IDENTITY FULL;  -- Updates and deletes carry the whole old row.
INSERT INTO drivers VALUES (1, 'Asha', 'BLR', 4.80), (2, 'Ben', 'SF', 4.60), (3, 'Chen', 'LDN', 4.90);`;

const CONNECTOR = `{
  "name": "drivers-cdc",
  "config": {
    "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
    "plugin.name": "pgoutput",
    "database.hostname": "db",
    "database.port": "5432",
    "database.user": "lab",
    "database.password": "lab",
    "database.dbname": "lab",
    "topic.prefix": "cdc",
    "table.include.list": "public.drivers",
    "slot.name": "delab_drivers",
    "key.converter": "org.apache.kafka.connect.json.JsonConverter",
    "key.converter.schemas.enable": "false",
    "value.converter": "org.apache.kafka.connect.json.JsonConverter",
    "value.converter.schemas.enable": "false",
    "decimal.handling.mode": "string"
  }
}`;

export const LAB: DockerLab = {
  track: 'streaming',
  title: 'Kafka 4 in KRaft mode: lose a broker, lose a message, then stop both',
  scenario:
    'You run the ride-events platform on a three-broker Kafka cluster. You choose keys and see what a bad key does, kill the active controller and watch the cluster heal, crash consumers to see messages lost and doubled, compare the classic and the new rebalance protocol, window a late stream by event time, size a deduplication state, and stream a Postgres table’s changes with Debezium.',
  minutes: 100,
  images: [
    {
      ref: 'apache/kafka:4.4.0',
      why: 'Three brokers, each also a KRaft controller. No ZooKeeper.',
    },
    {
      ref: 'kafbat/kafka-ui:v1.5.1',
      why: 'A web UI for topics, partitions, consumer groups and messages.',
    },
    {
      ref: 'python:3.13-slim',
      why: 'The base of the app image: confluent-kafka 2.16.2 for the producers and consumers.',
    },
    { ref: 'postgres:18.7', why: 'The source database for change data capture.' },
    {
      ref: 'quay.io/debezium/connect:3.7.1.Final',
      why: 'Kafka Connect with the Debezium Postgres connector.',
    },
  ],
  memoryGb: 4,
  ports: [
    { port: 18084, what: 'Kafka UI, at http://localhost:18084' },
    { port: 18085, what: 'the Kafka Connect REST API, to register the connector' },
  ],
  files: [
    {
      name: 'compose.yaml',
      about:
        'Three combined broker-controllers, the UI, the app container, and Postgres with Connect under the «cdc» profile.',
      content: COMPOSE,
    },
    { name: 'Dockerfile', about: 'Python 3.13 with confluent-kafka pinned.', content: DOCKERFILE },
    {
      name: 'kafka',
      about: 'Runs a Kafka command-line tool inside the first running broker.',
      content: KAFKA,
    },
    { name: 'run', about: 'Runs one of the Python programs in the app container.', content: RUN },
    {
      name: 'app/produce.py',
      about: 'Produces three events per ride, keyed by ride or by city, with acks you choose.',
      content: PRODUCE,
    },
    {
      name: 'app/process.py',
      about: 'A consumer with manual commits, a SQLite sink, and a crash on demand.',
      content: PROCESS,
    },
    {
      name: 'app/group.py',
      about: 'One member of a consumer group that prints its partitions.',
      content: GROUP,
    },
    {
      name: 'app/windows.py',
      about: 'Tumbling windows by arrival time and by event time with a watermark.',
      content: WINDOWS,
    },
    {
      name: 'app/dedupe.py',
      about: 'Deduplication with state that expires after a TTL.',
      content: DEDUPE,
    },
    { name: 'app/cdc.py', about: 'Prints Debezium’s change events.', content: CDC },
    { name: 'cdc_seed.sql', about: 'The drivers table that Debezium captures.', content: CDC_SEED },
    {
      name: 'connector.json',
      about: 'The Debezium Postgres connector’s configuration.',
      content: CONNECTOR,
    },
  ],
  steps: [
    {
      title: 'Start three brokers in KRaft mode',
      body: 'Each broker is also a controller. The three controllers keep the cluster’s metadata in a Raft log and elect one leader; a majority, two of three, must be alive. That replaced ZooKeeper: Kafka 4 cannot run with it at all.',
      lessons: ['kraft-and-rebalancing', 'kafka-internals'],
      shell: `chmod +x kafka run
docker compose build app
docker compose up -d --wait
./kafka kafka-metadata-quorum.sh describe --status | grep -E "LeaderId|CurrentVoters"`,
      check:
        'Three containers «Healthy». «LeaderId» is 1, 2 or 3, and «CurrentVoters» lists all three controllers on port 9093.',
      ui: 'Open http://localhost:18084. The cluster «delab» shows 3 brokers online.',
    },
    {
      title: 'Create topics with replication',
      body: '«rides» and «rides-by-city» have 6 partitions, each copied to 3 brokers, and «min.insync.replicas=2»: a write with «acks=all» needs 2 copies before it counts. «payments» demands all 3. Each partition has one leader; the others follow, and the in-sync replicas (ISR) are those that are caught up.',
      lessons: ['kafka-internals'],
      shell: `./kafka kafka-topics.sh --create --topic rides --partitions 6 --replication-factor 3 --config min.insync.replicas=2
./kafka kafka-topics.sh --create --topic rides-by-city --partitions 6 --replication-factor 3 --config min.insync.replicas=2
./kafka kafka-topics.sh --create --topic payments --partitions 3 --replication-factor 3 --config min.insync.replicas=3
./kafka kafka-topics.sh --describe --topic rides | awk 'NR > 1 {print $3, $4, $5, $6, $7, $8, $9, $10}'`,
      check:
        '«Created topic» three times. Each of the 6 partitions of «rides» has a different leader among brokers 1, 2 and 3 (about two each), «Replicas» lists all three brokers, and «Isr» matches «Replicas»: every copy is in sync.',
    },
    {
      title: 'Produce keyed events',
      body: 'The producer hashes the key to pick a partition. All three events of a ride share the ride id as key, so they land in one partition, in order. Kafka guarantees order within a partition, never across partitions. «enable.idempotence» stops the producer’s own retries from writing a message twice.',
      lessons: ['kafka-internals', 'delivery-guarantees'],
      shell: `./run produce.py rides 10000`,
      check:
        '«acks=all, key=ride: delivered 30000, failed 0», and every partition gets about 5,000 messages: 4836, 5025, 5112, 4995, 5052 and 4980.',
    },
    {
      title: 'Break it: a key with four values',
      kind: 'break',
      body: 'Key the same events by city instead. There are only four cities, and the hash puts them in two of the six partitions. Two partitions take all the load, four sit empty, and no number of consumers can read faster than two.',
      lessons: ['kafka-internals'],
      predict: 'Four cities, six partitions. How many partitions get messages?',
      shell: `./run produce.py rides-by-city 10000 all city`,
      check:
        '«messages per partition: {0: 7500, 1: 22500}»: two partitions hold everything, and one of them holds three cities. Partitions 2 to 5 are empty.',
    },
    {
      title: 'Break it: lose the active controller',
      kind: 'break',
      body: 'Stop the broker that leads the controller quorum. The other two elect a new leader in a second or two, and partition leaders move off the dead broker. «rides-by-city» keeps accepting «acks=all» writes with 2 in-sync copies. «payments» asks for 3 and refuses them, until you settle for «acks=1»: one copy, which a second failure can lose. Then start the broker again and watch it rejoin the ISR.',
      lessons: ['kraft-and-rebalancing', 'kafka-internals', 'delivery-guarantees'],
      predict: 'Which of the three writes will fail?',
      shell: `leader=$(./kafka kafka-metadata-quorum.sh describe --status | awk '/^LeaderId/ {print $2}')
echo "stopping kafka-$leader, the controller leader"
docker compose stop kafka-$leader
sleep 3
./kafka kafka-metadata-quorum.sh describe --status | grep LeaderId
./kafka kafka-topics.sh --describe --topic rides | awk 'NR > 1 {print $3, $4, $5, $6, $9, $10}'
./run produce.py rides-by-city 1000
./run produce.py payments 100
./run produce.py payments 100 1
docker compose start kafka-$leader
sleep 15
./kafka kafka-topics.sh --describe --topic rides | awk 'NR > 1 {print $3, $4, $5, $6, $9, $10}'`,
      check:
        'A new «LeaderId» a few seconds after the stop. Every «Isr» lists only the two live brokers, and the dead broker leads nothing. «delivered 3000, failed 0» for «rides-by-city». For «payments» with «acks=all»: «delivered 0, failed 300» and «Local: Message timed out»: the broker refused each write because only 2 of the 3 required copies were in sync, until the producer’s 10-second timeout. With «acks=1»: «delivered 300». After the restart, every «Isr» lists all three brokers again.',
    },
    {
      title: 'Break it: commit first, crash, lose messages',
      kind: 'break',
      body: 'The consumer reads 500 messages, commits their offsets, then writes them to its sink. It crashes after 2,600 events, in the middle of a batch. On restart it starts from the committed offset, after the whole batch, so the rest of that batch is never written. That is at-most-once delivery.',
      lessons: ['delivery-guarantees'],
      predict: 'The topic holds 30,000 events. How many will the sink have?',
      shell: `./run process.py most-once before append 2600
./run process.py most-once before append`,
      check:
        '«CRASH after 2600 events, in the middle of a batch». The restart handles 27,000 events, and the sink has 29,600 rows, 29,600 distinct. 400 events are gone for ever, and nothing reported an error.',
    },
    {
      title: 'Break it: commit after, crash, get duplicates',
      kind: 'break',
      body: 'Now the consumer writes first and commits after the batch. The crash happens before the commit, so the restart reads the whole batch again, and the part already written is written twice. That is at-least-once: nothing lost, some duplicates.',
      lessons: ['delivery-guarantees'],
      shell: `./run process.py least-once after append 2600
./run process.py least-once after append`,
      check:
        'The restart handles 27,500 events: the 500-event batch was read again. The sink has 30,100 rows but 30,000 distinct: every event arrived, and 100 arrived twice.',
    },
    {
      title: 'Fix it: at-least-once into an idempotent sink',
      body: 'Keep at-least-once and make the write idempotent: the sink’s primary key is the event id, and a replayed event is ignored. This is how most real pipelines reach «exactly once» end to end. Kafka transactions do it inside Kafka; once the data leaves Kafka, the sink must deduplicate.',
      lessons: ['delivery-guarantees', 'architectures-and-serving'],
      shell: `./run process.py once-upsert after upsert 2600
./run process.py once-upsert after upsert
./kafka kafka-consumer-groups.sh --describe --group once-upsert | awk 'NR > 2 {print $2, $3, $4, $5, $6}'`,
      check:
        'The same crash and the same replay, but the sink has exactly 30,000 rows, 30,000 distinct. The group’s «LAG» is 0 on all 6 partitions: every offset is committed.',
    },
    {
      title: 'Rebalance: the classic protocol and Kafka 4’s',
      body: 'Consumer A reads alone, then B joins for 12 seconds. With the classic protocol, every member gives up every partition while the group rebalances: a stop-the-world pause. With Kafka 4’s consumer protocol (KIP-848), the broker computes the assignment and moves only the partitions that change.',
      lessons: ['kraft-and-rebalancing'],
      predict: 'When B joins, which partitions does A give up in each protocol?',
      shell: `./run group.py A 30 & sleep 10; ./run group.py B 12; wait
./run group.py C 30 consumer & sleep 10; ./run group.py D 12 consumer; wait`,
      check:
        'Classic: when B joins, A is «revoked [0, 1, 2, 3, 4, 5]» and gets back half; when B leaves, A is revoked again and gets all six. Kafka 4’s protocol: C is «revoked [3, 4, 5]» only and keeps reading 0, 1 and 2 the whole time; D gets 3, 4 and 5. Both A and C read all 30,000 messages.',
      ui: 'In Kafka UI, open Consumers while a run is going: you see the group, its members and the lag per partition.',
    },
    {
      title: 'Event time, arrival time and a watermark',
      body: 'Taps happen once a second, but they arrive late and out of order. Counting by arrival time puts taps in the wrong minute. Counting by event time is right, but you must decide when a minute is complete: the watermark trails the newest event time by 30 seconds, and a window closes when the watermark passes its end. Taps later than that are dropped (or sent to a side output). Flink and Spark Structured Streaming implement exactly this.',
      lessons: ['event-time-watermarks', 'flink-vs-spark-streaming'],
      predict: 'A longer watermark delay drops fewer late taps. What does it cost?',
      shell: `./run windows.py`,
      check:
        'By arrival time, the counts are wrong in most minutes (50 in the first, 64 in 10:07). By event time they are 59 or 60, and «late events dropped: 6»: the six taps that came 150 seconds late. Each window closes about 30 to 40 seconds after its minute ends, and the last one is «still open» because no later event moved the watermark.',
    },
    {
      title: 'Break it: deduplication state that forgets too soon',
      kind: 'break',
      body: 'To drop duplicate payments, the operator remembers each id it has seen. Kept for ever, that state grows without limit, so it expires after a TTL. A TTL shorter than the longest retry lets late duplicates through; a long TTL holds more state, which must fit in memory and be checkpointed.',
      lessons: ['stateful-processing', 'kafka-streams-ksqldb'],
      predict: 'Some retries come 10 minutes late. What does a 60-second TTL let through?',
      shell: `./run dedupe.py 60
./run dedupe.py 900`,
      check:
        'TTL 60 s: 450 duplicates dropped and «50 duplicates slipped through», with at most 129 ids in state. TTL 900 s: all 500 dropped, 0 slipped through, but 1,819 ids in state: 14 times more memory for the last 50 duplicates.',
    },
    {
      title: 'Change data capture with Debezium',
      body: 'Debezium reads Postgres’s write-ahead log through a replication slot and writes one event per row change: a snapshot of the existing rows, then inserts, updates and deletes with the row before and after. A delete is followed by a tombstone, a message with a key and no value, so a compacted topic can drop the key.',
      lessons: ['kafka-connect-cdc'],
      shell: `docker compose --profile cdc up -d --wait
curl -s -X POST -H "Content-Type: application/json" --data @connector.json localhost:18085/connectors > /dev/null
sleep 10
curl -s localhost:18085/connectors/drivers-cdc/status | grep -o '"state":"[A-Z]*"'
docker compose exec -T db psql -U lab -d lab -c "UPDATE drivers SET city = 'NYC', rating = 4.70 WHERE driver_id = 2" -c "DELETE FROM drivers WHERE driver_id = 3" -c "INSERT INTO drivers VALUES (4, 'Dev', 'BLR', 5.00)"
sleep 5
./run cdc.py`,
      check:
        '«"state":"RUNNING"» for the connector and its task. Three «snapshot» events for the existing drivers, then «update» from SF 4.60 to NYC 4.70, «delete» of LDN with «after=None», a «tombstone» for driver 3, and «insert» of BLR 5.00. The LSN grows with each change.',
      ui: 'In Kafka UI, open the topic «cdc.public.drivers» and its Messages tab: each change is a JSON value with «before», «after», «op» and «source».',
    },
  ],
  cleanup: [
    {
      title: 'Remove the cluster, the CDC services, the volumes and the app image',
      body: 'Both profiles are named, so Compose removes the app container, Postgres and Connect too. The replication slot dies with the Postgres container; on a real database you would drop it, or it keeps WAL for ever.',
      lessons: [],
      shell: `cd ~/de-labs/streaming
docker compose --profile tools --profile cdc down -v --rmi local`,
      check:
        'The containers, the volume «delab-streaming_state», the network and the image «delab-streaming-app» are removed.',
    },
  ],
  verify: verifyNothingLeft('streaming'),
};
