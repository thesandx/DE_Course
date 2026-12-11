/**
 * Hands-on labs for line 1, "Designing and planning a cloud solution
 * architecture". One lab per station. The shape and the rules are in
 * lib/course/gcp/README.md > Hands-on labs.
 */

import type { GcpLab } from '@/types/gcp';

export const LABS: readonly GcpLab[] = [
  {
    station: 'business-requirements',
    title: 'Turn a business goal into an SLO and a budget',
    scenario:
      'A ticket seller says "checkout must not lose buyers on sale days". You turn that into a running service, a measurable SLO, a cost estimate and a budget alert, so the business goal has numbers on it.',
    minutes: 30,
    apis: ['run.googleapis.com', 'monitoring.googleapis.com'],
    creates: [
      'Cloud Run service «pca11-checkout»',
      'An availability SLO on «pca11-checkout»',
      'A billing budget «pca11-budget» (you may keep it)',
    ],
    cost: 'Free in practice. Cloud Run bills only while it serves requests, and the free tier covers this lab. SLOs and budgets are free.',
    freeTier: [
      'Cloud Run includes a monthly free tier of requests and CPU time.',
      'A budget sends alerts; it never stops spending by itself.',
    ],
    files: [],
    steps: [
      {
        title: 'Write the requirement before you build',
        body: 'The business goal is "sell more tickets on sale days". Write one requirement a test can pass or fail, one business KPI and one technical SLO. Then compare with the answer.',
        concepts: [1],
        check:
          'Requirement: checkout handles 20 times normal traffic. KPI: the share of carts abandoned at checkout. SLO: 99% of checkout requests succeed over 28 days (and 99% answer in under 2 seconds). Each product you pick later must serve one of these.',
      },
      {
        title: 'Deploy the checkout service',
        body: 'A sample container stands in for checkout. Cloud Run scales with requests, which meets the "20 times traffic" requirement without servers to size.',
        concepts: [1],
        console:
          '1. Open **Cloud Run** > **Deploy container** > **Service**.\n2. Container image URL «us-docker.pkg.dev/cloudrun/container/hello». Service name «pca11-checkout», region «us-central1».\n3. Under **Authentication**, choose **Allow public access**. Click **Create**.',
        shell: `gcloud run deploy pca11-checkout \\
  --image=us-docker.pkg.dev/cloudrun/container/hello \\
  --region=us-central1 --allow-unauthenticated
URL=$(gcloud run services describe pca11-checkout --region=us-central1 --format='value(status.url)')
for i in $(seq 1 30); do curl -s -o /dev/null -w "%{http_code} " $URL; done; echo`,
        check: 'The deploy prints a Service URL, and the loop prints «200» thirty times.',
        see: '**Cloud Run** lists «pca11-checkout» with a green tick. Its **Metrics** tab shows the request count after a minute or two.',
      },
      {
        title: 'Turn the SLO into a real objective',
        body: 'Cloud Monitoring finds Cloud Run services by itself. An SLO there tracks the error budget, so the team sees how much failure is left before the promise breaks.',
        concepts: [1],
        console:
          '1. Open **Monitoring** > **SLOs** (Service Monitoring). Find «pca11-checkout» in the list (it can take a few minutes to appear) and open it.\n2. Click **Create SLO**. Metric **Availability**, evaluation **Request-based**.\n3. Compliance period **Rolling**, **28 days**, goal **99%**. Click **Create SLO**.',
        check:
          'The SLO shows an error budget of 1% of requests. With 30 good requests, the budget is untouched.',
        see: '**Monitoring** > **SLOs** > «pca11-checkout» shows the SLO with its **Error budget** and **Compliance** charts.',
      },
      {
        title: 'Price the design and set a budget',
        body: 'The cost model is part of the requirement. The pricing calculator gives the estimate; a budget alert tells finance early when reality differs.',
        concepts: [2],
        console:
          '1. Open cloud.google.com/products/calculator. Add **Cloud Run**, region «us-central1», 2 million requests a month, 200 ms each. Read the monthly estimate.\n2. In the console, open **Billing** > **Budgets & alerts** > **Create budget**. Name «pca11-budget», scope this project, amount $5, alerts at 50%, 90% and 100%. Click **Finish**.',
        check:
          'The estimate is a few dollars a month, pay per use with nothing up front: operating spend, not capital spend. The budget list shows «pca11-budget» at $5.',
        see: '**Billing** > **Budgets & alerts** lists «pca11-budget» with its amount and thresholds.',
      },
      {
        title: 'Name the trade-offs',
        body: 'The business now asks for zero data loss on orders, a link to the payment partner and the lowest cost. Which two pull against each other, and what do you write down?',
        concepts: [2, 3],
        check:
          'Zero data loss (a tiny RPO) needs synchronous replication, such as a regional or multi-region database, which costs more. Write the trade-off and who accepted it. The payment link goes through an API with retries, so a partner outage does not lose orders: queue them in Pub/Sub.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the service and the SLO',
        body: 'Deleting the service stops all billing for it. Delete the SLO too, so the list stays clean.',
        concepts: [],
        console:
          '1. **Monitoring** > **SLOs** > «pca11-checkout»: select the SLO and click **Delete**.\n2. **Cloud Run**: tick «pca11-checkout» and click **Delete**.',
        shell: 'gcloud run services delete pca11-checkout --region=us-central1 --quiet',
        see: '**Cloud Run** no longer lists «pca11-checkout».',
      },
      {
        title: 'Decide on the budget',
        body: 'A budget costs nothing. Keeping one on every learning project is good practice.',
        concepts: [],
        console: '1. Keep «pca11-budget», or delete it in **Billing** > **Budgets & alerts**.',
        see: '**Billing** > **Budgets & alerts** lists only the budgets you chose to keep.',
      },
    ],
    verify:
      'gcloud run services list --region=us-central1 --format="value(name)" | grep pca11 || echo "No pca11 service left"',
    verifyConsole:
      '1. **Cloud Run**: no «pca11-checkout».\n2. **Monitoring** > **SLOs**: no SLO for «pca11-checkout».',
  },
  {
    station: 'technical-requirements',
    title: 'Prove a VM tier heals itself and scales',
    scenario:
      'EHR-style requirement: customer-facing systems need 99.9% and must survive a zone loss. You build a regional managed instance group with a health check, kill a VM on purpose, watch it come back, add autoscaling and a backup schedule.',
    minutes: 40,
    apis: ['compute.googleapis.com'],
    creates: [
      'Instance template «pca12-template»',
      'Regional managed instance group «pca12-mig» (2 e2-micro VMs)',
      'Health check «pca12-hc» and firewall rule «pca12-allow-hc»',
      'Snapshot schedule «pca12-daily»',
    ],
    cost: 'About $0.05 for 40 minutes: two e2-micro VMs. Delete everything at the end.',
    freeTier: [
      'One e2-micro VM a month is free in some US regions; this lab runs two for a short time.',
      'Health checks, firewall rules and snapshot schedules cost nothing by themselves.',
    ],
    files: [],
    steps: [
      {
        title: 'Review the design against the pillars',
        body: 'Before you build, name one question from each pillar of the Well-Architected Framework for this tier. If Gemini Cloud Assist is on in your project, open it (the spark icon at the top of the console) and ask it the same.',
        concepts: [1],
        check:
          'Reliability: does it survive a zone loss? Security: no public SSH, least-privilege service account. Cost: e2-micro, scale in at night. Performance: autoscale on load. Operational excellence: a health check and an image template, no hand-built VMs. Sustainability: a low-carbon region where possible.',
      },
      {
        title: 'Build a regional group with autohealing',
        body: 'The template describes one VM; the regional group keeps two copies in different zones. The health check needs a firewall rule for Google’s probe ranges, or every VM looks unhealthy.',
        concepts: [2],
        console:
          '1. **Compute Engine** > **Instance templates** > **Create instance template**: name «pca12-template», machine «e2-micro», boot disk Debian 12, network tag «pca12-web». Under **Advanced options** > **Management** > **Automation**, paste the startup script from the Cloud Shell tab (the two lines after «startup-script»). Create.\n2. **VPC network** > **Firewall** > **Create firewall rule**: name «pca12-allow-hc», targets tag «pca12-web», source ranges «35.191.0.0/16» and «130.211.0.0/22», TCP 80. Create.\n3. **Compute Engine** > **Health checks** > **Create**: name «pca12-hc», HTTP, port 80.\n4. **Instance groups** > **Create instance group**: name «pca12-mig», template «pca12-template», **Multiple zones** in «us-central1», 2 instances, autoscaling off for now. Under **Autohealing**, pick «pca12-hc» with an initial delay of 120 seconds. Create.',
        shell: `gcloud compute instance-templates create pca12-template \\
  --machine-type=e2-micro --image-family=debian-12 --image-project=debian-cloud \\
  --tags=pca12-web \\
  --metadata=startup-script='#!/bin/bash
cd /tmp && hostname > index.html && nohup python3 -m http.server 80 &'
gcloud compute firewall-rules create pca12-allow-hc --network=default \\
  --allow=tcp:80 --source-ranges=35.191.0.0/16,130.211.0.0/22 --target-tags=pca12-web
gcloud compute health-checks create http pca12-hc --port=80
gcloud compute instance-groups managed create pca12-mig --region=us-central1 \\
  --template=pca12-template --size=2 --health-check=pca12-hc --initial-delay=120
gcloud compute instance-groups managed list-instances pca12-mig --region=us-central1`,
        check:
          'Two VMs run, in two different zones of «us-central1». After about three minutes, both show a health state of HEALTHY.',
        see: '**Compute Engine** > **Instance groups** > «pca12-mig» > **Overview** lists the two VMs, their zones and their health.',
      },
      {
        title: 'Break a VM and watch the group heal',
        body: 'Delete one VM directly, as a failure would. The group sees it is below its target size and creates a new one from the template, with no human involved.',
        concepts: [2],
        console:
          '1. **Compute Engine** > **VM instances**: tick one «pca12-mig-…» VM and click **Delete** (not from the group page).\n2. Open **Instance groups** > «pca12-mig» and refresh every 30 seconds.',
        shell: `NAME=$(gcloud compute instances list --filter="name~^pca12-mig" --format="value(name)" --limit=1)
ZONE=$(gcloud compute instances list --filter="name=$NAME" --format="value(zone.basename())")
gcloud compute instances delete $NAME --zone=$ZONE --quiet
sleep 60
gcloud compute instance-groups managed list-instances pca12-mig --region=us-central1`,
        check:
          'Within a minute or two the group shows two VMs again: a new one has replaced the deleted VM. Users behind a load balancer would only have lost the requests in flight.',
        see: '**Instance groups** > «pca12-mig» > **Overview**: the list shows the new VM; the **Errors** and **Logs** tabs show the recreate action.',
      },
      {
        title: 'Add autoscaling and a backup schedule',
        body: 'Scale out on CPU for traffic spikes, and back up disks daily. A daily snapshot means an RPO of up to 24 hours; if the requirement is smaller, you need replication, not snapshots.',
        concepts: [3],
        console:
          '1. **Instance groups** > «pca12-mig» > **Edit**: autoscaling **On**, min 2, max 4, target CPU 60%. Save.\n2. **Compute Engine** > **Snapshots** > **Snapshot schedules** > **Create snapshot schedule**: name «pca12-daily», region «us-central1», daily at 04:00, keep 7 days. Create.',
        shell: `gcloud compute instance-groups managed set-autoscaling pca12-mig --region=us-central1 \\
  --min-num-replicas=2 --max-num-replicas=4 --target-cpu-utilization=0.6
gcloud compute resource-policies create snapshot-schedule pca12-daily --region=us-central1 \\
  --daily-schedule --start-time=04:00 --max-retention-days=7`,
        check:
          'The group shows autoscaling on CPU at 60% with 2 to 4 VMs. The schedule «pca12-daily» exists; you would attach it to the disks that hold data, such as a database VM.',
        see: '**Instance groups** > «pca12-mig» > **Details** shows the autoscaling policy. **Snapshots** > **Snapshot schedules** lists «pca12-daily».',
      },
    ],
    cleanup: [
      {
        title: 'Delete the group and its parts',
        body: 'Delete the group first: it owns the VMs. The template, health check and firewall rule can go after it.',
        concepts: [],
        console:
          '1. **Instance groups**: delete «pca12-mig» (its VMs go with it).\n2. **Instance templates**: delete «pca12-template».\n3. **Health checks**: delete «pca12-hc».\n4. **VPC network** > **Firewall**: delete «pca12-allow-hc».',
        shell: `gcloud compute instance-groups managed delete pca12-mig --region=us-central1 --quiet
gcloud compute instance-templates delete pca12-template --quiet
gcloud compute health-checks delete pca12-hc --quiet
gcloud compute firewall-rules delete pca12-allow-hc --quiet`,
        see: '**Compute Engine** > **VM instances** lists no «pca12» VM.',
      },
      {
        title: 'Delete the snapshot schedule',
        body: 'A schedule that no disk uses costs nothing, but remove it to leave the project clean.',
        concepts: [],
        console: '1. **Snapshots** > **Snapshot schedules**: delete «pca12-daily».',
        shell: 'gcloud compute resource-policies delete pca12-daily --region=us-central1 --quiet',
        see: '**Snapshot schedules** lists no «pca12-daily».',
      },
    ],
    verify: `gcloud compute instances list --format="value(name)" | grep pca12 || echo "No pca12 VM left"
gcloud compute instance-templates list --format="value(name)" | grep pca12 || echo "No pca12 template left"
gcloud compute resource-policies list --format="value(name)" | grep pca12 || echo "No pca12 schedule left"`,
    verifyConsole:
      '1. **Compute Engine** > **VM instances** and **Instance groups**: nothing named «pca12».\n2. **Instance templates**, **Health checks** and **Snapshot schedules**: nothing named «pca12».\n3. **VPC network** > **Firewall**: no «pca12-allow-hc».',
  },
  {
    station: 'network-storage-compute',
    title: 'Choose and wire compute, storage, network and AI',
    scenario:
      'A small retailer needs an API, a place for product images, a private network for later VMs, and sentiment scores on customer reviews. You pick the most managed product for each and wire them up.',
    minutes: 35,
    apis: [
      'run.googleapis.com',
      'storage.googleapis.com',
      'compute.googleapis.com',
      'language.googleapis.com',
    ],
    vars: { BUCKET: 'pca13-$PROJECT_ID' },
    creates: [
      'Cloud Run service «pca13-api»',
      'Cloud Storage bucket «pca13-<project id>»',
      'VPC network «pca13-net» with subnet «pca13-subnet»',
    ],
    cost: 'Free in practice: the free tiers of Cloud Run, Cloud Storage and the Natural Language API cover it. A VPC with no VMs costs nothing.',
    freeTier: [
      'The Natural Language API includes 5,000 free units a month for sentiment analysis.',
      'Cloud Storage includes 5 GB-months of Standard storage in US regions.',
    ],
    files: [
      {
        name: 'reviews.txt',
        about: 'Three customer reviews to score',
        content:
          'The delivery was fast and the jacket fits perfectly.\nI waited three weeks and the box arrived broken.\nThe shoes are fine, nothing special.',
      },
    ],
    steps: [
      {
        title: 'Run the API on the most managed compute',
        body: 'A stateless HTTP API has no need for a VM or a cluster. Cloud Run runs the container, scales to zero and bills per use.',
        concepts: [1],
        console:
          '1. **Cloud Run** > **Deploy container** > **Service**. Image «us-docker.pkg.dev/cloudrun/container/hello», name «pca13-api», region «us-central1», **Allow public access**. Create.',
        shell: `gcloud run deploy pca13-api --image=us-docker.pkg.dev/cloudrun/container/hello \\
  --region=us-central1 --allow-unauthenticated`,
        check: 'The deploy prints a URL that answers in the browser.',
        see: '**Cloud Run** lists «pca13-api»; its **Revisions** tab shows one revision with 100% of traffic.',
      },
      {
        title: 'Store the images in the right place',
        body: 'Product images are objects, so they go to Cloud Storage, not a database. Uniform bucket-level access keeps permissions simple.',
        concepts: [2],
        console:
          '1. **Cloud Storage** > **Buckets** > **Create**. Name «pca13-» plus your project ID, region «us-central1», class **Standard**, **Uniform** access, **Enforce public access prevention** on. Create.\n2. Open the bucket and click **Upload files**: upload «reviews.txt» as a test object.',
        shell: `gcloud storage buckets create gs://$BUCKET --location=us-central1 \\
  --uniform-bucket-level-access --public-access-prevention
gcloud storage cp reviews.txt gs://$BUCKET/
gcloud storage ls -L gs://$BUCKET/reviews.txt | grep -E "Storage class|Content-Type"`,
        check: 'The object shows storage class STANDARD.',
        see: '**Cloud Storage** > «pca13-…» > **Objects** lists «reviews.txt»; the **Configuration** tab shows the location and class.',
      },
      {
        title: 'Plan a private network for later',
        body: 'A custom-mode VPC lets you choose IP ranges that will not overlap the data centre later. Private Google Access lets VMs with no external IP reach Google APIs.',
        concepts: [3],
        console:
          '1. **VPC network** > **Create VPC network**. Name «pca13-net», subnet mode **Custom**.\n2. New subnet: name «pca13-subnet», region «us-central1», range «10.13.0.0/24», **Private Google Access** on. Create.',
        shell: `gcloud compute networks create pca13-net --subnet-mode=custom
gcloud compute networks subnets create pca13-subnet --network=pca13-net \\
  --region=us-central1 --range=10.13.0.0/24 --enable-private-ip-google-access`,
        check: 'The subnet shows the range «10.13.0.0/24» and Private Google Access «On».',
        see: '**VPC network** > «pca13-net» > **Subnets** shows «pca13-subnet» with its range and Private Google Access.',
      },
      {
        title: 'Score the reviews with a ready-made API',
        body: 'Sentiment is a common task, so a pre-trained API beats training a model. You send text and get a score from -1 (negative) to 1 (positive).',
        concepts: [4],
        console:
          '1. Open cloud.google.com/natural-language and use the **Try the API** box with each review.\n2. Back in the console, **APIs & Services** > **Enabled APIs & services** > **Cloud Natural Language API** > **Metrics** shows your calls.',
        shell: `while read -r line; do
  gcloud ml language analyze-sentiment --content="$line" \\
    --format="value(documentSentiment.score)"
done < reviews.txt`,
        check:
          'The first review scores clearly positive, the second clearly negative, the third near zero.',
        see: '**APIs & Services** > **Cloud Natural Language API** > **Metrics** shows three requests.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the service and the bucket',
        body: 'Delete the bucket with its objects.',
        concepts: [],
        console:
          '1. **Cloud Run**: delete «pca13-api».\n2. **Cloud Storage** > **Buckets**: tick «pca13-…» and click **Delete**.',
        shell: `gcloud run services delete pca13-api --region=us-central1 --quiet
gcloud storage rm --recursive gs://$BUCKET`,
        see: '**Cloud Run** and **Cloud Storage** list nothing named «pca13».',
      },
      {
        title: 'Delete the network',
        body: 'Delete the subnet first, then the network.',
        concepts: [],
        console:
          '1. **VPC network** > «pca13-net» > **Delete VPC network** (it deletes the subnet too).',
        shell: `gcloud compute networks subnets delete pca13-subnet --region=us-central1 --quiet
gcloud compute networks delete pca13-net --quiet`,
        see: '**VPC network** lists no «pca13-net».',
      },
    ],
    verify: `gcloud run services list --region=us-central1 --format="value(name)" | grep pca13 || echo "No pca13 service left"
gcloud storage ls | grep pca13 || echo "No pca13 bucket left"
gcloud compute networks list --format="value(name)" | grep pca13 || echo "No pca13 network left"`,
    verifyConsole:
      '1. **Cloud Run**: no «pca13-api».\n2. **Cloud Storage** > **Buckets**: no «pca13-…».\n3. **VPC network**: no «pca13-net».',
  },
  {
    station: 'migration-plan',
    title: 'Plan migration waves and move data',
    scenario:
      'A retailer must leave its data centre. You get an inventory of eight servers, group them into waves by dependency in BigQuery, move files with Storage Transfer Service, and work out whether the network can carry the bulk data in time.',
    minutes: 40,
    apis: ['bigquery.googleapis.com', 'storage.googleapis.com', 'storagetransfer.googleapis.com'],
    vars: { SRC: 'pca14-src-$PROJECT_ID', DST: 'pca14-dst-$PROJECT_ID' },
    creates: [
      'BigQuery dataset «pca14» with table «servers»',
      'Buckets «pca14-src-<project id>» and «pca14-dst-<project id>»',
      'Storage Transfer Service job copying the source to the destination',
    ],
    cost: 'Free in practice: a few kilobytes in BigQuery and Cloud Storage. Transfers between Cloud Storage buckets in one region have no transfer fee.',
    freeTier: [
      'BigQuery gives 10 GB of storage and 1 TiB of queries free each month.',
      'Storage Transfer Service has no charge for agentless transfers between Cloud Storage buckets.',
    ],
    files: [
      {
        name: 'servers.csv',
        about: 'An inventory of eight servers with use and dependencies',
        content: `name,role,vcpus,ram_gb,avg_cpu_pct,depends_on
web-1,web,8,32,12,app-1
web-2,web,8,32,10,app-1
app-1,app,16,64,35,db-1
db-1,database,16,128,55,
batch-1,batch,8,32,5,db-1
files-1,fileserver,4,16,3,
mail-1,mail,4,16,8,
report-1,reports,8,32,4,db-1`,
      },
    ],
    steps: [
      {
        title: 'Load the inventory and right-size it',
        body: 'Migration Center collects this inventory for real, from a discovery client or a file import. Here you load a small copy into BigQuery and ask the first question of any assessment: what is oversized?',
        concepts: [1],
        console:
          '1. **BigQuery** > **Studio**: on your project’s menu, **Create dataset**: ID «pca14», region «us-central1».\n2. On «pca14», **Create table**: source **Upload** «servers.csv», table «servers», **Auto detect** schema. Create.\n3. Run the SQL below in a new editor tab.',
        shell: `bq mk --dataset --location=us-central1 pca14
bq load --autodetect --source_format=CSV pca14.servers servers.csv`,
        sql: `SELECT name, role, vcpus, avg_cpu_pct,
  GREATEST(2, CAST(CEIL(vcpus * avg_cpu_pct / 60) AS INT64)) AS suggested_vcpus
FROM pca14.servers
ORDER BY avg_cpu_pct;`,
        check:
          'Most servers use under 15% CPU, so they need far fewer vCPUs in the cloud. «files-1» and «mail-1» are the first candidates to replace with a managed service (Filestore or Cloud Storage, and a SaaS mail product) instead of moving.',
        see: '**BigQuery** > «pca14» > «servers» > **Preview** shows the eight rows; the query results show a suggested size per server.',
      },
      {
        title: 'Group the servers into waves',
        body: 'Servers that call each other move together, or traffic crosses the slow link between sites. Start with a group that has no dependents and low risk.',
        concepts: [1],
        console: '1. In the BigQuery editor, run the SQL below.',
        sql: `SELECT
  CASE
    WHEN depends_on IS NULL AND role IN ('fileserver', 'mail') THEN 'Wave 1: no dependencies, low risk'
    WHEN name = 'db-1' OR depends_on = 'db-1' THEN 'Wave 2: the database and its callers'
    ELSE 'Wave 3: the web tier, after the app'
  END AS wave,
  STRING_AGG(name ORDER BY name) AS servers
FROM pca14.servers
GROUP BY wave
ORDER BY wave;`,
        check:
          'Wave 1 holds the independent file and mail servers. Wave 2 holds «db-1» with «app-1», «batch-1» and «report-1». Wave 3 holds the web servers, which depend on «app-1». A real plan would also move «web-1» and «web-2» with «app-1» if latency over the link is too high.',
        see: 'The query results in **BigQuery** > **Studio** show three waves with their servers.',
      },
      {
        title: 'Move files with Storage Transfer Service',
        body: 'Storage Transfer Service copies files from other clouds, URLs, file servers (with an agent) or other buckets, on a schedule if needed. Here a source bucket stands in for the old file server.',
        concepts: [2],
        console:
          '1. **Cloud Storage** > **Buckets** > **Create** two buckets in «us-central1»: «pca14-src-» and «pca14-dst-» plus your project ID. Upload «servers.csv» to the source.\n2. Open **Storage Transfer Service** > **Create transfer job**. Source **Google Cloud Storage** «pca14-src-…», destination «pca14-dst-…», **Run once**, **Starting now**. Create.',
        shell: `gcloud storage buckets create gs://$SRC gs://$DST --location=us-central1 --uniform-bucket-level-access
gcloud storage cp servers.csv gs://$SRC/inventory/
gcloud transfer authorize --add-missing
gcloud transfer jobs create gs://$SRC gs://$DST --name=pca14-copy
sleep 60
gcloud transfer operations list --job-names=pca14-copy --format="value(metadata.status)"
gcloud storage ls -r gs://$DST`,
        check:
          'The operation status reads SUCCESS, and the destination bucket holds «inventory/servers.csv».',
        see: '**Storage Transfer Service** > **Transfer jobs** > «pca14-copy» shows one run with status **Succeeded** and the number of files copied.',
      },
      {
        title: 'Check the network and the money',
        body: 'The data centre holds 400 TB. The link is 1 Gbps and you can use 80% of it. Work out the transfer time, then decide.',
        concepts: [3],
        console:
          '1. No console step: use the Cloud Shell tab, or a calculator: 400 × 10¹² × 8 bits ÷ (0.8 × 10⁹ bits per second) ÷ 86,400.',
        shell: 'python3 -c "print(round(400e12 * 8 / (0.8e9) / 86400, 1), \'days\')"',
        check:
          'About 46 days. That is too long for a cutover window, so order Transfer Appliance for the bulk copy and use Storage Transfer Service for the changes after. Plan for both sites running during the move, and buy committed use discounts only after right-sizing.',
        see: 'Cloud Shell prints the number of days.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the transfer job and the buckets',
        body: 'Delete the job first, then both buckets with their objects.',
        concepts: [],
        console:
          '1. **Storage Transfer Service** > **Transfer jobs**: select «pca14-copy» and click **Delete**.\n2. **Cloud Storage** > **Buckets**: delete «pca14-src-…» and «pca14-dst-…».',
        shell: `gcloud transfer jobs delete pca14-copy
gcloud storage rm --recursive gs://$SRC gs://$DST`,
        see: '**Storage Transfer Service** and **Cloud Storage** list nothing named «pca14».',
      },
      {
        title: 'Delete the dataset',
        body: 'Delete the dataset and its table.',
        concepts: [],
        console: '1. **BigQuery** > **Studio**: on «pca14», open the menu and click **Delete**.',
        shell: 'bq rm -r -f -d pca14',
        see: 'The BigQuery Explorer lists no «pca14».',
      },
    ],
    verify: `bq ls | grep pca14 || echo "No pca14 dataset left"
gcloud storage ls | grep pca14 || echo "No pca14 bucket left"`,
    verifyConsole:
      '1. **BigQuery** > **Studio**: no «pca14» dataset.\n2. **Cloud Storage** > **Buckets**: no «pca14» bucket.\n3. **Storage Transfer Service**: no «pca14-copy» job.',
  },
  {
    station: 'future-improvements',
    title: 'Decouple with events so the next change is cheap',
    scenario:
      'An order system calls the warehouse directly, so every new consumer means changing the order code. You put Pub/Sub in the middle, add a new consumer with no change to the producer, and deploy the API as a container on Cloud Run.',
    minutes: 30,
    apis: ['pubsub.googleapis.com', 'run.googleapis.com'],
    creates: [
      'Pub/Sub topic «pca15-orders» with subscriptions «pca15-warehouse» and «pca15-analytics»',
      'Cloud Run service «pca15-api»',
    ],
    cost: 'Free in practice: the Pub/Sub and Cloud Run free tiers cover a few messages and requests.',
    freeTier: ['Pub/Sub includes 10 GiB of messages a month at no charge.'],
    files: [],
    steps: [
      {
        title: 'Pick the modernisation path',
        body: 'The order system is a VM with one big app. The deadline is in two months; the business wants to add new consumers of orders every quarter. Which path first, and which next?',
        concepts: [1],
        check:
          'Rehost or replatform first to meet the deadline (Compute Engine, or containers on Cloud Run or GKE). Then refactor the order flow to events, because new consumers are a known future need. Rebuild only the parts that gain the most.',
      },
      {
        title: 'Run the API as a container',
        body: 'Replatforming the API onto Cloud Run removes the servers to patch. The sample image stands in for the order API.',
        concepts: [1],
        console:
          '1. **Cloud Run** > **Deploy container** > **Service**. Image «us-docker.pkg.dev/cloudrun/container/hello», name «pca15-api», region «us-central1», **Require authentication**. Create.',
        shell: `gcloud run deploy pca15-api --image=us-docker.pkg.dev/cloudrun/container/hello \\
  --region=us-central1 --no-allow-unauthenticated`,
        check: 'The service is ready; it is private, so only callers with IAM rights can reach it.',
        see: '**Cloud Run** > «pca15-api» > **Security** shows **Require authentication**.',
      },
      {
        title: 'Put a topic between producer and consumers',
        body: 'The producer publishes once to a topic. Each consumer has its own subscription and gets its own copy, so producers and consumers can change on their own.',
        concepts: [2],
        console:
          '1. **Pub/Sub** > **Topics** > **Create topic**: ID «pca15-orders», untick **Add a default subscription**. Create.\n2. In the topic, **Create subscription**: ID «pca15-warehouse», **Pull**. Create.\n3. On the topic page, **Messages** > **Publish message**: body «order 1001 shipped». Publish.\n4. Open «pca15-warehouse» > **Messages** > **Pull**.',
        shell: `gcloud pubsub topics create pca15-orders
gcloud pubsub subscriptions create pca15-warehouse --topic=pca15-orders
gcloud pubsub topics publish pca15-orders --message="order 1001 shipped"
gcloud pubsub subscriptions pull pca15-warehouse --auto-ack --limit=5`,
        check: 'The warehouse subscription receives «order 1001 shipped».',
        see: '**Pub/Sub** > **Subscriptions** > «pca15-warehouse» > **Messages** shows the pulled message.',
      },
      {
        title: 'Add a new consumer without touching the producer',
        body: 'A new analytics team needs every order. With events, that is one new subscription and no code change upstream.',
        concepts: [2],
        console:
          '1. In «pca15-orders», **Create subscription**: ID «pca15-analytics», **Pull**. Create.\n2. Publish «order 1002 shipped» from the topic page.\n3. Pull from both subscriptions.',
        shell: `gcloud pubsub subscriptions create pca15-analytics --topic=pca15-orders
gcloud pubsub topics publish pca15-orders --message="order 1002 shipped"
gcloud pubsub subscriptions pull pca15-warehouse --auto-ack --limit=5
gcloud pubsub subscriptions pull pca15-analytics --auto-ack --limit=5`,
        check:
          'Both subscriptions receive «order 1002 shipped». The analytics subscription does not get order 1001: a subscription receives only messages published after it exists, unless you replay with a snapshot or seek.',
        see: '**Pub/Sub** > **Subscriptions** lists both subscriptions on «pca15-orders».',
      },
    ],
    cleanup: [
      {
        title: 'Delete the subscriptions and the topic',
        body: 'Subscriptions first, then the topic.',
        concepts: [],
        console:
          '1. **Pub/Sub** > **Subscriptions**: delete «pca15-warehouse» and «pca15-analytics».\n2. **Topics**: delete «pca15-orders».',
        shell: `gcloud pubsub subscriptions delete pca15-warehouse pca15-analytics
gcloud pubsub topics delete pca15-orders`,
        see: '**Pub/Sub** lists no «pca15» topic or subscription.',
      },
      {
        title: 'Delete the service',
        body: 'Delete the Cloud Run service.',
        concepts: [],
        console: '1. **Cloud Run**: delete «pca15-api».',
        shell: 'gcloud run services delete pca15-api --region=us-central1 --quiet',
        see: '**Cloud Run** lists no «pca15-api».',
      },
    ],
    verify: `gcloud pubsub topics list --format="value(name)" | grep pca15 || echo "No pca15 topic left"
gcloud run services list --region=us-central1 --format="value(name)" | grep pca15 || echo "No pca15 service left"`,
    verifyConsole:
      '1. **Pub/Sub** > **Topics** and **Subscriptions**: nothing named «pca15».\n2. **Cloud Run**: no «pca15-api».',
  },
];
