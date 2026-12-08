/**
 * The architecture track's Docker lab: two Postgres databases, a pretend CRM and Python.
 * Event sourcing, the dual write and the transactional outbox, ETL against ELT in
 * medallion layers, lambda against kappa, reverse ETL, and a data contract.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-architecture
services:
  app:
    # The orders service's own database (OLTP).
    image: postgres:18.7
    environment:
      POSTGRES_USER: lab
      POSTGRES_PASSWORD: lab
      POSTGRES_DB: app
    volumes:
      - ./initdb/app:/docker-entrypoint-initdb.d:ro
      - appdata:/var/lib/postgresql
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "lab", "-d", "app"]
      interval: 2s
      retries: 30
  warehouse:
    # The analytics warehouse. Its «broker» schema stands in for Kafka.
    image: postgres:18.7
    environment:
      POSTGRES_USER: lab
      POSTGRES_PASSWORD: lab
      POSTGRES_DB: warehouse
    volumes:
      - ./initdb/warehouse:/docker-entrypoint-initdb.d:ro
      - whdata:/var/lib/postgresql
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "lab", "-d", "warehouse"]
      interval: 2s
      retries: 30
  crm:
    # A pretend CRM with a rate limit, the target of reverse ETL.
    build: .
    image: delab-architecture-tools
    command: python crm.py
    working_dir: /work
    volumes:
      - ./work:/work:ro
    ports:
      - "18088:8000"
  tools:
    image: delab-architecture-tools
    working_dir: /work
    volumes:
      - ./work:/work:ro
    depends_on:
      app:
        condition: service_healthy
      warehouse:
        condition: service_healthy
    profiles: ["tools"]
volumes:
  appdata:
  whdata:`;

const DOCKERFILE = `FROM python:3.13-slim
# psycopg talks to Postgres; PyYAML reads the data contract.
RUN pip install --no-cache-dir "psycopg[binary]==3.3.10" pyyaml==6.0.4`;

const RUN = `#!/usr/bin/env sh
# Runs one of the scripts in work/: ./run outbox.py place
exec docker compose --progress quiet run --rm -T tools python "$@"`;

const PSQL = `#!/usr/bin/env sh
# Opens psql on a database: ./psql app, or ./psql warehouse -c "SELECT 1"
db="$1"; shift
exec docker compose exec -T "$db" psql -U lab -d "$db" -P pager=off "$@"`;

const APP_SQL = `-- The orders service. Event sourcing keeps every change as an event; the orders table
-- is a projection of them. The outbox holds events waiting to be published.
CREATE TABLE order_events (
  seq        bigserial PRIMARY KEY,
  order_id   int NOT NULL,
  type       text NOT NULL,
  data       jsonb NOT NULL,
  at         timestamptz NOT NULL
);
CREATE TABLE orders (
  order_id       int PRIMARY KEY,
  customer_id    int NOT NULL,
  status         text NOT NULL,
  amount         numeric(10, 2) NOT NULL,
  payment_method text,
  updated_at     timestamptz NOT NULL
);
CREATE TABLE outbox (
  event_id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id   int NOT NULL,
  type       text NOT NULL,
  payload    jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  sent_at    timestamptz
);`;

const WH_SQL = `-- broker: stands in for Kafka. raw: data as extracted. The rest are built from raw.
CREATE SCHEMA broker;
CREATE TABLE broker.order_events (offset_id bigserial PRIMARY KEY, event_id uuid, order_id int, type text, payload jsonb);
CREATE TABLE broker.consumed (event_id uuid PRIMARY KEY, order_id int, type text, payload jsonb);
CREATE SCHEMA raw;
CREATE SCHEMA etl;
CREATE SCHEMA ops;
CREATE TABLE ops.crm_sync (customer_id int PRIMARY KEY, row_hash text NOT NULL, synced_at timestamptz NOT NULL);`;

const DB = `"""Connections to the two databases."""

import psycopg


def app():
    return psycopg.connect("postgresql://lab:lab@app:5432/app", autocommit=True)


def warehouse():
    return psycopg.connect("postgresql://lab:lab@warehouse:5432/warehouse", autocommit=True)`;

const EVENTS = `"""Event sourcing: the orders service stores events, and the orders table is built from them.

Every change is an event in order_events, and nothing is updated in place. The orders
table is a projection: a fold over the events. Replay the events to a point in time to see
the past, or replay them all into a new read model.
"""

from datetime import datetime, timezone
from decimal import Decimal

from psycopg.types.json import Jsonb

from db import app


def at(hhmm):
    return datetime(2026, 3, 1, int(hhmm[:2]), int(hhmm[3:]), tzinfo=timezone.utc)


EVENTS = [
    (1, "OrderPlaced", {"customer_id": 7, "amount": "42.00", "payment_method": "card"}, "09:00"),
    (2, "OrderPlaced", {"customer_id": 8, "amount": "18.50", "payment_method": "wallet"}, "09:05"),
    (1, "PaymentCaptured", {}, "09:10"),
    (3, "OrderPlaced", {"customer_id": 7, "amount": "60.00", "payment_method": "card"}, "09:30"),
    (3, "ItemRemoved", {"amount": "-15.00"}, "10:00"),
    (3, "PaymentCaptured", {}, "10:05"),
    (2, "OrderCancelled", {}, "10:20"),
    (3, "Refunded", {"amount": "-20.00"}, "11:00"),
]


def apply(state, event_type, data, when):
    """One event changes one order's state. This function is the whole business logic."""
    if event_type == "OrderPlaced":
        return {"customer_id": data["customer_id"], "status": "placed", "amount": Decimal(data["amount"]),
                "payment_method": data["payment_method"], "refunded": Decimal(0), "updated_at": when}
    state = dict(state, updated_at=when)
    if event_type == "PaymentCaptured":
        state["status"] = "paid"
    elif event_type == "ItemRemoved":
        state["amount"] += Decimal(data["amount"])
    elif event_type == "OrderCancelled":
        state["status"] = "cancelled"
    elif event_type == "Refunded":
        state["amount"] += Decimal(data["amount"])
        state["refunded"] -= Decimal(data["amount"])
        state["status"] = "partly refunded"
    return state


def replay(conn, until=None):
    states = {}
    query = "SELECT order_id, type, data, at FROM order_events"
    rows = conn.execute(query + (" WHERE at <= %s" if until else "") + " ORDER BY seq", [until] if until else [])
    for order_id, event_type, data, when in rows:
        states[order_id] = apply(states.get(order_id), event_type, data, when)
    return states


def show(states, columns):
    for order_id in sorted(states):
        print(f"   order {order_id}: " + ", ".join(f"{c}={states[order_id][c]}" for c in columns))


with app() as conn:
    conn.execute("TRUNCATE order_events, orders RESTART IDENTITY")
    for order_id, event_type, data, hhmm in EVENTS:  # the service appends events, one at a time
        conn.execute("INSERT INTO order_events (order_id, type, data, at) VALUES (%s, %s, %s, %s)",
                     [order_id, event_type, Jsonb(data), at(hhmm)])
    states = replay(conn)
    for order_id, s in states.items():  # the projection the service reads from
        conn.execute("INSERT INTO orders VALUES (%s, %s, %s, %s, %s, %s)",
                     [order_id, s["customer_id"], s["status"], s["amount"], s["payment_method"], s["updated_at"]])
    print(f"{conn.execute('SELECT count(*) FROM order_events').fetchone()[0]} events stored")

    print("\\nthe orders table now (the projection):")
    show(states, ["status", "amount"])
    print("\\nthe same orders at 10:10, replayed from the events:")
    show(replay(conn, until=at("10:10")), ["status", "amount"])
    print("\\na new read model, built later from the same events: money refunded per order")
    show(replay(conn), ["refunded"])`;

const DUAL_WRITE = `"""The dual write: save the order, then publish its event, as two separate steps.

./run dual_write.py 7   crash right after order 107 is saved, before its event is published
"""

import sys

from psycopg.types.json import Jsonb

from db import app, warehouse

crash_at = 100 + int(sys.argv[1]) if len(sys.argv) > 1 else None
with app() as service, warehouse() as broker:
    service.execute("DELETE FROM orders WHERE order_id BETWEEN 100 AND 199")
    broker.execute("DELETE FROM broker.order_events WHERE order_id BETWEEN 100 AND 199")
    for order_id in range(101, 111):
        service.execute("INSERT INTO orders VALUES (%s, 7, 'placed', 25.00, 'card', now())", [order_id])
        if order_id == crash_at:
            print(f"order {order_id} saved ... the process dies before it publishes")
            break
        broker.execute("INSERT INTO broker.order_events (order_id, type, payload) VALUES (%s, 'OrderPlaced', %s)",
                       [order_id, Jsonb({"amount": "25.00"})])

    saved = service.execute("SELECT count(*) FROM orders WHERE order_id BETWEEN 100 AND 199").fetchone()[0]
    published = broker.execute("SELECT count(*) FROM broker.order_events WHERE order_id BETWEEN 100 AND 199").fetchone()[0]
    print(f"orders saved: {saved}, events published: {published}")
    missing = service.execute("SELECT array_agg(order_id) FROM orders WHERE order_id BETWEEN 100 AND 199").fetchone()[0]
    sent = {r[0] for r in broker.execute("SELECT order_id FROM broker.order_events WHERE order_id BETWEEN 100 AND 199")}
    print("in the database but never published:", [o for o in missing if o not in sent])`;

const OUTBOX = `"""The transactional outbox: the order and its event are saved in one transaction, and a
relay publishes the outbox to the broker afterwards.

./run outbox.py place                  10 orders, each with its outbox row, in one transaction
./run outbox.py relay --crash-after 5  publish, and die after the 5th publish, before marking it sent
./run outbox.py relay                  publish what is still unsent
./run outbox.py consume                read the broker, skipping event ids already processed
"""

import sys

from psycopg.types.json import Jsonb

from db import app, warehouse

command = sys.argv[1]
crash_after = int(sys.argv[3]) if "--crash-after" in sys.argv else None

if command == "place":
    with app() as service, warehouse() as broker:
        service.execute("DELETE FROM orders WHERE order_id BETWEEN 200 AND 299")
        service.execute("DELETE FROM outbox")
        broker.execute("DELETE FROM broker.order_events WHERE order_id BETWEEN 200 AND 299")
        broker.execute("DELETE FROM broker.consumed WHERE order_id BETWEEN 200 AND 299")
        for order_id in range(201, 211):
            with service.transaction():  # both rows commit together, or neither does
                service.execute("INSERT INTO orders VALUES (%s, 7, 'placed', 25.00, 'card', now())", [order_id])
                service.execute("INSERT INTO outbox (order_id, type, payload) VALUES (%s, 'OrderPlaced', %s)",
                                [order_id, Jsonb({"amount": "25.00"})])
        print("orders:", service.execute("SELECT count(*) FROM orders WHERE order_id > 200").fetchone()[0],
              "outbox rows waiting:", service.execute("SELECT count(*) FROM outbox WHERE sent_at IS NULL").fetchone()[0])

elif command == "relay":
    published = 0
    with app() as service, warehouse() as broker:
        while True:
            with service.transaction():
                row = service.execute("""SELECT event_id, order_id, type, payload FROM outbox
                                         WHERE sent_at IS NULL ORDER BY created_at
                                         LIMIT 1 FOR UPDATE SKIP LOCKED""").fetchone()
                if row is None:
                    break
                broker.execute("INSERT INTO broker.order_events (event_id, order_id, type, payload) VALUES (%s, %s, %s, %s)",
                               [row[0], row[1], row[2], Jsonb(row[3])])
                published += 1
                print(f"published order {row[1]}")
                if published == crash_after:
                    print("the relay dies before it marks the row sent")
                    sys.exit(1)
                service.execute("UPDATE outbox SET sent_at = now() WHERE event_id = %s", [row[0]])
        print(f"published {published}; unsent rows left:",
              service.execute("SELECT count(*) FROM outbox WHERE sent_at IS NULL").fetchone()[0])

elif command == "consume":
    with warehouse() as broker:
        total = broker.execute("SELECT count(*) FROM broker.order_events WHERE order_id > 200").fetchone()[0]
        new = broker.execute("""INSERT INTO broker.consumed
                                SELECT DISTINCT ON (event_id) event_id, order_id, type, payload
                                FROM broker.order_events WHERE order_id > 200
                                ON CONFLICT (event_id) DO NOTHING""").rowcount
        print(f"messages in the broker: {total}; processed now: {new}; distinct orders processed:",
              broker.execute("SELECT count(DISTINCT order_id) FROM broker.consumed WHERE order_id > 200").fetchone()[0])`;

const ELT = `"""ETL against ELT, and medallion layers in the warehouse.

ETL shapes the data in the pipeline and loads only the answer it was built for.
ELT loads the source rows as they are (bronze), then shapes them in SQL inside the
warehouse: silver (typed, valid) and gold (ready for a dashboard).
"""

import random
from datetime import datetime, timedelta, timezone

from psycopg.types.json import Jsonb

from db import app, warehouse

rng = random.Random(11)
start = datetime(2026, 3, 1, tzinfo=timezone.utc)
with app() as service, warehouse() as wh:
    service.execute("DELETE FROM orders WHERE order_id >= 1000")
    for order_id in range(1000, 3000):
        status = rng.choices(["paid", "cancelled", "refunded"], [90, 7, 3])[0]
        amount = round(rng.uniform(5, 120), 2) if order_id % 400 else -1.00  # 5 broken rows
        service.execute("INSERT INTO orders VALUES (%s, %s, %s, %s, %s, %s)",
                        [order_id, rng.randint(1, 200), status, amount,
                         rng.choice(["card", "card", "wallet", "cash"]), start + timedelta(minutes=5 * (order_id - 1000))])
    rows = service.execute("""SELECT order_id, customer_id, status, amount, payment_method, updated_at
                              FROM orders WHERE order_id >= 1000""").fetchall()
    print(f"extracted {len(rows)} orders from the service")

    # ETL: transform in Python, load only daily revenue.
    daily = {}
    for order_id, customer_id, status, amount, method, at in rows:
        if status == "paid" and amount > 0:
            daily[at.date()] = daily.get(at.date(), 0) + amount
    wh.execute("DROP TABLE IF EXISTS etl.daily_revenue")
    wh.execute("CREATE TABLE etl.daily_revenue (day date PRIMARY KEY, revenue numeric)")
    for day, revenue in daily.items():
        wh.execute("INSERT INTO etl.daily_revenue VALUES (%s, %s)", [day, revenue])

    # ELT: load every row as it is, then build the layers in SQL.
    wh.execute("DROP TABLE IF EXISTS raw.orders CASCADE")
    wh.execute("CREATE TABLE raw.orders (doc jsonb, loaded_at timestamptz DEFAULT now())")
    with wh.cursor().copy("COPY raw.orders (doc) FROM STDIN") as copy:
        for r in rows:
            copy.write_row([Jsonb({"order_id": r[0], "customer_id": r[1], "status": r[2], "amount": str(r[3]),
                                   "payment_method": r[4], "updated_at": r[5].isoformat()})])
    wh.execute("DROP SCHEMA IF EXISTS silver CASCADE")
    wh.execute("DROP SCHEMA IF EXISTS gold CASCADE")
    wh.execute("CREATE SCHEMA silver")
    wh.execute("CREATE SCHEMA gold")
    wh.execute("""CREATE VIEW silver.orders AS
        SELECT (doc->>'order_id')::int AS order_id, (doc->>'customer_id')::int AS customer_id,
               doc->>'status' AS status, (doc->>'amount')::numeric AS amount,
               doc->>'payment_method' AS payment_method, (doc->>'updated_at')::timestamptz AS updated_at
        FROM raw.orders WHERE (doc->>'amount')::numeric > 0""")
    wh.execute("""CREATE VIEW silver.rejected AS
        SELECT doc FROM raw.orders WHERE (doc->>'amount')::numeric <= 0""")
    wh.execute("""CREATE TABLE gold.daily_revenue AS
        SELECT updated_at::date AS day, count(*) AS orders, sum(amount) AS revenue
        FROM silver.orders WHERE status = 'paid' GROUP BY 1""")
    print("bronze rows:", wh.execute("SELECT count(*) FROM raw.orders").fetchone()[0],
          " silver rows:", wh.execute("SELECT count(*) FROM silver.orders").fetchone()[0],
          " rejected:", wh.execute("SELECT count(*) FROM silver.rejected").fetchone()[0])

    print("\\ndaily revenue, ETL and ELT:")
    for day, etl, elt in wh.execute("""SELECT e.day, e.revenue, g.revenue FROM etl.daily_revenue e
                                       JOIN gold.daily_revenue g USING (day) ORDER BY day"""):
        print(f"   {day}  ETL {etl:>9}  ELT {elt:>9}")

    print("\\na new question from finance: revenue by payment method")
    print("   ETL: etl.daily_revenue has only day and revenue. Re-extract from the source, if it still has the rows.")
    for method, revenue in wh.execute("""SELECT payment_method, sum(amount) FROM silver.orders
                                         WHERE status = 'paid' GROUP BY 1 ORDER BY 2 DESC"""):
        print(f"   ELT: {method:<7} {revenue:>9}")`;

const LAMBDA_KAPPA = `"""Lambda against kappa, on one log of trip events in the broker.

The log has 6,000 trips over three days, some arriving a day late, and 400 fare
adjustments. Lambda runs two code paths: a nightly batch job in SQL and a streaming job
written separately. Kappa runs one streaming code path, and replays the log when it changes.
"""

import random
from collections import defaultdict
from datetime import datetime, timedelta, timezone

from psycopg.types.json import Jsonb

from db import warehouse

rng = random.Random(5)
start = datetime(2026, 3, 1, tzinfo=timezone.utc)
events = []
for trip in range(6000):
    event_time = start + timedelta(seconds=rng.randrange(3 * 86_400))
    arrival = event_time + timedelta(hours=26 if rng.random() < 0.05 else 0, seconds=rng.randrange(60))
    events.append((arrival, {"type": "TripCompleted", "trip_id": trip, "fare": round(rng.uniform(5, 50), 2),
                             "event_time": event_time.isoformat()}))
for trip in rng.sample(range(6000), 400):
    event_time = next(e for _, e in events if e.get("trip_id") == trip and e["type"] == "TripCompleted")["event_time"]
    arrival = datetime.fromisoformat(event_time) + timedelta(hours=2)
    events.append((arrival, {"type": "FareAdjusted", "trip_id": trip, "delta": -5.0, "event_time": event_time}))
events.sort(key=lambda e: e[0])

with warehouse() as wh:
    wh.execute("DROP TABLE IF EXISTS broker.trip_events")
    wh.execute("CREATE TABLE broker.trip_events (offset_id bigserial PRIMARY KEY, arrived_at timestamptz, event jsonb)")
    with wh.cursor().copy("COPY broker.trip_events (arrived_at, event) FROM STDIN") as copy:
        for arrival, event in events:
            copy.write_row([arrival, Jsonb(event)])
    print(f"{len(events)} events in the log")

    # Lambda, batch layer: SQL over the whole log, by event time, with adjustments.
    batch = dict(wh.execute("""SELECT (event->>'event_time')::timestamptz::date,
                                      round(sum(coalesce((event->>'fare')::numeric, (event->>'delta')::numeric)), 2)
                               FROM broker.trip_events GROUP BY 1"""))

    def stream(version):
        """A streaming job reads the log in offset order. v1 is the speed layer as its team wrote it."""
        totals = defaultdict(float)
        for arrived_at, event in wh.execute("SELECT arrived_at, event FROM broker.trip_events ORDER BY offset_id"):
            if version == 1:  # buckets by arrival time and ignores adjustments
                if event["type"] == "TripCompleted":
                    totals[arrived_at.date()] += event["fare"]
            else:  # buckets by event time and applies adjustments, like the batch job
                day = datetime.fromisoformat(event["event_time"]).date()
                totals[day] += event.get("fare", event.get("delta", 0))
        return totals

    speed, kappa = stream(1), stream(2)
    print("\\nrevenue per day     batch (SQL)   speed layer   kappa replay")
    for day in sorted(set(batch) | set(speed)):
        print(f"   {day}  {float(batch.get(day, 0)):>12,.2f}  {speed.get(day, 0):>12,.2f}  {kappa.get(day, 0):>12,.2f}")`;

const CRM = `"""A pretend CRM: the kind of SaaS API that reverse ETL writes to.

POST /contacts        creates a contact, every time (no check for duplicates)
PUT  /contacts/batch  upserts up to 50 contacts by external_id
GET  /contacts        lists them; POST /reset empties the CRM
Like a real SaaS API it allows 10 requests a second and answers 429 above that.
"""

import json
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

contacts = []
lock = threading.Lock()
window = []  # times of recent requests


def allowed():
    now = time.monotonic()
    with lock:
        while window and now - window[0] > 1:
            window.pop(0)
        if len(window) >= 10:
            return False
        window.append(now)
        return True


class CRM(BaseHTTPRequestHandler):
    def send(self, code, body, headers=None):
        data = json.dumps(body, indent=1).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        for key, value in (headers or {}).items():
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(data)

    def body(self):
        return json.loads(self.rfile.read(int(self.headers["Content-Length"])))

    def do_GET(self):
        ids = [c["external_id"] for c in contacts]
        self.send(200, {"contacts": len(contacts), "duplicates": len(ids) - len(set(ids)), "items": contacts[:50]})

    def do_POST(self):
        if self.path == "/reset":
            contacts.clear()
            return self.send(200, {"contacts": 0})
        if not allowed():
            return self.send(429, {"error": "rate limit"}, {"Retry-After": "1"})
        with lock:
            contacts.append(self.body())
        self.send(201, {"created": 1})

    def do_PUT(self):
        if not allowed():
            return self.send(429, {"error": "rate limit"}, {"Retry-After": "1"})
        batch = self.body()["contacts"][:50]
        with lock:
            by_id = {c["external_id"]: c for c in contacts}
            for contact in batch:
                by_id[contact["external_id"]] = contact
            contacts[:] = list(by_id.values())
        self.send(200, {"upserted": len(batch)})

    def log_message(self, *args):
        pass


ThreadingHTTPServer(("0.0.0.0", 8000), CRM).serve_forever()`;

const SYNC = `"""Reverse ETL: copy each customer's value and tier from the warehouse into the CRM.

./run sync.py naive    POST every customer, as fast as possible, every run
./run sync.py upsert   send only rows that changed since the last sync, in batches, by key
./run sync.py reset    empty the CRM and the sync state
"""

import hashlib
import json
import sys
import time
import urllib.error
import urllib.request

from db import warehouse

CRM = "http://crm:8000"


def call(method, path, body=None):
    request = urllib.request.Request(CRM + path, method=method, data=json.dumps(body).encode() if body else None,
                                     headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as error:
        return error.code, {}


with warehouse() as wh:
    rows = wh.execute("""SELECT customer_id, count(*) AS orders, sum(amount) AS value,
                                CASE WHEN sum(amount) >= 800 THEN 'gold' WHEN sum(amount) >= 400 THEN 'silver'
                                     ELSE 'bronze' END AS tier
                         FROM silver.orders WHERE status = 'paid' GROUP BY 1 ORDER BY 1""").fetchall()
    customers = [{"external_id": c, "orders": n, "lifetime_value": str(v), "tier": t} for c, n, v, t in rows]
    mode = sys.argv[1]

    if mode == "reset":
        call("POST", "/reset")
        wh.execute("TRUNCATE ops.crm_sync")
        print("CRM and sync state emptied")

    elif mode == "naive":
        codes = {}
        for customer in customers:
            status, _ = call("POST", "/contacts", customer)
            codes[status] = codes.get(status, 0) + 1
        print(f"{len(customers)} customers sent; answers: {codes}")

    elif mode == "upsert":
        synced = dict(wh.execute("SELECT customer_id, row_hash FROM ops.crm_sync"))
        changed = []
        for customer in customers:
            row_hash = hashlib.sha256(json.dumps(customer, sort_keys=True).encode()).hexdigest()
            if synced.get(customer["external_id"]) != row_hash:
                changed.append((customer, row_hash))
        retries = 0
        for i in range(0, len(changed), 50):
            batch = changed[i:i + 50]
            while True:
                status, _ = call("PUT", "/contacts/batch", {"contacts": [c for c, _ in batch]})
                if status != 429:
                    break
                retries += 1
                time.sleep(1)  # the API's Retry-After
            for customer, row_hash in batch:
                wh.execute("""INSERT INTO ops.crm_sync VALUES (%s, %s, now())
                              ON CONFLICT (customer_id) DO UPDATE SET row_hash = excluded.row_hash, synced_at = now()""",
                           [customer["external_id"], row_hash])
        print(f"{len(customers)} customers, {len(changed)} changed since the last sync, "
              f"{(len(changed) + 49) // 50} requests, {retries} retries")

    status, crm = call("GET", "/contacts")
    print(f"the CRM now holds {crm['contacts']} contacts, {crm['duplicates']} of them duplicates")`;

const NEW_ORDER = `-- Customer 42 places a big order, and it reaches the warehouse.
INSERT INTO raw.orders (doc) VALUES ('{"order_id": 5000, "customer_id": 42, "status": "paid", "amount": "950.00",
  "payment_method": "card", "updated_at": "2026-03-08T09:00:00+00:00"}');`;

const CONTRACT_YAML = `# A data contract: what the orders team promises consumers of its gold.daily_revenue product.
product: gold.daily_revenue
owner: orders-team
columns:
  day: date
  orders: bigint
  revenue: numeric
primary_key: [day]
checks:
  min_rows: 7
  not_null: [day, revenue]`;

const CONTRACT = `"""Checks gold.daily_revenue against contract.yaml. The producing team runs it in CI, before
a change is published, so a breaking change fails there and not in a consumer's dashboard.
"""

import sys

import yaml

from db import warehouse

contract = yaml.safe_load(open("contract.yaml"))
schema, table = contract["product"].split(".")
problems = []
with warehouse() as wh:
    actual = dict(wh.execute("""SELECT column_name, data_type FROM information_schema.columns
                                WHERE table_schema = %s AND table_name = %s""", [schema, table]))
    for column, kind in contract["columns"].items():
        if column not in actual:
            problems.append(f"column «{column}» is missing")
        elif actual[column] != kind:
            problems.append(f"column «{column}» is {actual[column]}, the contract says {kind}")
    if not problems:
        key = ", ".join(contract["primary_key"])
        rows, unique = wh.execute(f"SELECT count(*), count(DISTINCT ({key})) FROM {schema}.{table}").fetchone()
        if rows < contract["checks"]["min_rows"]:
            problems.append(f"{rows} rows, fewer than {contract['checks']['min_rows']}")
        if rows != unique:
            problems.append(f"the key ({key}) is not unique")
        for column in contract["checks"]["not_null"]:
            nulls = wh.execute(f"SELECT count(*) FROM {schema}.{table} WHERE {column} IS NULL").fetchone()[0]
            if nulls:
                problems.append(f"{nulls} nulls in «{column}»")

print(f"contract for {contract['product']} (owner: {contract['owner']})")
for problem in problems:
    print("   FAIL:", problem)
print("   PASS: every promise holds" if not problems else "   do not publish: consumers would break")
sys.exit(1 if problems else 0)`;

const PRODUCER = `"""The orders team refactors its gold table: ./run producer.py rename, then ./run producer.py undo"""

import sys

from db import warehouse

with warehouse() as wh:
    if sys.argv[1] == "rename":
        wh.execute("ALTER TABLE gold.daily_revenue RENAME COLUMN revenue TO revenue_usd")
        print("renamed revenue to revenue_usd")
    else:
        wh.execute("ALTER TABLE gold.daily_revenue RENAME COLUMN revenue_usd TO revenue")
        print("renamed revenue_usd back to revenue")`;

export const LAB: DockerLab = {
  track: 'architecture',
  title:
    'Architecture patterns you can break: outbox, ELT layers, kappa, reverse ETL and contracts',
  scenario:
    'The orders service and the analytics warehouse need to agree on what happened. You store orders as events and rebuild state from them, lose an event to a dual write and fix it with a transactional outbox, load the same data ETL and ELT style, watch a lambda architecture give two answers for one day, flood a rate-limited CRM with a naive sync and then sync it properly, and stop a breaking change with a data contract.',
  minutes: 50,
  images: [
    {
      ref: 'postgres:18.7',
      why: 'Two databases: the orders service’s own, and the analytics warehouse.',
    },
    {
      ref: 'python:3.13-slim',
      why: 'The base of the tools image (psycopg and PyYAML), which also runs the pretend CRM.',
    },
  ],
  memoryGb: 1,
  ports: [
    { port: 18088, what: 'the pretend CRM: its contacts and the number of duplicates, as JSON' },
  ],
  files: [
    {
      name: 'compose.yaml',
      about: 'The service database, the warehouse, the CRM and the tools container.',
      content: COMPOSE,
    },
    { name: 'Dockerfile', about: 'Python with psycopg and PyYAML.', content: DOCKERFILE },
    { name: 'run', about: 'Runs a script from work/ in the tools container.', content: RUN },
    { name: 'psql', about: 'Opens psql on one of the two databases.', content: PSQL },
    {
      name: 'initdb/app/01_schema.sql',
      about: 'The service’s events, orders and outbox tables.',
      content: APP_SQL,
    },
    {
      name: 'initdb/warehouse/01_schema.sql',
      about: 'The broker stand-in and the warehouse schemas.',
      content: WH_SQL,
    },
    { name: 'work/db.py', about: 'Connections to the two databases.', content: DB },
    {
      name: 'work/events.py',
      about: 'Event sourcing: store events, build the orders table from them, replay.',
      content: EVENTS,
    },
    {
      name: 'work/dual_write.py',
      about: 'Save, then publish, as two steps, with a crash in between.',
      content: DUAL_WRITE,
    },
    {
      name: 'work/outbox.py',
      about: 'The transactional outbox, its relay and an idempotent consumer.',
      content: OUTBOX,
    },
    {
      name: 'work/elt.py',
      about: 'ETL against ELT, and bronze, silver and gold layers in SQL.',
      content: ELT,
    },
    {
      name: 'work/lambda_kappa.py',
      about: 'A batch job and a streaming job over one log of trip events.',
      content: LAMBDA_KAPPA,
    },
    { name: 'work/crm.py', about: 'A pretend CRM API with a rate limit.', content: CRM },
    {
      name: 'work/sync.py',
      about: 'Reverse ETL from the warehouse to the CRM, naive and by key.',
      content: SYNC,
    },
    { name: 'work/new_order.sql', about: 'A big new order for customer 42.', content: NEW_ORDER },
    {
      name: 'work/contract.yaml',
      about: 'The data contract of gold.daily_revenue.',
      content: CONTRACT_YAML,
    },
    {
      name: 'work/contract.py',
      about: 'Checks the table against the contract.',
      content: CONTRACT,
    },
    {
      name: 'work/producer.py',
      about: 'The producing team renames a column, and undoes it.',
      content: PRODUCER,
    },
  ],
  steps: [
    {
      title: 'Start the service, the warehouse and the CRM',
      body: 'Two Postgres databases play the two sides of most data architectures: the service that owns the data and the warehouse that analyses it. A schema in the warehouse stands in for the message broker between them, such as Kafka. The CRM is a small HTTP API with a rate limit, like the SaaS tools that reverse ETL feeds.',
      lessons: ['batch-streaming-etl-elt'],
      shell: `chmod +x run psql
docker compose up -d --build --wait`,
      check:
        '«delab-architecture-app-1» and «delab-architecture-warehouse-1» are «Healthy» and the CRM container is running. The build ends with «Image delab-architecture-tools Built».',
      ui: 'Open http://localhost:18088/contacts. The CRM is empty: «"contacts": 0».',
    },
    {
      title: 'Event sourcing: state is a replay of events',
      body: 'The service never updates an order in place. It appends events, such as «OrderPlaced» and «Refunded», and the orders table is a projection: a fold over those events. Replay up to 10:10 and you see the past. Replay everything into a new shape and you have a new read model, without a migration. That split between the write side (events) and the read side (projections) is CQRS.',
      lessons: ['event-sourcing'],
      predict:
        'Order 3 was placed for 60.00, then lost an item and was partly refunded. What is its amount now?',
      shell: `./run events.py`,
      check:
        '«8 events stored». Now: order 1 «paid, 42.00», order 2 «cancelled, 18.50», order 3 «partly refunded, 25.00» (60 − 15 − 20). At 10:10 order 2 was still «placed» and order 3 was «paid, 45.00». The new read model shows 20.00 refunded on order 3, built from events stored before it existed.',
    },
    {
      title: 'Break it: the dual write',
      kind: 'break',
      body: 'The obvious code saves the order, then publishes its event to the broker. Those are two systems and two steps, and no transaction covers both. If the process dies in between, the order exists and the warehouse never hears of it. Swap the order of the steps and a crash gives an event for an order that was never saved.',
      lessons: ['event-sourcing'],
      shell: `./run dual_write.py 7`,
      check:
        '«order 107 saved … the process dies before it publishes», then «orders saved: 7, events published: 6» and «in the database but never published: [107]». Nothing reports an error: the warehouse just never sees order 107.',
    },
    {
      title: 'The transactional outbox',
      body: 'Save the order and its event in the same database transaction: the event goes to an outbox table. A separate relay publishes unsent rows and then marks them sent. Kill the relay after a publish and before the mark, and the next run publishes that event again: delivery is at least once. So the consumer skips event ids it has already processed. Debezium can be the relay, reading the outbox from the database log.',
      lessons: ['event-sourcing', 'batch-streaming-etl-elt'],
      predict:
        'The relay dies after 5 publishes. How many messages will the broker hold at the end?',
      shell: `./run outbox.py place
./run outbox.py relay --crash-after 5
./run outbox.py relay
./run outbox.py consume`,
      check:
        '«outbox rows waiting: 10». The first relay publishes 201 to 205 and dies. The second publishes «order 205» again, then 206 to 210: «published 6; unsent rows left: 0». The consumer: «messages in the broker: 11; processed now: 10; distinct orders processed: 10». Order 205 arrived twice and counted once.',
    },
    {
      title: 'ETL against ELT, in medallion layers',
      body: 'ETL shapes the data on the way in and loads only the answer it was built for. ELT loads every source row as it is, into bronze, then builds silver (typed, with bad rows set aside) and gold (ready for a dashboard) in SQL inside the warehouse. Both give the same daily revenue. Then finance asks a new question.',
      lessons: ['batch-streaming-etl-elt', 'medallion'],
      predict:
        'Which of the two can answer «revenue by payment method» without going back to the source?',
      shell: `./run elt.py`,
      check:
        '«bronze rows: 2000 silver rows: 1995 rejected: 5». Daily revenue is the same both ways, for example 15615.35 on 2026-03-01. For the new question, ETL has only day and revenue; ELT answers from silver: card 58824.37, cash 26948.73, wallet 26935.41.',
    },
    {
      title: 'Lambda against kappa: two code paths, two answers',
      body: 'Lambda runs a batch layer and a speed layer over the same events and merges them. The two layers are two codebases, often by two teams, and they drift: here the speed layer buckets trips by arrival time and forgets fare adjustments. Kappa keeps one streaming code path. To change the logic, you replay the log from the start into a new table, then switch readers to it.',
      lessons: ['lambda-and-kappa', 'batch-streaming-etl-elt'],
      predict: 'Late events arrive the next day. Which days will the speed layer get wrong?',
      shell: `./run lambda_kappa.py`,
      check:
        '«6400 events in the log»: 6,000 trips and 400 adjustments. Batch and kappa agree on every day (54,064.58 on 1 March). The speed layer shows 51,571.84 for 1 March, too much for 2 March (55,037.23), and revenue on 4 and 5 March (2,946.25 and 175.00), days with no trips: late trips counted on the day they arrived.',
    },
    {
      title: 'Break it: a naive reverse ETL sync',
      kind: 'break',
      body: 'Reverse ETL copies warehouse results, such as each customer’s lifetime value and tier, into the tools that teams work in. The first draft POSTs every customer, as fast as it can, on every run. The CRM allows 10 requests a second, and POST creates a new contact each time.',
      lessons: ['reverse-etl'],
      shell: `./run sync.py reset
./run sync.py naive
./run sync.py naive`,
      check:
        'First run: «answers: {201: 10, 429: 190}»: 10 customers made it, 190 were refused and dropped. Second run: the same 10 again, so «20 contacts, 10 of them duplicates».',
      ui: 'Refresh http://localhost:18088/contacts and look at «duplicates».',
    },
    {
      title: 'Reverse ETL done right: by key, only what changed',
      body: 'The fixed sync keeps a hash of each row it sent. Each run sends only rows whose hash changed, in batches of 50, with an upsert by the customer id, and it waits and retries when the CRM answers 429. A second run sends nothing. A new order changes one customer, and the next run sends that one.',
      lessons: ['reverse-etl'],
      predict: 'After the big order for customer 42, how many customers does the sync send?',
      shell: `./run sync.py reset
./run sync.py upsert
./run sync.py upsert
./psql warehouse < work/new_order.sql
./run sync.py upsert`,
      check:
        'First upsert: «200 changed since the last sync, 4 requests, 0 retries» and «200 contacts, 0 of them duplicates». Second: «0 changed … 0 requests». After the new order: «1 changed since the last sync, 1 requests», still 200 contacts.',
    },
    {
      title: 'Break it: a data contract stops a breaking change',
      kind: 'break',
      body: 'In a data mesh each domain team owns its data as a product, with a contract that consumers can rely on: columns, types, key and checks. The orders team renames a column in a refactor. Their CI runs the contract check before publishing, so the change fails there and not in someone else’s dashboard. A data fabric reaches the same goal from the centre, with shared catalogs and metadata; contracts help both.',
      lessons: ['data-mesh', 'data-fabric'],
      shell: `./run contract.py
./run producer.py rename
./run contract.py
./run producer.py undo
./run contract.py`,
      check:
        'First check: «PASS: every promise holds». After the rename: «FAIL: column «revenue» is missing» and «do not publish: consumers would break», with exit code 1, which fails a CI job. After the undo it passes again.',
    },
  ],
  cleanup: [
    {
      title: 'Remove the containers, the volumes and the tools image',
      body: 'Both databases live in volumes. The CRM keeps its contacts in memory.',
      lessons: [],
      shell: `cd ~/de-labs/architecture
docker compose --profile tools down -v --rmi local`,
      check:
        'The containers, the network, the volumes «delab-architecture_appdata» and «delab-architecture_whdata», and the image «delab-architecture-tools» are removed.',
    },
  ],
  verify: verifyNothingLeft('architecture'),
};
