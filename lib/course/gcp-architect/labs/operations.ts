/**
 * Hands-on labs for line 6, "Ensuring solution and operations excellence".
 * One lab per station. The shape and the rules are in
 * lib/course/gcp/README.md > Hands-on labs.
 */

import type { GcpLab } from '@/types/gcp';

export const LABS: readonly GcpLab[] = [
  {
    station: 'operational-excellence',
    title: 'Make a service ready for on-call',
    scenario:
      'A new booking service goes live next week. Before the on-call team accepts it, it needs an uptime check, an alert that links to a runbook, and a short list of the toil to automate.',
    minutes: 30,
    apis: ['run.googleapis.com', 'monitoring.googleapis.com'],
    creates: [
      'Cloud Run service «pca61-booking»',
      'Uptime check «pca61-uptime»',
      'Alert policy «pca61-booking-down» and an email notification channel',
    ],
    cost: 'Free in practice: uptime checks and alert policies on this scale cost nothing, and Cloud Run is idle most of the time.',
    freeTier: ['Cloud Monitoring includes a free allowance of uptime checks and alerting.'],
    files: [],
    steps: [
      {
        title: 'Sort the problems into the five principles',
        body: 'The last launch went badly: no dashboard at go-live, a two-hour outage with nobody sure who led, VMs sized for the peak all year, a manual release at midnight, and the same bug two months later. Match each to a principle.',
        concepts: [1],
        check:
          'No dashboard: operational readiness. Unclear incident lead: manage incidents and problems. Oversized VMs: manage and optimise resources. Manual midnight release: automate and manage change. The repeat bug: continuously improve, through a postmortem with owned actions.',
      },
      {
        title: 'Deploy the service and add an uptime check',
        body: 'An uptime check probes the service from several places in the world. It is the simplest readiness signal: is it up for users?',
        concepts: [1, 2],
        console:
          '1. **Cloud Run** > **Deploy container**: «pca61-booking», image «us-docker.pkg.dev/cloudrun/container/hello», «us-central1», public. Create, and copy its URL.\n2. **Monitoring** > **Uptime checks** > **Create uptime check**: protocol HTTPS, resource type URL, host name = the URL without «https://», path «/». Title «pca61-uptime». Do not create an alert yet. Create.',
        shell: `gcloud run deploy pca61-booking --image=us-docker.pkg.dev/cloudrun/container/hello \\
  --region=us-central1 --allow-unauthenticated
HOST=$(gcloud run services describe pca61-booking --region=us-central1 --format='value(status.url)' | sed 's#https://##')
gcloud monitoring uptime create pca61-uptime --resource-type=uptime-url \\
  --resource-labels=host=$HOST,project_id=$PROJECT_ID --protocol=https --path=/
gcloud monitoring uptime list-configs --filter="displayName=pca61-uptime" --format="value(name)"`,
        check: 'After a few minutes the check shows green from each checker region.',
        see: '**Monitoring** > **Uptime checks** > «pca61-uptime» shows the pass rate and latency per region.',
      },
      {
        title: 'Alert with a runbook attached',
        body: 'An alert that pages someone must say what to do. The documentation field travels with every notification, so the on-call engineer starts from the runbook, not from a blank page.',
        concepts: [2],
        console:
          '1. **Monitoring** > **Alerting** > **Edit notification channels**: add an **Email** channel with your address.\n2. **Alerting** > **Create policy**: metric **Uptime check** > **Check passed**, filter on «pca61-uptime». Condition: fewer than 2 regions passing for 2 minutes (the uptime check wizard offers this condition directly).\n3. Notifications: your email channel. Name «pca61-booking-down».\n4. In **Documentation**, write: «Runbook: 1. Check Cloud Run revisions for a recent release; roll back if so. 2. Check Personalized Service Health for a Google incident. 3. Escalate to the payments lead after 15 minutes.» Create.',
        check:
          'The policy is enabled and shows the runbook text. The alert fires on a user-visible symptom (the site is down), not on a cause such as CPU.',
        see: '**Monitoring** > **Alerting** lists «pca61-booking-down» with its condition and documentation.',
      },
      {
        title: 'Name the toil to automate',
        body: 'During the first week, on-call restarted the service by hand twice, copied logs into tickets, and resized the database at month end. Which of these is toil, and what replaces each?',
        concepts: [2],
        check:
          'All three are toil: manual, repeated, growing with the service. Replace the restarts with health checks and autohealing (Cloud Run restarts failed instances by itself), the log copying with a ticket that links to a saved Logs Explorer query, and the month-end resize with a scheduled scaling rule or a bigger baseline.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the alert, the uptime check and the service',
        body: 'Delete the alert policy before the uptime check it watches.',
        concepts: [],
        console:
          '1. **Monitoring** > **Alerting**: delete «pca61-booking-down». Delete the email channel too if you do not want it.\n2. **Uptime checks**: delete «pca61-uptime».\n3. **Cloud Run**: delete «pca61-booking».',
        shell: `CHECK=$(gcloud monitoring uptime list-configs --filter="displayName=pca61-uptime" --format="value(name)")
if [ -n "$CHECK" ]; then gcloud monitoring uptime delete $CHECK --quiet; fi
gcloud run services delete pca61-booking --region=us-central1 --quiet`,
        see: '**Monitoring** > **Uptime checks** and **Alerting** list nothing named «pca61».',
      },
    ],
    verify: `gcloud monitoring uptime list-configs --format="value(displayName)" | grep pca61 || echo "No pca61 uptime check left"
gcloud run services list --region=us-central1 --format="value(name)" | grep pca61 || echo "No pca61 service left"`,
    verifyConsole:
      '1. **Monitoring** > **Uptime checks**: no «pca61-uptime».\n2. **Monitoring** > **Alerting**: no «pca61-booking-down».\n3. **Cloud Run**: no «pca61-booking».',
  },
  {
    station: 'observability',
    title: 'Route logs, count events and trace requests',
    scenario:
      'A retailer wants request logs in BigQuery for analysts, a metric of checkout calls it can alert on, and a way to see where a slow request spends its time. You set up all three on one Cloud Run service.',
    minutes: 35,
    apis: [
      'run.googleapis.com',
      'logging.googleapis.com',
      'bigquery.googleapis.com',
      'cloudtrace.googleapis.com',
      'monitoring.googleapis.com',
    ],
    creates: [
      'Cloud Run service «pca62-shop»',
      'BigQuery dataset «pca62» and log sink «pca62-sink»',
      'Log-based metric «pca62_checkout_requests»',
    ],
    cost: 'Free in practice: a few hundred log lines stream to BigQuery, and the log-based metric is inside the free allowance.',
    freeTier: [
      'Cloud Logging includes 50 GiB of logs a month per project.',
      'Log streaming into BigQuery bills a tiny amount per GB; this lab writes kilobytes.',
    ],
    files: [],
    steps: [
      {
        title: 'Send request logs to BigQuery',
        body: 'A sink in the Log Router copies matching logs to a destination. Its writer identity needs permission on the destination; that grant is the step people forget.',
        concepts: [1],
        console:
          '1. **Cloud Run** > **Deploy container**: «pca62-shop», image «us-docker.pkg.dev/cloudrun/container/hello», «us-central1», public. Create.\n2. **BigQuery**: create dataset «pca62» in «us-central1».\n3. **Logging** > **Log Router** > **Create sink**: «pca62-sink», destination **BigQuery dataset** «pca62», **Use partitioned tables**, inclusion filter from the Cloud Shell tab. Create. The console grants the writer identity for you.',
        shell: `gcloud run deploy pca62-shop --image=us-docker.pkg.dev/cloudrun/container/hello \\
  --region=us-central1 --allow-unauthenticated
bq mk --dataset --location=us-central1 pca62
gcloud logging sinks create pca62-sink bigquery.googleapis.com/projects/$PROJECT_ID/datasets/pca62 \\
  --log-filter='resource.type="cloud_run_revision" AND resource.labels.service_name="pca62-shop"' \\
  --use-partitioned-tables
WRITER=$(gcloud logging sinks describe pca62-sink --format="value(writerIdentity)")
gcloud projects add-iam-policy-binding $PROJECT_ID --member=$WRITER \\
  --role=roles/bigquery.dataEditor --condition=None --quiet > /dev/null
URL=$(gcloud run services describe pca62-shop --region=us-central1 --format='value(status.url)')
for i in $(seq 1 40); do curl -s -o /dev/null $URL/checkout; curl -s -o /dev/null $URL/products; done`,
        check:
          'The sink exists, and within a few minutes a table «run_googleapis_com_requests» appears in «pca62».',
        see: '**Logging** > **Log Router** lists «pca62-sink»; **BigQuery** > «pca62» shows the new table.',
      },
      {
        title: 'Query the logs with SQL',
        body: 'Analysts can now join request logs with business data. Rows arrive a few minutes after the requests.',
        concepts: [1],
        console: '1. In **BigQuery** > **Studio**, run the SQL below once the table appears.',
        sql: `SELECT httpRequest.requestUrl AS url, COUNT(*) AS requests,
  ROUND(AVG(httpRequest.latency.seconds + httpRequest.latency.nanos / 1e9) * 1000, 1) AS avg_ms
FROM pca62.run_googleapis_com_requests
GROUP BY url
ORDER BY requests DESC;`,
        check:
          'Two URLs, ending in «/checkout» and «/products», each with about 40 requests and their average latency.',
        see: 'The query results in **BigQuery** > **Studio** show one row per URL.',
      },
      {
        title: 'Count checkout calls with a log-based metric',
        body: 'A log-based metric turns matching log lines into a number in Cloud Monitoring, so you can chart and alert on it like any other metric.',
        concepts: [1, 3],
        console:
          '1. **Logging** > **Log-based metrics** > **Create metric**: type **Counter**, name «pca62_checkout_requests», filter from the Cloud Shell tab. Create.\n2. Send some traffic, then open **Monitoring** > **Metrics explorer** and pick **Logging** > **User-defined metrics** > «pca62_checkout_requests».',
        shell: `gcloud logging metrics create pca62_checkout_requests \\
  --description="Requests to the checkout path" \\
  --log-filter='resource.type="cloud_run_revision" AND resource.labels.service_name="pca62-shop" AND httpRequest.requestUrl:"/checkout"'
URL=$(gcloud run services describe pca62-shop --region=us-central1 --format='value(status.url)')
for i in $(seq 1 30); do curl -s -o /dev/null $URL/checkout; done`,
        check:
          'After a few minutes the metric shows the checkout requests over time. A metric only counts logs written after it exists.',
        see: '**Monitoring** > **Metrics explorer** charts «pca62_checkout_requests».',
      },
      {
        title: 'Look at a trace, and choose the alert',
        body: 'Cloud Run sends a sample of requests to Cloud Trace. A trace shows how long each part of a request took. Then decide: which of these should page someone at night?',
        concepts: [2, 3],
        console:
          '1. Open **Trace** > **Trace explorer**. Filter by service «pca62-shop» and open one span to see its duration.\n2. Read the three alerts in the step text and decide.',
        check:
          'Traces show each request’s time; with several services, the slow call stands out. Paging: page on a fast SLO burn (users hurt now), open a ticket on a slow burn or a disk filling in days, and keep high CPU on a dashboard only. Cloud Profiler would show which functions use the CPU.',
        see: '**Trace** > **Trace explorer** lists spans for «pca62-shop» with their latency.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the sink, the metric and the grant',
        body: 'Delete the sink first so it stops writing, then remove the role it used.',
        concepts: [],
        console:
          '1. **Logging** > **Log Router**: delete «pca62-sink». **Log-based metrics**: delete «pca62_checkout_requests».\n2. **IAM & Admin** > **IAM**: remove **BigQuery Data Editor** from the logging service account that the sink used.',
        shell: `WRITER=$(gcloud logging sinks describe pca62-sink --format="value(writerIdentity)")
gcloud logging sinks delete pca62-sink --quiet
gcloud projects remove-iam-policy-binding $PROJECT_ID --member=$WRITER \\
  --role=roles/bigquery.dataEditor --condition=None --quiet > /dev/null
gcloud logging metrics delete pca62_checkout_requests --quiet`,
        see: '**Logging** > **Log Router** and **Log-based metrics** list nothing named «pca62».',
      },
      {
        title: 'Delete the dataset and the service',
        body: 'Delete the dataset with its tables, and the service.',
        concepts: [],
        console: '1. **BigQuery**: delete «pca62».\n2. **Cloud Run**: delete «pca62-shop».',
        shell: `bq rm -r -f -d pca62
gcloud run services delete pca62-shop --region=us-central1 --quiet`,
        see: '**BigQuery** and **Cloud Run** list nothing named «pca62».',
      },
    ],
    verify: `gcloud logging sinks list --format="value(name)" | grep pca62 || echo "No pca62 sink left"
bq ls | grep pca62 || echo "No pca62 dataset left"
gcloud run services list --region=us-central1 --format="value(name)" | grep pca62 || echo "No pca62 service left"`,
    verifyConsole:
      '1. **Logging** > **Log Router** and **Log-based metrics**: nothing named «pca62».\n2. **BigQuery**: no «pca62» dataset.\n3. **Cloud Run**: no «pca62-shop».',
  },
  {
    station: 'release-management',
    title: 'Promote a release with approval, then release by tag',
    scenario:
      'A bank ships its backend to dev and then production, and production needs a manager’s approval. You build the pipeline in Cloud Deploy, promote a release with an approval, then deploy a new version with no traffic and release it to 10% of users.',
    minutes: 40,
    apis: ['clouddeploy.googleapis.com', 'run.googleapis.com', 'cloudbuild.googleapis.com'],
    creates: [
      'Cloud Deploy pipeline «pca63-pipeline» with targets «pca63-dev» and «pca63-prod»',
      'Cloud Run services «pca63-app-dev», «pca63-app-prod» and «pca63-web»',
    ],
    cost: 'Free in practice: the first Cloud Deploy pipeline is free, and the Cloud Run services are idle.',
    freeTier: [
      'Cloud Deploy does not charge for the first active delivery pipeline per billing account.',
      'Cloud Deploy keeps render artifacts in a bucket it creates, named after the region and the project.',
    ],
    files: [
      {
        name: 'clouddeploy.yaml',
        about: 'The pipeline and its two Cloud Run targets; production needs approval',
        content: `apiVersion: deploy.cloud.google.com/v1
kind: DeliveryPipeline
metadata:
  name: pca63-pipeline
description: Dev, then production with approval
serialPipeline:
  stages:
    - targetId: pca63-dev
      profiles: [dev]
    - targetId: pca63-prod
      profiles: [prod]
---
apiVersion: deploy.cloud.google.com/v1
kind: Target
metadata:
  name: pca63-dev
run:
  location: projects/PROJECT_ID/locations/us-central1
---
apiVersion: deploy.cloud.google.com/v1
kind: Target
metadata:
  name: pca63-prod
requireApproval: true
run:
  location: projects/PROJECT_ID/locations/us-central1`,
      },
      {
        name: 'skaffold.yaml',
        about: 'Which manifest each stage renders',
        content: `apiVersion: skaffold/v4beta7
kind: Config
metadata:
  name: pca63-app
profiles:
  - name: dev
    manifests:
      rawYaml:
        - run-dev.yaml
  - name: prod
    manifests:
      rawYaml:
        - run-prod.yaml
deploy:
  cloudrun: {}`,
      },
      {
        name: 'run-dev.yaml',
        about: 'The dev Cloud Run service',
        content: `apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: pca63-app-dev
spec:
  template:
    spec:
      containers:
        - image: app-image`,
      },
      {
        name: 'run-prod.yaml',
        about: 'The production Cloud Run service',
        content: `apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: pca63-app-prod
spec:
  template:
    spec:
      containers:
        - image: app-image`,
      },
    ],
    steps: [
      {
        title: 'Create the pipeline',
        body: 'A delivery pipeline lists the targets in order. Cloud Deploy runs each rollout with the Compute Engine default service account unless you choose another, so that account needs three roles.',
        concepts: [1],
        console:
          '1. Run the commands from the Cloud Shell tab: the pipeline is defined in YAML.\n2. Open **Cloud Deploy** > **Delivery pipelines** > «pca63-pipeline».',
        shell: `mkdir -p ~/pca63 && cp clouddeploy.yaml skaffold.yaml run-dev.yaml run-prod.yaml ~/pca63/ && cd ~/pca63
sed -i "s/PROJECT_ID/$PROJECT_ID/g" clouddeploy.yaml
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")
for role in roles/clouddeploy.jobRunner roles/run.developer roles/iam.serviceAccountUser; do
  gcloud projects add-iam-policy-binding $PROJECT_ID \\
    --member=serviceAccount:$PROJECT_NUMBER-compute@developer.gserviceaccount.com \\
    --role=$role --condition=None --quiet > /dev/null
done
gcloud deploy apply --file=clouddeploy.yaml --region=us-central1`,
        check:
          'The pipeline shows two targets, dev then prod, and prod is marked **Approval required**.',
        see: '**Cloud Deploy** > **Delivery pipelines** > «pca63-pipeline» draws the two stages.',
      },
      {
        title: 'Create a release and promote it with approval',
        body: 'A release binds one image to the pipeline. It goes to dev at once; promoting to prod waits for an approver, and the pipeline records who approved and when.',
        concepts: [1],
        console:
          '1. Create the release from Cloud Shell (the tab), then watch it in «pca63-pipeline».\n2. When dev succeeds, click **Promote**. The prod rollout shows **Review**: click it and **Approve**.',
        shell: `cd ~/pca63
gcloud deploy releases create rel-001 --delivery-pipeline=pca63-pipeline --region=us-central1 \\
  --images=app-image=us-docker.pkg.dev/cloudrun/container/hello
gcloud deploy releases promote --release=rel-001 --delivery-pipeline=pca63-pipeline \\
  --region=us-central1 --quiet
ROLLOUT=$(gcloud deploy rollouts list --release=rel-001 --delivery-pipeline=pca63-pipeline \\
  --region=us-central1 --filter="approvalState=NEEDS_APPROVAL" --format="value(name.basename())")
gcloud deploy rollouts approve $ROLLOUT --release=rel-001 --delivery-pipeline=pca63-pipeline \\
  --region=us-central1 --quiet
gcloud run services list --region=us-central1 --filter="metadata.name~pca63-app" --format="value(metadata.name)"`,
        check:
          'Both «pca63-app-dev» and «pca63-app-prod» exist, from the same image. If promote says the dev rollout is still running, wait a minute and run the promote line again.',
        see: '**Cloud Deploy** > «pca63-pipeline» shows rel-001 in both stages; the prod rollout shows the approval.',
      },
      {
        title: 'Deploy a new version with no traffic',
        body: 'Deploy is not release. A new revision can run in production, reachable only through a tag URL, while all users stay on the old one.',
        concepts: [2],
        console:
          '1. **Cloud Run** > **Deploy container**: «pca63-web», image «us-docker.pkg.dev/cloudrun/container/hello», «us-central1», public. Create.\n2. **Edit & deploy new revision**: add the variable «VERSION=2», untick **Serve this revision immediately**, and under **Revision URLs** add the tag «green». Deploy.',
        shell: `gcloud run deploy pca63-web --image=us-docker.pkg.dev/cloudrun/container/hello \\
  --region=us-central1 --allow-unauthenticated
gcloud run deploy pca63-web --image=us-docker.pkg.dev/cloudrun/container/hello \\
  --region=us-central1 --update-env-vars=VERSION=2 --no-traffic --tag=green
gcloud run services describe pca63-web --region=us-central1 \\
  --format="table(status.traffic[].revisionName,status.traffic[].percent,status.traffic[].tag)"`,
        check:
          'The new revision has 0% of traffic and its own «green---…» URL for testing. Users still reach the old revision.',
        see: '**Cloud Run** > «pca63-web» > **Revisions** shows the new revision with 0% and the tag «green».',
      },
      {
        title: 'Release to 10%, then to everyone',
        body: 'A canary shows the new revision to a small share of users while you watch the SLOs. Moving traffic back is the rollback, with no redeploy.',
        concepts: [2],
        console:
          '1. In «pca63-web» > **Revisions**, click **Manage traffic**: 90% to the old revision, 10% to the tagged one. Save.\n2. When it looks healthy, set the new revision to 100%.',
        shell: `gcloud run services update-traffic pca63-web --region=us-central1 --to-tags=green=10
gcloud run services describe pca63-web --region=us-central1 \\
  --format="table(status.traffic[].revisionName,status.traffic[].percent)"
gcloud run services update-traffic pca63-web --region=us-central1 --to-latest`,
        check:
          'Traffic shows 90 and 10, then 100% on the latest revision. Blue/green would move all traffic at once; feature flags would let you hide the feature even after this release.',
        see: '**Cloud Run** > «pca63-web» > **Revisions** shows the traffic split.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the pipeline and the services',
        body: 'Deleting the pipeline with its releases does not delete the Cloud Run services it deployed, so delete them too.',
        concepts: [],
        console:
          '1. **Cloud Deploy**: delete «pca63-pipeline» (with its releases) and the targets «pca63-dev» and «pca63-prod».\n2. **Cloud Run**: delete «pca63-app-dev», «pca63-app-prod» and «pca63-web».',
        shell: `cd ~/pca63 && gcloud deploy delete --file=clouddeploy.yaml --region=us-central1 --force
for service in pca63-app-dev pca63-app-prod pca63-web; do
  gcloud run services delete $service --region=us-central1 --quiet
done`,
        see: '**Cloud Deploy** and **Cloud Run** list nothing named «pca63».',
      },
      {
        title: 'Remove the extra roles',
        body: 'Take back the three roles you granted to the default service account, unless other pipelines need them. Cloud Deploy’s artifact bucket can go too if nothing else uses Cloud Deploy here.',
        concepts: [],
        console:
          '1. **IAM & Admin** > **IAM**: on the Compute Engine default service account, remove **Cloud Deploy Runner**, **Cloud Run Developer** and **Service Account User** if you added them for this lab.\n2. **Cloud Storage**: delete the bucket whose name starts with «us-central1.deploy-artifacts» if you do not use Cloud Deploy elsewhere.',
        shell: `PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")
for role in roles/clouddeploy.jobRunner roles/run.developer roles/iam.serviceAccountUser; do
  gcloud projects remove-iam-policy-binding $PROJECT_ID \\
    --member=serviceAccount:$PROJECT_NUMBER-compute@developer.gserviceaccount.com \\
    --role=$role --condition=None --quiet > /dev/null
done`,
        see: '**IAM & Admin** > **IAM** shows the default service account without the three roles.',
      },
    ],
    verify: `gcloud deploy delivery-pipelines list --region=us-central1 --format="value(name)" | grep pca63 || echo "No pca63 pipeline left"
gcloud run services list --region=us-central1 --format="value(name)" | grep pca63 || echo "No pca63 service left"`,
    verifyConsole:
      '1. **Cloud Deploy** > **Delivery pipelines** and **Targets**: nothing named «pca63».\n2. **Cloud Run**: nothing named «pca63».',
  },
  {
    station: 'supporting-solutions',
    title: 'Report an error, watch Google’s health, and pick the support level',
    scenario:
      'Customers report failed payments at night. You need to know fast whether it is your code or Google. You make an error appear in Error Reporting, set up a Personalized Service Health alert, and decide which support level the business needs.',
    minutes: 25,
    apis: [
      'logging.googleapis.com',
      'clouderrorreporting.googleapis.com',
      'servicehealth.googleapis.com',
    ],
    creates: [
      'Log «pca64-app» with three error entries, grouped in Error Reporting as «pca64-checkout»',
      'Alert policy «pca64-google-incidents» on Personalized Service Health',
    ],
    cost: 'Free: a few log entries and an alert policy.',
    freeTier: ['Error Reporting and Personalized Service Health have no charge.'],
    files: [
      {
        name: 'error.json',
        about: 'A log entry that Error Reporting reads as an error with a stack trace',
        content: `{"@type": "type.googleapis.com/google.devtools.clouderrorreporting.v1beta1.ReportedErrorEvent", "message": "Traceback (most recent call last):\\n  File \\"/app/checkout.py\\", line 42, in pay\\n    raise ValueError(\\"card token expired\\")\\nValueError: card token expired", "serviceContext": {"service": "pca64-checkout", "version": "v1"}}`,
      },
    ],
    steps: [
      {
        title: 'Make an error show up in Error Reporting',
        body: 'Error Reporting groups errors from logs by their stack trace and shows when each group started. A spike right after a release points at your code.',
        concepts: [2],
        console:
          '1. Write the log entries from the Cloud Shell tab (apps write them for real).\n2. Open **Error Reporting**. Within a minute or two, «ValueError: card token expired» appears for service «pca64-checkout».',
        shell: `for i in 1 2 3; do
  gcloud logging write pca64-app "$(cat error.json)" --payload-type=json --severity=ERROR
done`,
        check: 'One error group with three occurrences, first seen a moment ago, for version «v1».',
        see: '**Error Reporting** lists the group; open it to see the stack trace, the count and the first and last time seen.',
      },
      {
        title: 'Hear about Google incidents first',
        body: 'Personalized Service Health shows only the Google Cloud incidents that affect your projects, and can alert you before customers call.',
        concepts: [2],
        console:
          '1. Open **Service Health** (Personalized Service Health) and read the dashboard: active and past incidents for your products and regions.\n2. Click **Create alert policy**: name «pca64-google-incidents», all products in «us-central1», notify by email. Create.',
        check:
          'The dashboard may be empty, which is good news. The policy will email you when Google confirms an incident that touches your project.',
        see: '**Service Health** shows the incidents list; **Monitoring** > **Alerting** lists «pca64-google-incidents».',
      },
      {
        title: 'Choose the support level and the priority',
        body: 'Answer before you read the check. (a) Checkout is down for every customer because of a suspected Google outage: which priority? (b) The business needs a 15-minute first answer for that case and a named technical contact. (c) A dev team only asks how-to questions in office hours.',
        concepts: [1],
        console:
          '1. Open **Support** > **Overview** to see your current support plan and the **Create case** form (do not submit a case).',
        check:
          '(a) P1: production is down. Attach the times, the project, the error and the request IDs. (b) Premium Support: 15-minute P1 response and a technical account manager. Enhanced gives a 1-hour P1 response. (c) Standard is enough: technical support with a 4-hour P2 response. Escalate a case when its business impact grows.',
        see: '**Support** > **Overview** shows your plan and the priorities you can choose.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the log and the alert policy',
        body: 'Deleting the log removes its entries. The error group fades from Error Reporting when no new events arrive.',
        concepts: [],
        console:
          '1. **Monitoring** > **Alerting**: delete «pca64-google-incidents».\n2. **Logging** > **Logs Explorer**: nothing to click; run the command from the Cloud Shell tab to delete the log.',
        shell: 'gcloud logging logs delete pca64-app --quiet',
        see: '**Logs Explorer** finds no entries for «logName:pca64-app».',
      },
    ],
    verify: 'gcloud logging logs list | grep pca64 || echo "No pca64 log left"',
    verifyConsole:
      '1. **Monitoring** > **Alerting**: no «pca64-google-incidents».\n2. **Logging** > **Logs Explorer**: no entries in «pca64-app».',
  },
  {
    station: 'quality-control',
    title: 'Gate an image on its tests, measure delivery, and catch drift',
    scenario:
      'A health app must never ship an untested image, and leaders want proof that delivery is getting better. You build a pipeline where a failing test stops the image from being built, compute the four DORA measures from a deployment log, and catch a firewall rule that breaks policy.',
    minutes: 45,
    apis: [
      'cloudbuild.googleapis.com',
      'artifactregistry.googleapis.com',
      'bigquery.googleapis.com',
      'compute.googleapis.com',
      'cloudasset.googleapis.com',
    ],
    creates: [
      'Artifact Registry repository «pca65-repo»',
      'Builds from the folder «pca65»',
      'BigQuery dataset «pca65» with table «deployments»',
      'Firewall rule «pca65-debug-ssh», deleted in the same step',
    ],
    cost: 'Free in practice: two short builds inside the Cloud Build free tier and a small image.',
    freeTier: [
      'Artifact Registry includes 0.5 GB of storage a month at no charge.',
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
        name: 'Dockerfile',
        about: 'A small image for the app',
        content: `FROM python:3.12-slim
WORKDIR /app
COPY app.py .
CMD ["python", "-c", "import app; print(app.price_with_tax(100, 0.2))"]`,
      },
      {
        name: 'cloudbuild.yaml',
        about: 'Test first, then build and push the image',
        content: `steps:
  - id: unit-tests
    name: python:3.12-slim
    entrypoint: python
    args: ["-m", "unittest", "-v"]
  - id: build-image
    name: gcr.io/cloud-builders/docker
    args: ["build", "-t", "us-central1-docker.pkg.dev/$PROJECT_ID/pca65-repo/app:$BUILD_ID", "."]
images:
  - us-central1-docker.pkg.dev/$PROJECT_ID/pca65-repo/app:$BUILD_ID
options:
  logging: CLOUD_LOGGING_ONLY`,
      },
      {
        name: 'deployments.csv',
        about:
          'Two weeks of deployments: commit time, deploy time, whether it failed, and when service came back',
        content: `deploy_id,commit_time,deploy_time,failed,restored_time
d01,2026-11-02 09:10:00,2026-11-02 15:40:00,false,
d02,2026-11-03 10:00:00,2026-11-03 13:20:00,false,
d03,2026-11-04 08:30:00,2026-11-04 17:05:00,true,2026-11-04 17:50:00
d04,2026-11-05 11:15:00,2026-11-05 14:00:00,false,
d05,2026-11-06 09:45:00,2026-11-06 12:30:00,false,
d06,2026-11-09 10:20:00,2026-11-09 11:50:00,false,
d07,2026-11-10 13:00:00,2026-11-10 15:10:00,false,
d08,2026-11-11 09:00:00,2026-11-11 10:30:00,true,2026-11-11 10:55:00
d09,2026-11-12 14:00:00,2026-11-12 15:20:00,false,
d10,2026-11-13 08:40:00,2026-11-13 10:00:00,false,`,
      },
    ],
    steps: [
      {
        title: 'Build only after the tests pass',
        body: 'The test step runs first. If it fails, the build stops and no image is pushed, so nothing untested can reach the registry.',
        concepts: [1],
        console:
          '1. **Artifact Registry** > **Create repository**: «pca65-repo», Docker, «us-central1». Create.\n2. Run the build from the Cloud Shell tab, then open **Cloud Build** > **History**.',
        shell: `gcloud artifacts repositories create pca65-repo --repository-format=docker --location=us-central1
mkdir -p ~/pca65 && cp app.py test_app.py Dockerfile cloudbuild.yaml ~/pca65/ && cd ~/pca65
gcloud builds submit --config=cloudbuild.yaml --region=us-central1 .
gcloud artifacts docker images list us-central1-docker.pkg.dev/$PROJECT_ID/pca65-repo --format="value(package)"`,
        check:
          'The build passes both steps and the repository lists one «app» image. If the push fails with a permission error, the build service account needs the Artifact Registry Writer role.',
        see: '**Cloud Build** > **History** shows two green steps; **Artifact Registry** > «pca65-repo» lists the image.',
      },
      {
        title: 'Watch the gate stop a bad change',
        body: 'Break the function, build again, and count the images.',
        concepts: [1],
        console:
          '1. Run the commands from the Cloud Shell tab, then open the newest build in **Cloud Build** > **History**.',
        shell: `cd ~/pca65
sed -i 's/(1 + rate)/(1 - rate)/' app.py
gcloud builds submit --config=cloudbuild.yaml --region=us-central1 . || echo "Gate held: no image built"
gcloud artifacts docker images list us-central1-docker.pkg.dev/$PROJECT_ID/pca65-repo --format="value(version)" | wc -l`,
        check:
          'The build fails at «unit-tests», the step «build-image» never runs, and the repository still holds one image. Add a vulnerability scan and a Binary Authorization attestation, and the gate covers security too.',
        see: '**Cloud Build** > **History** shows the failed build; **Artifact Registry** still lists one image version.',
      },
      {
        title: 'Compute the DORA measures',
        body: 'Two measures of speed and two of stability. Good teams improve both at once, with small and frequent releases.',
        concepts: [2],
        console:
          '1. **BigQuery**: create dataset «pca65» in «us-central1». **Create table** from upload «deployments.csv», table «deployments», auto-detect. Create.\n2. Run the SQL below.',
        shell: `bq mk --dataset --location=us-central1 pca65
bq load --autodetect --source_format=CSV pca65.deployments deployments.csv`,
        sql: `SELECT
  COUNT(*) / 2 AS deploys_per_week,
  APPROX_QUANTILES(TIMESTAMP_DIFF(deploy_time, commit_time, MINUTE), 2)[OFFSET(1)] / 60 AS median_lead_time_hours,
  ROUND(COUNTIF(failed) / COUNT(*) * 100, 1) AS change_failure_rate_pct,
  AVG(IF(failed, TIMESTAMP_DIFF(restored_time, deploy_time, MINUTE), NULL)) AS minutes_to_restore
FROM pca65.deployments;`,
        check:
          'About 5 deploys a week, a median lead time of a few hours, a change failure rate of 20%, and about 35 minutes to restore. The second week has shorter lead times than the first: smaller changes.',
        see: 'The query results in **BigQuery** > **Studio** show the four measures in one row.',
      },
      {
        title: 'Find a rule that breaks policy, then remove it',
        body: 'A rule opened "for a quick debug" and never closed is drift. Organisation policies and firewall policies prevent it; continuous checks find what slips through. Here you make the drift on purpose, find it the way a scheduled check would, and fix it.',
        concepts: [3],
        console:
          '1. **VPC network** > **Firewall** > **Create firewall rule**: «pca65-debug-ssh», network «default», ingress, source «0.0.0.0/0», TCP 22. Create.\n2. **IAM & Admin** > **Asset Inventory** > **Resource** tab: filter the type «compute.Firewall» to see every rule and when it last changed.\n3. Back in **Firewall**, delete «pca65-debug-ssh».',
        shell:
          'gcloud compute firewall-rules create pca65-debug-ssh --network=default \\\n  --allow=tcp:22 --source-ranges=0.0.0.0/0 --description="Opened by hand to debug"\ngcloud compute firewall-rules list \\\n  --filter="direction=INGRESS AND sourceRanges:0.0.0.0/0 AND disabled=false" \\\n  --format="table(name,sourceRanges.list(),allowed[].map().firewall_rule().list())"\ngcloud asset search-all-resources --scope=projects/$PROJECT_ID \\\n  --asset-types=compute.googleapis.com/Firewall --format="table(displayName,updateTime)"\ngcloud compute firewall-rules delete pca65-debug-ssh --quiet',
        check:
          'The list shows «pca65-debug-ssh», and in a new project also «default-allow-ssh»: the default network opens SSH to the internet too. In a real estate an organisation or firewall policy would refuse the rule, and a scheduled check would report any that slipped through.',
        see: '**VPC network** > **Firewall** lists the rule until you delete it. **Asset Inventory** lists every firewall rule with its last change.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the repository and the dataset',
        body: 'Delete the registry with its image, the dataset with its table, and the local folder.',
        concepts: [],
        console:
          '1. **Artifact Registry**: delete «pca65-repo».\n2. **BigQuery**: delete «pca65».\n3. **Cloud Storage**: in the bucket ending in «_cloudbuild», delete the «source» folder if you do not need it.',
        shell: `gcloud artifacts repositories delete pca65-repo --location=us-central1 --quiet
bq rm -r -f -d pca65
rm -rf ~/pca65`,
        see: '**Artifact Registry** and **BigQuery** list nothing named «pca65».',
      },
    ],
    verify: `gcloud artifacts repositories list --location=us-central1 --format="value(name)" | grep pca65 || echo "No pca65 repository left"
bq ls | grep pca65 || echo "No pca65 dataset left"`,
    verifyConsole:
      '1. **Artifact Registry**: no «pca65-repo».\n2. **BigQuery**: no «pca65» dataset.',
  },
  {
    station: 'production-reliability',
    title: 'Run a chaos experiment and a load test',
    scenario:
      'A ride-sharing company believes its VM tier heals itself and its API scales, but has never proved it. You kill the web process on a VM and time the recovery, then send a burst of traffic to a Cloud Run service and watch it scale.',
    minutes: 40,
    apis: ['compute.googleapis.com', 'run.googleapis.com', 'iap.googleapis.com'],
    creates: [
      'Instance template «pca66-template», regional group «pca66-mig», health check «pca66-hc»',
      'Firewall rules «pca66-allow-hc» and «pca66-allow-iap»',
      'Cloud Run service «pca66-api»',
    ],
    cost: 'About $0.05: two e2-micro VMs for 40 minutes, and a short burst of Cloud Run requests.',
    freeTier: ['The load test sends a few thousand requests, inside the Cloud Run free tier.'],
    files: [],
    steps: [
      {
        title: 'Build the system and write the hypothesis',
        body: 'Hypothesis: "If the web process on one VM dies, the group replaces that VM within five minutes, and the other VM keeps serving." Build a regional group with autohealing to test it.',
        concepts: [1],
        console:
          '1. Build the same setup as lab 1.2 with the names «pca66-template», «pca66-allow-hc», «pca66-hc» and «pca66-mig» (2 VMs, multiple zones, autohealing with a 120-second delay).\n2. **Firewall**: also create «pca66-allow-iap» for TCP 22 from «35.235.240.0/20», targets tag «pca66-web».',
        shell: `gcloud compute instance-templates create pca66-template \\
  --machine-type=e2-micro --image-family=debian-12 --image-project=debian-cloud \\
  --tags=pca66-web \\
  --metadata=startup-script='#!/bin/bash
cd /tmp && hostname > index.html && nohup python3 -m http.server 80 &'
gcloud compute firewall-rules create pca66-allow-hc --network=default \\
  --allow=tcp:80 --source-ranges=35.191.0.0/16,130.211.0.0/22 --target-tags=pca66-web
gcloud compute firewall-rules create pca66-allow-iap --network=default \\
  --allow=tcp:22 --source-ranges=35.235.240.0/20 --target-tags=pca66-web
gcloud compute health-checks create http pca66-hc --port=80 --check-interval=10s --unhealthy-threshold=3
gcloud compute instance-groups managed create pca66-mig --region=us-central1 \\
  --template=pca66-template --size=2 --health-check=pca66-hc --initial-delay=120`,
        check: 'After about three minutes both VMs show HEALTHY.',
        see: '**Compute Engine** > **Instance groups** > «pca66-mig» lists two healthy VMs in two zones.',
      },
      {
        title: 'Inject the fault and time the recovery',
        body: 'Stop the web process, not the VM: the VM still runs, but it no longer serves. Only the health check can notice, which is exactly what you are testing.',
        concepts: [1],
        console:
          '1. **VM instances**: click **SSH** on one «pca66-mig-…» VM and run «sudo pkill -f http.server».\n2. Watch **Instance groups** > «pca66-mig»: the VM turns UNHEALTHY, then the group recreates it.',
        shell: `NAME=$(gcloud compute instances list --filter="name~^pca66-mig" --format="value(name)" --limit=1)
ZONE=$(gcloud compute instances list --filter="name=$NAME" --format="value(zone.basename())")
date
gcloud compute ssh $NAME --zone=$ZONE --tunnel-through-iap --command="sudo pkill -f http.server"
for i in $(seq 1 10); do
  sleep 30
  date
  gcloud compute instance-groups managed list-instances pca66-mig --region=us-central1 \\
    --format="table(instance.basename(),instanceStatus,currentAction,instanceHealth[0].detailedHealthState)"
done`,
        check:
          'The VM shows UNHEALTHY after about 30 seconds, then RECREATING, then a fresh healthy VM, usually within five minutes. If recovery takes longer than your SLO allows, lower the check interval or keep more spare VMs.',
        see: '**Instance groups** > «pca66-mig» > **Overview** shows the health change and the recreate action.',
      },
      {
        title: 'Send a burst of traffic and watch it scale',
        body: 'A load test proves autoscaling before real users do. Raise quotas before a big test, or you measure the quota, not the app.',
        concepts: [2],
        console:
          '1. **Cloud Run** > **Deploy container**: «pca66-api», image «us-docker.pkg.dev/cloudrun/container/hello», «us-central1», public, max instances 5, concurrency 10. Create.\n2. Run the load from Cloud Shell (the tab), then open «pca66-api» > **Metrics** > **Container instance count**.',
        shell: `gcloud run deploy pca66-api --image=us-docker.pkg.dev/cloudrun/container/hello \\
  --region=us-central1 --allow-unauthenticated --max-instances=5 --concurrency=10
URL=$(gcloud run services describe pca66-api --region=us-central1 --format='value(status.url)')
which ab > /dev/null || sudo apt-get install -y apache2-utils > /dev/null
ab -n 3000 -c 40 $URL/ | grep -E "Requests per second|Failed requests|99%"`,
        check:
          'The instance count rises to several instances, and «Failed requests» stays at 0 or near it. The 99th percentile latency is the number to compare with your SLO.',
        see: '**Cloud Run** > «pca66-api» > **Metrics** shows **Container instance count** rising during the test.',
      },
      {
        title: 'Know the rules for penetration tests',
        body: 'Security asks to attack the new API before launch. Do you need Google’s permission, and what are the limits?',
        concepts: [2],
        check:
          'No need to tell Google: you may test your own projects, within the Acceptable Use Policy and the terms of service, and never other customers. Web Security Scanner finds common web flaws in App Engine, GKE and Compute Engine apps.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the group and its parts',
        body: 'The group owns its VMs; the template, health check and rules go after it.',
        concepts: [],
        console:
          '1. **Instance groups**: delete «pca66-mig». **Instance templates**: delete «pca66-template». **Health checks**: delete «pca66-hc».\n2. **Firewall**: delete «pca66-allow-hc» and «pca66-allow-iap».',
        shell: `gcloud compute instance-groups managed delete pca66-mig --region=us-central1 --quiet
gcloud compute instance-templates delete pca66-template --quiet
gcloud compute health-checks delete pca66-hc --quiet
gcloud compute firewall-rules delete pca66-allow-hc pca66-allow-iap --quiet`,
        see: '**Compute Engine** lists no «pca66» VM, group or template.',
      },
      {
        title: 'Delete the service',
        body: 'Delete the Cloud Run service.',
        concepts: [],
        console: '1. **Cloud Run**: delete «pca66-api».',
        shell: 'gcloud run services delete pca66-api --region=us-central1 --quiet',
        see: '**Cloud Run** lists no «pca66-api».',
      },
    ],
    verify: `gcloud compute instances list --format="value(name)" | grep pca66 || echo "No pca66 VM left"
gcloud compute firewall-rules list --format="value(name)" | grep pca66 || echo "No pca66 rule left"
gcloud run services list --region=us-central1 --format="value(name)" | grep pca66 || echo "No pca66 service left"`,
    verifyConsole:
      '1. **Compute Engine** > **VM instances**, **Instance groups**, **Instance templates** and **Health checks**: nothing named «pca66».\n2. **VPC network** > **Firewall**: no «pca66» rule.\n3. **Cloud Run**: no «pca66-api».',
  },
];
