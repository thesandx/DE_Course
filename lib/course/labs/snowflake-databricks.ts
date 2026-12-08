/**
 * The snowflake-databricks track's Docker lab: Spark 4.2 with Delta Lake 4.4.1 as the
 * Databricks stand-in, and fakesnow as the Snowflake stand-in. A medallion pipeline with
 * MERGE, a declarative pipeline, time travel, RESTORE and clones, the change feed against a
 * Snowflake stream, OPTIMIZE and ZORDER BY, VACUUM, managed and external tables, Snowflake
 * SQL for JSON, and what a warehouse costs.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-snowflake-databricks
services:
  spark:
    build: ./spark
    image: delab-snowflake-databricks-spark
    # root inside the container: it writes only to the «lake» volume, never to your folder.
    user: root
    working_dir: /work
    volumes:
      - lake:/lake
      - ./jobs:/work/jobs:ro
      - ./pipeline:/work/pipeline:ro
      - ./conf/spark-defaults.conf:/opt/spark/conf/spark-defaults.conf:ro
      - ./conf/log4j2.properties:/opt/spark/conf/log4j2.properties:ro
  snow:
    build: ./snow
    image: delab-snowflake-databricks-snow
    working_dir: /work
    volumes:
      - ./snow:/work:ro
      - snowdb:/state
volumes:
  lake:
  snowdb:`;

const SPARK_DOCKERFILE = `# Spark 4.2 with Delta Lake 4.4.1: the open-source engine and table format under Databricks.
FROM apache/spark:4.2.0-python3
USER root
# Delta's two jars go next to Spark's own jars.
RUN cd /opt/spark/jars \\
 && curl -fsSLO https://repo1.maven.org/maven2/io/delta/delta-spark_2.13/4.4.1/delta-spark_2.13-4.4.1.jar \\
 && curl -fsSLO https://repo1.maven.org/maven2/io/delta/delta-storage/4.4.1/delta-storage-4.4.1.jar
# The Python side of Delta, and what Spark's declarative pipelines (Spark Connect) need.
RUN python3 -m pip install --no-cache-dir --no-deps delta-spark==4.4.1 \\
 && python3 -m pip install --no-cache-dir pandas==2.3.3 pyarrow==25.0.1 grpcio==1.86.0 \\
      grpcio-status==1.86.0 googleapis-common-protos==1.76.0 pyyaml==6.0.4 zstandard==0.25.0`;

const SNOW_DOCKERFILE = `# fakesnow: Snowflake's Python connector and SQL dialect, run on DuckDB on your machine.
FROM python:3.13-slim
RUN pip install --no-cache-dir fakesnow==0.14.0`;

const SPARK_DEFAULTS = `spark.driver.memory                          2g
spark.driver.extraJavaOptions                -Dderby.stream.error.file=/tmp/derby.log
spark.sql.extensions                         io.delta.sql.DeltaSparkSessionExtension
spark.sql.catalog.spark_catalog              org.apache.spark.sql.delta.catalog.DeltaCatalog
spark.sql.catalogImplementation              hive
spark.sql.warehouse.dir                      /lake/warehouse
spark.hadoop.javax.jdo.option.ConnectionURL  jdbc:derby:;databaseName=/lake/metastore_db;create=true
spark.sql.sources.default                    delta
spark.sql.shuffle.partitions                 8
spark.ui.showConsoleProgress                 false
spark.sql.cli.print.header                   true`;

const LOG4J = `# Quiet: the lab's scripts print what matters, and Spark SQL prints its own errors.
rootLogger.level = off
rootLogger.appenderRef.stdout.ref = console
appender.console.type = Console
appender.console.name = console
appender.console.target = SYSTEM_ERR
appender.console.layout.type = PatternLayout
appender.console.layout.pattern = %p %c{1}: %m%n%ex
logger.hive.name = org.apache.hadoop.hive
logger.hive.level = off
logger.datanucleus.name = DataNucleus
logger.datanucleus.level = off
logger.pipelines.name = org.apache.spark.sql.pipelines
logger.pipelines.level = error
logger.streaming.name = org.apache.spark.sql.execution.streaming
logger.streaming.level = off`;

const SPARK_RUN = `#!/usr/bin/env sh
# Runs a job from jobs/ with spark-submit, in local mode with 4 cores: ./spark-run silver.py
job="$1"; shift
docker compose run --rm -T spark /opt/spark/bin/spark-submit --master "local[4]" "jobs/$job" "$@" 2>&1 \\
  | grep -v " Container \\| Volume \\| Network \\|jdk.incubator.vector"`;

const SQL = `#!/usr/bin/env sh
# Runs Spark SQL against the lake's tables: ./sql "SELECT count(*) FROM silver.orders"
docker compose run --rm -T spark /opt/spark/bin/spark-sql --master "local[2]" -e "$1" 2>&1 \\
  | grep -v " Container \\| Volume \\| Network \\|jdk.incubator.vector\\|^Time taken\\|^Spark master\\|^Setting default log level\\|^To adjust logging\\|^Spark Web UI"`;

const PIPE_RUN = `#!/usr/bin/env sh
# Runs the declarative pipeline in pipeline/: ./pipe-run dry-run, ./pipe-run run
docker compose run --rm -T -w /work/pipeline spark sh -c \\
  '/opt/spark/bin/spark-sql -e "CREATE SCHEMA IF NOT EXISTS pipe" >/dev/null 2>&1; /opt/spark/bin/spark-pipelines "$@"' \\
  sh "$@" 2>&1 | grep -v " Container \\| Volume \\| Network \\|jdk.incubator.vector\\|WARN \\|log4j\\|log level\\|setLogLevel"`;

const SNOW_RUN = `#!/usr/bin/env sh
# Runs a script from snow/ against the Snowflake emulator: ./snow-run sql.py 01_raw.sql
docker compose run --rm -T snow python "$@" 2>&1 | grep -v " Container \\| Volume \\| Network "`;

const JOB_LAB = `"""Shared helpers for the jobs: the Spark session and a few printing shortcuts."""

import re

from pyspark.sql import SparkSession


def session(name):
    spark = SparkSession.builder.appName(name).getOrCreate()
    spark.sparkContext.setLogLevel("OFF")  # the jobs print what matters
    return spark


def title(text):
    print(f"\\n== {text}")


def last_metrics(spark, table, keys):
    """The metrics Delta wrote with the table's latest commit, such as rows inserted by a MERGE."""
    row = spark.sql(f"DESCRIBE HISTORY {table} LIMIT 1").first()
    metrics = row["operationMetrics"] or {}
    shown = ", ".join(f"{k}={metrics.get(k, '0')}" for k in keys)
    print(f"version {row['version']} {row['operation']}: {shown}")


def error_line(error):
    """The line of a Spark error that names it, such as «[DELTA_...] Cannot perform Merge ...»."""
    found = re.findall(r"\\[[A-Z_.]+\\][^\\n]*", str(error))
    delta = [line for line in found if line.startswith("[DELTA_")]  # the cause, under Spark's wrappers
    return (delta or found or [str(error).splitlines()[0]])[0][:160]`;

const JOB_LAND = `"""Drops one batch of order events into the landing folder, as JSON lines: ./spark-run land.py 1

Batch 1: 2,000 new orders, 40 lines sent twice, 3 broken lines.
Batch 2: 1,000 new orders, payments and shipments for older orders, 25 cancellations.
Batch 3: 200 new orders and 60 late events that arrive after newer ones.
"""

import json
import os
import random
import sys
from datetime import datetime, timedelta

LANDING = "/lake/landing/orders"
CITIES = ["BLR", "LDN", "NYC", "SF"]
START = datetime(2026, 3, 1, 8, 0)


def order(i, rng):
    return {"order_id": f"o{i:05d}", "op": "UPSERT", "customer_id": rng.randint(1, 900),
            "city": CITIES[i % 4], "status": "placed", "amount": round(rng.uniform(5, 120), 2),
            "updated_at": (START + timedelta(minutes=i)).isoformat()}


def event(base, status, minutes, op="UPSERT"):
    row = dict(base, status=status, op=op)
    row["updated_at"] = (datetime.fromisoformat(base["updated_at"]) + timedelta(minutes=minutes)).isoformat()
    return row


def main():
    batch = int(sys.argv[1])
    rng = random.Random(42)
    orders = [order(i, rng) for i in range(3200)]
    lines = []
    if batch == 1:
        lines = [json.dumps(o) for o in orders[:2000]]
        lines += [json.dumps(o) for o in rng.sample(orders[:2000], 40)]  # sent twice
        lines += ['{"order_id": "o9999", "op": "UPS', '{"broken', "not json at all"]
    elif batch == 2:
        lines = [json.dumps(o) for o in orders[2000:3000]]
        for o in orders[:500]:
            lines.append(json.dumps(event(o, "paid", 60)))
        for o in orders[:100]:
            lines.append(json.dumps(event(o, "shipped", 120)))  # paid then shipped, same batch
        for o in orders[1000:1025]:
            lines.append(json.dumps(event(o, "cancelled", 90, op="DELETE")))
    elif batch == 3:
        lines = [json.dumps(o) for o in orders[3000:3200]]
        for o in orders[:60]:
            lines.append(json.dumps(event(o, "paid", 30)))  # older than the shipped event
    rng.shuffle(lines)
    os.makedirs(LANDING, exist_ok=True)
    path = f"{LANDING}/batch-{batch}.json"
    with open(path, "w") as f:
        f.write("\\n".join(lines) + "\\n")
    print(f"wrote {len(lines)} lines to {path}")
    print("landing folder:", sorted(os.listdir(LANDING)))


main()`;

const JOB_BRONZE = `"""Bronze: load each new landing file once into a Delta table, like Auto Loader or Snowpipe.

The checkpoint folder remembers which files are done, so a re-run loads only new ones.
"""

from pyspark.sql import functions as F

from lab import session

SCHEMA = ("order_id STRING, op STRING, customer_id INT, city STRING, status STRING, "
          "amount DOUBLE, updated_at TIMESTAMP, _corrupt_record STRING")

spark = session("bronze")
spark.sql("CREATE SCHEMA IF NOT EXISTS bronze")
before = spark.table("bronze.orders").count() if spark.catalog.tableExists("bronze.orders") else 0

rows = (spark.readStream.format("json").schema(SCHEMA)
        .option("columnNameOfCorruptRecord", "_corrupt_record")  # a broken line is kept, not lost
        .load("/lake/landing/orders")
        .withColumn("_source_file", F.col("_metadata.file_name"))
        .withColumn("_ingested_at", F.current_timestamp()))
query = (rows.writeStream
         .option("checkpointLocation", "/lake/checkpoints/bronze_orders")
         .trigger(availableNow=True)  # take what has landed, then stop: a scheduled batch job
         .toTable("bronze.orders"))
query.awaitTermination()

after = spark.table("bronze.orders").count()
print(f"rows added this run: {after - before}, rows in bronze.orders: {after}")
(spark.table("bronze.orders").groupBy("_source_file")
 .agg(F.count("*").alias("rows"), F.count("_corrupt_record").alias("broken_lines"))
 .orderBy("_source_file").show())`;

const JOB_SILVER = `"""Silver: one current row per order, kept up to date with MERGE from bronze's new rows.

./spark-run silver.py         the fixed job: skip broken lines, keep only the newest event per order
./spark-run silver.py naive   the first draft: merge every bronze row as it is
"""

import sys

from delta.tables import DeltaTable
from pyspark.sql import Window
from pyspark.sql import functions as F

from lab import error_line, last_metrics, session

naive = sys.argv[1:] == ["naive"]
table = "silver.orders_naive" if naive else "silver.orders"
spark = session("silver")
spark.sql("CREATE SCHEMA IF NOT EXISTS silver")
spark.sql(f"""CREATE TABLE IF NOT EXISTS {table} (
  order_id STRING, customer_id INT, city STRING, status STRING, amount DOUBLE, updated_at TIMESTAMP)
  TBLPROPERTIES (delta.enableChangeDataFeed = true)""")
COLUMNS = ["order_id", "customer_id", "city", "status", "amount", "updated_at"]
VALUES = {c: f"s.{c}" for c in COLUMNS}


def merge(batch, batch_id):
    target = DeltaTable.forName(spark, table).alias("t")
    if naive:
        (target.merge(batch.alias("s"), "t.order_id = s.order_id")
         .whenMatchedUpdate(set=VALUES)
         .whenNotMatchedInsert(values=VALUES)
         .execute())
    else:
        newest = (batch.where("_corrupt_record IS NULL")
                  .withColumn("n", F.row_number().over(
                      Window.partitionBy("order_id").orderBy(F.col("updated_at").desc())))
                  .where("n = 1"))
        (target.merge(newest.alias("s"), "t.order_id = s.order_id")
         .whenMatchedDelete(condition="s.op = 'DELETE' AND s.updated_at > t.updated_at")
         .whenMatchedUpdate(condition="s.op = 'UPSERT' AND s.updated_at > t.updated_at", set=VALUES)
         .whenNotMatchedInsert(condition="s.op = 'UPSERT'", values=VALUES)
         .execute())
    print(f"micro-batch {batch_id}: {batch.count()} bronze rows")
    last_metrics(spark, table, ["numSourceRows", "numTargetRowsInserted",
                                "numTargetRowsUpdated", "numTargetRowsDeleted"])


query = (spark.readStream.table("bronze.orders").writeStream
         .foreachBatch(merge)
         .option("checkpointLocation", "/lake/checkpoints/" + table.replace(".", "_"))
         .trigger(availableNow=True)
         .start())
try:
    query.awaitTermination()
except Exception as error:  # the MERGE failed inside the micro-batch
    print("FAILED:", error_line(error))
    sys.exit(1)

rows = spark.table(table)
print(f"{table}: {rows.count()} rows, {rows.select('order_id').distinct().count()} distinct order ids, "
      f"{rows.where('order_id IS NULL').count()} with no order id")
rows.groupBy("status").count().orderBy("status").show()`;

const JOB_GOLD = `"""Gold: one row per city, rebuilt from silver, ready for a dashboard."""

from lab import session

spark = session("gold")
spark.sql("CREATE SCHEMA IF NOT EXISTS gold")
spark.sql("""CREATE OR REPLACE TABLE gold.city_summary AS
  SELECT city, count(*) AS orders, round(sum(amount), 2) AS revenue,
         count_if(status = 'paid') AS paid, count_if(status = 'shipped') AS shipped
  FROM silver.orders GROUP BY city""")
spark.table("gold.city_summary").orderBy("city").show()`;

const JOB_HISTORY = `"""Time travel on silver.orders: the history, a bad update, a query of the past, a restore, a clone."""

from pyspark.sql import functions as F

from lab import last_metrics, session, title

spark = session("history")


def revenue(version=None):
    at = f" VERSION AS OF {version}" if version is not None else ""
    return spark.sql(f"SELECT round(sum(amount), 2) FROM silver.orders{at}").first()[0]


title("every commit is a version")
(spark.sql("DESCRIBE HISTORY silver.orders")
 .select("version", "operation",
         F.col("operationMetrics.numTargetRowsInserted").alias("inserted"),
         F.col("operationMetrics.numTargetRowsUpdated").alias("updated"),
         F.col("operationMetrics.numTargetRowsDeleted").alias("deleted"))
 .orderBy("version").show(truncate=False))
good = spark.sql("DESCRIBE HISTORY silver.orders LIMIT 1").first()["version"]
print(f"good version: {good}, revenue {revenue():,}")

title("a bad fix: someone multiplies the NYC amounts by 100")
spark.sql("UPDATE silver.orders SET amount = amount * 100 WHERE city = 'NYC'")
print(f"revenue now: {revenue():,}")
print(f"revenue AS OF version {good}: {revenue(good):,}")

title(f"restore version {good}")
spark.sql(f"RESTORE TABLE silver.orders TO VERSION AS OF {good}")
last_metrics(spark, "silver.orders", ["numRestoredFiles", "numRemovedFiles", "tableSizeAfterRestore"])
print(f"revenue now: {revenue():,}")

title("a zero-copy clone for testing")
spark.sql("CREATE SCHEMA IF NOT EXISTS dev")
spark.sql("CREATE OR REPLACE TABLE dev.orders SHALLOW CLONE silver.orders")
last_metrics(spark, "dev.orders", ["sourceNumOfFiles", "sourceTableSize", "numCopiedFiles"])
spark.sql("DELETE FROM dev.orders WHERE city = 'SF'")
print("rows in dev.orders after a delete:", spark.table("dev.orders").count())
print("rows in silver.orders:", spark.table("silver.orders").count())`;

const JOB_CHANGES = `"""Read silver.orders' change feed from where this consumer stopped, like a Snowflake stream.

The consumer's offset is a row in ops.offsets. Run it twice: the second run finds nothing new.
"""

from pyspark.sql import functions as F

from lab import session, title

spark = session("changes")
spark.sql("CREATE SCHEMA IF NOT EXISTS ops")
spark.sql("CREATE TABLE IF NOT EXISTS ops.offsets (consumer STRING, version BIGINT)")
current = spark.sql("DESCRIBE HISTORY silver.orders LIMIT 1").first()["version"]
done = spark.sql("SELECT max(version) FROM ops.offsets WHERE consumer = 'revenue'").first()[0]
start = 1 if done is None else done + 1  # version 0 is the empty CREATE TABLE
print(f"offset: {done}, table version: {current}")
if start > current:
    print("no new changes")
else:
    title(f"every change in versions {start} to {current}: the change data feed")
    (spark.sql(f"SELECT * FROM table_changes('silver.orders', {start}, {current})")
     .groupBy("_commit_version", "_change_type").count()
     .orderBy("_commit_version", "_change_type").show(50))

    title(f"the net change since version {start - 1}: what a Snowflake stream returns")
    old = spark.sql(f"SELECT * FROM silver.orders VERSION AS OF {start - 1}").alias("o")
    new = spark.table("silver.orders").alias("n")
    changed = (F.col("o.status") != F.col("n.status")) | (F.col("o.amount") != F.col("n.amount"))
    print("inserted:", new.join(old, "order_id", "left_anti").count(),
          "updated:", new.join(old, "order_id").where(changed).count(),
          "deleted:", old.join(new, "order_id", "left_anti").count())
    spark.sql(f"DELETE FROM ops.offsets WHERE consumer = 'revenue'")
    spark.sql(f"INSERT INTO ops.offsets VALUES ('revenue', {current})")
    print(f"offset moved to version {current}")`;

const JOB_LAYOUT = `"""File layout and data skipping: 200 small files, then OPTIMIZE, then OPTIMIZE ZORDER BY.

Delta's log keeps the min and max of each column for every file. A query for one customer
reads only the files whose range holds that customer. Snowflake keeps the same min and max
for each micro-partition and prunes the same way.
"""

import glob
import json

from lab import last_metrics, session, title

CUSTOMER = 4242
spark = session("layout")
spark.conf.set("spark.databricks.delta.optimize.maxFileSize", 4 * 1024 * 1024)  # 4 MB, so you see several files
spark.sql("CREATE SCHEMA IF NOT EXISTS perf")
spark.sql("DROP TABLE IF EXISTS perf.events")
(spark.range(4_000_000)
 .selectExpr("id AS event_id", "cast(rand(7) * 100000 AS INT) AS customer_id", "round(rand(8) * 100, 2) AS amount")
 .repartition(200)
 .write.saveAsTable("perf.events"))


def report(label):
    files = spark.sql("DESCRIBE DETAIL perf.events").first()["numFiles"]
    read = len(spark.table("perf.events").where(f"customer_id = {CUSTOMER}").inputFiles())
    print(f"{label:<16} files: {files:>3}   files read for customer {CUSTOMER}: {read:>3}")


def ranges(limit):
    """The customer_id range of the files that the latest commit added, from the Delta log."""
    location = spark.sql("DESCRIBE DETAIL perf.events").first()["location"].removeprefix("file:")
    latest = sorted(glob.glob(f"{location}/_delta_log/*.json"))[-1]
    adds = [json.loads(line)["add"] for line in open(latest) if '"add"' in line][:limit]
    for add in adds:
        stats = json.loads(add["stats"])
        print(f"   {stats['numRecords']:>7} rows, customer_id {stats['minValues']['customer_id']:>5}"
              f" to {stats['maxValues']['customer_id']:>5}")


title("the same 4 million rows, three layouts")
report("200 small files")
ranges(3)
spark.sql("OPTIMIZE perf.events")
report("after OPTIMIZE")
ranges(3)
spark.sql("OPTIMIZE perf.events ZORDER BY (customer_id)")
report("after ZORDER BY")
ranges(3)
last_metrics(spark, "perf.events", ["numRemovedFiles", "numAddedFiles"])`;

const JOB_VACUUM = `"""VACUUM deletes the files that no current version needs. Old versions needed them."""

from lab import error_line, session, title

spark = session("vacuum")
print("versions:", sorted(r["version"] for r in spark.sql("DESCRIBE HISTORY perf.events").collect()))

title("VACUUM RETAIN 0 HOURS, with Delta's safety check on")
try:
    spark.sql("VACUUM perf.events RETAIN 0 HOURS")
except Exception as error:
    print("refused:", error_line(error))

title("the same, with the safety check off")
spark.conf.set("spark.databricks.delta.retentionDurationCheck.enabled", "false")
print("files to delete:", spark.sql("VACUUM perf.events RETAIN 0 HOURS DRY RUN").count())
spark.sql("VACUUM perf.events RETAIN 0 HOURS")
print("current version, sum of amount:", spark.sql("SELECT round(sum(amount)) FROM perf.events").first()[0])

title("time travel to version 0")
print("count(*):", spark.sql("SELECT count(*) FROM perf.events VERSION AS OF 0").first()[0])
try:
    spark.sql("SELECT round(sum(amount)) FROM perf.events VERSION AS OF 0").first()
except Exception as error:
    print("sum(amount) failed:", error_line(error))`;

const JOB_TABLES = `"""Managed against external tables: what DROP TABLE does to the files."""

import os
import shutil

from lab import session, title

EXTERNAL = "/lake/external/city_summary"
spark = session("tables")
spark.sql("CREATE SCHEMA IF NOT EXISTS ops")
for name in ["ops.managed_copy", "ops.external_copy"]:
    spark.sql(f"DROP TABLE IF EXISTS {name}")
shutil.rmtree(EXTERNAL, ignore_errors=True)

spark.sql("CREATE TABLE ops.managed_copy AS SELECT * FROM gold.city_summary")
spark.sql(f"CREATE TABLE ops.external_copy LOCATION '{EXTERNAL}' AS SELECT * FROM gold.city_summary")


def files(path):
    return sum(len(names) for _, _, names in os.walk(path)) if os.path.exists(path) else 0


places = {}
title("two copies of gold.city_summary")
for name in ["ops.managed_copy", "ops.external_copy"]:
    kind = spark.sql(f"DESCRIBE TABLE EXTENDED {name}").where("col_name = 'Type'").first()["data_type"]
    places[name] = spark.sql(f"DESCRIBE DETAIL {name}").first()["location"].removeprefix("file:")
    print(f"{name:<18} {kind:<9} {places[name]}  files: {files(places[name])}")

title("DROP TABLE both")
for name in places:
    spark.sql(f"DROP TABLE {name}")
    print(f"{name:<18} files left: {files(places[name])}")

title("register the external folder again")
spark.sql(f"CREATE TABLE ops.external_copy LOCATION '{EXTERNAL}'")
print("rows in ops.external_copy:", spark.table("ops.external_copy").count())`;

const PIPELINE_SPEC = `# Spark Declarative Pipelines: you declare the tables, Spark works out the order and runs them.
name: orders
storage: file:///lake/pipeline/orders
database: pipe
libraries:
  - glob:
      include: transformations/**`;

const PIPELINE_RAW = `from pyspark import pipelines as dp

SCHEMA = ("order_id STRING, op STRING, customer_id INT, city STRING, status STRING, "
          "amount DOUBLE, updated_at TIMESTAMP, _corrupt_record STRING")


@dp.table(comment="Bronze: every landed line, each file loaded once.")
def orders_raw():
    return (spark.readStream.format("json").schema(SCHEMA)
            .option("columnNameOfCorruptRecord", "_corrupt_record")
            .load("/lake/landing/orders"))`;

const PIPELINE_CURRENT = `-- Silver: the newest event of each order; an order whose newest event is a DELETE is gone.
CREATE MATERIALIZED VIEW orders_current AS
SELECT order_id, customer_id, city, status, amount, updated_at
FROM (
  SELECT *, row_number() OVER (PARTITION BY order_id ORDER BY updated_at DESC) AS n
  FROM orders_raw
  WHERE _corrupt_record IS NULL
)
WHERE n = 1 AND op = 'UPSERT'`;

const PIPELINE_SUMMARY = `-- Gold: one row per city.
CREATE MATERIALIZED VIEW city_summary AS
SELECT city, count(*) AS orders, round(sum(amount), 2) AS revenue,
       count_if(status = 'paid') AS paid, count_if(status = 'shipped') AS shipped
FROM orders_current
GROUP BY city`;

const SNOW_SQL = `"""Runs a .sql file on fakesnow, a Snowflake emulator on DuckDB: ./snow-run sql.py 01_variant.sql

Each statement goes through Snowflake's own Python connector. The databases are kept in the
«snowdb» volume, so a later file sees the tables an earlier one made. A comment line before
a statement is printed as its heading.
"""

import sys

import fakesnow
import snowflake.connector


def statements(text):
    notes, lines = [], []
    for line in text.splitlines():
        stripped = line.strip()
        if not lines and stripped.startswith("--"):
            notes.append(stripped[2:].strip())
        elif stripped:
            lines.append(line)
            if stripped.endswith(";"):
                yield notes, "\\n".join(lines).rstrip(";")
                notes, lines = [], []


def show(cursor):
    names = [column[0] for column in cursor.description]
    rows = [[("" if v is None else str(v)) for v in row] for row in cursor.fetchall()]
    widths = [max(len(n), *(len(r[i]) for r in rows)) if rows else len(n) for i, n in enumerate(names)]
    for row in [names, ["-" * w for w in widths], *rows]:
        print("  " + "  ".join(v.ljust(w) for v, w in zip(row, widths)))


with fakesnow.patch(db_path="/state"):
    connection = snowflake.connector.connect(database="LAB", schema="SALES")
    cursor = connection.cursor()
    for notes, sql in statements(open(sys.argv[1]).read()):
        print("\\n-- " + "\\n-- ".join(notes) if notes else "")
        try:
            cursor.execute(sql)
            show(cursor)
        except snowflake.connector.errors.ProgrammingError as error:
            print("  ERROR:", str(error).splitlines()[0])`;

const SNOW_VARIANT = `-- Raw JSON lands in one VARIANT column, as COPY INTO or Snowpipe would load it.
CREATE OR REPLACE TABLE raw_orders (v VARIANT, file_name STRING, loaded_at TIMESTAMP);

-- Three files. Order o1 arrives twice: the second file is a redelivery.
INSERT INTO raw_orders
SELECT PARSE_JSON(column1), column2, column3::TIMESTAMP FROM VALUES
  ('{"order_id": "o1", "updated_at": "2026-03-01 09:00:00", "customer": {"id": 7, "city": "BLR"},
     "items": [{"sku": "tea", "qty": 2, "price": 3.5}, {"sku": "cake", "qty": 1, "price": 6}]}', 'f1.json', '2026-03-01 09:01:00'),
  ('{"order_id": "o2", "updated_at": "2026-03-01 09:10:00", "customer": {"id": 8, "city": "SF"},
     "items": [{"sku": "coffee", "qty": 1, "price": 4}]}', 'f2.json', '2026-03-01 09:11:00'),
  ('{"order_id": "o1", "updated_at": "2026-03-01 09:00:00", "customer": {"id": 7, "city": "BLR"},
     "items": [{"sku": "tea", "qty": 2, "price": 3.5}, {"sku": "cake", "qty": 1, "price": 6}]}', 'f3.json', '2026-03-01 09:20:00'),
  ('{"order_id": "o3", "updated_at": "2026-03-01 09:30:00", "customer": {"id": 7, "city": "BLR"},
     "items": [{"sku": "tea", "qty": 1, "price": 3.5}], "coupon": "SPRING"}', 'f3.json', '2026-03-01 09:31:00');

-- Path notation: a colon into the document, dots and brackets inside it, :: to cast.
SELECT v:order_id::STRING AS order_id, v:customer.city::STRING AS city,
       v:items[0].sku::STRING AS first_sku, ARRAY_SIZE(v:items) AS items,
       v:coupon::STRING AS coupon, file_name
FROM raw_orders ORDER BY loaded_at;

-- LATERAL FLATTEN: one row per element of the items array.
SELECT r.v:order_id::STRING AS order_id, i.index, i.value:sku::STRING AS sku,
       i.value:qty::INT * i.value:price::NUMBER(10, 2) AS line_total, r.file_name
FROM raw_orders r, LATERAL FLATTEN(input => r.v:items) i
ORDER BY r.loaded_at, i.index;

-- The trap: revenue straight from the raw table counts the redelivered order twice.
SELECT SUM(i.value:qty::INT * i.value:price::NUMBER(10, 2)) AS revenue
FROM raw_orders r, LATERAL FLATTEN(input => r.v:items) i;

-- QUALIFY filters on a window function: keep the first load of each order.
SELECT SUM(i.value:qty::INT * i.value:price::NUMBER(10, 2)) AS revenue
FROM (SELECT * FROM raw_orders
      QUALIFY ROW_NUMBER() OVER (PARTITION BY v:order_id ORDER BY loaded_at) = 1) r,
     LATERAL FLATTEN(input => r.v:items) i;`;

const SNOW_MERGE = `-- A typed table for analysts, kept current with MERGE from the raw table.
CREATE OR REPLACE TABLE orders (order_id STRING, city STRING, items INT, updated_at TIMESTAMP);

-- The source is deduplicated with QUALIFY first. Real Snowflake stops a MERGE in which
-- two source rows match one target row («Duplicate row detected during DML action»).
MERGE INTO orders t
USING (SELECT v:order_id::STRING AS order_id, v:customer.city::STRING AS city,
              ARRAY_SIZE(v:items) AS items, v:updated_at::TIMESTAMP AS updated_at
       FROM raw_orders
       QUALIFY ROW_NUMBER() OVER (PARTITION BY v:order_id ORDER BY loaded_at DESC) = 1) s
ON t.order_id = s.order_id
WHEN MATCHED AND s.updated_at > t.updated_at THEN UPDATE SET city = s.city, items = s.items, updated_at = s.updated_at
WHEN NOT MATCHED THEN INSERT (order_id, city, items, updated_at) VALUES (s.order_id, s.city, s.items, s.updated_at);

SELECT * FROM orders ORDER BY order_id;

-- A clone for a test run. In Snowflake it copies no data: it shares the micro-partitions.
CREATE OR REPLACE TABLE orders_dev CLONE orders;
DELETE FROM orders_dev WHERE city = 'BLR';
SELECT (SELECT COUNT(*) FROM orders) AS prod_rows, (SELECT COUNT(*) FROM orders_dev) AS dev_rows;

-- Time travel needs Snowflake's storage layer, so the emulator stops here. Step 6 showed it on Delta.
SELECT COUNT(*) FROM orders AT(OFFSET => -60);`;

const SNOW_CREDITS = `"""What a Snowflake virtual warehouse costs: auto-suspend, size, and scaling out.

The rules are Snowflake's published ones: a warehouse bills credits per second while it runs,
with at least 60 seconds each time it starts or resumes, and each size up doubles the credits
per hour. The price of a credit depends on the edition, the cloud and your contract; $3 is an
example (Enterprise edition).
"""

CREDITS_PER_HOUR = {"XS": 1, "S": 2, "M": 4, "L": 8, "XL": 16}
PRICE = 3.0
WORKDAYS = 22


def billed_seconds(starts, run_seconds, auto_suspend):
    """Replay a day of queries: the warehouse resumes on a query and suspends after idle time."""
    billed, session_start, busy_until = 0, None, None
    for start in starts:
        if busy_until is not None and start > busy_until + auto_suspend:  # it suspended in between
            billed += max(60, busy_until + auto_suspend - session_start)
            session_start = None
        if session_start is None:
            session_start = start
        busy_until = max(busy_until or 0, start) + run_seconds
    return billed + max(60, busy_until + auto_suspend - session_start)


print("1. A dashboard: one 20-second query every 5 minutes for 10 hours, on a Small warehouse")
starts = [i * 300 for i in range(120)]
for suspend in [60, 240, 600]:
    seconds = billed_seconds(starts, 20, suspend)
    credits = seconds / 3600 * CREDITS_PER_HOUR["S"]
    print(f"   AUTO_SUSPEND = {suspend:>3} s: billed {seconds / 3600:5.2f} h a day, "
          f"{credits:5.2f} credits, \${credits * PRICE * WORKDAYS:,.0f} a month")

print("\\n2. Size: a nightly transform that takes 80 minutes on Medium, and a 2-second lookup")
for size in ["XS", "S", "M", "L", "XL"]:
    rate = CREDITS_PER_HOUR[size]
    minutes = 80 * CREDITS_PER_HOUR["M"] / rate  # ideal: twice the size, half the time
    print(f"   {size:>2}: {rate:>2} credits/h   transform {minutes:5.0f} min = {minutes / 60 * rate:4.2f} credits"
          f"   1,000 lookups = {1000 * 2 / 3600 * rate:5.2f} credits")

print("\\n3. Concurrency: 30 analysts run a 30-second query at 9:00 (8 queries run at once per cluster)")
for label, clusters, run in [("1 x Medium", 1, 30), ("1 x Large (scale up)", 1, 15), ("up to 4 x Medium (scale out)", 4, 30)]:
    rate = CREDITS_PER_HOUR["L" if "Large" in label else "M"]
    waits = [(i // (8 * clusters)) * run for i in range(30)]
    finish = max(waits) + run
    per_cluster = max(60, finish)
    credits = clusters * per_cluster / 3600 * rate
    print(f"   {label:<28} last result at {finish:>3} s, average wait {sum(waits) / 30:4.1f} s, {credits:.3f} credits")`;

export const LAB: DockerLab = {
  track: 'snowflake-databricks',
  title: 'Databricks and Snowflake on your laptop: Delta Lake, Spark pipelines and Snowflake SQL',
  scenario:
    'Order events land as JSON files, with redeliveries, broken lines, cancellations and late events. You build the bronze, silver and gold tables the way a Databricks job does, on Spark and Delta Lake, then declare the same pipeline and let Spark run it. You undo a bad fix with time travel, read the change feed the way a Snowflake stream would, make one customer’s query read 1 file instead of 200, and break time travel with VACUUM. Then you write Snowflake SQL for JSON on an emulator, and price a warehouse.',
  minutes: 90,
  images: [
    {
      ref: 'apache/spark:4.2.0-python3',
      why: 'The base of the Spark image. The build adds Delta Lake 4.4.1, the table format under Databricks.',
    },
    { ref: 'python:3.13-slim', why: 'The base of the Snowflake emulator image: fakesnow 0.14.0.' },
  ],
  memoryGb: 3,
  ports: [],
  standIn:
    'Databricks runs on Apache Spark and Delta Lake, so this lab runs both, open source, plus Spark Declarative Pipelines, the open-source core of Databricks’ declarative pipelines. It cannot show the workspace, Photon, serverless compute, Unity Catalog’s grants and lineage, or pipeline expectations. Snowflake runs only as a cloud service. fakesnow runs Snowflake’s SQL dialect and Python connector on DuckDB: «VARIANT», «FLATTEN», «QUALIFY», «MERGE» and «CLONE» work, but time travel, streams, Snowpipe and warehouses do not. So Delta shows time travel and the change feed, and the last step prices warehouses with Snowflake’s published billing rules.',
  files: [
    {
      name: 'compose.yaml',
      about: 'The Spark tool and the Snowflake emulator, and the volumes for their data.',
      content: COMPOSE,
    },
    {
      name: 'spark/Dockerfile',
      about: 'Spark 4.2 with Delta Lake 4.4.1 and the packages that pipelines need.',
      content: SPARK_DOCKERFILE,
    },
    {
      name: 'snow/Dockerfile',
      about: 'Python with fakesnow, the Snowflake emulator.',
      content: SNOW_DOCKERFILE,
    },
    {
      name: 'conf/spark-defaults.conf',
      about: 'Delta as the default format, and a metastore that keeps table names between runs.',
      content: SPARK_DEFAULTS,
    },
    {
      name: 'conf/log4j2.properties',
      about: 'Quiet logs: the jobs print what matters.',
      content: LOG4J,
    },
    { name: 'spark-run', about: 'Runs a job from jobs/ with spark-submit.', content: SPARK_RUN },
    { name: 'sql', about: 'Runs one Spark SQL statement against the lake.', content: SQL },
    { name: 'pipe-run', about: 'Runs the declarative pipeline.', content: PIPE_RUN },
    { name: 'snow-run', about: 'Runs a script against the Snowflake emulator.', content: SNOW_RUN },
    { name: 'jobs/lab.py', about: 'The Spark session and printing helpers.', content: JOB_LAB },
    {
      name: 'jobs/land.py',
      about: 'Drops a batch of order events into the landing folder.',
      content: JOB_LAND,
    },
    {
      name: 'jobs/bronze.py',
      about: 'Loads each new landing file once into bronze.orders.',
      content: JOB_BRONZE,
    },
    {
      name: 'jobs/silver.py',
      about: 'Keeps silver.orders current with MERGE, the draft and the fix.',
      content: JOB_SILVER,
    },
    { name: 'jobs/gold.py', about: 'Rebuilds gold.city_summary from silver.', content: JOB_GOLD },
    {
      name: 'jobs/history.py',
      about: 'History, a bad update, time travel, RESTORE and a clone.',
      content: JOB_HISTORY,
    },
    {
      name: 'jobs/changes.py',
      about: 'Reads the change feed from a saved offset.',
      content: JOB_CHANGES,
    },
    {
      name: 'jobs/layout.py',
      about: 'Small files, OPTIMIZE and ZORDER BY, and the files a query reads.',
      content: JOB_LAYOUT,
    },
    {
      name: 'jobs/vacuum.py',
      about: 'VACUUM, and what it does to time travel.',
      content: JOB_VACUUM,
    },
    {
      name: 'jobs/tables.py',
      about: 'DROP TABLE on a managed and an external table.',
      content: JOB_TABLES,
    },
    {
      name: 'pipeline/spark-pipeline.yml',
      about: 'The declarative pipeline’s settings.',
      content: PIPELINE_SPEC,
    },
    {
      name: 'pipeline/transformations/orders_raw.py',
      about: 'Bronze, as a streaming table.',
      content: PIPELINE_RAW,
    },
    {
      name: 'pipeline/transformations/orders_current.sql',
      about: 'Silver, as a materialized view.',
      content: PIPELINE_CURRENT,
    },
    {
      name: 'pipeline/transformations/city_summary.sql',
      about: 'Gold, as a materialized view.',
      content: PIPELINE_SUMMARY,
    },
    {
      name: 'snow/sql.py',
      about: 'Runs a .sql file on the emulator through Snowflake’s connector.',
      content: SNOW_SQL,
    },
    {
      name: 'snow/01_variant.sql',
      about: 'JSON in a VARIANT column: paths, FLATTEN and QUALIFY.',
      content: SNOW_VARIANT,
    },
    {
      name: 'snow/02_merge_clone.sql',
      about: 'MERGE from raw into a typed table, and a clone.',
      content: SNOW_MERGE,
    },
    {
      name: 'snow/credits.py',
      about: 'What a warehouse costs: auto-suspend, size and scale-out.',
      content: SNOW_CREDITS,
    },
  ],
  steps: [
    {
      title: 'Build the two images and land the first files',
      body: 'The Spark image is what a Databricks cluster runs underneath: Apache Spark and Delta Lake. The other image holds a Snowflake emulator. Nothing runs all the time: each command starts a container, runs one job and removes the container. The data stays in the «lake» volume, which plays the cloud storage that both platforms keep their files in.',
      lessons: ['databricks-platform', 'snowflake-architecture'],
      shell: `chmod +x spark-run sql pipe-run snow-run
docker compose build
./spark-run land.py 1`,
      check:
        'The build ends with «Image delab-snowflake-databricks-spark Built» and «Image delab-snowflake-databricks-snow Built». The landing job prints «wrote 2043 lines to /lake/landing/orders/batch-1.json».',
    },
    {
      title: 'Bronze: load each file once',
      body: 'Bronze keeps what arrived, as it arrived, with the file it came from. The stream reads the landing folder, writes the rows to a Delta table and records the finished files in its checkpoint. Run it again and it finds nothing new. Auto Loader on Databricks and Snowpipe on Snowflake keep the same kind of load history, so a file is never loaded twice. Broken lines are kept in «_corrupt_record» instead of failing the load.',
      lessons: ['snowflake-loading-and-snowpipe', 'lab-databricks-medallion'],
      predict: 'The second run finds the same file in the folder. How many rows does it add?',
      shell: `./spark-run bronze.py
./spark-run bronze.py`,
      check:
        'First run: «rows added this run: 2043», with 3 «broken_lines» from batch-1.json. Second run: «rows added this run: 0». The checkpoint knew the file was done.',
    },
    {
      title: 'Break it: MERGE every row as it comes',
      kind: 'break',
      body: 'The first draft of silver merges bronze rows straight into the table. On the first batch the table is empty, so every row is «not matched» and is inserted: redelivered lines become duplicate orders, and broken lines become orders with no id. Nothing fails. On the next batch an order with two events in the same batch gives MERGE two source rows for one target row, and Delta stops, because it cannot know which one wins.',
      lessons: ['lab-databricks-medallion', 'databricks-tables'],
      shell: `./spark-run silver.py naive
./spark-run land.py 2
./spark-run bronze.py
./spark-run silver.py naive`,
      check:
        'The draft «succeeds» on batch 1: «silver.orders_naive: 2043 rows, 2001 distinct order ids, 3 with no order id». That is 40 duplicate orders and 3 rows made of broken lines. After batch 2 it stops: «FAILED: [DELTA_MULTIPLE_SOURCE_ROW_MATCHING_TARGET_ROW_IN_MERGE] Cannot perform Merge as multiple source rows matched…».',
    },
    {
      title: 'Silver and gold: the newest event per order wins',
      body: 'The fixed job drops broken lines, keeps only the newest event of each order in the micro-batch, and merges with conditions: update or delete only when the event is newer than the row, insert only when it is not a delete. Batch 3 brings 60 late events, older than what silver already holds. Gold is a small table rebuilt from silver for a dashboard.',
      lessons: ['lab-databricks-medallion', 'databricks-tables'],
      predict: 'Batch 3 has 200 new orders and 60 late events. How many rows will MERGE update?',
      shell: `./spark-run silver.py
./spark-run land.py 3
./spark-run bronze.py
./spark-run silver.py
./spark-run gold.py`,
      check:
        'The first run reads 3,668 bronze rows in one micro-batch, keeps 3,000 («numSourceRows=3000») and inserts 2,975: the 25 cancelled orders are never inserted. Batch 3: «numSourceRows=260, numTargetRowsInserted=200, numTargetRowsUpdated=0». The 60 late events changed nothing. Silver has 3,175 rows, one per order: 2,675 placed, 400 paid, 100 shipped. Gold shows about 793 orders and 49,000 to 50,000 of revenue per city (BLR 793 orders, 49,486.59).',
    },
    {
      title: 'Declare the same pipeline and let Spark run it',
      body: 'Three files declare three tables: a streaming table for bronze and two materialized views. You write no MERGE, no checkpoint and no order of steps: Spark reads the references between tables, builds the graph and runs it. A dry run checks the graph without touching data. Databricks’ declarative pipelines work the same way and add expectations and incremental refresh of materialized views. Here the views are recomputed in full on each run.',
      lessons: ['lab-databricks-declarative-pipeline', 'snowflake-streams-tasks-dynamic-tables'],
      predict: 'On the second run, how much new data does the bronze flow read?',
      shell: `./pipe-run dry-run
./pipe-run run
./sql "SELECT * FROM pipe.city_summary ORDER BY city"
./pipe-run run`,
      check:
        'The dry run ends with «Run is COMPLETED.» and no flow runs. The run takes «orders_raw», then «orders_current», then «city_summary» from QUEUED to COMPLETED, in that order. «pipe.city_summary» is the same as «gold.city_summary»: BLR 793 orders and 49486.59. On the second run «orders_raw» completes in about a second (no new files) and both views are computed again.',
    },
    {
      title: 'Time travel, restore and a zero-copy clone',
      body: 'Every Delta commit is a version, and old versions stay readable until their files are vacuumed. A bad fix multiplies the NYC amounts by 100. You read the table as it was, then restore it in one commit. A shallow clone makes a test copy that points at the same files: nothing is copied until the copy changes. Snowflake does the same with «AT» and «BEFORE», «UNDROP» and zero-copy «CLONE».',
      lessons: ['snowflake-time-travel-and-tables', 'databricks-tables'],
      shell: `./spark-run history.py`,
      check:
        'The history shows versions 0 to 2: CREATE TABLE, then MERGE with 2,975 and 200 inserted. The bad fix takes revenue from 197,880.29 to 5,139,814.76, while «AS OF version 2» still reads 197,880.29. RESTORE writes version 4 («numRestoredFiles=1, numRemovedFiles=1») and revenue is 197,880.29 again. The clone: «sourceNumOfFiles=1 … numCopiedFiles=0». After a delete in the clone it has 2,381 rows and silver still has 3,175.',
    },
    {
      title: 'The change feed, and what a Snowflake stream returns',
      body: 'silver.orders was created with the change data feed on, so each commit also records the rows it changed. A consumer keeps an offset, reads the changes after it, and moves it. That is what a Snowflake stream does for you. Look at the difference: the change feed shows every step, including the bad fix and the restore. A standard Snowflake stream returns the net change between its offset and now, so a change that was undone does not appear.',
      lessons: ['snowflake-streams-tasks-dynamic-tables'],
      shell: `./spark-run changes.py
./spark-run changes.py`,
      check:
        'The change feed for versions 1 to 4: 2,975 and 200 inserts, then 794 «update_preimage» and 794 «update_postimage» for the bad fix, then 3,175 «delete» and 3,175 «insert» for the RESTORE, which rewrote the table’s one file. The net change since version 0 is only «inserted: 3175 updated: 0 deleted: 0». The second run prints «no new changes».',
    },
    {
      title: 'Small files, OPTIMIZE and ZORDER BY',
      body: 'The Delta log keeps the minimum and maximum of each column for every file. A query for one customer reads only the files whose range holds that customer. Compaction alone gives fewer, bigger files, but each still holds every customer. Z-ordering sorts the data by customer before it writes the files, so each file holds a narrow range. Snowflake prunes micro-partitions with the same statistics, and a clustering key keeps them narrow.',
      lessons: ['snowflake-performance', 'databricks-tables'],
      predict: 'After OPTIMIZE without ZORDER BY, how many files will the query read?',
      shell: `./spark-run layout.py`,
      check:
        '200 small files: the query reads 200, because every file holds customers from about 0 to 99,999. After OPTIMIZE: 13 bigger files, and the query reads all 13. After ZORDER BY: 10 files with narrow ranges (0 to about 10,400, then about 10,300 to 21,400, …), and the query reads 1.',
    },
    {
      title: 'Break it: VACUUM with no retention',
      kind: 'break',
      body: 'OPTIMIZE did not delete the 200 small files: version 0 still needs them. VACUUM deletes files that no version newer than the retention period needs. With 0 hours it deletes them all, and Delta refuses unless you turn off its safety check. Then the current table works, but time travel to version 0 fails. Look at «count(*)»: it still answers, because Delta takes it from the log’s statistics without reading a file.',
      lessons: ['snowflake-time-travel-and-tables', 'databricks-tables'],
      shell: `./spark-run vacuum.py`,
      check:
        'With the check on: «refused: [DELTA_VACUUM_RETENTION_PERIOD_TOO_SHORT]». With it off: «files to delete: 213» (the 200 small files and the 13 from the first OPTIMIZE), and the current version still sums to 200007947.0. At version 0, «count(*): 4000000» still answers, but «sum(amount) failed: [FAILED_READ_FILE.FILE_NOT_EXIST]».',
    },
    {
      title: 'Managed and external tables',
      body: 'A managed table’s files live where the catalog decides, and DROP TABLE deletes them. An external table points at a folder you own, and DROP TABLE removes only the name. Register the folder again and the data is back. Unity Catalog adds a grace period: a dropped managed table can be brought back with «UNDROP» for 7 days.',
      lessons: ['databricks-tables', 'unity-catalog'],
      predict: 'After DROP TABLE, how many files are left in each folder?',
      shell: `./spark-run tables.py`,
      check:
        'Both copies start with 6 files: «ops.managed_copy MANAGED /lake/warehouse/ops.db/managed_copy» and «ops.external_copy EXTERNAL /lake/external/city_summary». After DROP TABLE: 0 files left for the managed table, 6 for the external one. Registered again, «ops.external_copy» has its 4 rows.',
    },
    {
      title: 'Snowflake: JSON in a VARIANT column',
      body: 'Snowflake loads JSON into a «VARIANT» column without a schema. A colon reads into the document, «::» casts, and «LATERAL FLATTEN» gives one row per array element. Snowpipe can deliver a file twice, so the raw table can hold an order twice. «QUALIFY» filters on a window function in one query, which is how you keep one row per order.',
      lessons: ['snowflake-semi-structured', 'snowflake-loading-and-snowpipe'],
      predict:
        'Order o1 is worth 13.00. By how much does the revenue from the raw table overstate?',
      shell: `./snow-run sql.py 01_variant.sql`,
      check:
        'The paths read o1, o2, o1 and o3, with BLR, SF, BLR and BLR, and the coupon only on o3. FLATTEN gives 6 rows, one per item. Revenue from the raw table is 33.5. With QUALIFY it is 20.5: the redelivered o1 (13.00) was counted twice.',
    },
    {
      title: 'Snowflake: MERGE into a typed table, then a clone',
      body: 'The same pattern as silver, in Snowflake SQL: deduplicate the source with «QUALIFY», then MERGE with a newer-than condition. A clone gives a test copy. In Snowflake it shares the micro-partitions, so it costs nothing until one side changes. The emulator stops at time travel, which needs Snowflake’s storage layer.',
      lessons: ['snowflake-time-travel-and-tables', 'snowflake-loading-and-snowpipe'],
      shell: `./snow-run sql.py 02_merge_clone.sql`,
      check:
        'MERGE reports 3 rows inserted and 0 updated: o1, o2 and o3, each once. After the delete in the clone: «PROD_ROWS 3, DEV_ROWS 1». The last query ends with «ERROR: … syntax error at or near "OFFSET"»: the emulator has no time travel.',
    },
    {
      title: 'Price a Snowflake warehouse',
      body: 'A warehouse bills credits per second while it runs, with a 60-second minimum each time it resumes. Each size up doubles the credits per hour. The model replays three cases with those rules: a dashboard and the auto-suspend setting, the size of a nightly job, and 30 analysts at 9:00. Databricks bills DBUs per hour of compute in a similar way, so the same reasoning holds there.',
      lessons: ['snowflake-architecture', 'snowflake-performance', 'choosing-a-platform'],
      predict:
        'Is a 4-minute auto-suspend much cheaper than 10 minutes for a query every 5 minutes?',
      shell: `./snow-run credits.py`,
      check:
        'Auto-suspend: 60 s bills 2.67 hours a day (5.33 credits, $352 a month), 240 s bills 8.67 hours ($1,144) and 600 s bills 10.09 hours ($1,332). A gap of 280 s between queries is shorter than 4 minutes, so the warehouse almost never suspends. Size: the transform costs 5.33 credits on every size, from 320 minutes on XS to 20 on XL, but 1,000 lookups cost 16 times more on XL. Concurrency: scaling up halves the wait at the same cost; scaling out removes the wait for twice the credits.',
    },
  ],
  cleanup: [
    {
      title: 'Remove the containers, the volumes and the two images',
      body: 'The «lake» volume holds every table, checkpoint and landing file, and «snowdb» holds the emulator’s databases. The scripts in your folder stay.',
      lessons: [],
      shell: `cd ~/de-labs/snowflake-databricks
docker compose down -v --rmi local`,
      check:
        'The two run containers are long gone. The network, the volumes «delab-snowflake-databricks_lake» and «delab-snowflake-databricks_snowdb», and the images «delab-snowflake-databricks-spark» and «delab-snowflake-databricks-snow» are removed.',
    },
  ],
  verify: verifyNothingLeft('snowflake-databricks'),
};
