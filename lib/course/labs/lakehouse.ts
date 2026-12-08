/**
 * The lakehouse track's Docker lab: RustFS as S3, the Iceberg REST catalog,
 * pyiceberg and DuckDB. File formats and encodings, row-group skipping,
 * object storage semantics, Iceberg commits, time travel and rollback,
 * upserts, schema and partition evolution, compaction, a second engine and
 * BigQuery pricing.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-lakehouse
services:
  s3:
    image: rustfs/rustfs:1.0.7
    command: /data
    environment:
      RUSTFS_ACCESS_KEY: lab-access
      RUSTFS_SECRET_KEY: lab-secret-key
      RUSTFS_CONSOLE_ENABLE: "true"
    volumes:
      - objects:/data
    ports:
      - "18086:9001"
  catalog:
    image: apache/iceberg-rest-fixture:1.10.1
    environment:
      AWS_ACCESS_KEY_ID: lab-access
      AWS_SECRET_ACCESS_KEY: lab-secret-key
      AWS_REGION: us-east-1
      CATALOG_WAREHOUSE: s3://lake/warehouse
      CATALOG_IO__IMPL: org.apache.iceberg.aws.s3.S3FileIO
      CATALOG_S3_ENDPOINT: http://s3:9000
      CATALOG_S3_PATH__STYLE__ACCESS: "true"
    depends_on:
      - s3
  tools:
    build: .
    image: delab-lakehouse-tools
    # Your WSL user, so the files the scripts write in work/ stay yours to delete.
    user: "\${LAB_UID:-1000}:\${LAB_GID:-1000}"
    working_dir: /work
    environment:
      HOME: /tmp
      AWS_ACCESS_KEY_ID: lab-access
      AWS_SECRET_ACCESS_KEY: lab-secret-key
      AWS_REGION: us-east-1
    volumes:
      - ./work:/work
    profiles: ["tools"]
volumes:
  objects:`;

const DOCKERFILE = `FROM python:3.13-slim
# pyiceberg writes and reads Iceberg tables; DuckDB reads Parquet and Iceberg.
# The DuckDB extensions are downloaded now, into a folder every user can read.
RUN pip install --no-cache-dir "pyiceberg[pyarrow,pyiceberg-core]==0.12.0" duckdb==2.0.1 \\
 && python -c "import duckdb; duckdb.sql(\\"SET extension_directory = '/opt/duckdb'; INSTALL httpfs; INSTALL avro; INSTALL iceberg\\")" \\
 && chmod -R a+rX /opt/duckdb
WORKDIR /work`;

const RUN = `#!/usr/bin/env sh
# Runs one of the lab's Python scripts in the tools container, from the work folder.
docker compose run --rm -T tools python "$@" 2>&1 | grep -v " Container \\| Volume "`;

const LAKE = `"""Shared helpers: the Iceberg REST catalog, the S3 bucket, and a listing of what is in it."""

from pyarrow import fs
from pyiceberg.catalog import load_catalog

S3 = fs.S3FileSystem(endpoint_override="http://s3:9000", scheme="http",
                     access_key="lab-access", secret_key="lab-secret-key", region="us-east-1",
                     allow_bucket_creation=True)


def catalog():
    return load_catalog("lake", **{
        "type": "rest",
        "uri": "http://catalog:8181",
        "s3.endpoint": "http://s3:9000",
        "s3.path-style-access": "true",
        "s3.access-key-id": "lab-access",
        "s3.secret-access-key": "lab-secret-key",
        "s3.region": "us-east-1",
    })


def objects(prefix: str) -> dict[str, int]:
    """Counts the objects under a prefix by their kind: data, manifest, metadata."""
    kinds: dict[str, int] = {}
    for info in S3.get_file_info(fs.FileSelector(prefix, recursive=True)):
        if info.type != fs.FileType.File:
            continue
        name = info.path.rsplit("/", 1)[-1]
        kind = ("data file" if name.endswith(".parquet") else
                "manifest list" if name.startswith("snap-") else
                "manifest" if name.endswith(".avro") else
                "table metadata" if name.endswith(".metadata.json") else "other")
        kinds[kind] = kinds.get(kind, 0) + 1
    return dict(sorted(kinds.items()))`;

const FORMATS = `"""One million trips in five formats, then a look inside the Parquet file."""

import os

import duckdb

con = duckdb.connect()
con.execute("""
CREATE TABLE trips AS
SELECT i AS trip_id,
       (['BLR','SF','LDN','NYC'])[1 + (hash(i) % 4)::INT] AS city,
       TIMESTAMP '2026-03-01' + to_seconds((hash(i * 7) % 2592000)::BIGINT) AS ts,
       round(5 + (hash(i * 13) % 4500) / 100.0, 2) AS fare,
       'unused text that every row repeats' AS note
FROM range(1000000) t(i)
""")
os.makedirs("out", exist_ok=True)
con.execute("COPY trips TO 'out/trips.csv' (HEADER)")
con.execute("COPY trips TO 'out/trips.json' (FORMAT json)")
con.execute("COPY trips TO 'out/trips_plain.parquet' (FORMAT parquet, COMPRESSION uncompressed)")
con.execute("COPY trips TO 'out/trips_snappy.parquet' (FORMAT parquet, COMPRESSION snappy)")
con.execute("COPY trips TO 'out/trips_zstd.parquet' (FORMAT parquet, COMPRESSION zstd)")
for name in ["trips.csv", "trips.json", "trips_plain.parquet", "trips_snappy.parquet", "trips_zstd.parquet"]:
    print(f"{name:<22} {os.path.getsize('out/' + name) / 1e6:6.1f} MB")

print("\\nInside trips_zstd.parquet: one row group, column by column")
for column, encodings, size in con.execute("""
    SELECT path_in_schema, encodings, total_compressed_size
    FROM parquet_metadata('out/trips_zstd.parquet') WHERE row_group_id = 0 ORDER BY column_id""").fetchall():
    print(f"  {column:<8} {encodings:<32} {size / 1e3:8.0f} KB")
groups = con.execute("SELECT count(DISTINCT row_group_id) FROM parquet_metadata('out/trips_zstd.parquet')").fetchone()[0]
print(f"row groups: {groups}")`;

const SKIPPING = `"""Row-group skipping: min/max statistics help only if the data is sorted by the filter column."""

import duckdb

con = duckdb.connect()
con.execute("CREATE VIEW trips AS SELECT * FROM 'out/trips_zstd.parquet'")
con.execute("COPY (SELECT * FROM trips ORDER BY ts) TO 'out/trips_sorted.parquet' (FORMAT parquet, COMPRESSION zstd)")
LOW, HIGH = "2026-03-10 00:00:00", "2026-03-11 00:00:00"
for name in ["trips_zstd.parquet", "trips_sorted.parquet"]:
    total, may_match = con.execute(f"""
        SELECT count(*), count(*) FILTER (WHERE stats_min <= '{HIGH}' AND stats_max >= '{LOW}')
        FROM parquet_metadata('out/{name}') WHERE path_in_schema = 'ts'""").fetchone()
    print(f"{name:<22} row groups {total:>3}, must read {may_match:>3} for one day of 30")`;

const OBJECTS = `"""Object storage is not a file system: no append, and a rename is a copy and a delete."""

import os
import time

from pyarrow import fs

from lake import S3

S3.create_dir("lake")
fs.copy_files("out/trips_zstd.parquet", "lake/raw/trips.parquet", destination_filesystem=S3)
info = S3.get_file_info("lake/raw/trips.parquet")
print(f"uploaded lake/raw/trips.parquet: {info.size / 1e6:.1f} MB")

start = time.time()
os.rename("out/trips.csv", "out/renamed.csv")
print(f"local rename of a 71 MB file: {(time.time() - start) * 1000:.2f} ms (only the name changes)")
os.rename("out/renamed.csv", "out/trips.csv")
fs.copy_files("out/trips.csv", "lake/raw/trips.csv", destination_filesystem=S3)
start = time.time()
S3.move("lake/raw/trips.csv", "lake/raw/renamed.csv")
print(f"S3 'rename' of the same file: {(time.time() - start) * 1000:.0f} ms (a full copy, then a delete)")

try:
    with S3.open_append_stream("lake/raw/renamed.csv") as stream:
        stream.write(b"one more row\\n")
except Exception as error:  # noqa: BLE001  (the lab prints the error to read it)
    print("append to an object:", type(error).__name__, str(error)[:70])
print("objects under lake/raw:", [i.path for i in S3.get_file_info(fs.FileSelector("lake/raw"))])`;

const TABLE_CREATE = `"""Create an Iceberg table partitioned by day, load three days, and look at what a commit writes."""

import duckdb
from pyiceberg.partitioning import PartitionField, PartitionSpec
from pyiceberg.schema import Schema
from pyiceberg.transforms import DayTransform
from pyiceberg.types import DoubleType, LongType, NestedField, StringType, TimestampType

from lake import catalog, objects

cat = catalog()
cat.create_namespace_if_not_exists("rides")
if cat.table_exists("rides.trips"):
    cat.purge_table("rides.trips")  # Start clean when you run the step again.
schema = Schema(
    NestedField(1, "trip_id", LongType(), required=True),
    NestedField(2, "city", StringType()),
    NestedField(3, "ts", TimestampType()),
    NestedField(4, "fare", DoubleType()),
    identifier_field_ids=[1],
)
spec = PartitionSpec(PartitionField(source_id=3, field_id=1000, transform=DayTransform(), name="ts_day"))
table = cat.create_table("rides.trips", schema=schema, partition_spec=spec)
print("table location:", table.location())

source = duckdb.sql("SELECT trip_id, city, ts, fare FROM 'out/trips_sorted.parquet'")
for day in ["2026-03-01", "2026-03-02", "2026-03-03"]:
    batch = duckdb.sql(f"SELECT * FROM source WHERE ts::DATE = DATE '{day}'").arrow().read_all()
    batch = batch.cast(table.schema().as_arrow())
    table.append(batch)
    print(f"appended {day}: {batch.num_rows} rows, snapshot {table.current_snapshot().snapshot_id}")

print("snapshots:", len(table.snapshots()), " rows:", table.scan().to_arrow().num_rows)
print("objects in the bucket:", objects("lake/warehouse/rides/trips"))`;

const BAD_WRITE = `"""A re-run of 2 March writes fares in cents instead of dollars. Time travel, then roll back."""

import pyarrow.compute as pc
from pyiceberg.expressions import And, GreaterThanOrEqual, LessThan

from lake import catalog

MARCH_2 = And(GreaterThanOrEqual("ts", "2026-03-02T00:00:00"), LessThan("ts", "2026-03-03T00:00:00"))
table = catalog().load_table("rides.trips")
good = table.current_snapshot().snapshot_id


def revenue(**scan_options) -> str:
    rows = table.scan(row_filter=MARCH_2, **scan_options).to_arrow()
    return f"{rows.num_rows} rows, revenue {pc.sum(rows['fare']).as_py():,.0f}"


print("before the bad write:  ", revenue())
day = table.scan(row_filter=MARCH_2).to_arrow()
broken = day.set_column(day.schema.get_field_index("fare"), "fare", pc.multiply(day["fare"], 100))
table.overwrite(broken, overwrite_filter=MARCH_2)  # One commit: delete the day, add the new files.
print("after the bad write:   ", revenue())
print("time travel to before: ", revenue(snapshot_id=good))
print("snapshots:", len(table.snapshots()), "(an overwrite commits a delete and an append)")

table.manage_snapshots().rollback_to_snapshot(good).commit()
table = catalog().load_table("rides.trips")
print("after rollback:        ", revenue())
print("snapshots kept:", len(table.snapshots()), "- the bad ones stay until they expire")`;

const UPSERT = `"""Merge late changes into the table by key: Iceberg's MERGE, with pyiceberg's upsert."""

import pyarrow as pa

from lake import catalog, objects

table = catalog().load_table("rides.trips")
before = objects("lake/warehouse/rides/trips")["data file"]
fixed = table.scan(limit=3).to_arrow().to_pylist()  # Three trips that need a fare correction
for row in fixed:
    row["fare"] = round(row["fare"] + 1.0, 2)
fixed.append({"trip_id": 999_999_999, "city": "SF", "ts": fixed[0]["ts"], "fare": 42.0})  # A late new trip
result = table.upsert(pa.Table.from_pylist(fixed, schema=table.schema().as_arrow()))
print(f"upsert: {result.rows_updated} rows updated, {result.rows_inserted} inserted")
after = catalog().load_table("rides.trips")
print("rows now:", after.scan().to_arrow().num_rows)
print("data files before:", before, " after:", objects("lake/warehouse/rides/trips")["data file"],
      "(copy-on-write: a changed file is written again in full)")`;

const EVOLVE = `"""Change the schema and the partitioning of a live table without rewriting old files."""

import pyarrow as pa
from pyiceberg.transforms import HourTransform
from pyiceberg.types import StringType

from lake import catalog

table = catalog().load_table("rides.trips")
with table.update_schema() as update:
    update.add_column("payment_method", StringType())
    update.rename_column("fare", "fare_usd")
table = catalog().load_table("rides.trips")
print("columns:", [field.name for field in table.schema().fields])

with table.update_spec() as update:
    update.remove_field("ts_day")
    update.add_field("ts", HourTransform(), "ts_hour")
table = catalog().load_table("rides.trips")
print("partition spec now:", table.spec())

new = table.scan(limit=2).to_arrow().to_pylist()
for i, row in enumerate(new):
    row.update(trip_id=2_000_000 + i, payment_method="upi")
table.append(pa.Table.from_pylist(new, schema=table.schema().as_arrow()))

files = table.inspect.files().to_pylist()
by_spec: dict[int, int] = {}
for f in files:
    by_spec[f["spec_id"]] = by_spec.get(f["spec_id"], 0) + 1
print("live data files by partition spec:", by_spec)
rows = table.scan(selected_fields=("trip_id", "fare_usd", "payment_method")).to_arrow()
print("old rows read with the new column as null:", rows.filter(pa.compute.is_null(rows["payment_method"])).num_rows)`;

const SMALL_FILES = `"""A streaming job commits every few seconds: 60 tiny appends. Then compact and expire."""

import time
from datetime import datetime, timezone

from pyiceberg.catalog import Catalog
from pyiceberg.partitioning import PartitionField, PartitionSpec
from pyiceberg.schema import Schema
from pyiceberg.transforms import DayTransform
from pyiceberg.types import DoubleType, LongType, NestedField, StringType, TimestampType

from lake import catalog, objects

cat: Catalog = catalog()
if cat.table_exists("rides.events"):
    cat.purge_table("rides.events")
schema = Schema(NestedField(1, "event_id", LongType()), NestedField(2, "city", StringType()),
                NestedField(3, "ts", TimestampType()), NestedField(4, "fare", DoubleType()))
table = cat.create_table("rides.events", schema=schema, partition_spec=PartitionSpec(
    PartitionField(source_id=3, field_id=1000, transform=DayTransform(), name="ts_day")))
source = cat.load_table("rides.trips").scan(selected_fields=("trip_id", "city", "ts", "fare_usd")).to_arrow()
source = source.rename_columns(["event_id", "city", "ts", "fare"]).sort_by("ts")
for i in range(60):
    table.append(source.slice(i * 500, 500).cast(table.schema().as_arrow()))


def report(label: str) -> None:
    t = catalog().load_table("rides.events")
    start = time.time()
    rows = t.scan().to_arrow().num_rows
    print(f"{label:<17} rows {rows:>6}, live files {len(t.inspect.files()):>3}, snapshots {len(t.snapshots()):>3}, "
          f"scan {time.time() - start:.2f}s, objects {objects('lake/warehouse/rides/events')}")


report("after 60 commits:")
table = catalog().load_table("rides.events")
table.overwrite(table.scan().to_arrow())  # Compaction: the same rows, rewritten as one file per day.
report("after compaction:")
table = catalog().load_table("rides.events")
table.maintenance.expire_snapshots().older_than(datetime.now(timezone.utc)).commit()  # Keeps the current one.
report("after expiry:")`;

const ENGINES = `"""A second engine reads the same table through the same catalog: DuckDB, with no copy."""

import duckdb

con = duckdb.connect(config={"extension_directory": "/opt/duckdb"})  # Installed in the image
con.execute("LOAD httpfs; LOAD avro; LOAD iceberg")
con.execute("""CREATE SECRET lake_s3 (TYPE s3, KEY_ID 'lab-access', SECRET 'lab-secret-key',
               ENDPOINT 's3:9000', URL_STYLE 'path', USE_SSL false, REGION 'us-east-1')""")
con.execute("ATTACH 'lake' AS lake (TYPE iceberg, ENDPOINT 'http://catalog:8181', AUTHORIZATION_TYPE 'none')")
print("tables DuckDB sees in the catalog:", [f"{row[1]}.{row[2]}" for row in con.sql("SHOW ALL TABLES").fetchall()])
print(con.sql("""SELECT city, count(*) AS trips, round(sum(fare_usd)) AS revenue, count(payment_method) AS with_method
                 FROM lake.rides.trips GROUP BY city ORDER BY city"""))`;

const COST = `"""What a query would cost on BigQuery on-demand pricing, from the logical size of the columns it reads.

BigQuery bills the bytes of the columns a query reads, uncompressed: 8 bytes per INT64,
FLOAT64 or TIMESTAMP value, and 2 bytes plus the UTF-8 length per STRING. On-demand
pricing in the US is $6.25 per TiB. We measure 1 million rows and scale to 1 billion.
"""

import duckdb

PRICE_PER_TIB = 6.25
SCALE = 1000  # 1 million rows here stand for 1 billion in production
RUNS_PER_MONTH = 500 * 30  # A dashboard tile refreshed 500 times a day
con = duckdb.connect()
con.execute("CREATE VIEW trips AS SELECT * FROM 'out/trips_sorted.parquet'")
sizes = con.execute("""SELECT 8 * count(*), 8 * count(*), 8 * count(*), sum(2 + strlen(city)), sum(2 + strlen(note))
                       FROM trips""").fetchone()
column_bytes = dict(zip(["trip_id", "ts", "fare", "city", "note"], sizes))
day_share = con.execute("SELECT count(*) FILTER (WHERE ts::DATE = DATE '2026-03-10') / count(*) FROM trips").fetchone()[0]
city_share = con.execute("SELECT count(*) FILTER (WHERE city = 'BLR') / count(*) FROM trips").fetchone()[0]

queries = [
    ("SELECT * (all columns, all days)", list(column_bytes), 1.0),
    ("SELECT city, fare (all days)", ["city", "fare"], 1.0),
    ("... WHERE day = '2026-03-10' (partitioned by day)", ["city", "fare", "ts"], day_share),
    ("... AND city = 'BLR' (also clustered by city)", ["city", "fare", "ts"], day_share * city_share),
]
for label, columns, share in queries:
    scanned = sum(column_bytes[c] for c in columns) * share * SCALE
    per_run = scanned / 2**40 * PRICE_PER_TIB
    print(f"{label:<50} {scanned / 2**30:6.1f} GiB  \${per_run:6.3f} a run  \${per_run * RUNS_PER_MONTH:8,.0f} a month")`;

export const LAB: DockerLab = {
  track: 'lakehouse',
  title: 'A lakehouse on your laptop: Parquet, object storage and Iceberg',
  scenario:
    'You are building the ride platform’s lake. You measure why Parquet wins, see that object storage is not a disk, then run an Apache Iceberg table on an S3-compatible store with a REST catalog: you recover from a bad write with time travel, merge late corrections, change the schema and the partitioning of a live table, clean up after a streaming job, read the table from a second engine, and price the same queries on BigQuery.',
  minutes: 75,
  images: [
    {
      ref: 'rustfs/rustfs:1.0.7',
      why: 'An S3-compatible object store, standing in for S3, GCS or ADLS.',
    },
    {
      ref: 'apache/iceberg-rest-fixture:1.10.1',
      why: 'The Iceberg REST catalog from the Apache Iceberg project.',
    },
    {
      ref: 'python:3.13-slim',
      why: 'The base of the tools image: pyiceberg 0.12.0 and DuckDB 2.0.1.',
    },
  ],
  memoryGb: 2,
  ports: [
    {
      port: 18086,
      what: 'the RustFS console, to browse the bucket (user «lab-access», password «lab-secret-key»)',
    },
  ],
  standIn:
    'BigQuery runs only in Google Cloud, so the last step prices your queries with BigQuery’s published rules (bytes per column type, $6.25 per TiB on demand) applied to the real column sizes of your data. RustFS stands in for S3: the same API, on your machine.',
  files: [
    {
      name: 'compose.yaml',
      about: 'The object store, the Iceberg REST catalog and the tools container.',
      content: COMPOSE,
    },
    {
      name: 'Dockerfile',
      about: 'Python with pyiceberg and DuckDB, and DuckDB’s Iceberg extensions.',
      content: DOCKERFILE,
    },
    { name: 'run', about: 'Runs one of the scripts in the tools container.', content: RUN },
    {
      name: 'work/lake.py',
      about: 'Shared helpers: the catalog, the bucket, and a count of objects by kind.',
      content: LAKE,
    },
    {
      name: 'work/formats.py',
      about: 'One million trips as CSV, JSON and three kinds of Parquet.',
      content: FORMATS,
    },
    {
      name: 'work/skipping.py',
      about: 'Row groups a one-day query must read, unsorted against sorted.',
      content: SKIPPING,
    },
    {
      name: 'work/objects.py',
      about: 'Upload, «rename» and append on object storage.',
      content: OBJECTS,
    },
    {
      name: 'work/table_create.py',
      about: 'An Iceberg table partitioned by day, loaded in three commits.',
      content: TABLE_CREATE,
    },
    {
      name: 'work/bad_write.py',
      about: 'A bad overwrite, time travel, and a rollback.',
      content: BAD_WRITE,
    },
    { name: 'work/upsert.py', about: 'Merge corrections and a late row by key.', content: UPSERT },
    {
      name: 'work/evolve.py',
      about: 'Add and rename a column; change the partitioning from day to hour.',
      content: EVOLVE,
    },
    {
      name: 'work/small_files.py',
      about: '60 small commits, then compaction and snapshot expiry.',
      content: SMALL_FILES,
    },
    {
      name: 'work/engines.py',
      about: 'DuckDB reads the same table through the same catalog.',
      content: ENGINES,
    },
    {
      name: 'work/cost.py',
      about: 'BigQuery’s bill for four versions of one query.',
      content: COST,
    },
  ],
  steps: [
    {
      title: 'Start the object store and the catalog',
      body: 'The object store keeps files; the catalog keeps, for each table, a pointer to its current metadata file. Every engine that wants the table asks the catalog first. That pointer swap is the atomic commit that turns a folder of files into a table.',
      lessons: ['warehouse-lake-lakehouse', 'catalogs'],
      shell: `chmod +x run
docker compose build tools
docker compose up -d --wait`,
      check:
        'The build ends with the image «delab-lakehouse-tools», and the catalog container is «Healthy».',
      ui: 'Open http://localhost:18086 and sign in with «lab-access» and «lab-secret-key». There are no buckets yet.',
    },
    {
      title: 'Five formats, one million rows',
      body: 'Parquet stores each column together, so it compresses well and a query reads only the columns it needs. Inside, look at the encodings: a column with few distinct values gets a dictionary, and a column with one value almost disappears. CSV and JSON repeat every value and every field name in every row.',
      lessons: ['file-formats', 'compression-and-encoding'],
      predict: 'The CSV is about 70 MB. How big is the same data as Parquet with zstd?',
      shell: `./run formats.py`,
      check:
        'CSV 71.4 MB, JSON 115.4 MB, Parquet 18.4 MB uncompressed, 13.5 MB with snappy and 8.6 MB with zstd: 8 times smaller than the CSV. Inside: «city», «fare» and «note» use «PLAIN_DICTIONARY», and «note», one repeated string, takes 0 KB. The file has 9 row groups.',
    },
    {
      title: 'Sort to skip: row-group statistics',
      body: 'Each row group stores the minimum and maximum of each column. A query for one day can skip a row group whose range misses that day, but only if the file is sorted (or clustered) by that column. Unsorted, every row group covers the whole month.',
      lessons: ['clustering-and-z-ordering', 'file-formats'],
      predict: 'Out of 9 row groups, how many must a one-day query read in each file?',
      shell: `./run skipping.py`,
      check:
        'Unsorted: «must read 9» of 9 row groups. Sorted by time: «must read 1». Same rows, same size, nine times less to read.',
    },
    {
      title: 'Break it: treat object storage like a disk',
      kind: 'break',
      body: 'An object store has whole objects, not files: you cannot append to one, and a «rename» copies every byte and then deletes the original. Hadoop-era jobs that write to a temporary folder and rename it at the end are slow, and not atomic, on S3. Table formats exist to fix that.',
      lessons: ['block-file-object-storage', 'warehouse-lake-lakehouse'],
      shell: `./run objects.py`,
      check:
        'The upload is 8.6 MB. A local rename takes a fraction of a millisecond; the S3 «rename» of the 71 MB CSV takes a few hundred (276 ms in our run). Append fails with «It is not possible to append efficiently to S3 objects».',
      ui: 'Refresh the console: the bucket «lake» now holds «raw/trips.parquet» and «raw/renamed.csv».',
    },
    {
      title: 'Create an Iceberg table and commit three days',
      body: 'Each append writes Parquet files, a manifest that lists them with their statistics, a manifest list for the snapshot, and a new metadata file. Then the catalog swaps its pointer. A reader sees the old snapshot or the new one, never half of a commit.',
      lessons: ['table-formats', 'catalogs'],
      predict: 'After three appends, how many metadata files will the table have?',
      shell: `./run table_create.py`,
      check:
        'Three appends of about 33,000 rows (33,159, 33,326 and 33,344), «snapshots: 3», «rows: 99829». The bucket holds 3 data files, 3 manifests, 3 manifest lists and 4 table metadata files: one for the create, one per commit.',
      ui: 'In the console, open «lake/warehouse/rides/trips»: a «data» folder with one folder per day, and a «metadata» folder with JSON and Avro files.',
    },
    {
      title: 'Break it: a bad overwrite, then time travel',
      kind: 'break',
      body: 'A re-run of 2 March writes fares in cents. Old files are not changed in place: the overwrite adds a new snapshot. So you can query the table as it was, and roll back to the good snapshot in one metadata commit, with no data copied.',
      lessons: ['table-formats', 'layout-and-maintenance'],
      shell: `./run bad_write.py`,
      check:
        'Before: 33,326 rows and revenue 914,082. After the bad write: the same rows and 91,408,218, a hundred times more. Time travel and then the rollback both show 914,082. The overwrite made 2 snapshots, and all 5 are kept.',
    },
    {
      title: 'Merge late corrections by key',
      body: 'Three trips get a fare correction and one late trip arrives. An upsert matches on the table’s key, «trip_id»: matching rows are updated, new ones inserted. This table is copy-on-write, so each data file with a changed row is written again in full. Merge-on-read writes small delete files instead and pays at read time.',
      lessons: ['incremental-processing', 'table-formats'],
      shell: `./run upsert.py`,
      check:
        '«3 rows updated, 1 inserted», «rows now: 99830», and data files go from 4 to 7: the rewritten files and the file for the new trip.',
    },
    {
      title: 'Change the schema and the partitioning of a live table',
      body: 'Iceberg tracks columns by id, not by name or position, so adding or renaming a column changes only metadata. Partitioning is metadata too: new data is written by hour while old files keep their day layout, and queries plan across both. In Hive-style tables, either change meant rewriting the table.',
      lessons: ['table-formats', 'clustering-and-z-ordering'],
      shell: `./run evolve.py`,
      check:
        'The columns are «trip_id», «city», «ts», «fare_usd» and «payment_method». The spec now partitions by «hour(3)». Live data files: 5 with the old spec (id 0) and 1 with the new (id 1). 99,830 old rows read «payment_method» as null, with no file rewritten.',
    },
    {
      title: 'Break it: a streaming job’s small files',
      kind: 'break',
      body: 'A streaming job that commits every few seconds leaves one data file, one manifest and one snapshot per commit. Reads slow down with every commit. Compaction rewrites the same rows into a few large files. Expiring snapshots then cleans the metadata, but look at the object count: pyiceberg does not delete the old files. Spark’s «expire_snapshots» and «remove_orphan_files» procedures do; until then you pay for the storage.',
      lessons: ['layout-and-maintenance'],
      predict: 'After compaction and expiry, how many data files are still in the bucket?',
      shell: `./run small_files.py`,
      check:
        'After 60 commits: 60 live files, 60 snapshots and 61 metadata files. After compaction: 1 live file and a scan about 10 times faster (0.41 s against 0.03 s in our run). After expiry: 1 snapshot, but the bucket still holds 61 data files.',
    },
    {
      title: 'Read the same table from a second engine',
      body: 'DuckDB attaches the same REST catalog and reads the same files: no copy, no export. That is the point of an open table format. Spark, Trino, Flink, Snowflake and BigQuery can do the same with Iceberg tables.',
      lessons: ['catalogs', 'warehouse-lake-lakehouse'],
      shell: `./run engines.py`,
      check:
        'DuckDB lists «rides.events» and «rides.trips», and counts the trips per city: BLR 24,857, LDN 25,230, NYC 25,101 and SF 24,644. «with_method» is 1 for LDN and SF: the two rows written after the schema change.',
    },
    {
      title: 'Price the queries on BigQuery',
      body: 'BigQuery on demand bills the bytes of the columns a query reads, before compression. «SELECT *» reads every column; partitioning by day lets it skip other days; clustering by city skips blocks inside the day. Scale the lab’s million rows to a billion, and a dashboard refreshed 500 times a day.',
      lessons: ['bigquery', 'clustering-and-z-ordering'],
      predict: 'Which change saves the most: fewer columns, or a partition filter?',
      shell: `./run cost.py`,
      check:
        '«SELECT *» scans 60.3 GiB, about $5,521 a month. Two columns: 11.9 GiB, $1,087. A partition filter on one day: 0.6 GiB, $59. Clustered by city as well: 0.2 GiB, $15. The partition filter saved far more than column pruning.',
    },
  ],
  cleanup: [
    {
      title: 'Remove the store, the catalog, the volume and the tools image',
      body: 'The bucket lives in the «objects» volume. The catalog keeps its tables in memory, so it forgets them when its container goes. The scripts and the files in «work/out» stay in your folder.',
      lessons: [],
      shell: `cd ~/de-labs/lakehouse
docker compose --profile tools down -v --rmi local`,
      check:
        'The containers, the volume «delab-lakehouse_objects», the network and the image «delab-lakehouse-tools» are removed.',
    },
  ],
  verify: verifyNothingLeft('lakehouse'),
};
