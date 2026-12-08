/**
 * The cloud track's Docker lab: moto as AWS, Azurite as Azure Blob Storage, Terraform
 * and the AWS CLI. Infrastructure as code, drift and a CI check, Glue partitions and
 * Athena-style scans, IAM least privilege, Kinesis shards, SAS tokens and cloud costs.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-cloud
services:
  aws:
    # moto: an emulator of the AWS APIs (S3, Glue, IAM, Kinesis and more), in memory.
    image: motoserver/moto:5.2.7
    ports:
      - "18087:5000"
  aws-locked:
    # A second AWS emulator that checks IAM policies on every call after its first 6 (the setup).
    image: motoserver/moto:5.2.7
    environment:
      INITIAL_NO_AUTH_ACTION_COUNT: "6"
  azure:
    # Azurite: the Azure Blob Storage emulator.
    image: mcr.microsoft.com/azure-storage/azurite:3.38.0
    command: azurite-blob --blobHost 0.0.0.0
  aws-cli:
    image: amazon/aws-cli:2.43.4
    environment: &aws
      AWS_ACCESS_KEY_ID: test
      AWS_SECRET_ACCESS_KEY: test
      AWS_DEFAULT_REGION: us-east-1
      AWS_ENDPOINT_URL: http://aws:5000
    profiles: ["tools"]
  terraform:
    image: hashicorp/terraform:1.17.3
    # Your WSL user, so the state and the .terraform folder stay yours to delete.
    user: "\${LAB_UID:-1000}:\${LAB_GID:-1000}"
    environment:
      HOME: /tmp
      TF_CLI_ARGS: -no-color
      TF_IN_AUTOMATION: "1"
    working_dir: /infra
    volumes:
      - ./infra:/infra
    profiles: ["tools"]
  tools:
    build: ./tools
    image: delab-cloud-tools
    user: "\${LAB_UID:-1000}:\${LAB_GID:-1000}"
    environment:
      <<: *aws
      HOME: /tmp
    working_dir: /work
    volumes:
      - ./work:/work
    profiles: ["tools"]`;

const TOOLS_DOCKERFILE = `FROM python:3.13-slim
# boto3 for AWS, the Azure Blob SDK, pyarrow for Parquet, and DuckDB to query files in place.
RUN pip install --no-cache-dir boto3==1.44.20 azure-storage-blob==12.31.1 pyarrow==25.0.1 duckdb==2.0.1 \\
 && python -c "import duckdb; duckdb.sql(\\"SET extension_directory = '/opt/duckdb'; INSTALL httpfs\\")" \\
 && chmod -R a+rX /opt/duckdb
WORKDIR /work`;

const TF = `#!/usr/bin/env sh
# Runs Terraform in the infra folder: ./tf plan
exec docker compose --progress quiet run --rm -T terraform "$@"`;

const AWS = `#!/usr/bin/env sh
# Runs the AWS CLI against the emulator: ./aws s3 ls
exec docker compose --progress quiet run --rm -T aws-cli "$@"`;

const RUN = `#!/usr/bin/env sh
# Runs one of the Python scripts in work/: ./run land.py
exec docker compose --progress quiet run --rm -T tools python "$@"`;

const CI = `#!/usr/bin/env sh
# The checks a pull request to the infra folder runs in CI. Exit 0: safe to merge.
echo "1. terraform fmt -check"
./tf fmt -check -recursive || { echo "CI FAILED: run ./tf fmt"; exit 1; }
echo "2. terraform validate"
./tf validate || { echo "CI FAILED: the code is not valid"; exit 1; }
echo "3. terraform plan -detailed-exitcode (0: no changes, 2: changes)"
./tf plan -detailed-exitcode -input=false > plan.txt 2>&1
code=$?
grep -E '^  # |->|^      [+-] [a-z_]+ +=|Plan:|No changes' plan.txt
rm -f plan.txt
if [ "$code" -eq 0 ]; then echo "CI PASSED: the cloud matches the code"; else echo "CI FAILED: plan exit code $code"; exit 1; fi`;

const MAIN_TF = `# The ride platform's data stack on AWS, as code. Here the provider talks to the emulator.
terraform {
  required_version = ">= 1.10"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "6.75.0"
    }
  }
}

provider "aws" {
  region                      = "us-east-1"
  access_key                  = "test"
  secret_key                  = "test"
  skip_credentials_validation = true
  skip_requesting_account_id  = true
  skip_metadata_api_check     = true
  s3_use_path_style           = true
  endpoints {
    s3      = "http://aws:5000"
    glue    = "http://aws:5000"
    iam     = "http://aws:5000"
    sts     = "http://aws:5000"
    kinesis = "http://aws:5000"
  }
}

# Two buckets: raw files as they land, curated Parquet that queries read.
resource "aws_s3_bucket" "raw" {
  bucket = "rides-raw"
}

resource "aws_s3_bucket" "curated" {
  bucket = "rides-curated"
}

resource "aws_s3_bucket_public_access_block" "raw" {
  bucket                  = aws_s3_bucket.raw.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_public_access_block" "curated" {
  bucket                  = aws_s3_bucket.curated.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "raw" {
  bucket = aws_s3_bucket.raw.id
  versioning_configuration {
    status = "Enabled"
  }
}

# Raw files get cheaper storage as they age, and go after 400 days.
resource "aws_s3_bucket_lifecycle_configuration" "raw" {
  bucket = aws_s3_bucket.raw.id
  rule {
    id     = "age-out"
    status = "Enabled"
    filter {}
    transition {
      days          = 30
      storage_class = "STANDARD_IA"
    }
    transition {
      days          = 90
      storage_class = "GLACIER_IR"
    }
    expiration {
      days = 400
    }
  }
}

# The Glue Data Catalog: the table that Athena, Spark on EMR and Redshift Spectrum read.
resource "aws_glue_catalog_database" "rides" {
  catalog_id = "123456789012" # the emulator's account id; on real AWS leave it out
  name       = "rides"
}

resource "aws_glue_catalog_table" "trips" {
  catalog_id    = aws_glue_catalog_database.rides.catalog_id
  name          = "trips"
  database_name = aws_glue_catalog_database.rides.name
  table_type    = "EXTERNAL_TABLE"
  parameters    = { classification = "parquet" }
  partition_keys {
    name = "dt"
    type = "string"
  }
  storage_descriptor {
    location      = "s3://\${aws_s3_bucket.curated.id}/trips/"
    input_format  = "org.apache.hadoop.hive.ql.io.parquet.MapredParquetInputFormat"
    output_format = "org.apache.hadoop.hive.ql.io.parquet.MapredParquetOutputFormat"
    ser_de_info {
      serialization_library = "org.apache.hadoop.hive.ql.io.parquet.serde.ParquetHiveSerDe"
    }
    columns {
      name = "trip_id"
      type = "bigint"
    }
    columns {
      name = "city"
      type = "string"
    }
    columns {
      name = "ts"
      type = "timestamp"
    }
    columns {
      name = "fare"
      type = "double"
    }
  }
}

# The pipeline's role: read raw, write curated, add partitions. Nothing else.
resource "aws_iam_role" "pipeline" {
  name = "rides-pipeline"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Action = "sts:AssumeRole", Principal = { Service = "glue.amazonaws.com" } }]
  })
}

resource "aws_iam_role_policy" "pipeline" {
  name = "lake-access"
  role = aws_iam_role.pipeline.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = ["s3:GetObject"], Resource = "\${aws_s3_bucket.raw.arn}/*" },
      { Effect = "Allow", Action = ["s3:PutObject"], Resource = "\${aws_s3_bucket.curated.arn}/*" },
      { Effect = "Allow", Action = ["glue:GetTable", "glue:BatchCreatePartition"], Resource = "*" },
    ]
  })
}

# Trip events, in two shards. Tags let a cost report group the bill by team. On real AWS,
# put them on every resource with default_tags in the provider block; the emulator drops
# tags given when a bucket or database is created, so here only the stream has them.
resource "aws_kinesis_stream" "trip_events" {
  name        = "trip-events"
  shard_count = 2
  tags        = { team = "rides-data", env = "dev" }
}

output "curated_location" {
  value = aws_glue_catalog_table.trips.storage_descriptor[0].location
}`;

const AWS_PY = `"""Shared helpers: boto3 clients for the AWS emulator, and DuckDB set up to read its S3."""

import boto3
import duckdb

ENDPOINT = "http://aws:5000"


def client(service, endpoint=ENDPOINT, **keys):
    return boto3.client(service, endpoint_url=endpoint, region_name="us-east-1", **keys)


def duck():
    con = duckdb.connect()
    con.sql("SET extension_directory = '/opt/duckdb'; LOAD httpfs")
    con.sql("""CREATE SECRET lake (TYPE s3, KEY_ID 'test', SECRET 'test', REGION 'us-east-1',
               ENDPOINT 'aws:5000', URL_STYLE 'path', USE_SSL false)""")
    return con`;

const LAND = `"""Lands trips for some days: CSV in the raw bucket, Parquet by day in the curated bucket.

./run land.py                          3 days, each added to the Glue catalog as a partition
./run land.py 2026-03-04 --no-catalog  one more day, written to S3 only
"""

import io
import random
import sys
from datetime import datetime, timedelta

import pyarrow as pa
import pyarrow.csv as pacsv
import pyarrow.parquet as pq

from aws import client

days = [a for a in sys.argv[1:] if not a.startswith("--")] or ["2026-03-01", "2026-03-02", "2026-03-03"]
s3, glue = client("s3"), client("glue")
table = glue.get_table(DatabaseName="rides", Name="trips")["Table"]
for day in days:
    rng = random.Random(day)
    start = datetime.fromisoformat(day)
    n = 200_000
    trips = pa.table({
        "trip_id": pa.array(range(n), pa.int64()),
        "city": pa.array([rng.choice(["BLR", "LDN", "NYC", "SF"]) for _ in range(n)]),
        "ts": pa.array([start + timedelta(seconds=rng.randrange(86_400)) for _ in range(n)], pa.timestamp("us")),
        "fare": pa.array([round(rng.uniform(4, 60), 2) for _ in range(n)]),
    })
    csv, parquet = io.BytesIO(), io.BytesIO()
    pacsv.write_csv(trips, csv)
    pq.write_table(trips, parquet, compression="zstd")
    s3.put_object(Bucket="rides-raw", Key=f"trips/{day}.csv", Body=csv.getvalue())
    s3.put_object(Bucket="rides-curated", Key=f"trips/dt={day}/part-0.parquet", Body=parquet.getvalue())
    print(f"{day}: {n:,} trips, CSV {len(csv.getvalue()) / 1e6:.1f} MB, Parquet {len(parquet.getvalue()) / 1e6:.1f} MB")
    if "--no-catalog" not in sys.argv:
        location = f"s3://rides-curated/trips/dt={day}/"
        glue.batch_create_partition(DatabaseName="rides", TableName="trips", PartitionInputList=[
            {"Values": [day], "StorageDescriptor": dict(table["StorageDescriptor"], Location=location)}])
        print(f"   partition dt={day} added to the Glue catalog")`;

const QUERY = `"""Revenue per city for one day, the way Athena runs it: ask Glue for the table's partitions,
read only those files, and bill the bytes read ($5 per TB, at least 10 MB a query).

./run query.py 2026-03-02
"""

import io
import sys

import pyarrow.parquet as pq

from aws import client, duck

DAY = sys.argv[1] if len(sys.argv) > 1 else "2026-03-02"
s3, glue = client("s3"), client("glue")
con = duck()


def bill(scanned):
    """Athena's bill for one query, here and on 1,000 times the data (a few years of a big city)."""
    return (f"{scanned / 1e6:5.1f} MB scanned, billed as {max(scanned, 10e6) / 1e6:4.1f} MB."
            f" At 1,000 times the data: \${scanned * 1000 / 1e12 * 5:.3f} a query")


def column_bytes(bucket, key, columns):
    """The bytes Athena reads from a Parquet file: only the chunks of the columns it needs."""
    body = s3.get_object(Bucket=bucket, Key=key)["Body"].read()
    meta = pq.ParquetFile(io.BytesIO(body)).metadata
    return sum(meta.row_group(g).column(c).total_compressed_size
               for g in range(meta.num_row_groups) for c in range(meta.num_columns)
               if meta.row_group(g).column(c).path_in_schema in columns)


partitions = glue.get_partitions(DatabaseName="rides", TableName="trips")["Partitions"]
print("partitions in the catalog:", sorted(p["Values"][0] for p in partitions))

print("\\n1. The raw CSV files, whole: no columns to skip, no partitions")
csv_keys = [o["Key"] for o in s3.list_objects_v2(Bucket="rides-raw", Prefix="trips/")["Contents"]]
scanned = sum(s3.head_object(Bucket="rides-raw", Key=k)["ContentLength"] for k in csv_keys)
print("  ", bill(scanned))

print("\\n2. Parquet, every partition, filtered on ts: reads city, fare and ts")
files = [(p["StorageDescriptor"]["Location"].removeprefix("s3://rides-curated/") + "part-0.parquet") for p in partitions]
scanned = sum(column_bytes("rides-curated", f, {"city", "fare", "ts"}) for f in files)
print("  ", bill(scanned))

print(f"\\n3. Parquet, WHERE dt = '{DAY}': one partition, city and fare only")
if DAY not in {p["Values"][0] for p in partitions}:
    print(f"   dt={DAY} is not in the catalog, so Athena reads nothing and returns no rows")
else:
    key = f"trips/dt={DAY}/part-0.parquet"
    print("  ", bill(column_bytes("rides-curated", key, {"city", "fare"})))
    print(con.sql(f"""SELECT city, count(*) AS trips, round(sum(fare)) AS revenue
                      FROM 's3://rides-curated/{key}' GROUP BY city ORDER BY city"""))

print("trips per day that the catalog lets a query see:")
locations = [p["StorageDescriptor"]["Location"] + "*.parquet" for p in partitions]
print(con.sql(f"""SELECT regexp_extract(filename, 'dt=([0-9-]+)', 1) AS dt, count(*) AS trips
                  FROM read_parquet({locations}, filename = true) GROUP BY 1 ORDER BY 1"""))`;

const REPAIR = `"""Adds the partitions that are in S3 but not in the Glue catalog.

Athena's MSCK REPAIR TABLE and a Glue crawler do the same. Partition projection avoids
the problem: the table computes its partitions from a pattern instead of a list.
"""

from aws import client

s3, glue = client("s3"), client("glue")
table = glue.get_table(DatabaseName="rides", Name="trips")["Table"]
known = {p["Values"][0] for p in glue.get_partitions(DatabaseName="rides", TableName="trips")["Partitions"]}
listing = s3.list_objects_v2(Bucket="rides-curated", Prefix="trips/", Delimiter="/")
in_s3 = {prefix["Prefix"].split("dt=")[1].rstrip("/") for prefix in listing.get("CommonPrefixes", [])}
missing = sorted(in_s3 - known)
print("folders in S3:", sorted(in_s3))
print("missing from the catalog:", missing)
for day in missing:
    location = f"s3://rides-curated/trips/dt={day}/"
    glue.batch_create_partition(DatabaseName="rides", TableName="trips", PartitionInputList=[
        {"Values": [day], "StorageDescriptor": dict(table["StorageDescriptor"], Location=location)}])
    print(f"added dt={day}")`;

const IAM = `"""Least privilege on the second AWS emulator, which checks IAM policies after its setup.

Setup, as an admin (the emulator's first 6 calls): two buckets, the user «pipeline» with a
policy, an access key, and one raw file. After that, every call must pass IAM.
"""

import json

from botocore.exceptions import ClientError

from aws import client

LOCKED = "http://aws-locked:5000"
POLICY = {
    "Version": "2012-10-17",
    "Statement": [
        {"Effect": "Allow", "Action": ["s3:GetObject"], "Resource": "arn:aws:s3:::rides-raw/*"},
        {"Effect": "Allow", "Action": ["s3:PutObject"], "Resource": "arn:aws:s3:::rides-curated/*"},
    ],
}

admin_s3, iam = client("s3", LOCKED), client("iam", LOCKED)
admin_s3.create_bucket(Bucket="rides-raw")
admin_s3.create_bucket(Bucket="rides-curated")
iam.create_user(UserName="pipeline")
iam.put_user_policy(UserName="pipeline", PolicyName="lake-access", PolicyDocument=json.dumps(POLICY))
key = iam.create_access_key(UserName="pipeline")["AccessKey"]
admin_s3.put_object(Bucket="rides-raw", Key="trips/2026-03-01.csv", Body=b"trip_id,city\\n1,BLR\\n")
print("setup done: the user «pipeline» may read rides-raw/* and write rides-curated/*\\n")

s3 = client("s3", LOCKED, aws_access_key_id=key["AccessKeyId"], aws_secret_access_key=key["SecretAccessKey"])
tries = [
    ("read a raw file", lambda: s3.get_object(Bucket="rides-raw", Key="trips/2026-03-01.csv")),
    ("write a curated file", lambda: s3.put_object(Bucket="rides-curated", Key="trips/out.csv", Body=b"x")),
    ("overwrite a raw file", lambda: s3.put_object(Bucket="rides-raw", Key="trips/2026-03-01.csv", Body=b"x")),
    ("list the raw bucket", lambda: s3.list_objects_v2(Bucket="rides-raw")),
    ("delete a curated file", lambda: s3.delete_object(Bucket="rides-curated", Key="trips/out.csv")),
]
for label, call in tries:
    try:
        call()
        print(f"   allowed  {label}")
    except ClientError as error:
        print(f"   DENIED   {label}: {error.response['Error']['Code']}")

try:
    client("s3", LOCKED).list_buckets()
except ClientError as error:
    print(f"\\nthe setup's own key after setup: {error.response['Error']['Code']}")`;

const KINESIS = `"""Kinesis shards: where records go, and what a hot partition key does.

Kinesis hashes each partition key with MD5 to a 128-bit number; each shard owns a range
of those numbers. A shard takes at most 1 MB/s or 1,000 records/s of writes.
"""

import hashlib
import json
from collections import Counter

from aws import client

kinesis = client("kinesis")
shards = kinesis.list_shards(StreamName="trip-events")["Shards"]
for shard in shards:
    r = shard["HashKeyRange"]
    print(f"{shard['ShardId']}: hash keys {int(r['StartingHashKey']):.3e} to {int(r['EndingHashKey']):.3e}")


def send(label, keys):
    counts = Counter()
    for start in range(0, len(keys), 500):  # PutRecords takes up to 500 records a call
        batch = [{"Data": json.dumps({"n": i}).encode(), "PartitionKey": k} for i, k in enumerate(keys[start:start + 500])]
        for result in kinesis.put_records(StreamName="trip-events", Records=batch)["Records"]:
            counts[result["ShardId"]] += 1
    print(f"\\n{label}")
    for shard in sorted(counts):
        share = counts[shard] / len(keys)
        print(f"   {shard}: {counts[shard]:>4} records ({share:.0%}); at 2,000 records/s: {share * 2000:,.0f}/s")


cities = ["BLR"] * 600 + ["LDN"] * 150 + ["NYC"] * 150 + ["SF"] * 100  # BLR is the busy city
send("partition key = city", cities)
send("partition key = trip id", [f"trip-{i}" for i in range(1000)])
print("\\nthe same mapping by hand, MD5 of the key against the shard ranges:")
for city in ["BLR", "LDN", "NYC", "SF"]:
    number = int(hashlib.md5(city.encode()).hexdigest(), 16)
    owner = next(s["ShardId"] for s in shards if int(s["HashKeyRange"]["EndingHashKey"]) >= number)
    print(f"   {city}: {number:.3e} -> {owner}")`;

const BLOB = `"""Azure Blob Storage on Azurite: a container, and SAS tokens that grant less than the key.

The account key can do anything, like a root password. A SAS token is a signed URL query
string with its own permissions and expiry, made from the key. Real ADLS Gen2 adds folders
(a hierarchical namespace) and Microsoft Entra ID roles, which Azurite does not have.
"""

from datetime import datetime, timedelta, timezone

from azure.core.exceptions import HttpResponseError
from azure.storage.blob import BlobServiceClient, ContainerClient, ContainerSasPermissions, generate_container_sas

ACCOUNT = "devstoreaccount1"  # Azurite's fixed development account and key
KEY = "Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw=="
URL = f"http://azure:10000/{ACCOUNT}"

service = BlobServiceClient(URL, credential={"account_name": ACCOUNT, "account_key": KEY})
container = service.get_container_client("raw")
if not container.exists():
    container.create_container()
container.upload_blob("trips/2026-03-01.csv", b"trip_id,city\\n1,BLR\\n2,SF\\n", overwrite=True)
print("with the account key: uploaded", [b.name for b in container.list_blobs()])


def try_with(label, sas):
    client = ContainerClient(URL, "raw", credential=sas)
    for action, call in [("read", lambda: client.download_blob("trips/2026-03-01.csv").readall()),
                         ("write", lambda: client.upload_blob("trips/new.csv", b"x", overwrite=True))]:
        try:
            call()
            print(f"   {label}: {action} allowed")
        except HttpResponseError as error:
            code = getattr(error.error_code, "value", error.error_code)
            print(f"   {label}: {action} DENIED ({code})")


now = datetime.now(timezone.utc)
read_only = generate_container_sas(ACCOUNT, "raw", account_key=KEY, expiry=now + timedelta(hours=1),
                                   permission=ContainerSasPermissions(read=True, list=True))
expired = generate_container_sas(ACCOUNT, "raw", account_key=KEY, expiry=now - timedelta(minutes=5),
                                 permission=ContainerSasPermissions(read=True, write=True))
print("\\na read-only SAS token:", read_only[:60] + "…")
try_with("read-only SAS, valid 1 hour", read_only)
try_with("read-write SAS, expired", expired)`;

const COST = `"""Three cloud bills that surprise data teams, priced with AWS's published list prices
(us-east-1). Check the current prices for your region before you quote them.
"""

GB_MONTH = {"STANDARD": 0.023, "STANDARD_IA": 0.0125, "GLACIER_IR": 0.004}
PUT_PER_1000 = 0.005
NAT_PER_GB = 0.045

print("1. Storage: a raw bucket that grows 2 TB a month, after 2 years (48 TB)")
months = 24
ages = range(months)  # the age in months of each month's 2 TB: 0 is this month
everything_standard = sum(2000 * GB_MONTH["STANDARD"] for _ in ages)
with_lifecycle = sum(2000 * (GB_MONTH["STANDARD"] if age < 1 else GB_MONTH["STANDARD_IA"] if age < 3
                             else GB_MONTH["GLACIER_IR"]) for age in ages)
print(f"   all in Standard:                          \${everything_standard:,.0f} a month")
print(f"   lifecycle (IA at 30 d, Glacier IR at 90 d): \${with_lifecycle:,.0f} a month")

print("\\n2. Requests: a streaming job writes to 100 partitions")
for label, files_per_minute in [("one file a second per partition", 60), ("one file a minute per partition", 1)]:
    puts = 100 * files_per_minute * 60 * 24 * 30
    print(f"   {label}: {puts:,} PUTs, \${puts / 1000 * PUT_PER_1000:,.0f} a month")

print("\\n3. Network: Spark in private subnets reads 50 TB a month from S3")
print(f"   through a NAT gateway:          \${50_000 * NAT_PER_GB:,.0f} a month in data processing")
print("   through an S3 gateway endpoint: $0 (the endpoint is free, and the traffic stays on AWS's network)")`;

export const LAB: DockerLab = {
  track: 'cloud',
  title: 'A data platform on AWS and Azure, as code, on emulators',
  scenario:
    'You are the platform engineer for the ride data team. You build its AWS stack with Terraform: buckets with a lifecycle, a Glue catalog table, a least-privilege role and a Kinesis stream. Someone changes it by hand, and your CI check catches the drift. Then you land data and query it the way Athena does, lose a day of data to a missing partition, prove an IAM policy denies what it should, find a hot Kinesis shard, give out a read-only Azure SAS token, and price three cloud bills that surprise data teams.',
  minutes: 60,
  images: [
    {
      ref: 'motoserver/moto:5.2.7',
      why: 'An emulator of the AWS APIs: S3, Glue, IAM, Kinesis and more.',
    },
    {
      ref: 'mcr.microsoft.com/azure-storage/azurite:3.38.0',
      why: 'Microsoft’s emulator of Azure Blob Storage.',
    },
    { ref: 'amazon/aws-cli:2.43.4', why: 'The AWS CLI.' },
    {
      ref: 'hashicorp/terraform:1.17.3',
      why: 'Terraform. «terraform init» downloads the AWS provider into infra/.terraform.',
    },
    {
      ref: 'python:3.13-slim',
      why: 'The base of the tools image: boto3, the Azure Blob SDK, pyarrow and DuckDB.',
    },
  ],
  memoryGb: 2,
  ports: [
    {
      port: 18087,
      what: 'the AWS emulator’s dashboard at /moto-api/: every bucket, table and stream it holds',
    },
  ],
  standIn:
    'AWS and Azure run only in their clouds. moto emulates the AWS APIs and Azurite emulates Azure Blob Storage, so Terraform, the AWS CLI, boto3 and the Azure SDK run unchanged against them. Neither runs compute: there is no Athena engine, Glue job, EMR cluster or Redshift. DuckDB reads the files where Athena would, and the bill uses Athena’s published price. Kinesis write limits, ADLS Gen2 folders and Microsoft Entra ID roles are not emulated.',
  files: [
    {
      name: 'compose.yaml',
      about: 'Two AWS emulators, the Azure emulator, and the CLI, Terraform and tools containers.',
      content: COMPOSE,
    },
    {
      name: 'tools/Dockerfile',
      about: 'Python with boto3, the Azure Blob SDK, pyarrow and DuckDB.',
      content: TOOLS_DOCKERFILE,
    },
    { name: 'tf', about: 'Runs Terraform in the infra folder.', content: TF },
    { name: 'aws', about: 'Runs the AWS CLI against the emulator.', content: AWS },
    { name: 'run', about: 'Runs a Python script from work/.', content: RUN },
    {
      name: 'ci',
      about:
        'The checks a pull request to infra/ runs: fmt, validate and a plan that must be empty.',
      content: CI,
    },
    {
      name: 'infra/main.tf',
      about: 'The AWS stack: buckets, lifecycle, Glue table, IAM role and Kinesis stream.',
      content: MAIN_TF,
    },
    {
      name: 'work/aws.py',
      about: 'boto3 clients for the emulator, and DuckDB set up to read its S3.',
      content: AWS_PY,
    },
    {
      name: 'work/land.py',
      about: 'Lands days of trips as CSV and Parquet, and adds Glue partitions.',
      content: LAND,
    },
    {
      name: 'work/query.py',
      about: 'A query the way Athena runs it, with the bytes it would bill.',
      content: QUERY,
    },
    {
      name: 'work/repair.py',
      about: 'Adds the partitions that are in S3 but not in the catalog.',
      content: REPAIR,
    },
    {
      name: 'work/iam.py',
      about: 'What a least-privilege policy allows and denies.',
      content: IAM,
    },
    {
      name: 'work/kinesis.py',
      about: 'Which shard each record goes to, by partition key.',
      content: KINESIS,
    },
    {
      name: 'work/blob.py',
      about: 'Azure Blob Storage with the account key and with SAS tokens.',
      content: BLOB,
    },
    {
      name: 'work/cost.py',
      about: 'Storage classes, PUT requests and NAT gateway traffic, priced.',
      content: COST,
    },
  ],
  steps: [
    {
      title: 'Start the emulators',
      body: 'Two AWS emulators and one Azure emulator start and stay up. The second AWS emulator checks IAM policies; you use it in step 6. The CLI, Terraform and the tools run as one-off containers, each removed when its command ends.',
      lessons: ['terraform-and-docker'],
      shell: `chmod +x tf aws run ci
docker compose up -d --wait
docker compose build tools
./aws s3 ls`,
      check:
        '«docker compose up» ends with «delab-cloud-aws-1», «delab-cloud-aws-locked-1» and «delab-cloud-azure-1» all «Healthy», and the build ends with «Image delab-cloud-tools Built». «./aws s3 ls» prints nothing: no buckets yet.',
      ui: 'Open http://localhost:18087/moto-api/. The dashboard lists what the AWS emulator holds: nothing yet.',
    },
    {
      title: 'Build the platform with Terraform',
      body: 'The infra folder describes the stack. «plan» compares it with what exists and lists the changes; «apply» makes them and records each resource in the state file. Read the plan before you apply: in a real account it is the last chance to see a «must be replaced» on a bucket full of data.',
      lessons: ['terraform-and-docker', 'aws-storage-and-catalog'],
      predict: 'How many resources will the plan add?',
      shell: `./tf init
./tf plan
./tf apply -auto-approve
./aws s3 ls
./aws glue get-tables --database-name rides --query "TableList[].Name"`,
      check:
        '«init» installs «hashicorp/aws v6.75.0 (signed by HashiCorp)» and writes «.terraform.lock.hcl». The plan ends with «Plan: 11 to add, 0 to change, 0 to destroy.» The apply ends with «Apply complete! Resources: 11 added» and «curated_location = "s3://rides-curated/trips/"» (the lifecycle rule takes about a minute). Then «rides-raw», «rides-curated» and the table «trips».',
      ui: 'Refresh the dashboard: two buckets, a Glue database and table, an IAM role and a Kinesis stream.',
    },
    {
      title: 'Break it: a change by hand, and the CI check that catches it',
      kind: 'break',
      body: 'Someone fixes a problem from the console: they turn off the raw bucket’s public access block and suspend its versioning. Nothing in Git shows it. Run the same checks a pull request runs: «fmt», «validate», and a plan with «-detailed-exitcode», which exits 2 when the cloud and the code differ. A scheduled job that runs that plan every night finds drift before an auditor does. «apply» puts the code’s version back.',
      lessons: ['terraform-and-docker', 'cicd-and-cost'],
      shell: `./ci
./aws s3api delete-public-access-block --bucket rides-raw
./aws s3api put-bucket-versioning --bucket rides-raw --versioning-configuration Status=Suspended
./ci
./tf apply -auto-approve
./ci`,
      check:
        'The first run ends with «CI PASSED: the cloud matches the code». After the two console changes it shows «aws_s3_bucket_public_access_block.raw will be created» and «status = "Suspended" -> "Enabled"», «Plan: 1 to add, 1 to change, 0 to destroy.» and «CI FAILED: plan exit code 2». After «apply» the last run passes again.',
    },
    {
      title: 'Land files and query them in place, the way Athena does',
      body: 'Athena reads files where they are. It asks the Glue catalog for the table’s partitions, reads only those files, and bills the bytes it reads: $5 per TB, at least 10 MB a query. CSV must be read whole. Parquet lets it read only the columns the query needs, and a partition filter on «dt» skips the other days entirely.',
      lessons: ['aws-storage-and-catalog', 'aws-compute-and-redshift'],
      predict: 'Which saves more bytes: Parquet instead of CSV, or a filter on dt?',
      shell: `./run land.py
./run query.py 2026-03-02`,
      check:
        "Three days of 200,000 trips: CSV 9.0 MB and Parquet 1.7 MB a day, each added to the catalog. The raw CSV scan reads 27.0 MB. Parquet across every partition reads 3.8 MB, and with «dt = '2026-03-02'» 0.4 MB, both billed as the 10 MB minimum. At 1,000 times the data: $0.135, $0.019 and $0.002 a query. Revenue on 2 March is about 1.6 million per city (BLR 50,156 trips, 1,604,735).",
    },
    {
      title: 'Break it: a day the catalog does not know',
      kind: 'break',
      body: 'A job writes 4 March to S3 but does not add the partition to the catalog. The file is there, and every query of the table acts as if it were not: no error, just missing rows. «MSCK REPAIR TABLE» in Athena, a Glue crawler or the script here adds the missing partitions. Partition projection avoids the problem: the table computes its partitions from a pattern.',
      lessons: ['aws-storage-and-catalog'],
      shell: `./run land.py 2026-03-04 --no-catalog
./aws s3 ls s3://rides-curated/trips/
./run query.py 2026-03-04
./run repair.py
./run query.py 2026-03-04`,
      check:
        "S3 lists four folders, «dt=2026-03-01/» to «dt=2026-03-04/», but the catalog has three. The query says «dt=2026-03-04 is not in the catalog, so Athena reads nothing and returns no rows», and the trips per day stop at 2026-03-03. «repair.py» prints «missing from the catalog: ['2026-03-04']» and «added dt=2026-03-04». Then the 4 March query returns about 50,000 trips per city, and the daily counts show four days of 200,000.",
    },
    {
      title: 'Least privilege: what the policy denies',
      body: 'The second AWS emulator lets its first 6 calls through, for the setup, and then checks every call against IAM. The pipeline’s user may read raw files and write curated ones. Everything else is denied by default, including listing the bucket it reads from: «s3:ListBucket» is a separate action on the bucket, not on its objects. The restart clears the emulator, so you can run the step again.',
      lessons: ['iam-and-networking'],
      predict: 'Can the pipeline list the files in the raw bucket?',
      shell: `docker compose restart aws-locked
./run iam.py`,
      check:
        '«allowed» to read a raw file and to write a curated file. «DENIED … AccessDenied» to overwrite a raw file, to list the raw bucket and to delete a curated file. Then «the setup’s own key after setup: InvalidAccessKeyId»: once the check is on, only keys that IAM knows work.',
    },
    {
      title: 'Kinesis shards and the partition key',
      body: 'Kinesis hashes each record’s partition key with MD5, and each shard owns a range of hash values. One shard takes at most 1 MB/s or 1,000 records/s of writes. A key with few values, such as the city, can send everything to one shard: more shards do not help. A key with many values, such as the trip id, spreads the load. The emulator does not enforce the limit, so the script shows the rate each shard would get.',
      lessons: ['aws-streaming-and-orchestration'],
      predict: 'With 4 cities and 2 shards, how are the records split?',
      shell: `./run kinesis.py`,
      check:
        'Two shards, each owning half of the hash range (0 to 1.701e+38, then up to 3.403e+38). Keyed by city, all 1,000 records go to «shardId-000000000001»: at 2,000 records/s that shard gets 2,000/s, twice its limit, and the other shard gets nothing. Keyed by trip id: 493 and 507, about 1,000/s each. By hand, all four cities hash above 1.701e+38 (BLR 2.591e+38), so they all land on shard 1.',
    },
    {
      title: 'Azure Blob Storage and SAS tokens',
      body: 'On Azure the lake is a storage account. The account key can do everything, so you do not give it out. A SAS token is a signed string with its own permissions and expiry: give a partner a read-only token for one container for one hour. On real Azure, prefer Microsoft Entra ID roles or a user delegation SAS, which you can revoke without changing the key.',
      lessons: ['azure-data-stack', 'iam-and-networking'],
      shell: `./run blob.py`,
      check:
        'With the account key the upload works. The SAS token holds its expiry («se=…»), permissions («sp=rl», read and list) and signature. Read-only SAS: «read allowed», «write DENIED (AuthorizationPermissionMismatch)». Expired read-write SAS: both «DENIED (AuthorizationFailure)».',
    },
    {
      title: 'Three cloud bills that surprise data teams',
      body: 'Storage that never ages out, a streaming job that writes a file a second, and Spark in private subnets that reads S3 through a NAT gateway. Each is priced with AWS’s list prices for us-east-1. Glacier Instant Retrieval also charges for each GB read, so it suits data you rarely read.',
      lessons: ['cicd-and-cost', 'iam-and-networking'],
      predict: 'Which costs more a month: the small files or the NAT gateway?',
      shell: `./run cost.py`,
      check:
        'Storage: $1,104 a month all in Standard against $264 with the lifecycle rule. Requests: 259,200,000 PUTs, $1,296 a month, for a file a second per partition; $22 for a file a minute. Network: $2,250 a month through a NAT gateway, $0 through an S3 gateway endpoint. The NAT gateway costs the most.',
    },
  ],
  cleanup: [
    {
      title: 'Remove the emulators and the tools image',
      body: 'The emulators keep everything in memory, so removing them removes the stack. On a real account you run «./tf destroy», which removes what the state file lists. It refuses to delete a bucket that still holds files, unless the bucket sets «force_destroy»: a safety net worth keeping on data buckets. The infra folder keeps the state file and the downloaded provider; delete the lab folder when you are done.',
      lessons: [],
      shell: `cd ~/de-labs/cloud
docker compose --profile tools down -v --rmi local`,
      check:
        'The three emulator containers, the network and the image «delab-cloud-tools» are removed. The emulators’ data was in memory, so nothing else is left.',
    },
  ],
  verify: verifyNothingLeft('cloud'),
};
