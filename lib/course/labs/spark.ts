/**
 * The Spark track's Docker lab: a standalone Spark 4.3 cluster (master, two
 * workers, history server). Plans, join selection, a hot key with AQE and
 * salting, small files, UDFs, the driver result limit, nested data, windows
 * and Spark 4's ANSI mode.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-spark
x-spark: &spark
  build: .
  image: delab-spark-node
  user: root
  environment:
    SPARK_NO_DAEMONIZE: "true"
  volumes:
    - ./conf:/opt/spark/conf:ro
    - ./jobs:/jobs:ro
    - data:/data
    - events:/events
services:
  spark-master:
    <<: *spark
    command: /opt/spark/bin/spark-class org.apache.spark.deploy.master.Master
    ports:
      - "18083:8080"
    healthcheck:
      test: ["CMD", "curl", "-fs", "http://localhost:8080"]
      interval: 3s
      timeout: 3s
      retries: 40
  worker-1:
    <<: *spark
    command: /opt/spark/bin/spark-class org.apache.spark.deploy.worker.Worker --cores 2 --memory 1536m spark://spark-master:7077
    depends_on:
      spark-master:
        condition: service_healthy
  worker-2:
    <<: *spark
    command: /opt/spark/bin/spark-class org.apache.spark.deploy.worker.Worker --cores 2 --memory 1536m spark://spark-master:7077
    depends_on:
      spark-master:
        condition: service_healthy
  history:
    <<: *spark
    command: /opt/spark/bin/spark-class org.apache.spark.deploy.history.HistoryServer
    ports:
      - "18082:18080"
  submit:
    <<: *spark
    working_dir: /jobs
    profiles: ["tools"]
volumes:
  data:
  events:`;

const DOCKERFILE = `# Spark 4.3 with pandas and Arrow, for pandas UDFs. Every container uses this image.
FROM apache/spark:4.3.0-python3
USER root
RUN python3 -m pip install --no-cache-dir pandas==2.3.3 pyarrow==25.0.1`;

const DEFAULTS = `# Read by every container: the master, the workers, the driver and the history server.
spark.master                        spark://spark-master:7077
spark.driver.memory                 1g
spark.executor.memory               1g
spark.executor.cores                2
spark.sql.shuffle.partitions        8
spark.eventLog.enabled              true
spark.eventLog.dir                  file:/events
spark.history.fs.logDirectory       file:/events
spark.history.fs.update.interval    5s`;

const LOG4J = `# Only warnings and errors, so the job's own output is easy to read.
rootLogger.level = warn
rootLogger.appenderRef.stdout.ref = console
appender.console.type = Console
appender.console.name = console
appender.console.target = SYSTEM_ERR
appender.console.layout.type = PatternLayout
appender.console.layout.pattern = %d{HH:mm:ss} %p %c{1}: %m%n%ex
logger.repl.name = org.apache.spark.repl.Main
logger.repl.level = warn`;

const SUBMIT = `#!/usr/bin/env sh
# Runs a PySpark job on the lab cluster. The driver runs in a one-off container
# and tells the executors its IP address, so they can connect back to it.
docker compose run --rm -T submit sh -c \\
  "/opt/spark/bin/spark-submit --conf spark.driver.host=\\$(hostname -i) $*" 2>&1 \\
  | grep -v " Container \\|incubator modules\\|NativeCodeLoader"`;

const MAKE_DATA = `"""Writes the lab's data: 6 million trips with a skewed driver key, drivers, cities, nested orders."""

from pyspark.sql import SparkSession
from pyspark.sql import functions as F

spark = SparkSession.builder.appName("make_data").getOrCreate()

# 6M trips over 30 days. 40% have driver_id 0: "unassigned", a classic hot key.
trips = (
    spark.range(6_000_000)
    .withColumnRenamed("id", "trip_id")
    .withColumn("driver_id", F.when(F.rand(1) < 0.40, F.lit(0)).otherwise((F.rand(2) * 200_000).cast("int") + 1))
    .withColumn("city_id", (F.rand(3) * 20).cast("int") + 1)
    .withColumn("fare", F.round(F.lit(5) + F.rand(4) * 45, 2))
    .withColumn("ts", F.timestamp_seconds(F.lit(1772323200) + (F.rand(5) * 30 * 86400).cast("long")))
    .withColumn("day", F.to_date("ts"))
)
trips.repartition(8).write.mode("overwrite").partitionBy("day").parquet("/data/trips")

drivers = (
    spark.range(0, 200_001).select(F.col("id").cast("int").alias("driver_id"))
    .withColumn("rating", F.round(F.lit(3.5) + F.rand(6) * 1.5, 2))
    .withColumn("vehicle", F.element_at(F.array(F.lit("bike"), F.lit("auto"), F.lit("car")), (F.rand(7) * 3).cast("int") + 1))
)
drivers.write.mode("overwrite").parquet("/data/drivers")

cities = spark.createDataFrame(
    [(i, n) for i, n in enumerate(["BLR", "SF", "LDN", "NYC", "DEL", "BOM", "SEA", "PAR", "BER", "TYO",
                                   "SYD", "SIN", "DXB", "SAO", "MEX", "TOR", "CHI", "LAX", "MAD", "ROM"], start=1)],
    "city_id INT, city STRING",
)
cities.write.mode("overwrite").parquet("/data/cities")

orders = spark.range(50_000).select(
    F.to_json(F.struct(
        F.col("id").alias("order_id"),
        F.struct(F.lit("IN").alias("country"), (F.col("id") % 500).alias("customer_id")).alias("customer"),
        F.transform(F.sequence(F.lit(1), (F.col("id") % 4 + 1).cast("int")), lambda i: F.struct(
            F.concat(F.lit("sku-"), ((F.col("id") + i) % 40).cast("string")).alias("sku"),
            i.alias("qty"), F.round(F.lit(2.5) * i, 2).alias("price"))).alias("items"),
    )).alias("value")
)
orders.write.mode("overwrite").text("/data/orders_json")

print("trips", spark.read.parquet("/data/trips").count(), "files", len(spark.read.parquet("/data/trips").inputFiles()))
print("drivers", spark.read.parquet("/data/drivers").count(), "orders", spark.read.text("/data/orders_json").count())`;

const PLAN = `"""Lazy evaluation, the physical plan, and what the scan really reads."""

from pyspark.sql import SparkSession
from pyspark.sql import functions as F

spark = SparkSession.builder.appName("plan").getOrCreate()
sc = spark.sparkContext
sc.setJobGroup("lab", "plan")

trips = spark.read.parquet("/data/trips")
print("Jobs after reading the folder:", len(sc.statusTracker().getJobIdsForGroup("lab")))
query = (
    trips.filter((F.col("day") == "2026-03-05") & (F.col("fare") > 40))
    .groupBy("city_id")
    .agg(F.count("*").alias("trips"), F.round(F.sum("fare"), 2).alias("revenue"))
)
print("Jobs after building the query:", len(sc.statusTracker().getJobIdsForGroup("lab")))
query.explain()
rows = query.orderBy("city_id").limit(3).collect()
print("Jobs after one action:", len(sc.statusTracker().getJobIdsForGroup("lab")))
print(rows)`;

const JOINS = `"""How Spark picks a join: broadcast for a small side, sort-merge otherwise."""

import time

from pyspark.sql import SparkSession

spark = SparkSession.builder.appName("joins").getOrCreate()
trips = spark.read.parquet("/data/trips")
cities = spark.read.parquet("/data/cities")
drivers = spark.read.parquet("/data/drivers")


def join_line(df) -> str:
    plan = df._jdf.queryExecution().executedPlan().toString()
    return next(line.strip(" +-:") for line in plan.splitlines() if "Join" in line)


def timed(label: str, df) -> None:
    start = time.time()
    rows = df.count()
    print(f"{label}: {rows:,} rows in {time.time() - start:.1f}s, final plan: {join_line(df)[:60]}")


trips.count()  # Warm up: the first job also starts the executors.
timed("trips x cities (20 rows)", trips.join(cities, "city_id"))
timed("trips x drivers (200k rows, broadcast allowed)", trips.join(drivers, "driver_id"))
spark.conf.set("spark.sql.autoBroadcastJoinThreshold", "-1")
spark.conf.set("spark.sql.adaptive.enabled", "false")
timed("trips x drivers (broadcast off, AQE off)", trips.join(drivers, "driver_id"))`;

const SKEW = `"""A skewed join key: 40% of trips have driver_id 0. Three ways to run the same join.

off:  a plain sort-merge join. One task gets the hot key and runs far longer.
on:   AQE's skew join splits the hot partition into several tasks.
salt: the hand-made fix: spread the hot key over 8 salts on one side, copy it 8 times on the other.
"""

import json
import sys
import time
import urllib.request

from pyspark.sql import SparkSession
from pyspark.sql import functions as F

mode = sys.argv[1]
spark = (
    SparkSession.builder.appName(f"skew-{mode}")
    .config("spark.sql.autoBroadcastJoinThreshold", "-1")  # Force a sort-merge join.
    .config("spark.sql.adaptive.coalescePartitions.enabled", "false")
    .config("spark.sql.adaptive.skewJoin.enabled", str(mode == "on").lower())
    # Lab-sized thresholds. The defaults (256 MB, and 5 times the median) suit real data.
    .config("spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes", "4m")
    .config("spark.sql.adaptive.skewJoin.skewedPartitionFactor", "2")
    .config("spark.sql.adaptive.advisoryPartitionSizeInBytes", "4m")
    .getOrCreate()
)
sc = spark.sparkContext
trips = spark.read.parquet("/data/trips")
drivers = spark.read.parquet("/data/drivers")

if mode == "off":
    sizes = (trips.repartition(8, "driver_id").groupBy(F.spark_partition_id().alias("partition"))
             .count().orderBy("partition").collect())
    print("Rows per shuffle partition:", [row["count"] for row in sizes])

if mode == "salt":
    salts = 8
    trips = trips.withColumn("salt", F.when(F.col("driver_id") == 0, (F.rand(9) * salts).cast("int")).otherwise(0))
    drivers = drivers.withColumn("salt", F.explode(
        F.when(F.col("driver_id") == 0, F.sequence(F.lit(0), F.lit(salts - 1))).otherwise(F.array(F.lit(0)))))
    keys = ["driver_id", "salt"]
else:
    keys = ["driver_id"]

sc.setJobGroup("join", "the join")
joined = trips.join(drivers, keys).groupBy("vehicle").agg(F.round(F.avg("fare"), 2).alias("avg_fare"))
start = time.time()
result = sorted((row["vehicle"], row["avg_fare"]) for row in joined.collect())
print(f"{mode}: {time.time() - start:.1f}s, result {result}")

# The same numbers as the Spark UI's stage page, read from its REST API.
# The join stage is the one that reads the most shuffle data: both sides of the join.
api = f"{sc.uiWebUrl}/api/v1/applications/{sc.applicationId}"
stage_ids = {sid for job in sc.statusTracker().getJobIdsForGroup("join")
             for sid in sc.statusTracker().getJobInfo(job).stageIds}
stages = [s for s in json.load(urllib.request.urlopen(f"{api}/stages?status=complete")) if s["stageId"] in stage_ids]
join_stage = max(stages, key=lambda s: s["shuffleReadBytes"])
summary = json.load(urllib.request.urlopen(
    f"{api}/stages/{join_stage['stageId']}/{join_stage['attemptId']}/taskSummary?quantiles=0.5,1.0"))
median_rows, max_rows = summary["shuffleReadMetrics"]["readRecords"]
median_ms, max_ms = summary["executorRunTime"]
print(f"join stage: {join_stage['numTasks']} tasks; rows read per task: median {median_rows:,.0f}, "
      f"largest {max_rows:,.0f}; task time: median {median_ms / 1000:.1f}s, slowest {max_ms / 1000:.1f}s")`;

const SMALL_FILES = `"""The small files problem: the same day of trips as 1,000 files and as 1 file."""

import os
import time

from pyspark.sql import SparkSession

spark = SparkSession.builder.appName("small_files").getOrCreate()
day = spark.read.parquet("/data/trips").where("day = '2026-03-05'").drop("day").cache()
day.count()

day.repartition(1000).write.mode("overwrite").parquet("/data/day_small")
day.coalesce(1).write.mode("overwrite").parquet("/data/day_compact")

for name in ["day_small", "day_compact"]:
    files = [f for f in os.listdir(f"/data/{name}") if f.endswith(".parquet")]
    size_mb = sum(os.path.getsize(f"/data/{name}/{f}") for f in files) / 1e6
    start = time.time()
    rows = spark.read.parquet(f"/data/{name}").groupBy("city_id").count().collect()
    took = time.time() - start
    print(f"{name}: {len(files):>4} files, {size_mb:.1f} MB, {size_mb * 1000 / len(files):,.0f} KB per file, "
          f"read and grouped in {took:.1f}s ({len(rows)} cities)")`;

const UDF = `"""The same fare band four ways: two Python UDFs, a pandas UDF, and a built-in expression.

Spark 4 sends rows to a Python UDF in Arrow batches by default. useArrow=False
gives the old path: rows pickled one at a time.
"""

import time

import pandas as pd
from pyspark.sql import SparkSession
from pyspark.sql import functions as F
from pyspark.sql.functions import pandas_udf, udf

spark = SparkSession.builder.appName("udf").getOrCreate()
trips = spark.read.parquet("/data/trips").select("fare")


def band(fare):
    return "low" if fare < 15 else "mid" if fare < 35 else "high"


band_pickled = udf(band, "string", useArrow=False)
band_arrow = udf(band, "string")


@pandas_udf("string")
def band_pandas(fare: pd.Series) -> pd.Series:
    return pd.cut(fare, [-1, 15, 35, 1e9], right=False, labels=["low", "mid", "high"]).astype(str)


band_builtin = F.when(F.col("fare") < 15, "low").when(F.col("fare") < 35, "mid").otherwise("high")

trips.count()  # Warm up the executors first, so the first timing is fair.
for label, column in [("UDF, pickled", band_pickled("fare")), ("UDF, Arrow", band_arrow("fare")),
                      ("pandas UDF", band_pandas("fare")), ("built-in", band_builtin)]:
    df = trips.withColumn("band", column).groupBy("band").count()
    start = time.time()
    counts = dict(sorted((row["band"], row["count"]) for row in df.collect()))
    plan = df._jdf.queryExecution().executedPlan().toString()
    node = "BatchEvalPython" if "BatchEvalPython" in plan else "ArrowEvalPython" if "ArrowEvalPython" in plan else "none"
    print(f"{label:<12} {time.time() - start:5.1f}s  python node in plan: {node:<15} {counts}")`;

const COLLECT = `"""Bring 6 million rows to the driver, then do it the right way."""

from pyspark.sql import SparkSession
from pyspark.sql import functions as F

spark = (SparkSession.builder.appName("collect")
         .config("spark.driver.maxResultSize", "64m")  # The default is 1g; the lab makes the limit easy to hit.
         .getOrCreate())
spark.sparkContext.setLogLevel("OFF")  # The error is printed below; hide the per-task warnings.
trips = spark.read.parquet("/data/trips")

try:
    rows = trips.collect()
    print("collected", len(rows))
except Exception as error:  # noqa: BLE001  (the lab prints the error to read it)
    message = str(error)
    print("FAILED:", message[message.find("Total size"):].splitlines()[0])

top = (trips.groupBy("city_id").agg(F.round(F.sum("fare"), 0).alias("revenue"))
       .orderBy(F.desc("revenue")).limit(3).collect())
print("aggregate first, then collect:", [(row["city_id"], row["revenue"]) for row in top])`;

const NESTED = `"""Nested JSON: parse with a schema, explode the items, and the Spark 4 VARIANT type."""

from pyspark.sql import SparkSession
from pyspark.sql import functions as F

spark = SparkSession.builder.appName("nested").getOrCreate()
raw = spark.read.text("/data/orders_json")
print("one raw line:", raw.first()["value"][:110], "...")

schema = ("order_id BIGINT, customer STRUCT<country: STRING, customer_id: INT>, "
          "items ARRAY<STRUCT<sku: STRING, qty: INT, price: DOUBLE>>")
orders = raw.select(F.from_json("value", schema).alias("o")).select("o.*")
items = orders.select("order_id", "customer.customer_id", F.explode("items").alias("item")).select(
    "order_id", "customer_id", "item.sku", "item.qty", "item.price")
print("orders:", orders.count(), " item rows after explode:", items.count())
top = (items.groupBy("sku").agg(F.round(F.sum(F.col("qty") * F.col("price")), 2).alias("revenue"))
       .orderBy(F.desc("revenue"), "sku").limit(3))
print("top skus:", [(row["sku"], row["revenue"]) for row in top.collect()])

# VARIANT (new in Spark 4): store the JSON once, read fields later without a schema.
variant = raw.select(F.parse_json("value").alias("v"))
first = variant.select(
    F.variant_get("v", "$.customer.customer_id", "int").alias("customer_id"),
    F.variant_get("v", "$.items[0].sku", "string").alias("first_sku"),
).first()
print("from VARIANT:", first["customer_id"], first["first_sku"])`;

const WINDOWS = `"""Window functions for the live coding round: top N per group, and a rolling 7-day sum."""

from pyspark.sql import SparkSession, Window
from pyspark.sql import functions as F

spark = SparkSession.builder.appName("windows").getOrCreate()
trips = spark.read.parquet("/data/trips").where("driver_id > 0 AND city_id <= 2")

# Top 2 drivers by revenue in each city. row_number breaks ties arbitrarily; rank keeps them.
by_driver = trips.groupBy("city_id", "driver_id").agg(F.round(F.sum("fare"), 2).alias("revenue"))
w = Window.partitionBy("city_id").orderBy(F.desc("revenue"), "driver_id")
top = by_driver.withColumn("rn", F.row_number().over(w)).where("rn <= 2").orderBy("city_id", "rn")
for row in top.collect():
    print(f"city {row['city_id']} #{row['rn']}: driver {row['driver_id']} earned {row['revenue']}")

# Rolling 7 days per city: a RANGE frame on the day number, so a missing day does not
# stretch the window the way a ROWS frame would.
daily = trips.groupBy("city_id", "day").agg(F.round(F.sum("fare"), 0).alias("revenue"))
w7 = Window.partitionBy("city_id").orderBy(F.unix_date("day")).rangeBetween(-6, 0)
rolling = daily.withColumn("rev_7d", F.sum("revenue").over(w7)).where("city_id = 1").orderBy("day")
for row in rolling.collect()[5:9]:
    print(f"city 1 {row['day']}: day {row['revenue']:,.0f}, last 7 days {row['rev_7d']:,.0f}")`;

const ANSI = `"""Spark 4 turns ANSI SQL mode on by default: bad casts and division by zero now fail."""

import logging

from pyspark.sql import SparkSession

logging.getLogger("SQLQueryContextLogger").disabled = True  # The errors are printed below, once.
spark = SparkSession.builder.appName("ansi").getOrCreate()
print("spark", spark.version, " ansi:", spark.conf.get("spark.sql.ansi.enabled"))

for sql in ["SELECT CAST('12a' AS INT) AS fare", "SELECT 10 / 0 AS ratio"]:
    try:
        print(sql, "->", spark.sql(sql).first()[0])
    except Exception as error:  # noqa: BLE001  (the lab prints the error to read it)
        print(sql, "-> ERROR", str(error).splitlines()[0][:80])

print("SELECT try_cast('12a' AS INT) ->", spark.sql("SELECT try_cast('12a' AS INT)").first()[0])
print("SELECT try_divide(10, 0) ->", spark.sql("SELECT try_divide(10, 0)").first()[0])

spark.conf.set("spark.sql.ansi.enabled", "false")
print("with ansi off, CAST('12a' AS INT) ->", spark.sql("SELECT CAST('12a' AS INT)").first()[0],
      "(a silent NULL: the Spark 3 behaviour)")`;

export const LAB: DockerLab = {
  track: 'spark',
  title: 'Spark 4 on a two-worker cluster: plans, joins, skew and the UI',
  scenario:
    'You join a team whose Spark jobs are slow and sometimes fail. On a small real cluster (a master, two workers and a history server) you read physical plans, watch Spark choose a join, find a hot key that gives one task 40% of the rows, fix it two ways, measure small files and Python UDFs, crash the driver on purpose, and practise the nested-data and window code that live coding rounds ask for.',
  minutes: 80,
  images: [
    {
      ref: 'apache/spark:4.3.0-python3',
      why: 'The base of the lab image: Spark 4.3 with Python. Every container runs it.',
    },
  ],
  memoryGb: 5,
  ports: [
    { port: 18083, what: 'the Spark master UI: workers, cores and running applications' },
    {
      port: 18082,
      what: 'the Spark history server: every finished job, with its stages and tasks',
    },
  ],
  files: [
    {
      name: 'compose.yaml',
      about:
        'A master, two workers with 2 cores and 1.5 GB each, a history server, and the driver container.',
      content: COMPOSE,
    },
    {
      name: 'Dockerfile',
      about: 'The Spark image plus pandas and Arrow, for pandas UDFs.',
      content: DOCKERFILE,
    },
    {
      name: 'conf/spark-defaults.conf',
      about:
        'Settings every container reads: the master URL, memory, 8 shuffle partitions, event logs.',
      content: DEFAULTS,
    },
    {
      name: 'conf/log4j2.properties',
      about: 'Warnings and errors only, so the jobs’ own output is easy to read.',
      content: LOG4J,
    },
    {
      name: 'submit',
      about: 'Runs «spark-submit» in a one-off driver container.',
      content: SUBMIT,
    },
    {
      name: 'jobs/make_data.py',
      about: '6 million trips with a hot driver key, drivers, cities and nested JSON orders.',
      content: MAKE_DATA,
    },
    { name: 'jobs/plan.py', about: 'Lazy evaluation and the physical plan.', content: PLAN },
    { name: 'jobs/joins.py', about: 'Broadcast against sort-merge join.', content: JOINS },
    {
      name: 'jobs/skew.py',
      about: 'The skewed join, run plain, with AQE skew handling, and salted.',
      content: SKEW,
    },
    {
      name: 'jobs/small_files.py',
      about: 'The same data as 1,000 files and as 1 file.',
      content: SMALL_FILES,
    },
    {
      name: 'jobs/udf.py',
      about: 'Two Python UDFs, a pandas UDF and a built-in expression.',
      content: UDF,
    },
    {
      name: 'jobs/collect.py',
      about: 'Too much data to the driver, then the fix.',
      content: COLLECT,
    },
    {
      name: 'jobs/nested.py',
      about: 'JSON with a schema, explode, and the VARIANT type.',
      content: NESTED,
    },
    {
      name: 'jobs/windows.py',
      about: 'Top N per group and a rolling 7-day sum.',
      content: WINDOWS,
    },
    {
      name: 'jobs/ansi.py',
      about: 'Spark 4’s ANSI mode: casts and division that now fail.',
      content: ANSI,
    },
  ],
  steps: [
    {
      title: 'Build the image and start the cluster',
      body: 'The master keeps the list of workers. Each worker offers 2 cores and 1.5 GB to applications. Your job’s driver runs in its own short-lived container and asks the master for executors: one per worker, 2 cores and 1 GB each. That is a real standalone cluster, the same shape as YARN or Kubernetes with smaller numbers.',
      lessons: ['execution-model'],
      shell: `chmod +x submit
docker compose build spark-master
docker compose up -d --wait
until curl -s localhost:18083/json/ | grep -q '"aliveworkers" : 2'; do sleep 2; done
curl -s localhost:18083/json/ | grep -E '^  "(aliveworkers|cores|memory)"'`,
      check:
        'The build ends with the image «delab-spark-node». Then «"aliveworkers" : 2», «"cores" : 4» and «"memory" : 3072»: two workers with 2 cores and 1,536 MB each.',
      ui: 'Open http://localhost:18083. The master page lists two workers, each «ALIVE» with 2 cores and 1.5 GiB.',
    },
    {
      title: 'Make the data',
      body: 'The job writes 6 million trips for March 2026 as Parquet, partitioned by day, plus 200,001 drivers, 20 cities and 50,000 nested JSON orders. 40% of trips have «driver_id» 0, «unassigned»: the hot key you will meet in the join. Six million rows would fit DuckDB on a laptop; here they stand in for six billion.',
      lessons: ['execution-model', 'partitions-and-files', 'duckdb-spark-trino'],
      shell: `./submit /jobs/make_data.py`,
      check:
        '«trips 6000000 files 240»: 30 day folders with 8 files each. Then «drivers 200001 orders 50000».',
    },
    {
      title: 'Read the plan before you run it',
      body: 'Transformations only build a plan; an action runs it. Read the physical plan from the bottom up. «PartitionFilters» means Spark reads only the folder for 5 March. «PushedFilters» lets Parquet skip row groups. «ReadSchema» shows only two columns are read. The «Exchange» is the shuffle between the partial and the final aggregate.',
      lessons: ['execution-model', 'catalyst-aqe-join-selection'],
      predict: 'How many Spark jobs run when you build the query? And when you collect it?',
      shell: `./submit /jobs/plan.py`,
      check:
        '«Jobs after reading the folder: 1» (Spark lists the files and reads one footer for the schema) and «Jobs after building the query: 1»: building ran nothing. The plan shows «PartitionFilters: [isnotnull(day#5), (day#5 = 2026-03-05)]», «PushedFilters: [IsNotNull(fare), GreaterThan(fare,40.0)]» and «ReadSchema: struct<city_id:int,fare:double>». After one «collect»: «Jobs after one action: 3», because AQE runs each stage as its own job. City 1 has 2,235 trips over 40 on 5 March.',
    },
    {
      title: 'Watch Spark choose a join',
      body: 'A side smaller than «spark.sql.autoBroadcastJoinThreshold» (10 MB by default) is copied to every executor: a broadcast hash join, with no shuffle of the big side. Turn broadcasting and AQE off, and Spark shuffles and sorts both sides: a sort-merge join.',
      lessons: ['catalyst-aqe-join-selection', 'joins-and-skew'],
      predict: 'Which join will Spark pick for 20 cities? For 200,001 drivers?',
      shell: `./submit /jobs/joins.py`,
      check:
        '«BroadcastHashJoin» for cities and for drivers: 200,001 drivers with 3 columns are about 2 MB, under the 10 MB threshold. With broadcast and AQE off, «SortMergeJoin», and the count takes about twice as long (5.2 s against 1.7 s in our run; yours will differ).',
    },
    {
      title: 'Break it: one hot key, one overloaded task',
      kind: 'break',
      body: 'A shuffle sends every row with the same key to the same partition. Forty per cent of trips share «driver_id» 0, so one of the 8 partitions gets 2.8 million rows while the others get about 450,000. On real data, that one task runs for hours while the other executors sit idle, or it runs out of memory.',
      lessons: ['joins-and-skew', 'shuffle-internals-and-sizing'],
      predict: 'How many rows will the largest shuffle partition hold, compared with the median?',
      shell: `./submit /jobs/skew.py off`,
      check:
        '«Rows per shuffle partition: [449130, 447461, 452883, 452036, 449726, 447878, 450833, 2850053]». The join stage has 8 tasks: the median task reads 475,836 rows and the largest 2,875,041, six times more. The result is the same in every mode: auto 27.51, bike 27.5, car 27.51.',
    },
    {
      title: 'Fix it twice: AQE skew join, then salting',
      body: 'Adaptive Query Execution measures each shuffle partition after the map side runs, and splits a partition far bigger than the median into several tasks, copying the matching rows of the other side. Salting is the manual version: spread the hot key over 8 salt values on the big side and copy the small side’s row 8 times. At this size the extra tasks cost more than they save, so compare rows per task rather than seconds; on billions of rows, the slowest task sets the time of the whole job.',
      lessons: ['joins-and-skew', 'catalyst-aqe-join-selection'],
      shell: `./submit /jobs/skew.py on
./submit /jobs/skew.py salt`,
      check:
        'With AQE: the join stage has 15 tasks, and the largest reads 478,074 rows, about the median of 460,611: the hot partition was split into 8. Salted: 8 tasks, the largest reads 1,078,604 rows, because salts share partitions with other keys. Both give the same averages as before. In our run the wall time went up (9.8 s and 9.3 s against 5.4 s): at this size, splitting costs more than the straggler.',
    },
    {
      title: 'Break it: a thousand small files',
      kind: 'break',
      body: 'One day of trips written with «repartition(1000)» becomes 1,000 files of a few KB. Every file costs a listing entry, an open, a footer read and a task. Parquet also compresses worse in small pieces. Streaming jobs and over-partitioned writes produce this every day; compaction is the fix.',
      lessons: ['partitions-and-files'],
      predict: 'Same rows, same columns. Which is bigger on disk, and which reads faster?',
      shell: `./submit /jobs/small_files.py`,
      check:
        '«day_small: 1000 files, 6.2 MB, 6 KB per file» against «day_compact: 1 files, 3.0 MB»: the same rows take twice the space in small files. Reading and grouping took 2.6 s against 0.4 s in our run.',
    },
    {
      title: 'Break it: Python UDFs',
      kind: 'break',
      body: 'A Python UDF moves every row from the JVM to a Python worker and back. Spark 4 sends the rows in Arrow batches by default; «useArrow=False» shows the old row-by-row pickling. A pandas UDF works on whole columns. A built-in expression never leaves the JVM and Catalyst can optimise it. Use them in that order of preference: built-in first.',
      lessons: ['memory-and-udfs', 'spark-4-changes'],
      shell: `./submit /jobs/udf.py`,
      check:
        'All four give the same counts (high 2,002,600, low 1,333,402, mid 2,663,998). In our run: pickled UDF 6.5 s with «BatchEvalPython» in the plan, Arrow UDF 3.2 s and pandas UDF 2.3 s with «ArrowEvalPython», built-in 1.2 s with no Python node.',
    },
    {
      title: 'Break it: collect() to the driver',
      kind: 'break',
      body: '«collect()» copies every row to the driver, one JVM with 1 GB. The lab lowers «spark.driver.maxResultSize» to 64 MB so the guard trips before the driver runs out of memory; with the default of 1 GB, a bigger table kills the driver with an OutOfMemoryError instead. Aggregate on the executors, then collect the small answer, or write the result to storage.',
      lessons: ['memory-model-and-oom', 'memory-and-udfs'],
      shell: `./submit /jobs/collect.py`,
      check:
        '«FAILED: Total size of serialized results of 4 tasks (72.1 MiB) is bigger than spark.driver.maxResultSize (64.0 MiB)». Spark aborted the job before the driver filled up. The aggregate then returns three rows, the top cities by revenue, at about 8.28 million each.',
    },
    {
      title: 'Nested JSON and the VARIANT type',
      body: 'Parse JSON with an explicit schema instead of letting Spark infer it on every run. «explode» turns each item of an array into a row: 50,000 orders become one row per item. Spark 4’s VARIANT stores the JSON once in a binary form, and «variant_get» reads a path with no schema: good for a raw layer whose shape changes.',
      lessons: ['nested-data-and-json', 'spark-4-changes'],
      shell: `./submit /jobs/nested.py`,
      check:
        'The raw line shows a «customer» struct and an «items» array. «orders: 50000  item rows after explode: 125000», top SKUs «sku-11», «sku-15» and «sku-19» at 65625.0 each, and «from VARIANT: 0 sku-21».',
    },
    {
      title: 'Windows: top N per group and a rolling week',
      body: 'Two patterns cover most live coding rounds. Top N: «row_number()» over a window partitioned by the group and ordered by the metric, then filter. Rolling: a frame over a range of day numbers, so a missing day does not widen the window the way a frame over rows would.',
      lessons: ['pyspark-live-coding'],
      shell: `./submit /jobs/windows.py`,
      check:
        'Two drivers for each of cities 1 and 2, with revenue near 230. Then four days for city 1: on 6 March «last 7 days» is about 985,000 because only six days exist yet; from 7 March it is about 1.15 million, seven days of about 165,000.',
    },
    {
      title: 'Break it: Spark 4 fails where Spark 3 returned NULL',
      kind: 'break',
      body: 'Spark 4 turns ANSI SQL mode on by default. A bad cast or a division by zero now fails the query instead of writing a silent NULL. That catches real bugs, and it breaks old jobs during an upgrade. «try_cast» and «try_divide» say on purpose that a NULL is fine.',
      lessons: ['spark-4-changes'],
      predict: "What does «CAST('12a' AS INT)» return on Spark 4?",
      shell: `./submit /jobs/ansi.py`,
      check:
        '«spark 4.3.0  ansi: true». The cast fails with «[CAST_INVALID_INPUT]» and the division with «[DIVIDE_BY_ZERO]». «try_cast» and «try_divide» return «None». With ANSI off, the bad cast returns «None» silently.',
    },
    {
      title: 'Read your jobs in the history server',
      body: 'Every job wrote an event log, so the history server can show it after it finished. This is where you debug a slow job: the stage with the longest duration, then its task summary, where a maximum far above the median means skew, and spill or GC time means memory pressure.',
      lessons: ['reading-the-spark-ui', 'shuffle-internals-and-sizing'],
      shell: `curl -s localhost:18082/api/v1/applications | grep -o '"name" : "[a-z_-]*"' | sort`,
      check:
        'Twelve applications, one per job you ran: «ansi», «collect», «joins», «make_data», «nested», «plan», «skew-off», «skew-on», «skew-salt», «small_files», «udf» and «windows».',
      ui: 'Open http://localhost:18082 and choose «skew-off». In Stages, open the stage with 8 tasks that reads the most shuffle data. In Summary Metrics, «Shuffle Read Size / Records» has a maximum about six times the median. Then open «skew-on»: the same stage has 15 tasks and an even summary.',
    },
  ],
  cleanup: [
    {
      title: 'Remove the cluster, the data, the event logs and the image',
      body: 'The trips and the event logs live in two volumes, so «-v» removes them. «--rmi local» removes the image Compose built. The «apache/spark» base image stays.',
      lessons: [],
      shell: `cd ~/de-labs/spark
docker compose --profile tools down -v --rmi local`,
      check:
        'The five containers, the volumes «delab-spark_data» and «delab-spark_events», the network and the image «delab-spark-node» are removed.',
    },
  ],
  verify: verifyNothingLeft('spark'),
};
