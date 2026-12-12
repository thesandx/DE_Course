/**
 * Hands-on labs for line 5, "Managing implementation". One lab per station.
 * The shape and the rules are in lib/course/gcp/README.md > Hands-on labs.
 */

import type { GcpLab } from '@/types/gcp';

export const LABS: readonly GcpLab[] = [
  {
    station: 'advising-teams',
    title: 'Infrastructure Manager and a versioned API front door',
    scenario:
      'You advise a team that clicks resources together by hand and exposes its API with no front door. You show them Infrastructure Manager running their Terraform, and API Gateway serving two API versions in front of a private Cloud Run backend.',
    minutes: 45,
    apis: [
      'config.googleapis.com',
      'pubsub.googleapis.com',
      'run.googleapis.com',
      'apigateway.googleapis.com',
      'servicemanagement.googleapis.com',
      'servicecontrol.googleapis.com',
      'iam.googleapis.com',
    ],
    vars: {
      IMSA: 'pca51-im@$PROJECT_ID.iam.gserviceaccount.com',
      GWSA: 'pca51-gw@$PROJECT_ID.iam.gserviceaccount.com',
      DEPLOYMENT: 'projects/$PROJECT_ID/locations/us-central1/deployments/pca51-deploy',
    },
    creates: [
      'Service accounts «pca51-im» and «pca51-gw»',
      'Infrastructure Manager deployment «pca51-deploy» and the topic «pca51-events» it creates',
      'Cloud Run service «pca51-backend»',
      'API Gateway API «pca51-api», config «pca51-config» and gateway «pca51-gw»',
    ],
    cost: 'Free in practice: Infrastructure Manager runs a short Cloud Build job, and API Gateway includes 2 million free calls a month.',
    freeTier: [
      'API Gateway bills per million calls after the first 2 million each month.',
      'Infrastructure Manager bills the Cloud Build minutes and storage it uses, a few cents at most.',
    ],
    files: [
      {
        name: 'main.tf',
        about: 'The Terraform that Infrastructure Manager applies: one Pub/Sub topic',
        content: `variable "project_id" {
  type = string
}

resource "google_pubsub_topic" "events" {
  project = var.project_id
  name    = "pca51-events"
  labels = {
    managed-by = "infra-manager"
  }
}`,
      },
      {
        name: 'openapi.yaml',
        about: 'The API definition: two versions, routed to one private backend',
        content: `swagger: "2.0"
info:
  title: pca51-api
  version: "1.0.0"
schemes:
  - https
produces:
  - application/json
x-google-backend:
  address: BACKEND_URL
paths:
  /v1/orders:
    get:
      operationId: listOrdersV1
      responses:
        "200":
          description: Orders, version 1
  /v2/orders:
    get:
      operationId: listOrdersV2
      responses:
        "200":
          description: Orders, version 2`,
      },
    ],
    steps: [
      {
        title: 'Let Infrastructure Manager run the Terraform',
        body: 'Infrastructure Manager is Google’s managed service for Terraform: it stores the state, runs the plan and apply with a service account you choose, and keeps a history of revisions.',
        concepts: [1],
        console:
          '1. **IAM & Admin** > **Service accounts** > **Create**: «pca51-im». Grant **Cloud Infrastructure Manager Agent** and **Pub/Sub Admin** on the project.\n2. Run the apply from the Cloud Shell tab (the console asks for a Git repository or a bucket as the source).\n3. Open **Infrastructure Manager** > **Deployments** > «pca51-deploy».',
        shell: `gcloud iam service-accounts create pca51-im --display-name="Infra Manager runner"
for role in roles/config.agent roles/pubsub.admin; do
  gcloud projects add-iam-policy-binding $PROJECT_ID --member=serviceAccount:$IMSA \\
    --role=$role --condition=None --quiet > /dev/null
done
mkdir -p ~/pca51-tf && cp main.tf ~/pca51-tf/
gcloud infra-manager deployments apply $DEPLOYMENT \\
  --service-account=projects/$PROJECT_ID/serviceAccounts/$IMSA \\
  --local-source=$HOME/pca51-tf --input-values=project_id=$PROJECT_ID
gcloud pubsub topics describe pca51-events --format="value(name,labels)"`,
        check:
          'The deployment ends in state ACTIVE, and the topic «pca51-events» exists with the label «managed-by=infra-manager». Nobody clicked it into being, so every environment can get the same one.',
        see: '**Infrastructure Manager** > **Deployments** > «pca51-deploy» shows the revision, the resources and the logs of the run.',
      },
      {
        title: 'Deploy the private backend',
        body: 'The backend accepts calls only from callers with the Cloud Run Invoker role. The gateway will call it with its own service account.',
        concepts: [2],
        console:
          '1. **Cloud Run** > **Deploy container**: «pca51-backend», image «us-docker.pkg.dev/cloudrun/container/hello», «us-central1», **Require authentication**. Create.\n2. **Service accounts** > **Create**: «pca51-gw». In «pca51-backend» > **Security** (or **Permissions**), grant it **Cloud Run Invoker**.',
        shell: `gcloud run deploy pca51-backend --image=us-docker.pkg.dev/cloudrun/container/hello \\
  --region=us-central1 --no-allow-unauthenticated
gcloud iam service-accounts create pca51-gw --display-name="API gateway caller"
gcloud run services add-iam-policy-binding pca51-backend --region=us-central1 \\
  --member=serviceAccount:$GWSA --role=roles/run.invoker
URL=$(gcloud run services describe pca51-backend --region=us-central1 --format='value(status.url)')
curl -s -o /dev/null -w "Direct call without a token: %{http_code}\\n" $URL`,
        check: 'A direct call without a token gets «403»: the backend is private.',
        see: '**Cloud Run** > «pca51-backend» > **Security** shows **Require authentication**; **Permissions** lists «pca51-gw» as Invoker.',
      },
      {
        title: 'Put a gateway in front, with two versions',
        body: 'The API definition routes «/v1» and «/v2» to the backend. Version 2 can move to a new backend later while version 1 keeps working. Creating the config and the gateway takes a few minutes each.',
        concepts: [2],
        console:
          '1. Fill in the backend URL: run the «sed» line from the Cloud Shell tab, then download «openapi.yaml» from the Cloud Shell editor.\n2. **API Gateway** > **Create gateway**: API «pca51-api», upload «openapi.yaml», config «pca51-config», service account «pca51-gw», gateway «pca51-gw» in «us-central1». Create.',
        shell: `URL=$(gcloud run services describe pca51-backend --region=us-central1 --format='value(status.url)')
sed -i "s#BACKEND_URL#$URL#" openapi.yaml
gcloud api-gateway apis create pca51-api
gcloud api-gateway api-configs create pca51-config --api=pca51-api \\
  --openapi-spec=openapi.yaml --backend-auth-service-account=$GWSA
gcloud api-gateway gateways create pca51-gw --api=pca51-api --api-config=pca51-config \\
  --location=us-central1
GW=$(gcloud api-gateway gateways describe pca51-gw --location=us-central1 --format='value(defaultHostname)')
curl -s -o /dev/null -w "v1: %{http_code}\\n" https://$GW/v1/orders
curl -s -o /dev/null -w "v2: %{http_code}\\n" https://$GW/v2/orders
curl -s -o /dev/null -w "unknown path: %{http_code}\\n" https://$GW/v3/orders`,
        check:
          'Both versions answer «200» through the gateway, which signs each call to the private backend. An unknown path gets «404» from the gateway and never reaches the backend.',
        see: '**API Gateway** > «pca51-api» > **Gateways** shows «pca51-gw» with its URL; the **Overview** tab shows request metrics.',
      },
      {
        title: 'Advise: API Gateway, Apigee, and how to test',
        body: 'Answer before you read the check. (a) The bank wants partner sign-up, API keys, monetised plans and analytics. (b) The team asks how to keep its test suite fast. (c) It wants help reading a failed deployment.',
        concepts: [2, 3],
        check:
          '(a) Apigee: developer portal, API products and keys, quotas, monetisation, analytics, hybrid backends. API Gateway suits a simple serverless API like this one. (b) The test pyramid: many unit tests, fewer integration tests (with emulators), a few end-to-end tests, and load tests before launch. (c) Gemini Cloud Assist can explain errors and investigate likely causes from logs; migration tools such as Migration Center and Database Migration Service help when they move old systems.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the gateway, config and API',
        body: 'Delete in this order: the gateway uses the config, and the config belongs to the API.',
        concepts: [],
        console:
          '1. **API Gateway** > «pca51-api»: delete the gateway «pca51-gw», then the config «pca51-config», then the API.',
        shell: `gcloud api-gateway gateways delete pca51-gw --location=us-central1 --quiet
gcloud api-gateway api-configs delete pca51-config --api=pca51-api --quiet
gcloud api-gateway apis delete pca51-api --quiet`,
        see: '**API Gateway** lists no «pca51-api».',
      },
      {
        title: 'Delete the deployment, the backend and the accounts',
        body: 'Deleting the Infrastructure Manager deployment also deletes the topic it created.',
        concepts: [],
        console:
          '1. **Infrastructure Manager** > **Deployments**: delete «pca51-deploy» (choose to delete its resources).\n2. **Cloud Run**: delete «pca51-backend».\n3. **IAM & Admin**: remove the two project roles of «pca51-im», then delete the service accounts «pca51-im» and «pca51-gw».',
        shell: `gcloud infra-manager deployments delete $DEPLOYMENT --quiet
gcloud run services delete pca51-backend --region=us-central1 --quiet
for role in roles/config.agent roles/pubsub.admin; do
  gcloud projects remove-iam-policy-binding $PROJECT_ID --member=serviceAccount:$IMSA \\
    --role=$role --condition=None --quiet > /dev/null
done
gcloud iam service-accounts delete $IMSA --quiet
gcloud iam service-accounts delete $GWSA --quiet`,
        see: '**Infrastructure Manager**, **Cloud Run**, **Pub/Sub** and **Service accounts** list nothing named «pca51».',
      },
    ],
    verify: `gcloud api-gateway apis list --format="value(name)" | grep pca51 || echo "No pca51 API left"
gcloud pubsub topics list --format="value(name)" | grep pca51 || echo "No pca51 topic left"
gcloud run services list --region=us-central1 --format="value(name)" | grep pca51 || echo "No pca51 service left"
gcloud iam service-accounts list --format="value(email)" | grep pca51 || echo "No pca51 service account left"`,
    verifyConsole:
      '1. **API Gateway**: no «pca51-api».\n2. **Infrastructure Manager** > **Deployments**: no «pca51-deploy».\n3. **Cloud Run** and **Pub/Sub**: nothing named «pca51».\n4. **IAM & Admin** > **Service accounts**: no «pca51» account.',
  },
  {
    station: 'programmatic-access',
    title: 'Configurations, a local emulator and Application Default Credentials',
    scenario:
      'A new developer must work across projects from Cloud Shell, test Pub/Sub code without touching the cloud, and call Google APIs with no key file. You set up gcloud configurations, run the Pub/Sub emulator, and let client libraries find credentials by themselves.',
    minutes: 30,
    apis: ['storage.googleapis.com'],
    vars: { BUCKET: 'pca52-$PROJECT_ID' },
    creates: [
      'gcloud configuration «pca52-dev» (in Cloud Shell only)',
      'Bucket «pca52-<project id>»',
      'A local Pub/Sub emulator (no cloud resource)',
    ],
    cost: 'Free: the emulator runs inside Cloud Shell, and the bucket holds nothing.',
    freeTier: ['Emulators run on your machine and never bill.'],
    files: [
      {
        name: 'pubsub_local.py',
        about:
          'Publishes and pulls one message, against whatever Pub/Sub the environment points to',
        content: `from google.cloud import pubsub_v1

PROJECT = "pca52-local"

publisher = pubsub_v1.PublisherClient()
subscriber = pubsub_v1.SubscriberClient()
topic = publisher.topic_path(PROJECT, "orders")
subscription = subscriber.subscription_path(PROJECT, "orders-sub")

publisher.create_topic(name=topic)
subscriber.create_subscription(name=subscription, topic=topic)
publisher.publish(topic, b"order 1001").result()

response = subscriber.pull(subscription=subscription, max_messages=1)
for received in response.received_messages:
    print("Got from the emulator:", received.message.data.decode())`,
      },
      {
        name: 'adc.py',
        about: 'Finds credentials with Application Default Credentials and lists buckets',
        content: `import google.auth
from google.cloud import storage

credentials, project = google.auth.default()
print("ADC found credentials for project:", project)

client = storage.Client(project=project)
for bucket in client.list_buckets(max_results=20):
    print("bucket:", bucket.name)`,
      },
    ],
    steps: [
      {
        title: 'Keep settings per project with configurations',
        body: 'A named configuration holds the account, project and default region together. Switch between dev and prod with one command instead of retyping flags.',
        concepts: [1],
        console:
          '1. Cloud Shell is a small VM with gcloud, kubectl, Terraform and a 5 GB home folder. Click **Activate Cloud Shell** and run the commands from the Cloud Shell tab.\n2. The console has no page for configurations: they live in gcloud on each machine.',
        shell: `ACCOUNT=$(gcloud config get-value account)
gcloud config configurations create pca52-dev
gcloud config set account $ACCOUNT
gcloud config set project $PROJECT_ID
gcloud config set run/region us-central1
gcloud config configurations list
gcloud config configurations activate default`,
        check:
          'The list shows «default» and «pca52-dev», each with its own project and account. Cloud Code brings the same into VS Code or JetBrains, with Gemini Code Assist.',
        see: 'In Cloud Shell, «gcloud config configurations list» marks the active configuration with «True».',
      },
      {
        title: 'Test against the Pub/Sub emulator',
        body: 'Emulators give fast, free, private tests. The client library talks to the emulator when «PUBSUB_EMULATOR_HOST» is set, with no code change. Emulators do not check IAM, so a last test against the real service is still needed.',
        concepts: [2],
        console:
          '1. Emulators run on your machine, not in the console. Run the commands from the Cloud Shell tab.',
        shell: `sudo apt-get install -y google-cloud-cli-pubsub-emulator > /dev/null
gcloud beta emulators pubsub start --project=pca52-local --host-port=localhost:8085 > emulator.log 2>&1 &
sleep 15
pip3 install --user --quiet google-cloud-pubsub google-cloud-storage
PUBSUB_EMULATOR_HOST=localhost:8085 python3 pubsub_local.py`,
        check:
          'The script prints «Got from the emulator: order 1001». Nothing was created in your Google Cloud project: «gcloud pubsub topics list» shows no «orders» topic.',
        see: '**Pub/Sub** > **Topics** in the console shows no «orders» topic, because the emulator kept it local.',
      },
      {
        title: 'Call an API with Application Default Credentials',
        body: 'Client libraries find credentials in a fixed order: a key file named by an environment variable, then your gcloud login, then the attached service account on Google Cloud. Code needs no key file.',
        concepts: [3],
        console:
          '1. **Cloud Storage** > **Create bucket**: «pca52-» plus your project ID in «us-central1».\n2. Run the Python script and the REST call from the Cloud Shell tab.',
        shell: `gcloud storage buckets create gs://$BUCKET --location=us-central1 --uniform-bucket-level-access
python3 adc.py
curl -s -H "Authorization: Bearer $(gcloud auth print-access-token)" \\
  "https://storage.googleapis.com/storage/v1/b?project=$PROJECT_ID" | grep '"name"'`,
        check:
          'The script names your project and lists «pca52-…» with no key file. On Cloud Run or a VM, the same code uses the attached service account; outside Google Cloud, Workload Identity Federation replaces a key. Client libraries also retry with exponential backoff; a hand-written REST call must do that itself.',
        see: '**Cloud Storage** > **Buckets** lists «pca52-…».',
      },
    ],
    cleanup: [
      {
        title: 'Stop the emulator and delete the configuration',
        body: 'The emulator runs only while Cloud Shell is open, but stop it now.',
        concepts: [],
        console: '1. Run the commands in Cloud Shell; the configuration lives there only.',
        shell: `pkill -f cloud-pubsub-emulator || true
gcloud config configurations activate default
gcloud config configurations delete pca52-dev --quiet`,
        see: 'In Cloud Shell, «gcloud config configurations list» shows only «default».',
      },
      {
        title: 'Delete the bucket',
        body: 'Delete the empty bucket.',
        concepts: [],
        console: '1. **Cloud Storage** > **Buckets**: delete «pca52-…».',
        shell: 'gcloud storage rm --recursive gs://$BUCKET',
        see: '**Cloud Storage** > **Buckets** lists no «pca52» bucket.',
      },
    ],
    verify: `gcloud storage ls | grep pca52 || echo "No pca52 bucket left"
gcloud config configurations list --format="value(name)" | grep pca52 || echo "No pca52 configuration left"`,
    verifyConsole: '1. **Cloud Storage** > **Buckets**: no «pca52» bucket.',
  },
];
