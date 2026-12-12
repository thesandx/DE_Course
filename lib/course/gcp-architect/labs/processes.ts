/**
 * Hands-on labs for line 4, "Analyzing and optimizing technical and business
 * processes". One lab per station. The shape and the rules are in
 * lib/course/gcp/README.md > Hands-on labs.
 */

import type { GcpLab } from '@/types/gcp';

export const LABS: readonly GcpLab[] = [
  {
    station: 'technical-processes',
    title: 'A test gate, a log trail and a cross-region restore',
    scenario:
      'A retail team wants safe daily releases, faster troubleshooting and a recovery plan it has actually tried. You run tests in Cloud Build and watch a bad change fail, read request logs to find a problem, and restore a disk in another region from a snapshot.',
    minutes: 40,
    apis: [
      'cloudbuild.googleapis.com',
      'run.googleapis.com',
      'logging.googleapis.com',
      'compute.googleapis.com',
    ],
    creates: [
      'Two Cloud Build runs from the folder «pca41»',
      'Cloud Run service «pca41-app»',
      'Disks «pca41-data» (us-central1) and «pca41-restored» (us-east1), snapshot «pca41-snap»',
    ],
    cost: 'A few cents: two short builds inside the Cloud Build free tier, and two small standard disks and a snapshot for under an hour.',
    freeTier: [
      'Cloud Build includes 2,500 free build-minutes a month on the default machine type.',
      'Cloud Build stores the uploaded source in a bucket whose name ends in «_cloudbuild».',
    ],
    files: [
      {
        name: 'app.py',
        about: 'The function under test',
        content: `def price_with_tax(price, rate):
    return round(price * (1 + rate), 2)`,
      },
      {
        name: 'test_app.py',
        about: 'A unit test for the price function',
        content: `import unittest

from app import price_with_tax


class PriceTest(unittest.TestCase):
    def test_adds_tax(self):
        self.assertEqual(price_with_tax(100, 0.2), 120.0)


if __name__ == "__main__":
    unittest.main()`,
      },
      {
        name: 'cloudbuild.yaml',
        about: 'A build with one step: run the unit tests',
        content: `steps:
  - id: unit-tests
    name: python:3.12-slim
    entrypoint: python
    args: ["-m", "unittest", "-v"]
options:
  logging: CLOUD_LOGGING_ONLY`,
      },
    ],
    steps: [
      {
        title: 'Run the tests in Cloud Build',
        body: 'Each commit should run the fast tests on a clean machine. Cloud Build runs each step in a container and fails the build when a step fails.',
        concepts: [1],
        console:
          '1. Run the commands from the Cloud Shell tab: the console has no upload for a one-off build.\n2. Open **Cloud Build** > **History** and click the newest build.',
        shell: `mkdir -p ~/pca41 && cp app.py test_app.py cloudbuild.yaml ~/pca41/ && cd ~/pca41
gcloud builds submit --config=cloudbuild.yaml --region=us-central1 .`,
        check:
          'The build ends with «SUCCESS» and the log shows «test_adds_tax … ok». If it fails with a permission error, the build service account needs the Logs Writer role.',
        see: '**Cloud Build** > **History** shows the build with a green tick; its **Build log** shows the test output.',
      },
      {
        title: 'Break the code and watch the gate stop it',
        body: 'A bug that makes the test fail must stop the pipeline before anything is deployed. That is a quality gate.',
        concepts: [1],
        console:
          '1. Run the commands from the Cloud Shell tab, then open the newest build in **Cloud Build** > **History**.',
        shell: `cd ~/pca41
sed -i 's/(1 + rate)/(1 - rate)/' app.py
gcloud builds submit --config=cloudbuild.yaml --region=us-central1 . || echo "Build stopped by the failing test"`,
        check:
          'The build fails at «unit-tests» with «AssertionError: 80.0 != 120.0». Nothing after this step would run.',
        see: '**Cloud Build** > **History** shows the failed build with a red cross on the step «unit-tests».',
      },
      {
        title: 'Read the request trail of a service',
        body: 'When a user says "checkout was slow at 9 pm", the first stop is the logs and metrics of the time. Every Cloud Run request writes a log with status and latency.',
        concepts: [2],
        console:
          '1. **Cloud Run** > **Deploy container**: «pca41-app», image «us-docker.pkg.dev/cloudrun/container/hello», «us-central1», public. Create, and open its URL a few times.\n2. **Logging** > **Logs Explorer**: paste the filter from the Cloud Shell tab (the part in single quotes) and run it.',
        shell: `gcloud run deploy pca41-app --image=us-docker.pkg.dev/cloudrun/container/hello \\
  --region=us-central1 --allow-unauthenticated
URL=$(gcloud run services describe pca41-app --region=us-central1 --format='value(status.url)')
for i in $(seq 1 20); do curl -s -o /dev/null $URL/checkout; done
sleep 30
gcloud logging read 'resource.type="cloud_run_revision" AND resource.labels.service_name="pca41-app" AND httpRequest.status>0' \\
  --limit=5 --format="table(timestamp,httpRequest.status,httpRequest.latency,httpRequest.requestUrl)"`,
        check:
          'Each request appears with its status and latency. In an incident you would sort by latency, check what changed (a release, a config), mitigate first by rolling back, and write a blameless postmortem once users are safe.',
        see: '**Logging** > **Logs Explorer** shows the request logs; **Cloud Run** > «pca41-app» > **Metrics** shows request count and latency.',
      },
      {
        title: 'Restore a disk in another region',
        body: 'A cold disaster recovery plan keeps snapshots that you can restore in any region. Snapshots are stored in a multi-region by default, so a regional outage does not take them out.',
        concepts: [3],
        console:
          '1. **Compute Engine** > **Disks** > **Create disk**: «pca41-data», «us-central1-a», standard persistent disk, 10 GB. Create.\n2. **Snapshots** > **Create snapshot**: «pca41-snap», source disk «pca41-data». Create.\n3. **Disks** > **Create disk**: «pca41-restored», zone «us-east1-b», source **Snapshot** «pca41-snap». Create.',
        shell: `gcloud compute disks create pca41-data --zone=us-central1-a --size=10GB --type=pd-standard
gcloud compute snapshots create pca41-snap --source-disk=pca41-data --source-disk-zone=us-central1-a
gcloud compute disks create pca41-restored --zone=us-east1-b --source-snapshot=pca41-snap --type=pd-standard
gcloud compute disks list --filter="name~^pca41" --format="table(name,zone.basename(),sizeGb)"`,
        check:
          'The restored disk exists in «us-east1-b». With daily snapshots, the RPO is up to a day and the RTO is the time to restore and start VMs. A warm standby or a hot site cuts both, at a higher cost.',
        see: '**Compute Engine** > **Disks** lists both disks in their two regions; **Snapshots** lists «pca41-snap» with its storage location.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the disks, the snapshot and the service',
        body: 'Disks and snapshots bill per GB per month until deleted.',
        concepts: [],
        console:
          '1. **Compute Engine** > **Disks**: delete «pca41-data» and «pca41-restored». **Snapshots**: delete «pca41-snap».\n2. **Cloud Run**: delete «pca41-app».',
        shell: `gcloud compute disks delete pca41-data --zone=us-central1-a --quiet
gcloud compute disks delete pca41-restored --zone=us-east1-b --quiet
gcloud compute snapshots delete pca41-snap --quiet
gcloud run services delete pca41-app --region=us-central1 --quiet`,
        see: '**Compute Engine** and **Cloud Run** list nothing named «pca41».',
      },
      {
        title: 'Tidy the build files',
        body: 'Build history stays for reference and costs nothing. The source copies live in the «_cloudbuild» bucket; delete it if you do not use Cloud Build elsewhere in this project.',
        concepts: [],
        console:
          '1. **Cloud Storage** > **Buckets**: open the bucket ending in «_cloudbuild» and delete the «source» folder, or the whole bucket if nothing else uses it.',
        shell: 'rm -rf ~/pca41',
        see: '**Cloud Storage** shows the «_cloudbuild» bucket empty or gone.',
      },
    ],
    verify: `gcloud compute disks list --format="value(name)" | grep pca41 || echo "No pca41 disk left"
gcloud compute snapshots list --format="value(name)" | grep pca41 || echo "No pca41 snapshot left"
gcloud run services list --region=us-central1 --format="value(name)" | grep pca41 || echo "No pca41 service left"`,
    verifyConsole:
      '1. **Compute Engine** > **Disks** and **Snapshots**: nothing named «pca41».\n2. **Cloud Run**: no «pca41-app».',
  },
  {
    station: 'business-processes',
    title: 'Labels, a budget that acts, and recommendations',
    scenario:
      'A media company’s bill grew 40% and nobody knows why. You map who must be involved, write the decision down, label a service by team, wire a budget to Pub/Sub so a script can react, and read the cost recommendations.',
    minutes: 30,
    apis: [
      'run.googleapis.com',
      'pubsub.googleapis.com',
      'recommender.googleapis.com',
      'billingbudgets.googleapis.com',
    ],
    creates: [
      'Cloud Run service «pca42-api» with labels',
      'Pub/Sub topic «pca42-budget-alerts» and subscription «pca42-budget-sub»',
      'Billing budget «pca42-budget» that publishes to the topic',
    ],
    cost: 'Free: an idle Cloud Run service, a topic and a budget cost nothing.',
    freeTier: ['Budgets and recommendations are free.'],
    files: [],
    steps: [
      {
        title: 'Map the people before the platform',
        body: 'You plan a move to the cloud. Name who sponsors it, who must approve the cost and security model, and how staff learn the new skills.',
        concepts: [1],
        check:
          'An executive sponsor owns the goal and budget. Finance (FinOps) and security join the design from day one, so their rules become guardrails in the landing zone. A small cloud centre of excellence sets standards, and each role gets a training plan, so teams can move on their own.',
      },
      {
        title: 'Record the decision',
        body: 'Two teams argue for GKE or Cloud Run for a set of stateless APIs. Write the five lines of a decision record.',
        concepts: [2],
        check:
          'Context: stateless HTTP APIs, small team, spiky traffic. Options: Cloud Run, GKE Autopilot, keep VMs. Decision: Cloud Run. Why: least operations, scale to zero, meets the latency need. Consequences: revisit if we need Kubernetes features; measure cost and p95 latency after a month with the business owner.',
      },
      {
        title: 'Label a service so every cost has an owner',
        body: 'Labels flow into the billing export, so finance can group spend by team, app and environment. Set them when a resource is created, through templates or IaC.',
        concepts: [3],
        console:
          '1. **Cloud Run** > **Deploy container**: «pca42-api», image «us-docker.pkg.dev/cloudrun/container/hello», «us-central1». Open **Container(s), Volumes, Networking, Security** > **Labels**, add «team=checkout», «env=dev», «cost-center=cc-42». Create.',
        shell: `gcloud run deploy pca42-api --image=us-docker.pkg.dev/cloudrun/container/hello \\
  --region=us-central1 --no-allow-unauthenticated \\
  --labels=team=checkout,env=dev,cost-center=cc-42
gcloud run services list --region=us-central1 --filter="metadata.labels.team=checkout" \\
  --format="table(metadata.name,metadata.labels)"`,
        check:
          'The service lists its three labels, and the filter finds it by team. With billing export to BigQuery, a query can sum cost by «team».',
        see: '**Cloud Run** > «pca42-api» > **Details** (or the YAML tab) shows the labels.',
      },
      {
        title: 'Make a budget that a script can act on',
        body: 'A budget only warns. Connect it to Pub/Sub and a function can act, such as scaling down a dev project or opening a ticket.',
        concepts: [3],
        console:
          '1. **Pub/Sub** > **Create topic**: «pca42-budget-alerts», untick the default subscription. Then **Create subscription** «pca42-budget-sub» on it.\n2. **Billing** > **Budgets & alerts** > **Create budget**: «pca42-budget», this project, $10, thresholds 50%, 90%, 100%.\n3. Under **Manage notifications**, tick **Connect a Pub/Sub topic to this budget** and pick «pca42-budget-alerts». Finish.',
        shell: `gcloud pubsub topics create pca42-budget-alerts
gcloud pubsub subscriptions create pca42-budget-sub --topic=pca42-budget-alerts
gcloud pubsub subscriptions pull pca42-budget-sub --auto-ack --limit=1`,
        check:
          'Budget messages arrive every few hours with the cost so far, so the pull is empty at first; run it again later in the day. Each message carries the budget name, amount and current spend as JSON.',
        see: '**Billing** > **Budgets & alerts** > «pca42-budget» shows the Pub/Sub topic under notifications.',
      },
      {
        title: 'Read the cost recommendations',
        body: 'Active Assist recommends idle resources to delete, machines to resize and commitments to buy. A new project may have none yet; the recommender needs some days of use.',
        concepts: [3],
        console:
          '1. Open **Recommendations** (the Active Assist hub) from the console menu. Filter by **Cost**.',
        shell: `gcloud recommender recommendations list --project=$PROJECT_ID --location=us-central1-a \\
  --recommender=google.compute.instance.IdleResourceRecommender --format="table(description)"`,
        check:
          'The list is often empty in a new project. In a busy one, act in this order: delete idle resources, resize, then buy committed use discounts for the steady base that is left.',
        see: '**Recommendations** shows the cost, security and performance recommendations for the project.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the budget, the topic and the service',
        body: 'Delete the budget first, so it stops publishing.',
        concepts: [],
        console:
          '1. **Billing** > **Budgets & alerts**: delete «pca42-budget».\n2. **Pub/Sub**: delete «pca42-budget-sub» and «pca42-budget-alerts».\n3. **Cloud Run**: delete «pca42-api».',
        shell: `gcloud pubsub subscriptions delete pca42-budget-sub
gcloud pubsub topics delete pca42-budget-alerts
gcloud run services delete pca42-api --region=us-central1 --quiet`,
        see: '**Pub/Sub**, **Cloud Run** and **Budgets & alerts** list nothing named «pca42».',
      },
    ],
    verify: `gcloud pubsub topics list --format="value(name)" | grep pca42 || echo "No pca42 topic left"
gcloud run services list --region=us-central1 --format="value(name)" | grep pca42 || echo "No pca42 service left"`,
    verifyConsole:
      '1. **Billing** > **Budgets & alerts**: no «pca42-budget».\n2. **Pub/Sub** and **Cloud Run**: nothing named «pca42».',
  },
];
