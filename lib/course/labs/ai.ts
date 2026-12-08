/**
 * The AI track's Docker lab: Postgres with pgvector, and a local embedding model. Chunking
 * and incremental embedding, keyword, vector and hybrid retrieval measured on labelled
 * questions, a stale index, HNSW against exact search, filtered vector search, a leaky
 * training-set join, and PSI drift per source.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-ai
services:
  db:
    # Postgres 18 with pgvector 1.0: vectors, vector indexes and full-text search in one place.
    image: pgvector/pgvector:1.0.0-pg18
    # A parallel HNSW build shares its graph through /dev/shm. Docker's 64 MB default fails.
    shm_size: 1gb
    environment:
      POSTGRES_USER: lab
      POSTGRES_PASSWORD: lab
      POSTGRES_DB: ai
    volumes:
      - ./initdb:/docker-entrypoint-initdb.d:ro
      - dbdata:/var/lib/postgresql
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "lab", "-d", "ai"]
      interval: 2s
      retries: 30
  tools:
    build: .
    image: delab-ai-tools
    working_dir: /work
    environment:
      HF_HUB_OFFLINE: "1"
    volumes:
      - ./work:/work:ro
    depends_on:
      db:
        condition: service_healthy
    profiles: ["tools"]
volumes:
  dbdata:`;

const DOCKERFILE = `FROM python:3.13-slim
# fastembed runs the embedding model on the CPU with ONNX Runtime; psycopg and pgvector talk to Postgres.
RUN pip install --no-cache-dir fastembed==0.9.1 "psycopg[binary]==3.3.10" pgvector==0.5.1
# Download the model now (about 70 MB), so the steps run offline.
RUN python -c "from fastembed import TextEmbedding; TextEmbedding('BAAI/bge-small-en-v1.5', cache_dir='/opt/models')" \\
 && chmod -R a+rX /opt/models
WORKDIR /work`;

const RUN = `#!/usr/bin/env sh
# Runs one of the scripts in work/: ./run embed.py
exec docker compose --progress quiet run --rm -T tools python "$@"`;

const SQL = `#!/usr/bin/env sh
# Opens psql on the lab database: ./sql, or ./sql -c "SELECT count(*) FROM chunks"
exec docker compose exec -T db psql -U lab -d ai -P pager=off "$@"`;

const SCHEMA = `CREATE EXTENSION vector;
-- The help centre: articles, and the chunks that search reads, with an embedding and a
-- full-text vector for each.
CREATE TABLE articles (
  article_id text PRIMARY KEY,
  city       text NOT NULL,
  topic      text NOT NULL,
  title      text NOT NULL,
  body       text NOT NULL
);
CREATE TABLE chunks (
  chunk_id     text PRIMARY KEY,
  article_id   text NOT NULL REFERENCES articles ON DELETE CASCADE,
  content      text NOT NULL,
  content_hash text NOT NULL,
  embedding    vector(384) NOT NULL,
  tsv          tsvector GENERATED ALWAYS AS (to_tsvector('english', content)) STORED
);
CREATE INDEX chunks_tsv ON chunks USING gin (tsv);`;

const LAB_PY = `"""Shared helpers: the database connection and the embedding model."""

import psycopg
from pgvector.psycopg import register_vector


def db():
    conn = psycopg.connect("postgresql://lab:lab@db:5432/ai", autocommit=True)
    register_vector(conn)
    return conn


def model():
    from fastembed import TextEmbedding  # loads in about a second
    return TextEmbedding("BAAI/bge-small-en-v1.5", cache_dir="/opt/models")`;

const CORPUS = `"""Writes the help centre: 6 topics for each of 12 cities, plus 8 app error codes. 80
articles of two paragraphs each.

./run corpus.py                      write all articles
./run corpus.py --update lisbon      Lisbon raises its cancellation fee (one article changes)
"""

import random
import sys

from lab import db

CITIES = ["Lisbon", "Porto", "Madrid", "Barcelona", "Berlin", "Munich",
          "Paris", "Lyon", "Milan", "Rome", "Dublin", "Amsterdam"]


def articles(city, rng, cancel_fee):
    minutes, late, surcharge, wait = rng.choice([2, 3, 5]), rng.choice([5, 8, 10]), rng.choice([3, 4, 5, 6]), rng.choice([5, 10, 15])
    yield "cancellation", f"Cancellation fees in {city}", [
        f"If you cancel a ride in {city} more than {minutes} minutes after a driver accepts it, we charge a cancellation fee of {cancel_fee} euros. Cancelling within {minutes} minutes is free.",
        f"The fee is waived when the driver is more than {late} minutes late, or when the driver asks you to cancel. To dispute a fee, open the trip in your history and choose Report a problem."]
    yield "airport", f"Airport pickups in {city}", [
        f"At {city} airport, drivers meet you at the ride-share zone, signposted from arrivals. An airport surcharge of {surcharge} euros is added to every pickup and drop-off there.",
        f"Drivers wait up to {wait} minutes for free after they arrive. After that a waiting fee applies per minute. Flight delays do not count, as the driver accepts only once you request."]
    cash = rng.choice([True, False])
    yield "cash", f"Paying with cash in {city}", [
        f"Cash payments are {'accepted' if cash else 'not accepted'} in {city}. " + ("Choose Cash before you request, and pay the driver the amount shown in the app." if cash else "Add a card, Apple Pay or Google Pay to request a ride."),
        "Tips can be added in the app after the trip. Receipts are sent by email for every payment method."]
    days, ret = rng.choice([14, 30, 60]), rng.choice([10, 15, 20])
    yield "lost-items", f"Lost items in {city}", [
        f"If you left something in a car in {city}, call the driver from the trip page within {days} days. Your number stays hidden.",
        f"If the driver returns the item to you, a return fee of {ret} euros goes to the driver for their time."]
    surge = rng.choice(["1.5", "2", "2.5", "3"])
    yield "busy-pricing", f"Busy-time pricing in {city}", [
        f"When many people request rides at once in {city}, prices can rise up to {surge} times the normal fare. The app shows the price before you confirm.",
        "Waiting a few minutes, or walking to a quieter street, often brings the price down."]
    pet = rng.choice([3, 4, 5])
    yield "pets", f"Travelling with pets in {city}", [
        f"Choose Pet when you request in {city}: the driver has agreed to carry animals, for {pet} euros extra.",
        "Assistance animals ride in every car at no extra cost, by law. Drivers who refuse them lose access to the app."]


ERRORS = {  # code: (what the rider sees, what to do)
    "E1042": ("your card was declined by your bank", "Call your bank, or choose another card in Wallet."),
    "E1043": ("your card has expired", "Update the expiry date in Wallet, or add a new card."),
    "E2051": ("no driver is free near you", "Wait two minutes and request again, or walk to a busier street."),
    "E2052": ("your pickup point is outside the service area", "Move the pin inside the shaded area on the map."),
    "E3107": ("your account is being reviewed after a report", "You can ride again once the review ends, usually within 48 hours."),
    "E3108": ("your phone number is not verified", "Open Account, choose Phone and enter the code we send you."),
    "E4010": ("your promo code has expired", "Check Promotions for the codes you can still use."),
    "E4011": ("your promo code is not valid in this city", "Promo codes work only in the city where they were issued."),
}


def error_articles():
    for code, (meaning, action) in ERRORS.items():
        yield f"error-{code.lower()}", f"App error {code}", [
            f"The app shows error {code} when {meaning}.", f"What to do: {action}"]


update = "--update" in sys.argv
with db() as conn:
    if not update:
        conn.execute("TRUNCATE articles CASCADE")
    for city in CITIES:
        rng = random.Random(city)
        fee = rng.choice([4, 5, 6, 7, 8])
        if update and city.lower() == sys.argv[-1]:
            fee = 12
        for topic, title, paragraphs in articles(city, rng, fee):
            article_id = f"{city.lower()}-{topic}"
            if update and article_id != f"{sys.argv[-1]}-cancellation":
                continue
            conn.execute("""INSERT INTO articles VALUES (%s, %s, %s, %s, %s)
                            ON CONFLICT (article_id) DO UPDATE SET body = excluded.body""",
                         [article_id, city, topic, title, "\\n\\n".join(paragraphs)])
    if not update:
        for article_id, title, paragraphs in error_articles():
            conn.execute("INSERT INTO articles VALUES (%s, 'all', 'error', %s, %s)",
                         [article_id, title, "\\n\\n".join(paragraphs)])
    print("articles:", conn.execute("SELECT count(*) FROM articles").fetchone()[0])
    if update:
        print(conn.execute("SELECT body FROM articles WHERE article_id = %s", [f"{sys.argv[-1]}-cancellation"]).fetchone()[0].split("\\n")[0])`;

const EMBED = `"""The embedding pipeline: split articles into chunks, and embed only what changed.

Each chunk is a paragraph. Its SHA-256 hash is stored next to its embedding, so a re-run
embeds only new or edited chunks and deletes chunks that no longer exist. Embedding is the
expensive step: with a paid API it is money, with a local model it is time.
"""

import hashlib
import sys
import time

from lab import db, model

with_title = "--with-title" in sys.argv  # put the article title on top of every chunk

with db() as conn:
    wanted = {}
    for article_id, title, body in conn.execute("SELECT article_id, title, body FROM articles ORDER BY article_id"):
        for n, paragraph in enumerate(body.split("\\n\\n")):
            text = f"{title}\\n{paragraph}" if with_title else paragraph
            wanted[f"{article_id}#{n}"] = (article_id, text, hashlib.sha256(text.encode()).hexdigest())
    stored = dict(conn.execute("SELECT chunk_id, content_hash FROM chunks"))
    todo = [cid for cid, (_, _, h) in wanted.items() if stored.get(cid) != h]
    gone = [cid for cid in stored if cid not in wanted]

    start = time.time()
    if todo:
        vectors = list(model().embed([wanted[cid][1] for cid in todo]))
        for cid, vector in zip(todo, vectors):
            article_id, content, content_hash = wanted[cid]
            conn.execute("""INSERT INTO chunks (chunk_id, article_id, content, content_hash, embedding)
                            VALUES (%s, %s, %s, %s, %s)
                            ON CONFLICT (chunk_id) DO UPDATE SET content = excluded.content,
                              content_hash = excluded.content_hash, embedding = excluded.embedding""",
                         [cid, article_id, content, content_hash, vector])
    for cid in gone:
        conn.execute("DELETE FROM chunks WHERE chunk_id = %s", [cid])
    print(f"chunks: {len(wanted)}, embedded now: {len(todo)}, unchanged: {len(wanted) - len(todo)}, "
          f"deleted: {len(gone)} ({time.time() - start:.1f} s)")
    if todo and len(todo) < 5:
        print("re-embedded:", todo)`;

const SEARCH = `"""Three ways to retrieve: keyword (full-text), vector (semantic), and hybrid (both, fused).

./run search.py "How much do I pay if I call off my trip late in Lisbon?"
"""

import sys

from lab import db, model

K = 20  # candidates each method returns before fusion


def keyword(conn, question, k=K):
    # Any word may match (OR), ranked by how well the chunk matches.
    terms = " | ".join(w for w in conn.execute("SELECT unnest(tsvector_to_array(to_tsvector('english', %s)))",
                                                 [question]).fetchall() for w in w)
    if not terms:
        return []
    return [r[0] for r in conn.execute("""SELECT article_id FROM chunks, to_tsquery('english', %s) q
                                          WHERE tsv @@ q ORDER BY ts_rank(tsv, q) DESC, chunk_id LIMIT %s""", [terms, k])]


def vector(conn, embedding, k=K):
    return [r[0] for r in conn.execute("SELECT article_id FROM chunks ORDER BY embedding <=> %s, chunk_id LIMIT %s",
                                       [embedding, k])]


def hybrid(conn, question, embedding, k=K):
    """Reciprocal rank fusion: each list gives 1/(60 + rank) to an article; the sums decide."""
    scores = {}
    for ranked in (keyword(conn, question, k), vector(conn, embedding, k)):
        for rank, article in enumerate(dict.fromkeys(ranked)):
            scores[article] = scores.get(article, 0) + 1 / (60 + rank)
    return sorted(scores, key=scores.get, reverse=True)


def top(ranked, n=3):
    return list(dict.fromkeys(ranked))[:n]  # one entry per article


if __name__ == "__main__":
    question = sys.argv[1]
    embedding = next(iter(model().embed([question])))
    with db() as conn:
        print(question)
        print("   keyword:", top(keyword(conn, question)))
        print("   vector: ", top(vector(conn, embedding)))
        print("   hybrid: ", top(hybrid(conn, question, embedding)))`;

const QUESTIONS = `"""30 questions a rider asks, each with the article that answers it. Most use the rider's
words, not the article's: «call off» instead of «cancel», «dog» instead of «pet». Six give
only an error code, the way a rider copies it from the screen."""

QUESTIONS = [
    ("How much do I pay if I call off my trip late in Lisbon?", "lisbon-cancellation"),
    ("Is there an extra charge for rides from Porto airport?", "porto-airport"),
    ("Can I pay the driver in cash in Madrid?", "madrid-cash"),
    ("I forgot my phone in a car in Barcelona, what do I do?", "barcelona-lost-items"),
    ("Why is my ride in Berlin so expensive right now?", "berlin-busy-pricing"),
    ("Can I bring my dog on a ride in Munich?", "munich-pets"),
    ("What does it cost to cancel in Paris?", "paris-cancellation"),
    ("Where do I meet my driver at the Lyon airport?", "lyon-airport"),
    ("Do drivers in Milan take cash?", "milan-cash"),
    ("How do I get back a bag I left in a Rome taxi?", "rome-lost-items"),
    ("Prices doubled in Dublin tonight, why?", "dublin-busy-pricing"),
    ("Is my cat allowed in the car in Amsterdam?", "amsterdam-pets"),
    ("Do I get charged for cancelling a Berlin ride after the driver accepted?", "berlin-cancellation"),
    ("How long will the driver wait for me at Madrid airport?", "madrid-airport"),
    ("Can I use notes and coins to pay in Lisbon?", "lisbon-cash"),
    ("Left my wallet in the car in Paris", "paris-lost-items"),
    ("Surge prices in Milan, how high can they go?", "milan-busy-pricing"),
    ("Extra fee for travelling with an animal in Rome?", "rome-pets"),
    ("Dublin cancellation charge", "dublin-cancellation"),
    ("Amsterdam airport pickup surcharge", "amsterdam-airport"),
    ("Is cash OK in Munich?", "munich-cash"),
    ("Return fee for lost items in Lyon", "lyon-lost-items"),
    ("Why are Porto fares higher at rush hour?", "porto-busy-pricing"),
    ("Pet rides in Barcelona", "barcelona-pets"),
    ("The app says E1043, what now?", "error-e1043"),
    ("Got error E2052 when I tried to book", "error-e2052"),
    ("What does E3108 mean?", "error-e3108"),
    ("E4011 on checkout", "error-e4011"),
    ("Why do I get E1042?", "error-e1042"),
    ("Error E3107 and I cannot ride", "error-e3107"),
]`;

const EVALUATE = `"""Retrieval evaluation: for 24 labelled questions, is the right article in the top 1, in
the top 3, and how high on average (MRR)? Change the retrieval, run this again, compare."""

from lab import db, model
from questions import QUESTIONS
from search import hybrid, keyword, top, vector

embeddings = list(model().embed([q for q, _ in QUESTIONS]))
with db() as conn:
    results = {"keyword": [], "vector": [], "hybrid": []}
    misses = []
    for (question, answer), embedding in zip(QUESTIONS, embeddings):
        for name, ranked in [("keyword", keyword(conn, question)), ("vector", vector(conn, embedding)),
                             ("hybrid", hybrid(conn, question, embedding))]:
            ranked = top(ranked, 10)
            results[name].append(ranked.index(answer) + 1 if answer in ranked else None)
            if name == "vector" and ranked[0] != answer:
                misses.append((question, ranked[0]))
print("method    recall@1  recall@3  MRR")
for name, ranks in results.items():
    r1 = sum(1 for r in ranks if r == 1) / len(ranks)
    r3 = sum(1 for r in ranks if r and r <= 3) / len(ranks)
    mrr = sum(1 / r for r in ranks if r) / len(ranks)
    print(f"{name:<8}  {r1:>8.0%}  {r3:>8.0%}  {mrr:.2f}")
print("\\nwhere vector search put the wrong article first:")
for question, got in misses[:6]:
    print(f"   {question!r} -> {got}")`;

const RAG = `"""The retrieval half of RAG: find the chunks, then build the prompt a model would get.

./run rag.py "How much do I pay if I call off my trip late in Lisbon?"

The lab stops before the model call, so it needs no API key. The prompt is the contract:
the model may only use these sources, must cite them, and must say when they do not answer.
"""

import sys

from lab import db, model
from search import hybrid, top

question = sys.argv[1]
embedding = next(iter(model().embed([question])))
with db() as conn:
    articles = top(hybrid(conn, question, embedding), 3)
    sources = []
    for n, article_id in enumerate(articles, 1):
        chunks = conn.execute("SELECT content FROM chunks WHERE article_id = %s ORDER BY chunk_id",
                              [article_id]).fetchall()
        sources.append(f"[{n}] ({article_id})\\n" + "\\n".join(c[0] for c in chunks))

prompt = (
    "Answer the rider's question using only the sources below. Cite each fact like [1].\\n"
    "If the sources do not answer it, say you do not know.\\n\\n"
    + "\\n\\n".join(sources)
    + f"\\n\\nQuestion: {question}"
)
print(prompt)
print(f"\\n--- about {len(prompt) // 4} tokens (a token is about 4 characters of English)")`;

const ANN = `"""Exact search against an HNSW index, on 100,000 vectors of 384 numbers.

./run ann.py            build the table, time exact search, build HNSW, sweep ef_search
./run ann.py filter     search with a WHERE filter through the HNSW index
"""

import sys
import time

import numpy as np
from lab import db

N, DIM, CLUSTERS, QUERIES = 100_000, 384, 1000, 50


def unit(rows):
    return rows / np.linalg.norm(rows, axis=1, keepdims=True)


rng = np.random.default_rng(7)
centres = unit(rng.normal(size=(CLUSTERS, DIM)))
cluster_of = rng.integers(0, CLUSTERS, N)
points = unit(centres[cluster_of] + rng.normal(scale=0.08, size=(N, DIM))).astype(np.float32)
queries = unit(centres[rng.integers(0, CLUSTERS, QUERIES)] + rng.normal(scale=0.08, size=(QUERIES, DIM))).astype(np.float32)

SEARCH = "SELECT id FROM points ORDER BY embedding <=> %s LIMIT 10"


def run_all(conn, sql, extra=()):
    start = time.perf_counter()
    found = [[r[0] for r in conn.execute(sql, [q, *extra])] for q in queries]
    return found, (time.perf_counter() - start) * 1000 / len(queries)


def build(conn):
    conn.execute("DROP TABLE IF EXISTS points")
    conn.execute("CREATE TABLE points (id int PRIMARY KEY, cluster int NOT NULL, embedding vector(384) NOT NULL)")
    with conn.cursor().copy("COPY points (id, cluster, embedding) FROM STDIN WITH (FORMAT BINARY)") as copy:
        copy.set_types(["int4", "int4", "vector"])
        for i, (c, p) in enumerate(zip(cluster_of, points)):
            copy.write_row([i, int(c), p])
    conn.execute("ANALYZE points")
    size = conn.execute("SELECT pg_size_pretty(pg_table_size('points'))").fetchone()[0]
    print(f"rows: {N:,} vectors of {DIM} numbers, table size {size}")

    truth, ms = run_all(conn, SEARCH)
    print(f"exact search (reads every row): {ms:.1f} ms a query, recall@10 100% by definition")

    conn.execute("SET maintenance_work_mem = '256MB'")
    start = time.perf_counter()
    conn.execute("CREATE INDEX points_hnsw ON points USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64)")
    size = conn.execute("SELECT pg_size_pretty(pg_relation_size('points_hnsw'))").fetchone()[0]
    print(f"HNSW build: {time.perf_counter() - start:.1f} s, index size {size}")
    print("\\nef_search  recall@10  ms a query")
    for ef in (10, 20, 40, 100, 200):
        conn.execute(f"SET hnsw.ef_search = {ef}")
        found, ms = run_all(conn, SEARCH)
        recall = np.mean([len(set(f) & set(t)) / 10 for f, t in zip(found, truth)])
        print(f"{ef:>9}  {recall:>9.1%}  {ms:>10.1f}")
    conn.execute("RESET hnsw.ef_search")


def filtered(conn):
    """Each query asks for the 10 nearest points inside one cluster (think: one city, one
    tenant). The index walks the graph first and filters after."""
    sql = "SELECT id FROM points WHERE cluster = %s ORDER BY embedding <=> %s LIMIT 10"
    plan = conn.execute("EXPLAIN " + sql, [3, queries[0]]).fetchall()
    print("plan:", plan[1][0].strip().split("  (")[0])
    default = conn.execute("SHOW hnsw.iterative_scan").fetchone()[0]
    for mode, why in ((default, "pgvector 1.0 default"), ("off", "pgvector 0.8 and older")):
        conn.execute(f"SET hnsw.iterative_scan = {mode}")
        rows = [len(conn.execute(sql, [c, q]).fetchall()) for c, q in zip(range(10), queries[:10])]
        print(f"iterative_scan = {mode:<12} ({why}): rows for LIMIT 10: {rows}")


with db() as conn:
    filtered(conn) if sys.argv[-1] == "filter" else build(conn)`;

const FEATURES = `"""Point-in-time correct training data: join each trip to the feature value known when the
trip was requested, never a later one.

./run features.py
"""

import random
from datetime import datetime, timedelta

from lab import db

DRIVERS, DAYS = 300, 120
START = datetime(2026, 8, 1)


def auc(pairs):
    """Area under the ROC curve: the chance that a random cancelled trip scores higher than a
    random completed one. 0.5 is a coin, 1.0 is perfect."""
    pairs = sorted(pairs)
    rank_sum, positives, rank = 0.0, 0, 0
    i = 0
    while i < len(pairs):  # equal scores share their average rank
        j = i
        while j < len(pairs) and pairs[j][0] == pairs[i][0]:
            j += 1
        avg = (i + j + 1) / 2
        for k in range(i, j):
            if pairs[k][1]:
                rank_sum += avg
                positives += 1
        i = j
    negatives = len(pairs) - positives
    return (rank_sum - positives * (positives + 1) / 2) / (positives * negatives)


def make_trips(conn):
    rng = random.Random(42)
    conn.execute("DROP TABLE IF EXISTS trips, driver_features")
    conn.execute("CREATE TABLE trips (trip_id int PRIMARY KEY, driver_id int, requested_at timestamp, cancelled boolean)")
    rows, trip_id = [], 0
    for driver in range(DRIVERS):
        p = rng.uniform(0.02, 0.25)  # how often this driver cancels; it drifts day by day
        for day in range(DAYS):
            p = min(0.6, max(0.01, p + rng.gauss(0, 0.015)))
            for _ in range(rng.choice([0, 1, 1, 2])):
                at = START + timedelta(days=day, seconds=rng.randrange(86_400))
                rows.append((trip_id, driver, at, rng.random() < p))
                trip_id += 1
    with conn.cursor().copy("COPY trips FROM STDIN") as copy:
        for row in rows:
            copy.write_row(row)
    # The feature pipeline runs at the end of each day: each driver's cancel rate over the 7
    # days up to and including that day. The row is stamped with that day's date.
    conn.execute("""CREATE TABLE driver_features AS
        WITH days AS (SELECT driver_id, day::date AS day
                      FROM generate_series(0, %s - 1) driver_id,
                           generate_series(%s::date, %s::date, interval '1 day') day),
             daily AS (SELECT driver_id, requested_at::date AS day,
                              count(*) AS n, sum(cancelled::int) AS c
                       FROM trips GROUP BY 1, 2)
        SELECT driver_id, day AS feature_date,
               day + 1 AS computed_at,  -- the job finishes after midnight
               sum(c) OVER w::numeric / nullif(sum(n) OVER w, 0) AS cancel_rate_7d,
               coalesce(sum(n) OVER w, 0) AS trips_7d
        FROM days LEFT JOIN daily USING (driver_id, day)
        WINDOW w AS (PARTITION BY driver_id ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)""",
                 [DRIVERS, START.date(), (START + timedelta(days=DAYS - 1)).date()])
    # An as-of join looks up "newest row before t" once per trip: it needs this index.
    conn.execute("CREATE INDEX ON driver_features (driver_id, computed_at)")
    print(f"trips: {len(rows):,} for {DRIVERS} drivers over {DAYS} days, "
          f"cancelled: {sum(r[3] for r in rows) / len(rows):.1%}")
    print("feature rows:", conn.execute("SELECT count(*) FROM driver_features").fetchone()[0])


LEAKY = """-- WRONG: same driver, same date. Looks right, but that row was computed at the end of
-- the day, from trips that include this one and the ones after it.
SELECT f.cancel_rate_7d, t.cancelled
FROM trips t
JOIN driver_features f ON f.driver_id = t.driver_id AND f.feature_date = t.requested_at::date
WHERE t.requested_at >= %s AND t.requested_at < %s AND f.trips_7d > 0"""

POINT_IN_TIME = """-- RIGHT: the newest feature row that existed when the trip was requested (an as-of join).
SELECT f.cancel_rate_7d, t.cancelled
FROM trips t
JOIN LATERAL (SELECT * FROM driver_features f
              WHERE f.driver_id = t.driver_id AND f.computed_at <= t.requested_at
              ORDER BY f.computed_at DESC LIMIT 1) f ON true
WHERE t.requested_at >= %s AND t.requested_at < %s AND f.trips_7d > 0"""


with db() as conn:
    make_trips(conn)
    train_from, cut = START + timedelta(days=8), START + timedelta(days=90)
    leaky = conn.execute(LEAKY, [train_from, cut]).fetchall()
    honest = conn.execute(POINT_IN_TIME, [train_from, cut]).fetchall()
    live = conn.execute(POINT_IN_TIME, [cut, START + timedelta(days=DAYS)]).fetchall()
    print("\\nhow well cancel_rate_7d predicts a cancel (AUC, 0.5 = coin toss)")
    print(f"   offline, same-date join (leaky):       {auc(leaky):.3f}  on {len(leaky):,} trips")
    print(f"   offline, point-in-time join:           {auc(honest):.3f}  on {len(honest):,} trips")
    print(f"   in production, the next 30 days:       {auc(live):.3f}  on {len(live):,} trips")`;

const DRIFT = `"""Watch a model input for drift with the Population Stability Index (PSI).

./run drift.py

PSI compares today's distribution of a column with a reference window, bin by bin:
sum((today% - ref%) * ln(today% / ref%)). Rule of thumb: under 0.1 stable, 0.1 to 0.25
watch, over 0.25 act.
"""

import numpy as np
from lab import db

rng = np.random.default_rng(11)


def day_of_trips(day):
    km = rng.lognormal(mean=1.6, sigma=0.6, size=4000)  # most trips 2 to 10 km
    partner = rng.random(km.size) < 1 / 3  # a third of the trips come from a partner feed
    if day >= 34:  # the partner changes its export and now sends miles, not km
        km[partner] = km[partner] * 0.621
    return zip(np.where(partner, "partner", "app"), km)


def psi(reference, today, bins=10):
    edges = np.quantile(reference, np.linspace(0, 1, bins + 1))
    edges[0], edges[-1] = -np.inf, np.inf
    ref = np.histogram(reference, edges)[0] / reference.size
    now = np.histogram(today, edges)[0] / today.size
    ref, now = np.clip(ref, 1e-6, None), np.clip(now, 1e-6, None)
    return float(np.sum((now - ref) * np.log(now / ref)))


with db() as conn:
    conn.execute("DROP TABLE IF EXISTS trip_distance")
    conn.execute("""CREATE TABLE trip_distance (day int NOT NULL, source text NOT NULL,
                                                 km double precision NOT NULL CHECK (km > 0))""")
    with conn.cursor().copy("COPY trip_distance FROM STDIN") as copy:
        for day in range(37):
            for source, km in day_of_trips(day):
                copy.write_row((day, str(source), float(km)))

    def km(where, *params):
        return np.array([r[0] for r in conn.execute(f"SELECT km FROM trip_distance WHERE {where}", params)])

    reference = {"all": km("day < 30"), "partner": km("day < 30 AND source = 'partner'")}
    print(f"reference: days 0 to 29, {reference['all'].size:,} trips, median {np.median(reference['all']):.1f} km")
    print("the NOT NULL and km > 0 checks pass on every row of every day\\n")
    print("day   rows  median km  PSI all  PSI partner")
    for day in range(30, 37):
        today = {"all": km("day = %s", day), "partner": km("day = %s AND source = 'partner'", day)}
        scores = {name: psi(reference[name], today[name]) for name in today}
        flags = {name: "ALERT" if s > 0.25 else "watch" if s > 0.1 else "ok" for name, s in scores.items()}
        print(f"{day:>3}  {today['all'].size:>5}  {np.median(today['all']):>9.1f}  "
              f"{scores['all']:.3f} {flags['all']:<5}  {scores['partner']:.3f} {flags['partner']}")`;

export const LAB: DockerLab = {
  track: 'ai',
  title: 'Build the retrieval behind a help-centre assistant',
  scenario:
    'A ride platform wants an assistant that answers riders from its help centre. Your part is the data: chunk 80 articles, embed them into Postgres with pgvector, keep the embeddings in step with the articles, and prove with numbers which retrieval finds the right article. Then the parts of AI work that are plain data engineering: an HNSW index against an exact scan, a filtered vector search, a training set that leaks the future, and a drift alert that fires only when you watch the right slice.',
  minutes: 50,
  images: [
    {
      ref: 'pgvector/pgvector:1.0.0-pg18',
      why: 'Postgres 18 with pgvector 1.0: vectors, HNSW indexes and full-text search in one database.',
    },
    {
      ref: 'python:3.13-slim',
      why: 'The base of the tools image: fastembed with the bge-small model, psycopg and numpy.',
    },
  ],
  memoryGb: 2,
  ports: [],
  standIn:
    'No hosted service is needed. pgvector in Postgres stands in for a vector database such as Pinecone or OpenSearch, and bge-small-en-v1.5, a small open model that runs on your CPU, stands in for an embedding API. The lab builds the prompt a model would get and stops before the model call, so it needs no API key. Retrieval is where most wrong RAG answers start, and every step of it runs here.',
  files: [
    {
      name: 'compose.yaml',
      about: 'Postgres with pgvector, and the tools container.',
      content: COMPOSE,
    },
    {
      name: 'Dockerfile',
      about: 'Python with fastembed, psycopg and pgvector. The model downloads at build time.',
      content: DOCKERFILE,
    },
    { name: 'run', about: 'Runs a script from work/ in the tools container.', content: RUN },
    { name: 'sql', about: 'Opens psql on the lab database.', content: SQL },
    {
      name: 'initdb/01_schema.sql',
      about: 'Articles, and chunks with an embedding and a full-text vector each.',
      content: SCHEMA,
    },
    {
      name: 'work/lab.py',
      about: 'The database connection and the embedding model.',
      content: LAB_PY,
    },
    {
      name: 'work/corpus.py',
      about: 'Writes the 80 help-centre articles, and edits one of them.',
      content: CORPUS,
    },
    {
      name: 'work/embed.py',
      about: 'Splits articles into chunks and embeds only the chunks that changed.',
      content: EMBED,
    },
    {
      name: 'work/search.py',
      about: 'Keyword, vector and hybrid (reciprocal rank fusion) retrieval.',
      content: SEARCH,
    },
    {
      name: 'work/questions.py',
      about: '30 rider questions, each labelled with the article that answers it.',
      content: QUESTIONS,
    },
    {
      name: 'work/evaluate.py',
      about: 'Recall@1, recall@3 and MRR for each retrieval method.',
      content: EVALUATE,
    },
    {
      name: 'work/rag.py',
      about: 'Builds the prompt a model would get, with sources.',
      content: RAG,
    },
    {
      name: 'work/ann.py',
      about: 'Exact search against HNSW on 100,000 vectors, and a filtered search.',
      content: ANN,
    },
    {
      name: 'work/features.py',
      about: 'A training set built with a same-date join and with a point-in-time join.',
      content: FEATURES,
    },
    {
      name: 'work/drift.py',
      about: 'PSI on trip distance, for all trips and for one source.',
      content: DRIFT,
    },
  ],
  steps: [
    {
      title: 'Write the articles and embed them',
      body: 'The help centre has 6 topics for each of 12 cities, plus 8 app error codes: 80 articles of two paragraphs. «embed.py» splits each article into paragraph chunks, turns each chunk into 384 numbers with the bge-small model, and stores them in Postgres. It also stores a SHA-256 hash of each chunk, so the second run embeds nothing. With a paid embedding API that is money saved; with millions of chunks it is hours saved. The first build downloads the model, about 70 MB, so the later steps run offline.',
      lessons: ['the-data-engineer-in-ai', 'embedding-pipelines-and-hybrid-search'],
      shell: `chmod +x run sql
docker compose up -d --wait db
docker compose --profile tools build tools
./run corpus.py
./run embed.py
./run embed.py`,
      check:
        '«delab-ai-db-1» is «Healthy» and the build ends with «Image delab-ai-tools Built». Then «articles: 80», «chunks: 160, embedded now: 160», and the second run «embedded now: 0, unchanged: 160»: nothing changed, so nothing was paid for again.',
    },
    {
      title: 'Search three ways',
      body: 'Keyword search matches words: fast and exact, but «call off» never matches «cancel». Vector search compares meanings: it finds «call off», but every error code looks alike to it. Hybrid search runs both and fuses the two ranked lists with reciprocal rank fusion: each list gives an article 1 / (60 + rank), and the sums decide. Run one question in the rider’s words and one that is only an error code.',
      lessons: ['embeddings-and-vector-indexes', 'embedding-pipelines-and-hybrid-search'],
      predict: 'For «E4011 on checkout», which method puts error-e4011 first?',
      shell: `./run search.py "How much do I pay if I call off my trip late in Lisbon?"
./run search.py "E4011 on checkout"`,
      check:
        'For the Lisbon question, keyword puts «lisbon-lost-items» first: that article says «call the driver from the trip page», so the words «call» and «trip» match. Vector puts «lisbon-cancellation» first, because it matches the meaning of «call off». Hybrid follows keyword here: a strong but wrong keyword hit can outvote the right vector hit. For «E4011 on checkout», keyword and hybrid put «error-e4011» first, and vector puts «error-e4010» first: to an embedding, two error codes look almost the same.',
    },
    {
      title: 'Measure retrieval before you trust it',
      body: 'Two searches prove nothing. «questions.py» holds 30 questions, each labelled with the article that answers it. «evaluate.py» runs each method on all 30 and reports recall@1 (the right article is first), recall@3 (it is in the top 3, which is what the model reads) and MRR (1 divided by its rank, averaged). Keep this set: every change to chunking, the model or the search runs against it again.',
      lessons: ['rag-evaluation'],
      shell: `./run evaluate.py`,
      check:
        'keyword 77% recall@1, 80% recall@3, MRR 0.81. vector 80%, 93%, 0.87. hybrid 73%, 90%, 0.82. Hybrid is worse than vector on recall@1: fusing a weak list pulls the good one down. Six vector misses are listed: three error codes, and three questions that got the wrong city or topic (Milan gets rome-cash, Madrid airport gets madrid-lost-items, Lyon gets munich-lost-items).',
    },
    {
      title: 'Break it: chunks that lost their context',
      kind: 'break',
      body: 'The scores are low for a reason you can see in the table. A second paragraph like «The fee is waived when the driver is more than 10 minutes late» never names its city, and some second paragraphs are word for word the same in all 12 cities. A chunk that does not say what it is about cannot be found by what it is about. The fix is to put the article title on top of every chunk before it is embedded. That changes every chunk’s text, so every hash changes and all 160 chunks are embedded again: the chunking recipe is part of the embedding’s identity.',
      lessons: ['embedding-pipelines-and-hybrid-search', 'rag-evaluation'],
      predict:
        'Before the fix, hybrid was worse than vector search on recall@1. After it, which method comes first?',
      shell: `./sql -c "SELECT left(content, 50) AS chunk, count(*) FROM chunks GROUP BY content HAVING count(*) > 1 ORDER BY 2 DESC"
./run embed.py --with-title
./run evaluate.py`,
      check:
        'Ten paragraphs repeat: three are the same in all 12 cities («Assistance animals ride in every car…», «Tips can be added…», «Waiting a few minutes…»), and others repeat in 2 to 9 cities. After «--with-title» all 160 chunks are embedded again. Then keyword 87% / 97% / 0.92, vector 93% / 100% / 0.97, and hybrid 97% / 100% / 0.98: hybrid now comes first. Only the two error-code questions still go wrong for vector search, and keyword fixes them in the fused list.',
    },
    {
      title: 'Break it: the article changed, the index did not',
      kind: 'break',
      body: 'Lisbon raises its cancellation fee to 12 euros. The article is updated, but the chunks are a copy of it, and the copy is updated only when the embedding job runs. Until then the assistant quotes the old fee with a citation, which is worse than no answer. Run the job, with the same flag as before, because the flag is part of the chunk recipe: it embeds one chunk, not 160. In production the job runs on every article change, from a change stream or the outbox, and the lag is a number you watch.',
      lessons: ['rag-pipelines', 'llmops'],
      shell: `./run corpus.py --update lisbon
./run rag.py "How much do I pay if I call off my trip late in Lisbon?" | head -6
./run embed.py --with-title
./run rag.py "How much do I pay if I call off my trip late in Lisbon?"`,
      check:
        "«corpus.py --update lisbon» prints the new article text, with «a cancellation fee of 12 euros». The first prompt still gives source [1] as «… a cancellation fee of 4 euros»: the model would quote the old fee and cite it. The job then embeds 1 chunk, «re-embedded: ['lisbon-cancellation#0']», 159 unchanged, and the second prompt says 12 euros, ending at about 334 tokens.",
    },
    {
      title: 'Exact search against an HNSW index',
      body: 'Exact search compares the question with every vector: always right, and slower as rows grow. HNSW builds a graph of near neighbours and walks it, so it reads a few hundred vectors instead of all of them. It is approximate: «hnsw.ef_search» sets how many candidates the walk keeps, which trades recall for speed. The script loads 100,000 vectors of 384 numbers, times an exact scan, builds the index and sweeps ef_search. Look at the index size too: the graph is bigger than the table, and it must fit in memory to be fast.',
      lessons: ['embeddings-and-vector-indexes', 'ai-system-design-framework'],
      predict: 'At the default ef_search of 40, how many times faster than the exact scan is HNSW?',
      shell: `./run ann.py`,
      check:
        '100,000 rows, table 157 MB. The exact scan takes about 30 ms a query. The index builds in about 16 s and is 195 MB, bigger than the table. Recall@10 climbs with ef_search: in our runs about 60 to 72% at 10, 90 to 96% at 40, and 100% or close at 100, with each query near 1 to 3 ms until 100 and about 7 ms at 200. At 40, HNSW is about 20 times faster than the exact scan. Your numbers move from run to run: the graph is built in parallel, so it is never quite the same.',
    },
    {
      title: 'Break it: a filter after the index',
      kind: 'break',
      body: 'Real searches have a WHERE clause: one city, one tenant, one language. HNSW walks the graph first and filters after. Each query here asks for the 10 nearest points inside one cluster of about 100. With iterative scans off, which was the only behaviour before pgvector 0.8 and the default until 1.0, the walk finds its 40 candidates, drops every one that fails the filter, and returns nothing. pgvector 1.0 keeps walking until it has enough rows, up to «hnsw.max_scan_tuples» (20,000). When a filter is very selective, give it its own index or a partition instead.',
      lessons: ['embeddings-and-vector-indexes'],
      shell: `./run ann.py filter`,
      check:
        'The plan is «Index Scan using points_hnsw»: the filter is applied after the index. With the pgvector 1.0 default, «strict_order», nine or ten queries get 10 rows, and one may get fewer (7 to 9 in our runs) when the scan stops at 20,000 tuples. With «off», every query gets 0 rows, and nothing reports an error.',
    },
    {
      title: 'Break it: a training set that knows the future',
      kind: 'break',
      body: 'A model predicts whether a driver cancels a trip, from the driver’s cancel rate over the last 7 days. The feature job runs after midnight and stamps each row with the day it covers. Joining a trip to the feature row of the same driver and the same date looks right, but that row was computed from the whole day, this trip included. The model learns from an answer it will never have when it serves. The fix is an as-of join: the newest row computed before the trip was requested. Compare the offline score of each join with the score in production.',
      lessons: ['feature-stores', 'training-data-and-ml-observability'],
      predict: 'Which offline score is closer to production: the same-date join or the as-of join?',
      shell: `./run features.py`,
      check:
        '36,078 trips, 16.0% cancelled, 36,000 feature rows. The same-date join scores AUC 0.838. The as-of join scores 0.624, and the next 30 days in production score 0.646. The as-of join predicted production; the same-date join promised a model that does not exist. The 0.838 comes from the trip’s own outcome, which is inside the feature row it was joined to.',
    },
    {
      title: 'Catch drift that every check passes',
      body: 'A partner feed sends a third of the trips. On day 34 it starts sending miles instead of kilometres. Every value is still a positive number, so the not-null and range checks pass. The Population Stability Index compares today’s distribution with the last 30 days, bin by bin: under 0.1 is stable, over 0.25 needs action. Look at the score for all trips, then for the partner’s trips alone.',
      lessons: ['training-data-and-ml-observability', 'llmops'],
      predict: 'Does PSI over all trips reach 0.25 when a third of them change unit?',
      shell: `./run drift.py`,
      check:
        'Days 30 to 33 score near 0 everywhere. From day 34 the median drops from about 5.0 km to about 4.2, but PSI over all trips is only 0.064 to 0.081: «ok». PSI for the partner’s trips alone is 0.553 to 0.703: «ALERT». The change is in one source, and the other two-thirds of the trips dilute it. Watch each source or segment, not only the total.',
    },
  ],
  cleanup: [
    {
      title: 'Remove the containers, the volume and the tools image',
      body: 'The articles, chunks and test tables live in the «dbdata» volume. The tools image holds the embedding model.',
      lessons: [],
      shell: `cd ~/de-labs/ai
docker compose --profile tools down -v --rmi local`,
      check:
        'The container, the network «delab-ai_default», the volume «delab-ai_dbdata» and the image «delab-ai-tools» are removed.',
    },
  ],
  verify: verifyNothingLeft('ai'),
};
