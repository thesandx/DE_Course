/**
 * Hands-on labs for line 2, "Managing and provisioning a solution
 * infrastructure". One lab per station. The shape and the rules are in
 * lib/course/gcp/README.md > Hands-on labs.
 */

import type { GcpLab } from '@/types/gcp';

export const LABS: readonly GcpLab[] = [
  {
    station: 'network-topologies',
    title: 'Connect two networks with HA VPN and guard the edge',
    scenario:
      'A company keeps its data centre for two more years. A second VPC plays the data centre. You join the two with HA VPN and BGP, the pattern behind every hybrid link, then add an IAP-only SSH rule and a Cloud Armor policy.',
    minutes: 45,
    apis: ['compute.googleapis.com'],
    vars: { SECRET: '$(openssl rand -base64 24)' },
    creates: [
      'VPC networks «pca21-cloud» and «pca21-onprem» with one subnet each',
      'HA VPN gateways «pca21-cloud-gw» and «pca21-onprem-gw», four tunnels «pca21-…»',
      'Cloud Routers «pca21-cloud-router» and «pca21-onprem-router»',
      'Firewall rule «pca21-allow-iap-ssh» and Cloud Armor policy «pca21-armor»',
    ],
    cost: 'About $0.25 for 45 minutes: four HA VPN tunnels bill by the hour. Delete them as soon as you finish.',
    freeTier: [
      'HA VPN tunnels bill per hour whether or not traffic flows, so the cleanup matters.',
      'A Cloud Armor policy bills a small monthly fee per policy and rule, prorated by the hour.',
    ],
    files: [],
    steps: [
      {
        title: 'Plan two networks that do not overlap',
        body: 'Routes cannot work when both sides use the same ranges. The cloud side gets «10.21.1.0/24», the pretend data centre «192.168.21.0/24». Custom-mode VPCs let you choose.',
        concepts: [2],
        console:
          '1. **VPC network** > **Create VPC network**: name «pca21-cloud», **Custom** subnets, subnet «pca21-cloud-subnet» in «us-central1» with range «10.21.1.0/24». Create.\n2. Repeat for «pca21-onprem» with subnet «pca21-onprem-subnet», range «192.168.21.0/24».',
        shell: `gcloud compute networks create pca21-cloud --subnet-mode=custom
gcloud compute networks subnets create pca21-cloud-subnet --network=pca21-cloud \\
  --region=us-central1 --range=10.21.1.0/24
gcloud compute networks create pca21-onprem --subnet-mode=custom
gcloud compute networks subnets create pca21-onprem-subnet --network=pca21-onprem \\
  --region=us-central1 --range=192.168.21.0/24`,
        check: 'Two networks exist, each with one subnet, and the ranges do not overlap.',
        see: '**VPC network** > **VPC networks** lists «pca21-cloud» and «pca21-onprem» with their subnets.',
      },
      {
        title: 'Create the gateways and routers',
        body: 'An HA VPN gateway has two interfaces, each with its own IP address, for 99.99% availability. A Cloud Router on each side exchanges routes with BGP, so new subnets are learned without manual routes.',
        concepts: [1],
        console:
          '1. **Network Connectivity** > **VPN** > **Create VPN connection** > **High-availability (HA) VPN**. Gateway «pca21-cloud-gw», network «pca21-cloud», region «us-central1». Create.\n2. Repeat for «pca21-onprem-gw» on «pca21-onprem».\n3. **Network Connectivity** > **Cloud Routers** > **Create router**: «pca21-cloud-router», network «pca21-cloud», region «us-central1», ASN «65001». Then «pca21-onprem-router» on «pca21-onprem» with ASN «65002».',
        shell: `gcloud compute vpn-gateways create pca21-cloud-gw --network=pca21-cloud --region=us-central1
gcloud compute vpn-gateways create pca21-onprem-gw --network=pca21-onprem --region=us-central1
gcloud compute routers create pca21-cloud-router --network=pca21-cloud --region=us-central1 --asn=65001
gcloud compute routers create pca21-onprem-router --network=pca21-onprem --region=us-central1 --asn=65002`,
        check: 'Each gateway shows two interfaces with two external IP addresses.',
        see: '**Network Connectivity** > **VPN** > **Cloud VPN gateways** lists both gateways and their two interface addresses.',
      },
      {
        title: 'Build four tunnels and the BGP sessions',
        body: 'Two tunnels on each side, one per interface. Each tunnel gets a link-local address pair and a BGP peer. The console wizard does all of this in one flow.',
        concepts: [1],
        console:
          '1. In **VPN** > **Cloud VPN gateways**, open «pca21-cloud-gw» > **Add VPN tunnel**. Peer **Google Cloud VPN gateway** «pca21-onprem-gw», **Create a pair of VPN tunnels**, router «pca21-cloud-router», a shared secret of your choice. Create.\n2. Configure BGP for both tunnels: peer ASN «65002», addresses «169.254.0.1»/«169.254.0.2» and «169.254.1.1»/«169.254.1.2».\n3. Repeat from «pca21-onprem-gw» towards «pca21-cloud-gw», with the same secret, ASN «65001» and the mirror addresses.',
        shell: `for i in 0 1; do
  gcloud compute vpn-tunnels create pca21-cloud-tunnel$i --region=us-central1 \\
    --vpn-gateway=pca21-cloud-gw --interface=$i --peer-gcp-gateway=pca21-onprem-gw \\
    --router=pca21-cloud-router --ike-version=2 --shared-secret="$SECRET"
  gcloud compute vpn-tunnels create pca21-onprem-tunnel$i --region=us-central1 \\
    --vpn-gateway=pca21-onprem-gw --interface=$i --peer-gcp-gateway=pca21-cloud-gw \\
    --router=pca21-onprem-router --ike-version=2 --shared-secret="$SECRET"
  gcloud compute routers add-interface pca21-cloud-router --region=us-central1 \\
    --interface-name=if-$i --vpn-tunnel=pca21-cloud-tunnel$i --ip-address=169.254.$i.1 --mask-length=30
  gcloud compute routers add-bgp-peer pca21-cloud-router --region=us-central1 \\
    --peer-name=peer-$i --interface=if-$i --peer-ip-address=169.254.$i.2 --peer-asn=65002
  gcloud compute routers add-interface pca21-onprem-router --region=us-central1 \\
    --interface-name=if-$i --vpn-tunnel=pca21-onprem-tunnel$i --ip-address=169.254.$i.2 --mask-length=30
  gcloud compute routers add-bgp-peer pca21-onprem-router --region=us-central1 \\
    --peer-name=peer-$i --interface=if-$i --peer-ip-address=169.254.$i.1 --peer-asn=65001
done
sleep 60
gcloud compute routers get-status pca21-cloud-router --region=us-central1 \\
  --format="table(result.bgpPeerStatus[].name,result.bgpPeerStatus[].status)"
gcloud compute routers get-status pca21-cloud-router --region=us-central1 \\
  --format="value(result.bestRoutes[].destRange)"`,
        check:
          'Both BGP peers show «UP», and the cloud router has learned «192.168.21.0/24» from the other side. If a tunnel shows «Waiting for full config», wait a minute and run the last two commands again.',
        see: '**Network Connectivity** > **VPN** > **Cloud VPN tunnels** shows four tunnels with **Established** and BGP **BGP established**.',
      },
      {
        title: 'Choose the link and the load balancer',
        body: 'Answer before you read the check. (a) 20 Gbps steady to a data centre with a colocation presence. (b) The same need, with no colocation presence. (c) Global HTTPS users for the app in «pca21-cloud».',
        concepts: [1, 2],
        check:
          '(a) Dedicated Interconnect, two connections in different edge availability domains for 99.9% (four across two metros for 99.99%). (b) Partner Interconnect. (c) A global external Application Load Balancer with Cloud CDN and Cloud Armor. HA VPN stays as a backup path.',
      },
      {
        title: 'Allow SSH only through IAP, and add edge rules',
        body: 'No VM in «pca21-cloud» needs an external IP: Identity-Aware Proxy carries SSH from «35.235.240.0/20». Cloud Armor rules run at Google’s edge, in front of a load balancer.',
        concepts: [3],
        console:
          '1. **VPC network** > **Firewall** > **Create firewall rule**: «pca21-allow-iap-ssh», network «pca21-cloud», ingress, source «35.235.240.0/20», TCP 22. Create.\n2. **Network Security** > **Cloud Armor policies** > **Create policy**: name «pca21-armor», type backend security policy, default rule **Allow**. Add a rule: mode **Advanced**, expression from the Cloud Shell tab, action **Deny (403)**, priority 1000. Create.',
        shell: `gcloud compute firewall-rules create pca21-allow-iap-ssh --network=pca21-cloud \\
  --direction=INGRESS --allow=tcp:22 --source-ranges=35.235.240.0/20
gcloud compute security-policies create pca21-armor --description="Edge rules for the web tier"
gcloud compute security-policies rules create 1000 --security-policy=pca21-armor \\
  --expression="evaluatePreconfiguredWaf('sqli-v33-stable')" --action=deny-403
gcloud compute security-policies describe pca21-armor --format="table(rules[].priority,rules[].action)"`,
        check:
          'The firewall rule admits SSH only from the IAP range. The policy has your SQL injection rule at priority 1000 and the default rule at 2147483647. You would attach it to the backend service of the load balancer.',
        see: '**Network Security** > **Cloud Armor policies** > «pca21-armor» lists both rules; **VPC network** > **Firewall** lists «pca21-allow-iap-ssh».',
      },
    ],
    cleanup: [
      {
        title: 'Delete the tunnels, routers and gateways',
        body: 'Tunnels bill by the hour, so they go first. Routers and gateways can go once no tunnel uses them.',
        concepts: [],
        console:
          '1. **VPN** > **Cloud VPN tunnels**: delete all four «pca21» tunnels.\n2. **Cloud VPN gateways**: delete «pca21-cloud-gw» and «pca21-onprem-gw».\n3. **Cloud Routers**: delete «pca21-cloud-router» and «pca21-onprem-router».',
        shell: `gcloud compute vpn-tunnels delete pca21-cloud-tunnel0 pca21-cloud-tunnel1 \\
  pca21-onprem-tunnel0 pca21-onprem-tunnel1 --region=us-central1 --quiet
gcloud compute vpn-gateways delete pca21-cloud-gw pca21-onprem-gw --region=us-central1 --quiet
gcloud compute routers delete pca21-cloud-router pca21-onprem-router --region=us-central1 --quiet`,
        see: '**Network Connectivity** > **VPN** lists no «pca21» tunnel or gateway.',
      },
      {
        title: 'Delete the rules, the policy and the networks',
        body: 'Firewall rules and subnets must go before their networks.',
        concepts: [],
        console:
          '1. **Cloud Armor policies**: delete «pca21-armor».\n2. **Firewall**: delete «pca21-allow-iap-ssh».\n3. **VPC networks**: delete «pca21-cloud» and «pca21-onprem».',
        shell: `gcloud compute security-policies delete pca21-armor --quiet
gcloud compute firewall-rules delete pca21-allow-iap-ssh --quiet
gcloud compute networks subnets delete pca21-cloud-subnet pca21-onprem-subnet --region=us-central1 --quiet
gcloud compute networks delete pca21-cloud pca21-onprem --quiet`,
        see: '**VPC network** lists no «pca21» network.',
      },
    ],
    verify: `gcloud compute vpn-tunnels list --format="value(name)" | grep pca21 || echo "No pca21 tunnel left"
gcloud compute networks list --format="value(name)" | grep pca21 || echo "No pca21 network left"
gcloud compute security-policies list --format="value(name)" | grep pca21 || echo "No pca21 policy left"`,
    verifyConsole:
      '1. **Network Connectivity** > **VPN** and **Cloud Routers**: nothing named «pca21».\n2. **VPC network**: no «pca21» network or firewall rule.\n3. **Network Security** > **Cloud Armor policies**: no «pca21-armor».',
  },
  {
    station: 'storage-systems',
    title: 'Set storage classes, fail over a database, and protect objects',
    scenario:
      'A hospital keeps scans for ten years and needs its records database to survive a zone failure. You add lifecycle rules, force a Cloud SQL failover and watch it switch zones, then use versioning and a retention policy to stop an accidental delete.',
    minutes: 45,
    apis: ['storage.googleapis.com', 'sqladmin.googleapis.com'],
    vars: { BUCKET: 'pca22-$PROJECT_ID' },
    creates: [
      'Cloud Storage bucket «pca22-<project id>» with lifecycle, versioning and retention',
      'Cloud SQL for PostgreSQL instance «pca22-sql» with high availability',
    ],
    cost: 'About $0.10: a small HA Cloud SQL instance for under an hour. Delete it as soon as you finish.',
    freeTier: [
      'Cloud SQL bills while the instance exists, even when idle. Delete it at the end.',
      'Buckets have a 7-day soft delete by default; deleted test objects cost a fraction of a cent.',
    ],
    files: [
      {
        name: 'lifecycle.json',
        about: 'Move objects to Nearline after 30 days and delete them after 10 years',
        content: `{
  "rule": [
    {
      "action": { "type": "SetStorageClass", "storageClass": "NEARLINE" },
      "condition": { "age": 30, "matchesStorageClass": ["STANDARD"] }
    },
    {
      "action": { "type": "Delete" },
      "condition": { "age": 3650 }
    }
  ]
}`,
      },
    ],
    steps: [
      {
        title: 'Start the database first',
        body: 'Creating a Cloud SQL instance takes several minutes, so start it now. Regional availability keeps a standby in another zone with synchronous copies of the data.',
        concepts: [2],
        console:
          '1. **SQL** > **Create instance** > **PostgreSQL**. Edition **Enterprise**, preset **Sandbox**.\n2. Instance ID «pca22-sql», set a password, region «us-central1», **Multiple zones (Highly available)**.\n3. Machine: **Dedicated core**, 1 vCPU, 3.75 GB. Storage 10 GB SSD. Create.',
        shell: `gcloud sql instances create pca22-sql --database-version=POSTGRES_16 \\
  --edition=enterprise --tier=db-custom-1-3840 --region=us-central1 \\
  --availability-type=REGIONAL --storage-size=10 --async`,
        check: 'The command returns at once; the instance shows «Creating» for 5 to 10 minutes.',
        see: '**SQL** > **Instances** lists «pca22-sql» with a spinner, then a green tick.',
      },
      {
        title: 'Create a bucket with lifecycle rules',
        body: 'Scans are read often for a month, then rarely. A lifecycle rule moves them to Nearline after 30 days and deletes them after ten years, with no code.',
        concepts: [1],
        console:
          '1. **Cloud Storage** > **Buckets** > **Create**: «pca22-» plus your project ID, region «us-central1», class **Standard**, **Uniform** access. Create.\n2. Open the bucket > **Lifecycle** > **Add a rule**: **Set storage class to Nearline** when age is 30 days and class is Standard. Add a second rule: **Delete object** at age 3650 days.',
        shell: `gcloud storage buckets create gs://$BUCKET --location=us-central1 --uniform-bucket-level-access
gcloud storage buckets update gs://$BUCKET --lifecycle-file=lifecycle.json
gcloud storage buckets describe gs://$BUCKET --format="json(lifecycle_config)"`,
        check: 'The bucket shows two lifecycle rules: Nearline at 30 days, delete at 3,650 days.',
        see: '**Cloud Storage** > «pca22-…» > **Lifecycle** lists both rules.',
      },
      {
        title: 'Undo an overwrite with versioning',
        body: 'With versioning on, an overwrite keeps the old copy as a noncurrent version. You can bring it back by copying it over the live one.',
        concepts: [3],
        console:
          '1. In the bucket, **Protection** > **Object versioning** > **On**.\n2. Upload a file named «note.txt», then upload a changed file with the same name.\n3. Turn on **Show deleted data** above the object list, and open «note.txt» > **Version history**. Restore the older version.',
        shell: `gcloud storage buckets update gs://$BUCKET --versioning
echo "version one" > note.txt && gcloud storage cp note.txt gs://$BUCKET/
echo "version two, by mistake" > note.txt && gcloud storage cp note.txt gs://$BUCKET/
gcloud storage ls --all-versions gs://$BUCKET/note.txt
OLD=$(gcloud storage ls --all-versions gs://$BUCKET/note.txt | head -1)
gcloud storage cp $OLD gs://$BUCKET/note.txt
gcloud storage cat gs://$BUCKET/note.txt`,
        check:
          'Two versions are listed, each with «#» and a generation number. After the copy, the live file reads «version one» again.',
        see: '**Cloud Storage** > «pca22-…» > «note.txt» > **Version history** shows all versions.',
      },
      {
        title: 'Block deletes with a retention policy',
        body: 'A retention policy refuses deletes until each object is old enough. Do not lock it here: a locked policy can never be shortened or removed.',
        concepts: [3],
        console:
          '1. In the bucket, **Protection** > **Retention policy** > **Set retention policy**: 2 minutes. Save. Do not click **Lock**.\n2. Upload a new file and try to delete it at once.',
        shell: `gcloud storage buckets update gs://$BUCKET --retention-period=120s
echo "audit record" > audit.txt && gcloud storage cp audit.txt gs://$BUCKET/
gcloud storage rm gs://$BUCKET/audit.txt`,
        check:
          'The delete fails with a message that the object is under the bucket’s retention policy. After two minutes the same delete would work.',
        see: '**Cloud Storage** > «pca22-…» > **Protection** shows the retention period and **Not locked**.',
      },
      {
        title: 'Fail the database over to the other zone',
        body: 'A failover moves the primary to the standby’s zone. The IP address stays the same, so apps reconnect without config changes.',
        concepts: [2],
        console:
          '1. **SQL** > «pca22-sql» > **Overview**: note the **Primary zone** under **Configuration**.\n2. Click **Failover** and confirm. Wait one to two minutes and read the zone again.',
        shell: `gcloud sql instances describe pca22-sql --format="value(gceZone,secondaryGceZone,state)"
gcloud sql instances failover pca22-sql --quiet
gcloud sql instances describe pca22-sql --format="value(gceZone,secondaryGceZone,state)"`,
        check:
          'The primary zone and the secondary zone swap. The standby only ever served as a failover target: for read traffic you would add a read replica, and for a region failure a cross-region replica.',
        see: '**SQL** > «pca22-sql» > **Overview** > **Configuration** shows the new primary zone; the **Operations** list shows the failover.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the database',
        body: 'The instance bills every hour it exists. Deletion protection is off unless you turned it on.',
        concepts: [],
        console: '1. **SQL** > «pca22-sql» > **Delete**, type the instance ID, and confirm.',
        shell: 'gcloud sql instances delete pca22-sql --quiet',
        see: '**SQL** > **Instances** lists no «pca22-sql».',
      },
      {
        title: 'Clear the retention policy and delete the bucket',
        body: 'An unlocked retention policy can be removed; then the bucket and all its versions can go.',
        concepts: [],
        console:
          '1. «pca22-…» > **Protection** > **Retention policy** > **Delete**.\n2. **Buckets**: tick «pca22-…» and click **Delete**.',
        shell: `gcloud storage buckets update gs://$BUCKET --clear-retention-period
gcloud storage rm --recursive gs://$BUCKET`,
        see: '**Cloud Storage** > **Buckets** lists no «pca22» bucket.',
      },
    ],
    verify: `gcloud sql instances list --format="value(name)" | grep pca22 || echo "No pca22 instance left"
gcloud storage ls | grep pca22 || echo "No pca22 bucket left"`,
    verifyConsole:
      '1. **SQL** > **Instances**: no «pca22-sql».\n2. **Cloud Storage** > **Buckets**: no «pca22» bucket.',
  },
  {
    station: 'compute-systems',
    title: 'Spot VMs with rolling updates, Autopilot, and Terraform',
    scenario:
      'A media firm runs batch encoders on VMs, web apps on GKE and new APIs on Cloud Run. You build each the right way: a Spot fleet updated without downtime, an Autopilot cluster with a pod autoscaler, and a Cloud Run service created by Terraform.',
    minutes: 45,
    apis: ['compute.googleapis.com', 'container.googleapis.com', 'run.googleapis.com'],
    creates: [
      'Instance templates «pca23-v1» and «pca23-v2», managed instance group «pca23-mig»',
      'GKE Autopilot cluster «pca23-auto»',
      'Cloud Run service «pca23-tf-api», created by Terraform',
    ],
    cost: 'About $0.20: two Spot e2-micro VMs, a short-lived Autopilot cluster and its pods. The free tier covers the management fee of one Autopilot cluster.',
    freeTier: [
      'GKE gives a monthly credit that covers the management fee of one Autopilot or zonal cluster.',
      'Spot VMs cost much less than standard VMs, and can be stopped at any time.',
    ],
    files: [
      {
        name: 'main.tf',
        about: 'A Cloud Run service described in Terraform',
        content: `terraform {
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = ">= 6.0"
    }
  }
}

variable "project_id" {
  type = string
}

provider "google" {
  project = var.project_id
  region  = "us-central1"
}

resource "google_cloud_run_v2_service" "api" {
  name                = "pca23-tf-api"
  location            = "us-central1"
  deletion_protection = false

  template {
    containers {
      image = "us-docker.pkg.dev/cloudrun/container/hello"
    }
  }
}

output "url" {
  value = google_cloud_run_v2_service.api.uri
}`,
      },
    ],
    steps: [
      {
        title: 'Start the Autopilot cluster',
        body: 'A cluster takes several minutes to create, so start it first. Autopilot manages the nodes; you pay for the pods you request.',
        concepts: [2],
        console:
          '1. **Kubernetes Engine** > **Clusters** > **Create** > **Autopilot** (the default). Name «pca23-auto», region «us-central1». Keep the defaults and click **Create**.',
        shell: 'gcloud container clusters create-auto pca23-auto --region=us-central1 --async',
        check: 'The cluster shows a spinner for 5 to 10 minutes.',
        see: '**Kubernetes Engine** > **Clusters** lists «pca23-auto» with mode **Autopilot**.',
      },
      {
        title: 'Run a Spot fleet and roll out a new version',
        body: 'Spot VMs fit batch work that can restart. A new version means a new template; a rolling update replaces VMs one at a time, so the fleet keeps working.',
        concepts: [1],
        console:
          '1. **Compute Engine** > **Instance templates** > **Create**: «pca23-v1», «e2-micro», Debian 12. Under **Advanced options** > **Management** > **VM provisioning model**, pick **Spot**, on termination **Delete**. Create. Then copy it to «pca23-v2» with machine type «e2-small».\n2. **Instance groups** > **Create**: «pca23-mig», template «pca23-v1», single zone «us-central1-a», 2 instances, autoscaling off. Create.\n3. Open «pca23-mig» > **Update VMs**: new template «pca23-v2», **Automatic**, max unavailable 1. Update.',
        shell: `for v in 1 2; do
  TYPE=e2-micro; if [ $v = 2 ]; then TYPE=e2-small; fi
  gcloud compute instance-templates create pca23-v$v --machine-type=$TYPE \\
    --provisioning-model=SPOT --instance-termination-action=DELETE \\
    --image-family=debian-12 --image-project=debian-cloud
done
gcloud compute instance-groups managed create pca23-mig --zone=us-central1-a \\
  --template=pca23-v1 --size=2
gcloud compute instance-groups managed rolling-action start-update pca23-mig \\
  --zone=us-central1-a --version=template=pca23-v2 --max-unavailable=1
sleep 90
gcloud compute instance-groups managed list-instances pca23-mig --zone=us-central1-a`,
        check:
          'The VMs are replaced one at a time and end on template «pca23-v2». To patch fleets without new images, VM Manager applies OS updates by policy.',
        see: '**Instance groups** > «pca23-mig» > **Overview** shows each VM with its template; the **Details** tab shows the update progress.',
      },
      {
        title: 'Deploy to Autopilot and add a pod autoscaler',
        body: 'Once the cluster is ready, deploy the sample app and let the Horizontal Pod Autoscaler add pods when CPU rises. Autopilot adds the nodes for those pods by itself.',
        concepts: [2],
        console:
          '1. When «pca23-auto» is ready, open **Workloads** > **Deploy**. Image «us-docker.pkg.dev/cloudrun/container/hello», name «hello», cluster «pca23-auto». Deploy.\n2. Open the deployment > **Actions** > **Autoscale** > **Horizontal pod autoscaling**: min 1, max 3, CPU 60%. Save.',
        shell: `gcloud container clusters get-credentials pca23-auto --region=us-central1
kubectl create deployment hello --image=us-docker.pkg.dev/cloudrun/container/hello
kubectl set resources deployment hello --requests=cpu=250m,memory=512Mi
kubectl autoscale deployment hello --cpu-percent=60 --min=1 --max=3
kubectl rollout status deployment hello --timeout=300s
kubectl get pods,hpa`,
        check:
          'One «hello» pod runs, and the autoscaler shows min 1, max 3, target 60%. The first pod can take a few minutes while Autopilot adds capacity.',
        see: '**Kubernetes Engine** > **Workloads** > «hello» shows the pod and the **Autoscaler** details.',
      },
      {
        title: 'Create a Cloud Run service with Terraform',
        body: 'Infrastructure as code makes every environment the same. Terraform compares the code with what exists and creates only the difference.',
        concepts: [3],
        console:
          '1. Cloud Shell includes Terraform. In the Cloud Shell editor, open «main.tf» to read it.\n2. Run the commands from the Cloud Shell tab.\n3. Open **Cloud Run** to see the service Terraform made.',
        shell: `mkdir -p ~/pca23 && cp main.tf ~/pca23/ && cd ~/pca23
terraform init -input=false
terraform apply -auto-approve -var="project_id=$PROJECT_ID"
terraform plan -var="project_id=$PROJECT_ID"`,
        check:
          'The apply prints the service URL. The second plan says «No changes»: the code and the cloud match. A change made by hand in the console would show up here as drift.',
        see: '**Cloud Run** lists «pca23-tf-api»; its **YAML** tab shows labels and settings that Terraform set.',
      },
    ],
    cleanup: [
      {
        title: 'Destroy the Terraform service',
        body: 'Terraform deletes what it created.',
        concepts: [],
        console: '1. Run the Cloud Shell command, or delete «pca23-tf-api» in **Cloud Run**.',
        shell: `cd ~/pca23 && terraform destroy -auto-approve -var="project_id=$PROJECT_ID"`,
        see: '**Cloud Run** lists no «pca23-tf-api».',
      },
      {
        title: 'Delete the cluster, the group and the templates',
        body: 'The cluster takes a few minutes to delete. The group owns its VMs.',
        concepts: [],
        console:
          '1. **Kubernetes Engine** > **Clusters**: delete «pca23-auto».\n2. **Instance groups**: delete «pca23-mig».\n3. **Instance templates**: delete «pca23-v1» and «pca23-v2».',
        shell: `gcloud container clusters delete pca23-auto --region=us-central1 --quiet
gcloud compute instance-groups managed delete pca23-mig --zone=us-central1-a --quiet
gcloud compute instance-templates delete pca23-v1 pca23-v2 --quiet`,
        see: '**Kubernetes Engine** and **Compute Engine** list nothing named «pca23».',
      },
    ],
    verify: `gcloud container clusters list --format="value(name)" | grep pca23 || echo "No pca23 cluster left"
gcloud compute instances list --format="value(name)" | grep pca23 || echo "No pca23 VM left"
gcloud run services list --region=us-central1 --format="value(name)" | grep pca23 || echo "No pca23 service left"`,
    verifyConsole:
      '1. **Kubernetes Engine** > **Clusters**: no «pca23-auto».\n2. **Compute Engine** > **Instance groups** and **Instance templates**: nothing named «pca23».\n3. **Cloud Run**: no «pca23-tf-api».',
  },
  {
    station: 'ml-workflows',
    title: 'Train, evaluate, register and plan accelerators',
    scenario:
      'A wildlife charity wants to predict a penguin’s species from its measurements. You train and evaluate a model where the data lives, register it in the Model Registry for serving, and check what accelerators you could use for a bigger model.',
    minutes: 30,
    apis: ['bigquery.googleapis.com', 'aiplatform.googleapis.com', 'compute.googleapis.com'],
    creates: [
      'BigQuery dataset «pca24» with model «penguins»',
      'Model Registry entry «pca24_penguins»',
    ],
    cost: 'Free in practice: the training data is a few hundred rows, inside the BigQuery ML free tier.',
    freeTier: [
      'BigQuery ML includes free model training on the first 10 GB of data each month.',
      'Listing accelerator types and quotas is free.',
    ],
    files: [],
    steps: [
      {
        title: 'Train a model where the data lives',
        body: 'BigQuery ML trains with SQL, so no data moves and no training cluster is needed. The option at the end registers the model in the Agent Platform Model Registry, ready for an endpoint.',
        concepts: [1],
        console:
          '1. **BigQuery** > **Studio**: create dataset «pca24» in «us-central1».\n2. Run the SQL below. Training takes one to two minutes.',
        shell: 'bq mk --dataset --location=us-central1 pca24',
        sql: `CREATE OR REPLACE MODEL pca24.penguins
OPTIONS (
  model_type = 'LOGISTIC_REG',
  input_label_cols = ['species'],
  model_registry = 'VERTEX_AI',
  vertex_ai_model_id = 'pca24_penguins'
) AS
SELECT species, island, culmen_length_mm, culmen_depth_mm,
  flipper_length_mm, body_mass_g, sex
FROM \`bigquery-public-data.ml_datasets.penguins\`
WHERE body_mass_g IS NOT NULL AND sex IS NOT NULL;`,
        check:
          'The model «penguins» appears under «pca24». Its **Training** tab shows the loss falling.',
        see: '**BigQuery** > «pca24» > «penguins» > **Evaluation** and **Training** tabs.',
      },
      {
        title: 'Evaluate before you deploy',
        body: 'A pipeline deploys a new model only if it beats the current one. Here you read the scores, then predict for new rows.',
        concepts: [1],
        console: '1. Run each statement below in the BigQuery editor.',
        sql: `SELECT * FROM ML.EVALUATE(MODEL pca24.penguins);

SELECT predicted_species, island, body_mass_g
FROM ML.PREDICT(MODEL pca24.penguins,
  (SELECT * FROM \`bigquery-public-data.ml_datasets.penguins\` LIMIT 5));`,
        check:
          'Accuracy is high (above 0.9) because the species differ clearly. The predictions show a species per row. In production, Agent Platform Pipelines would run train, evaluate and register on a schedule.',
        see: 'The query results in **BigQuery** > **Studio** show the metrics and the predictions.',
      },
      {
        title: 'Find the model in the Model Registry',
        body: 'The registry holds versions of every model, whatever trained it. From here a model can go to an online endpoint with a traffic split.',
        concepts: [1],
        console:
          '1. Open **Agent Platform** (formerly Vertex AI; search for **Model Registry**), region «us-central1».\n2. Open «pca24_penguins»: it shows version 1 and its source, BigQuery.',
        shell: 'gcloud ai models list --region=us-central1 --filter="displayName=pca24_penguins"',
        check: 'The registry lists «pca24_penguins» with one version.',
        see: '**Model Registry** lists «pca24_penguins»; its **Version details** tab links back to BigQuery.',
      },
      {
        title: 'Check the accelerators you could use',
        body: 'A bigger model needs GPUs or TPUs. First check which ones the zone offers and what quota you have.',
        concepts: [2],
        console:
          '1. **IAM & Admin** > **Quotas & System Limits**: filter for «GPUs» and region «us-central1». New projects often have a quota of 0 for many GPU types.',
        shell: `gcloud compute accelerator-types list --filter="zone:us-central1-a" --format="table(name,description)"
gcloud compute regions describe us-central1 --format=json | grep -B1 -A1 '"metric": ".*GPUS' | head -30`,
        check:
          'The zone lists several NVIDIA GPU types. For a training job that saves checkpoints, choose Spot GPUs; for one that can wait, Flex-start; for a fixed window next month, a calendar-mode reservation.',
        see: '**Quotas & System Limits** shows each GPU quota and its current use.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the dataset and the registry entry',
        body: 'Deleting the dataset deletes the model. Then check the registry and delete the entry if it is still listed.',
        concepts: [],
        console:
          '1. **BigQuery** > «pca24» > **Delete**.\n2. **Model Registry**: if «pca24_penguins» is still there, open its menu and click **Delete model**.',
        shell: `bq rm -r -f -d pca24
MODEL_ID=$(gcloud ai models list --region=us-central1 --filter="displayName=pca24_penguins" --format="value(name)")
if [ -n "$MODEL_ID" ]; then gcloud ai models delete $MODEL_ID --region=us-central1 --quiet; fi`,
        see: '**BigQuery** and **Model Registry** list nothing named «pca24».',
      },
    ],
    verify: `bq ls | grep pca24 || echo "No pca24 dataset left"
gcloud ai models list --region=us-central1 --format="value(displayName)" | grep pca24 || echo "No pca24 model left"`,
    verifyConsole:
      '1. **BigQuery** > **Studio**: no «pca24» dataset.\n2. **Model Registry** in «us-central1»: no «pca24_penguins».',
  },
  {
    station: 'prebuilt-ai',
    title: 'Call ready-made AI APIs and a Gemini model',
    scenario:
      'An insurer wants labels on damage photos, the people and places in claim emails, and a short summary of each claim. You call the Vision and Natural Language APIs, then a Gemini model through the Agent Platform, with no training.',
    minutes: 25,
    apis: [
      'vision.googleapis.com',
      'language.googleapis.com',
      'aiplatform.googleapis.com',
      'storage.googleapis.com',
    ],
    vars: { BUCKET: 'pca25-$PROJECT_ID', MODEL: 'gemini-2.5-flash' },
    creates: ['Cloud Storage bucket «pca25-<project id>» holding one sample photo'],
    cost: 'A few cents: a few API calls, two small model requests, and one prompt grounded with Google Search.',
    freeTier: [
      'The Vision API includes 1,000 free units a month per feature.',
      'The Natural Language API includes 5,000 free units a month per feature.',
    ],
    files: [],
    steps: [
      {
        title: 'Label a photo with the Vision API',
        body: 'Copy a public sample photo into your own bucket, so the data stays in your project, then ask the Vision API for labels.',
        concepts: [1],
        console:
          '1. **Cloud Storage** > **Create bucket**: «pca25-» plus your project ID, region «us-central1». Create.\n2. Run the Cloud Shell commands to copy the photo and call the API. (In the console, cloud.google.com/vision has a **Try it** box for your own photos.)',
        shell: `gcloud storage buckets create gs://$BUCKET --location=us-central1 --uniform-bucket-level-access
gcloud storage cp gs://cloud-samples-data/vision/label/wakeupcat.jpg gs://$BUCKET/
gcloud ml vision detect-labels gs://$BUCKET/wakeupcat.jpg --format="value(responses[0].labelAnnotations[].description)"`,
        check: 'The API returns labels such as «Cat», with no model to train or host.',
        see: '**APIs & Services** > **Cloud Vision API** > **Metrics** shows the request.',
      },
      {
        title: 'Find entities in a claim email',
        body: 'Entity analysis finds people, places and organisations in text. Pick the API by the type of data: text goes to Natural Language, forms to Document AI.',
        concepts: [1],
        console:
          '1. Open cloud.google.com/natural-language and paste the sentence from the Cloud Shell tab into **Try the API**. Open the **Entities** tab.',
        shell: `gcloud ml language analyze-entities \\
  --content="Maria Lopez from Lisbon reported water damage to Cymbal Insurance on Monday." \\
  --format="table(entities[].name,entities[].type)"`,
        check: 'It finds a PERSON, a LOCATION and an ORGANIZATION, each with a type.',
        see: '**APIs & Services** > **Cloud Natural Language API** > **Metrics** shows the request.',
      },
      {
        title: 'Know when a workplace product fits',
        body: 'Claim handlers ask "what does our policy say about storm damage?" across Drive and SharePoint. Do you build something, or buy it?',
        concepts: [2],
        check:
          'Buy: Gemini Enterprise with connectors to Drive and SharePoint answers with each user’s own permissions. NotebookLM Enterprise fits a team that studies one fixed set of policy documents. Build your own agent only for a customer-facing assistant inside your app.',
      },
      {
        title: 'Summarise a claim with a Gemini model',
        body: 'Model Garden lists Google, partner and open models. A Gemini model is a managed API: you pay per token and run no machines. If the Gemini card in Model Garden shows a newer Flash model ID, put it in «MODEL» first.',
        concepts: [3],
        console:
          '1. Open **Agent Platform** > **Model Garden** and open the newest Gemini Flash model card. Click **Open in Studio** (or **Try**) and paste the claim text from the Cloud Shell tab, with "Summarise this claim in one sentence".',
        shell: `curl -s -X POST \\
  -H "Authorization: Bearer $(gcloud auth print-access-token)" \\
  -H "Content-Type: application/json" \\
  "https://aiplatform.googleapis.com/v1/projects/$PROJECT_ID/locations/global/publishers/google/models/$MODEL:generateContent" \\
  -d '{"contents":[{"role":"user","parts":[{"text":"Summarise this claim in one sentence: On Monday a pipe burst in the kitchen, the floor and two cabinets are damaged, and the customer stayed in a hotel for two nights."}]}]}' \\
  | grep '"text"'`,
        check:
          'The model returns a one-sentence summary. Better results come from a clearer prompt first, then grounding in your own data, and tuning only last.',
        see: '**Model Garden** shows the model card; the studio page shows your prompt and the answer.',
      },
      {
        title: 'Ground an answer and see its sources',
        body: 'A model alone answers from its training data and cannot cite. Grounding with Google Search lets it look up recent facts and return the sources it used. In production you would also keep a fixed evaluation set and log each answer with its model version.',
        concepts: [4],
        console:
          '1. In **Agent Platform** > **Studio**, start a new prompt with the same Gemini Flash model.\n2. Turn on **Grounding: Google** (Google Search) in the settings panel.\n3. Ask: "What changed in the latest Professional Cloud Architect exam guide? Answer in two sentences."',
        shell:
          'curl -s -X POST \\\n  -H "Authorization: Bearer $(gcloud auth print-access-token)" \\\n  -H "Content-Type: application/json" \\\n  "https://aiplatform.googleapis.com/v1/projects/$PROJECT_ID/locations/global/publishers/google/models/$MODEL:generateContent" \\\n  -d \'{"contents":[{"role":"user","parts":[{"text":"What changed in the latest Professional Cloud Architect exam guide? Answer in two sentences."}]}],"tools":[{"googleSearch":{}}]}\' \\\n  | grep -E \'"text"|"uri"|"title"\' | head -12',
        check:
          'The answer comes with grounding sources: page titles and links the model used. Without the tool there are no sources to show a reviewer.',
        see: 'The studio answer lists the web sources under the response.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the bucket',
        body: 'The API calls left nothing behind; only the bucket remains.',
        concepts: [],
        console: '1. **Cloud Storage** > **Buckets**: delete «pca25-…».',
        shell: 'gcloud storage rm --recursive gs://$BUCKET',
        see: '**Cloud Storage** > **Buckets** lists no «pca25» bucket.',
      },
    ],
    verify: 'gcloud storage ls | grep pca25 || echo "No pca25 bucket left"',
    verifyConsole: '1. **Cloud Storage** > **Buckets**: no «pca25» bucket.',
  },
];
