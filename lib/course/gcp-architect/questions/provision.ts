/**
 * Bank questions for line 2: Managing and provisioning a solution
 * infrastructure. Original questions, written for this course in the style of
 * the exam. The right option is listed first; every screen shuffles them.
 */

import type { BankQuestion } from '@/types/gcp';

export const QUESTIONS: readonly BankQuestion[] = [
  // 2.1 Network topologies
  {
    station: 'network-topologies',
    prompt:
      'A company needs 20 Gbps of steady, private bandwidth to Google Cloud. Its data centre is far from any Google colocation facility, but a supported service provider can reach it. What should you use?',
    options: ['Partner Interconnect', 'Dedicated Interconnect', 'HA VPN only', 'Direct Peering'],
    answers: [0],
    why: 'Partner Interconnect reaches Google through a provider when you cannot meet Google in a colocation facility. Dedicated Interconnect needs your own circuit at the facility, and VPN is limited by the internet.',
  },
  {
    station: 'network-topologies',
    prompt:
      'A small office needs an encrypted link to a VPC this week, with a 99.99% SLA. Bandwidth needs are low. What do you build?',
    options: [
      'HA VPN with two tunnels and Cloud Router (BGP)',
      'Dedicated Interconnect',
      'Classic VPN with one tunnel',
      'A public IP on every VM',
    ],
    answers: [0],
    why: 'HA VPN is quick, encrypted and has a 99.99% SLA when set up with two tunnels. Interconnect takes weeks, and Classic VPN has a lower SLA.',
  },
  {
    station: 'network-topologies',
    prompt:
      'An API team runs v1 and v2 of its service on separate backends. Both must be reached at api.example-shop.com, with /v1 and /v2 paths. What is the simplest setup?',
    options: [
      'One external Application Load Balancer with a URL map that routes each path to its backend service',
      'Two load balancers with two IP addresses and DNS round robin',
      'A passthrough Network Load Balancer with port-based routing',
      'Ask clients to call the VM IPs directly',
    ],
    answers: [0],
    why: 'An Application Load Balancer routes by host and path to different backends, so both versions share one name. A Network LB cannot read paths.',
  },
  {
    station: 'network-topologies',
    prompt:
      'VMs in a managed instance group keep being recreated every few minutes, although the app works when you test it on the VM. What is the most likely cause?',
    options: [
      'The firewall does not allow the health check ranges (35.191.0.0/16 and 130.211.0.0/22), so autohealing marks the VMs unhealthy',
      'The VMs have too much memory',
      'Cloud NAT is not configured',
      'The instance template uses a public image',
    ],
    answers: [0],
    why: 'Google’s health checkers come from fixed ranges. If the firewall blocks them, every check fails and autohealing replaces healthy VMs.',
  },
  {
    station: 'network-topologies',
    prompt:
      'A public web app is under a layer 7 attack that floods one URL from many IPs. What should you add?',
    options: [
      'A Cloud Armor security policy with rate limiting on the external Application Load Balancer',
      'A VPC firewall rule that blocks port 443',
      'Cloud NAT',
      'A larger instance group',
    ],
    answers: [0],
    why: 'Cloud Armor works at the edge on the load balancer and can rate-limit and block by rules. A VPC firewall cannot see URLs, and more VMs only absorb the cost.',
  },
  {
    station: 'network-topologies',
    prompt:
      'Private VMs with no external IP must download OS updates from the internet, and nothing outside may connect to them. What should you set up?',
    options: [
      'Cloud NAT on the subnet’s region',
      'An external IP on each VM',
      'A passthrough Network Load Balancer',
      'VPC Network Peering',
    ],
    answers: [0],
    why: 'Cloud NAT gives outbound internet access to private VMs and accepts no unsolicited inbound connections.',
  },
  {
    station: 'network-topologies',
    prompt:
      'A security team wants the same deny rules on every VPC in the organisation, and project owners must not be able to override them. What should you use?',
    options: [
      'A hierarchical firewall policy at the organisation node',
      'VPC firewall rules in each project',
      'Cloud Armor policies',
      'IAM deny policies',
    ],
    answers: [0],
    why: 'Hierarchical firewall policies apply from the organisation or folder down, before project rules. IAM controls who can call APIs, not packets.',
  },

  // 2.2 Storage systems
  {
    station: 'storage-systems',
    prompt:
      'Logs are read often for 30 days, rarely for a year, then kept for 7 years for audits only. What should you configure on the bucket?',
    options: [
      'Lifecycle rules: Standard to Nearline at 30 days, then to Archive at 365 days, plus a 7-year retention policy',
      'Archive class for all objects from day one',
      'Standard class for 7 years with versioning',
      'Delete objects after 30 days',
    ],
    answers: [0],
    why: 'Lifecycle rules follow the access pattern, and a retention policy stops early deletion. Archive from day one makes the frequent first-month reads expensive.',
  },
  {
    station: 'storage-systems',
    prompt:
      'A regulator requires that trade records cannot be changed or deleted by anyone for 5 years, including admins. What do you configure?',
    options: [
      'A bucket retention policy of 5 years, locked with Bucket Lock',
      'Object versioning',
      'IAM that removes delete rights from most users',
      'A lifecycle rule to Archive',
    ],
    answers: [0],
    why: 'A locked retention policy makes objects write once, read many, and even an admin cannot shorten it. Versioning and IAM can be changed by an admin.',
  },
  {
    station: 'storage-systems',
    prompt:
      'Access patterns in a data lake bucket are unknown and change over time. The team wants low cost without writing lifecycle rules. What should you turn on?',
    options: [
      'Autoclass on the bucket',
      'Object versioning',
      'Requester pays',
      'Turbo replication',
    ],
    answers: [0],
    why: 'Autoclass moves each object to a colder or warmer class based on its own access, with no retrieval fees for those moves.',
  },
  {
    station: 'storage-systems',
    prompt:
      'A Cloud SQL database must survive a zone failure automatically, and the analytics team’s heavy queries must not slow the app. What should you set up? Choose two.',
    options: [
      'High availability (regional) configuration on the primary',
      'A read replica for the analytics queries',
      'A second primary in the same zone',
      'A larger disk with more IOPS',
    ],
    answers: [0, 1],
    why: 'HA gives an automatic failover across zones, and a read replica takes the analytics load off the primary.',
  },
  {
    station: 'storage-systems',
    prompt:
      'A media bucket must keep serving if a whole region fails, and writes in one region must reach the other within 15 minutes. What should you configure?',
    options: [
      'A dual-region bucket with turbo replication',
      'A regional bucket with versioning',
      'Two regional buckets copied by a nightly script',
      'Nearline in one region',
    ],
    answers: [0],
    why: 'Dual-region buckets keep data in two regions, and turbo replication adds a 15-minute replication target. A nightly copy misses the target.',
  },
  {
    station: 'storage-systems',
    prompt:
      'An attacker who takes over a project could delete its VM backups. What reduces this risk most?',
    options: [
      'Backup and DR Service with a backup vault that enforces a minimum retention, managed from a separate project',
      'Snapshots every hour in the same project',
      'Object versioning on a bucket',
      'More disk space',
    ],
    answers: [0],
    why: 'A backup vault with enforced retention keeps backups immutable for a period, and a separate project removes them from the attacker’s reach.',
  },
  {
    station: 'storage-systems',
    prompt:
      'Developers need files shared by many VMs as a POSIX file system with NFS. What is the managed choice?',
    options: [
      'Filestore',
      'Cloud Storage FUSE on one VM',
      'Persistent Disk attached read-write to all VMs',
      'Bigtable',
    ],
    answers: [0],
    why: 'Filestore is managed NFS for many clients. A standard persistent disk cannot be attached read-write to many VMs, and FUSE is not a full POSIX file system.',
  },

  // 2.3 Compute systems
  {
    station: 'compute-systems',
    prompt:
      'You must patch the OS of 200 VMs in a managed instance group with no downtime. What is the best process?',
    options: [
      'Build a new image, create a new instance template, and run a rolling update with maxUnavailable set low',
      'SSH into each VM and run the updates by hand',
      'Delete the group and recreate it',
      'Turn off health checks during the patch',
    ],
    answers: [0],
    why: 'A rolling update replaces VMs a few at a time from the new template, while health checks keep traffic on healthy VMs.',
  },
  {
    station: 'compute-systems',
    prompt:
      'Developers leave test VMs running all night and weekend. The company wants to cut this cost with the least effort. What should you do? Choose two.',
    options: [
      'Attach instance schedules that stop the VMs outside working hours',
      'Label VMs by team and use billing export to show each team its cost',
      'Buy three-year committed use discounts for the test VMs',
      'Move the test VMs to sole-tenant nodes',
    ],
    answers: [0, 1],
    why: 'Schedules stop idle VMs automatically, and labels with billing export show teams their spend. Commitments and sole tenancy raise the cost of idle VMs.',
  },
  {
    station: 'compute-systems',
    prompt:
      'An app on a Compute Engine VM must load files into BigQuery. The security team bans service account keys. How should the VM authenticate?',
    options: [
      'Attach a dedicated service account with only the BigQuery roles it needs, and use the cloud-platform access scope',
      'Copy a service account key to the VM',
      'Use the default compute service account with the Editor role',
      'Store a user’s password in the startup script',
    ],
    answers: [0],
    why: 'An attached service account gives short-lived credentials with no key. IAM roles limit what it can do; the broad cloud-platform scope then lets IAM decide.',
  },
  {
    station: 'compute-systems',
    prompt:
      'A team runs containers and wants Kubernetes without managing nodes, node pools or patching. What should you choose?',
    options: [
      'GKE Autopilot',
      'GKE Standard with node auto-upgrade',
      'Kubernetes on Compute Engine VMs',
      'Bare metal servers',
    ],
    answers: [0],
    why: 'Autopilot manages the nodes and bills per pod resource. Standard still leaves node pool design and capacity to you.',
  },
  {
    station: 'compute-systems',
    prompt:
      'A Cloud Run checkout service sees slow first requests after quiet periods. What should you set?',
    options: [
      'A minimum number of instances',
      'A lower maximum number of instances',
      'A smaller memory limit',
      'Concurrency of 1',
    ],
    answers: [0],
    why: 'Minimum instances keep warm containers ready and remove cold starts. Lower concurrency or memory can make it slower.',
  },
  {
    station: 'compute-systems',
    prompt:
      'A Cloud Run service must reach a Memorystore for Redis instance that has only a private IP. What do you configure?',
    options: [
      'Direct VPC egress (or a Serverless VPC Access connector) to the instance’s VPC',
      'A public IP on the Redis instance',
      'Cloud NAT on the service',
      'Identity-Aware Proxy',
    ],
    answers: [0],
    why: 'VPC egress gives Cloud Run a route into the VPC. Memorystore has no public IP, and Cloud NAT handles outbound internet access only.',
  },
  {
    station: 'compute-systems',
    prompt:
      'A company wants to move 300 VMware VMs to Google Cloud this quarter and keep using vCenter and its VMware skills. What should you use?',
    options: ['Google Cloud VMware Engine', 'Migrate to Containers', 'GKE Autopilot', 'Cloud Run'],
    answers: [0],
    why: 'VMware Engine runs the VMware stack natively on Google Cloud, so tools and skills stay the same.',
  },

  // 2.4 ML workflows
  {
    station: 'ml-workflows',
    prompt:
      'Data scientists retrain a fraud model by hand from notebooks, and results differ each time. What should you introduce?',
    options: [
      'Agent Platform Pipelines that run data preparation, training, evaluation and deployment the same way each time',
      'A shared notebook with more comments',
      'A weekly meeting to compare results',
      'Bigger notebook VMs',
    ],
    answers: [0],
    why: 'A pipeline makes every run repeatable and tracked. Notebooks and meetings do not remove the manual variation.',
  },
  {
    station: 'ml-workflows',
    prompt:
      'A new model version must not reach production if it scores worse than the current one. Where should this rule live?',
    options: [
      'An evaluation step in the pipeline that compares both models and stops deployment',
      'In a document for the data scientists',
      'In the endpoint’s autoscaling settings',
      'In Cloud Armor',
    ],
    answers: [0],
    why: 'An automated gate in the pipeline enforces the rule every time.',
  },
  {
    station: 'ml-workflows',
    prompt:
      'A recommendation model was accurate at launch but gets worse as customer behaviour changes. What should you set up?',
    options: [
      'Model monitoring for feature drift and skew, with alerts that trigger retraining',
      'A bigger endpoint machine type',
      'A lower request quota',
      'Nothing: models do not change after deployment',
    ],
    answers: [0],
    why: 'Drift means live data no longer matches training data. Monitoring finds it, and the pipeline retrains.',
  },
  {
    station: 'ml-workflows',
    prompt:
      'A weekly training job can wait a few hours for GPUs, can restart from checkpoints, and must cost as little as possible. What should you choose? Choose two.',
    options: [
      'Spot VMs with checkpoints saved to Cloud Storage',
      'Flex-start (Dynamic Workload Scheduler) for the GPU capacity',
      'A three-year commitment for the GPUs',
      'On-demand VMs kept running all week',
    ],
    answers: [0, 1],
    why: 'Spot and Flex-start trade availability or waiting for a lower price, and checkpoints protect the work. A commitment or idle VMs pay for unused time.',
  },
  {
    station: 'ml-workflows',
    prompt:
      'A team trains a very large model and needs the best price-performance on Google’s own AI chips. What should you use?',
    options: ['Cloud TPUs', 'Cloud Run functions', 'E2 shared-core VMs', 'Memorystore'],
    answers: [0],
    why: 'TPUs are Google’s accelerators built for large training jobs.',
  },
  {
    station: 'ml-workflows',
    prompt:
      'The same features are calculated differently in training and in serving, and predictions suffer. What helps most?',
    options: [
      'A shared feature store, so training and serving read the same feature values',
      'More training data',
      'A faster endpoint',
      'Manual checks each month',
    ],
    answers: [0],
    why: 'A feature store keeps one definition of each feature for both paths, which removes training-serving skew.',
  },

  // 2.5 Prebuilt AI
  {
    station: 'prebuilt-ai',
    prompt:
      'An insurer must pull names, dates and amounts from scanned claim forms with the least ML work. What should you use?',
    options: [
      'Document AI',
      'A custom image model trained from scratch',
      'Translation',
      'Video Intelligence',
    ],
    answers: [0],
    why: 'Document AI has processors made to extract fields from forms. Training a custom model is slower and costs more.',
  },
  {
    station: 'prebuilt-ai',
    prompt:
      'A call centre wants transcripts of recorded calls, and the sentiment of each call. Which pair of services fits?',
    options: [
      'Speech-to-Text and Natural Language',
      'Vision and Translation',
      'Document AI and Video Intelligence',
      'BigQuery and Looker',
    ],
    answers: [0],
    why: 'Speech-to-Text turns audio into text, and Natural Language finds the sentiment in that text.',
  },
  {
    station: 'prebuilt-ai',
    prompt:
      'Employees want to ask questions across company documents in Drive and other apps, with answers that cite sources, and the company wants no custom build. What fits best?',
    options: [
      'Gemini Enterprise',
      'A model trained from scratch',
      'Cloud Translation',
      'A BigQuery dashboard',
    ],
    answers: [0],
    why: 'Gemini Enterprise connects to company data sources and gives grounded, cited answers and agents for employees.',
  },
  {
    station: 'prebuilt-ai',
    prompt:
      'A team wants to compare Gemini with open models such as Gemma and partner models before choosing one for a product. Where should they start?',
    options: [
      'Model Garden on the Agent Platform',
      'Cloud Marketplace VM images only',
      'BigQuery ML',
      'Cloud Storage',
    ],
    answers: [0],
    why: 'Model Garden is one catalogue of Google, partner and open models that you can try, tune and deploy.',
  },
  {
    station: 'prebuilt-ai',
    prompt:
      'A chatbot gives fluent but wrong answers about current product prices. What should you do first?',
    options: [
      'Ground the model on the live price data with retrieval, and test with an evaluation set',
      'Fine-tune it on last year’s price list',
      'Raise the temperature setting',
      'Switch to a smaller model',
    ],
    answers: [0],
    why: 'Grounding gives the model current facts at answer time. Tuning on old data bakes in old prices.',
  },
  {
    station: 'prebuilt-ai',
    prompt:
      'A retailer wants product photos labelled with objects and checked for unsafe content. What is the quickest solution?',
    options: ['Cloud Vision API', 'Speech-to-Text', 'Natural Language API', 'A Spanner database'],
    answers: [0],
    why: 'The Vision API labels images and detects unsafe content with no training.',
  },
  // Deeper scenario questions, added after the 100-question review
  {
    station: 'network-topologies',
    prompt:
      'During a migration, on-premises ETL hosts use ranges that overlap the VPC. They must reach Cloud SQL and the Agent Platform privately, managed services must not get public endpoints, and renumbering is not possible before the move ends. What should you design?',
    options: [
      'Connect over Interconnect or HA VPN, publish the services as Private Service Connect endpoints, and translate the overlapping ranges with NAT',
      'Turn on Private Google Access so on-premises hosts reach the APIs',
      'Give Cloud SQL a public IP restricted by authorised networks',
      'Advertise the overlapping range from on premises with a longer prefix',
    ],
    answers: [0],
    why: 'PSC endpoints need only one routable address each, and NAT hides the overlap. Private Google Access works only for hosts inside the VPC subnets, and public endpoints break the rule.',
  },
  {
    station: 'network-topologies',
    prompt:
      'A company needs 99.99% availability for its Dedicated Interconnect to Google Cloud. Which design meets it? Choose two.',
    options: [
      'Four connections: two in each of two metropolitan areas, in different edge availability domains',
      'Cloud Routers in two regions with global dynamic routing on the VPC',
      'Two connections in one metro on the same edge availability domain',
      'One 100 Gbps connection instead of several 10 Gbps ones',
      'Static routes instead of BGP',
    ],
    answers: [0, 1],
    why: 'The 99.99% topology needs two metros, two connections each, and Cloud Routers in two regions with global routing. One metro gives at most 99.9%, and bandwidth does not add redundancy.',
  },
  {
    station: 'network-topologies',
    prompt:
      'An organisation’s security team wants to block inbound RDP from the internet in every project, while each business unit’s network team writes its own other rules. How should the organisation-level firewall policy look?',
    options: [
      'A deny rule for TCP 3389 from 0.0.0.0/0, then goto_next for other traffic',
      'An allow rule for all traffic, so business units can decide',
      'A deny rule for all inbound traffic',
      'No rule at the organisation, and a reminder email to each team',
    ],
    answers: [0],
    why: 'A deny at the organisation holds everywhere and cannot be overridden lower down. goto_next passes all other traffic to the folder and VPC rules. An allow at the top would end evaluation there.',
  },
  {
    station: 'network-topologies',
    prompt:
      'Forty VPCs in different projects and twelve branch offices on VPN must all reach each other. Peering between every pair is hitting limits and is hard to manage. What should the network team use?',
    options: [
      'Network Connectivity Center with VPC spokes and hybrid spokes on one hub',
      'More VPC peerings, with a script to manage them',
      'One VPN tunnel from each branch to each VPC',
      'Move all workloads into one project',
    ],
    answers: [0],
    why: 'An NCC hub joins VPC and hybrid spokes in one place, with site-to-site traffic between branches. A full mesh of peerings or tunnels grows with the square of the sites.',
  },
  {
    station: 'network-topologies',
    prompt:
      'A global web app on the external Application Load Balancer must serve 30 customer domains over HTTPS with certificates renewed automatically, and block SQL injection. What should you configure? Choose two.',
    options: [
      'Google-managed certificates through Certificate Manager on the load balancer',
      'A Cloud Armor security policy with the preconfigured SQL injection rules',
      'Self-signed certificates on each backend VM',
      'A passthrough Network Load Balancer for TLS',
      'Firewall rules that block port 443 from unknown countries',
    ],
    answers: [0, 1],
    why: 'Certificate Manager issues and renews many certificates at the load balancer, and Cloud Armor WAF rules stop SQL injection at the edge. Passthrough load balancers cannot inspect HTTP.',
  },
  {
    station: 'storage-systems',
    prompt:
      'A broadcaster adds about 800 TB of finished video each quarter. Some clips are downloaded daily for weeks, others are not touched for a year, and old clips are sometimes revived. The two storage admins do not want to tune rules or get retrieval bills. Which bucket setup fits?',
    options: [
      'Autoclass on, with no lifecycle rules that change the storage class',
      'Write straight to Archive',
      'Standard, with a lifecycle rule to Nearline after 90 days',
      'Coldline, with a lifecycle rule that deletes after 30 days',
    ],
    answers: [0],
    why: 'Autoclass moves each object by its own access, back to Standard when read, with no retrieval fees for those moves. Fixed rules guess wrong for unpredictable access, and Archive charges for reads.',
  },
  {
    station: 'storage-systems',
    prompt:
      'A hospital requires that backups of 500 VMs and their Cloud SQL instances cannot be deleted or shortened by anyone for 30 days, and that restores work into a separate recovery project. A small platform team runs it. What should you implement? Choose two.',
    options: [
      'Backup and DR Service with a backup vault that enforces a 30-day minimum retention',
      'Backup plans applied centrally to the VMs and Cloud SQL instances, with restores into the recovery project',
      'Snapshot schedules with 30-day retention in each project',
      'Cloud SQL point-in-time recovery alone',
      'A weekly export to a bucket in the same project',
    ],
    answers: [0, 1],
    why: 'The vault makes backups immutable for the period, and central backup plans with cross-project restore keep the work small. Snapshots and exports in each project can still be deleted by an owner.',
  },
  {
    station: 'storage-systems',
    prompt:
      'An analytics team runs heavy reporting queries on the PostgreSQL database that serves a busy app, and the app slows down at month end. Which options separate the workloads? Choose two.',
    options: [
      'Add a read replica and point the reports at it',
      'Move to AlloyDB and use a read pool or its columnar engine for the reports',
      'Give the primary a larger disk',
      'Add a second primary in the same zone',
      'Run the reports during peak hours to finish sooner',
    ],
    answers: [0, 1],
    why: 'A replica or an AlloyDB read pool takes the read load off the primary, and AlloyDB’s columnar engine speeds analytics. A bigger disk or more load at peak does not separate anything.',
  },
  {
    station: 'storage-systems',
    prompt:
      'Legal must keep contract files for ten years after each contract ends, and end dates differ by contract. Files must not be deletable during that time. Which Cloud Storage features fit?',
    options: [
      'A retention policy with event-based holds, released when each contract ends',
      'A lifecycle rule that deletes files after ten years from upload',
      'Object versioning alone',
      'A Nearline bucket with no other settings',
    ],
    answers: [0],
    why: 'An event-based hold keeps a file until you release it at the contract end, and the retention period then starts. A rule based on upload age would start the clock at the wrong time.',
  },
  {
    station: 'storage-systems',
    prompt:
      'A global mobile game stores player profiles as documents and must keep working if a region fails, with no servers for the team to run. Which store fits?',
    options: [
      'Firestore in a multi-region location',
      'Cloud SQL with a cross-region replica',
      'A single-region Bigtable instance',
      'Memorystore with persistence',
    ],
    answers: [0],
    why: 'Firestore is serverless, holds documents, and replicates synchronously across regions in a multi-region location. Cloud SQL needs a failover, and single-region stores do not survive a region loss.',
  },
  {
    station: 'compute-systems',
    prompt:
      'A firm runs 600 VMs from hand-built images. Auditors found drift and old packages, and the new rule is: no patching in place, every host replaced monthly from a vetted image, with rollback and no SSH. What should you build? Choose two.',
    options: [
      'A monthly image pipeline that builds, scans and publishes hardened images to an image family',
      'Rolling updates of the managed instance groups to a template that uses the new image',
      'VM Manager patch jobs in a maintenance window',
      'A cron job that runs package upgrades and reboots',
      'An SSH-based configuration tool that upgrades packages',
    ],
    answers: [0, 1],
    why: 'An image pipeline gives identical, vetted hosts, and a rolling MIG update replaces them with an easy rollback to the old template. The other options patch running VMs in place.',
  },
  {
    station: 'compute-systems',
    prompt:
      'A platform team runs everything through Kubernetes and GitOps. It wants app teams to request Pub/Sub topics, buckets and Cloud SQL instances the same way they deploy apps. What should it use?',
    options: [
      'Config Connector, with the resources stored in Git and applied by Config Sync',
      'A shared console account for app teams',
      'A ticket queue for the platform team',
      'Shell scripts in each app repository',
    ],
    answers: [0],
    why: 'Config Connector models Google Cloud resources as Kubernetes objects, so the same review, GitOps flow and policy apply to them. Shared accounts and tickets slow teams and lose the audit trail.',
  },
  {
    station: 'compute-systems',
    prompt:
      'A retailer’s GKE clusters must not upgrade during the two weeks before a holiday sale, but must stay on supported versions the rest of the year. What should the team set? Choose two.',
    options: [
      'A release channel, so Google keeps the cluster on supported versions',
      'A maintenance exclusion for the two weeks before the sale',
      'Turn off auto-upgrade for good',
      'Pin the cluster to today’s version forever',
      'Recreate the cluster after the sale',
    ],
    answers: [0, 1],
    why: 'A release channel keeps clusters current, and a maintenance exclusion blocks upgrades for a busy period. Turning off upgrades leaves the cluster on unsupported versions.',
  },
  {
    station: 'compute-systems',
    prompt:
      'A rendering company runs a large batch each night that can lose any machine and resume from checkpoints. It wants the lowest cost while keeping a small base that never stops. What should it use?',
    options: [
      'A small group of standard VMs plus a larger managed instance group of Spot VMs',
      'Only standard VMs with a three-year commitment',
      'Sole-tenant nodes',
      'Only Spot VMs for everything, including the coordinator',
    ],
    answers: [0],
    why: 'Spot VMs cost much less and suit work that can restart, while a small standard base keeps the coordinator alive. Committing to idle capacity for a nightly job wastes money.',
  },
  {
    station: 'compute-systems',
    prompt:
      'A Cloud Run service must read from a Cloud SQL instance that has only a private IP. Requests fail with timeouts. What is missing?',
    options: [
      'Direct VPC egress (or a Serverless VPC Access connector) to the VPC that holds the instance',
      'A larger Cloud Run memory limit',
      'A public IP on the Cloud SQL instance',
      'More minimum instances',
    ],
    answers: [0],
    why: 'Cloud Run reaches private IPs only through VPC egress. Without it, traffic to the private address has no route. A public IP would work but breaks the private design.',
  },
  {
    station: 'ml-workflows',
    prompt:
      'A risk-scoring team retrains weekly: validate data, build features, tune, evaluate, and promote to an endpoint only after a model-risk officer approves. It needs lineage and reproducible runs, and does not want to operate Kubernetes or Airflow. What should it use? Choose two.',
    options: [
      'Agent Platform Pipelines, with ML Metadata recording each run’s inputs and outputs',
      'The Model Registry, with promotion after an evaluation gate and the approval',
      'Cloud Composer with a new Airflow environment',
      'Notebooks run by hand each Monday',
      'Cloud Run jobs chained by Cloud Scheduler with no metadata',
    ],
    answers: [0, 1],
    why: 'Pipelines are serverless and record lineage in ML Metadata; the registry versions the models and promotes only approved ones. Composer means running Airflow, and notebooks or chained jobs give no lineage.',
  },
  {
    station: 'ml-workflows',
    prompt:
      'A lab must train a large model on 512 accelerators for three weeks starting on a fixed date set by a conference. The run must not be stopped, and idle accelerators outside the window waste the budget. Which capacity choice fits?',
    options: [
      'A Dynamic Workload Scheduler reservation in Calendar mode for those dates',
      'Spot accelerators with frequent checkpoints',
      'On-demand capacity requested on the start date',
      'A three-year committed use discount',
    ],
    answers: [0],
    why: 'Calendar mode reserves the accelerators for exactly the chosen window. Spot can be stopped, on-demand may not be available on the day, and a three-year commitment pays far beyond the window.',
  },
  {
    station: 'ml-workflows',
    prompt:
      'A retailer’s nightly job proposes attributes for 200,000 products, and staff review the proposals, sometimes days later, before anything reaches the catalogue. The team wants lineage, retries that do not repeat generation, and no process left waiting. How should the workflow work?',
    options: [
      'Generate in batch, store proposals in a review queue keyed by product, and resume a workflow on approval events, with lineage in ML Metadata',
      'One pipeline whose review step waits until every decision is in',
      'A Cloud Run job that polls for approvals in memory',
      'Write generated attributes straight to the live catalogue',
    ],
    answers: [0],
    why: 'Ending the run after generation and resuming on approval events wastes nothing and keeps each stage traceable. A step that waits for days ties up resources and fails if anything restarts.',
  },
  {
    station: 'ml-workflows',
    prompt:
      'Predictions from a deployed model get worse each month because customer behaviour changes. What should the team set up? Choose two.',
    options: [
      'Model monitoring for drift on the live inputs and predictions',
      'A pipeline that retrains and re-evaluates on fresh data when drift crosses a threshold',
      'A larger endpoint machine type',
      'A one-time retrain with no monitoring',
      'Deleting old training data',
    ],
    answers: [0, 1],
    why: 'Monitoring detects drift, and a pipeline retrains and gates the new model on evaluation. More machine power does not fix stale learning.',
  },
  {
    station: 'prebuilt-ai',
    prompt:
      'A brand has one photo per product and needs recoloured variants, seasonal backgrounds and a short description that stays true to the supplier spec sheet. It will not train or host a model. What should it use?',
    options: [
      'Imagen editing and generation for the images, and Gemini with the spec sheet as grounding context for the text',
      'Fine-tune an open image model on the brand’s photos',
      'Cloud Vision labels and OCR to build descriptions',
      'Document AI only, leaving the images unchanged',
    ],
    answers: [0],
    why: 'Imagen edits a region (colour) and replaces backgrounds with no training, and Gemini writes text grounded in the spec sheet. Tuning adds work, and Vision or Document AI do not create images.',
  },
  {
    station: 'prebuilt-ai',
    prompt:
      'An online shop wants a shopping assistant: a customer asks for "a gift for a hiker under 80 euros" and the assistant keeps a multi-turn conversation that returns real catalogue items. The team wants the least custom ML. Which two capabilities should it combine? Choose two.',
    options: [
      'AI Commerce Search with the catalogue imported and a serving config for the site and app',
      'A Gemini model that runs the conversation and grounds its replies in the returned products',
      'A self-managed open-source search cluster on GKE',
      'A custom retrieval model trained on clickstream data',
      'Keyword search with LIKE on Cloud SQL',
    ],
    answers: [0, 1],
    why: 'The commerce search product finds relevant items in the catalogue, and Gemini handles the conversation grounded in those results. Self-run clusters and custom models add a lot of ML and operations work.',
  },
  {
    station: 'prebuilt-ai',
    prompt:
      'A media firm must flag harmful content in audio and video before publishing, and reviewers must be able to see why each asset was flagged. Which design fits? Choose two.',
    options: [
      'Score each asset with a Gemini multimodal model on the Agent Platform, with Model Armor on the outputs',
      'Store the scores, the model’s reason and the model version per asset in BigQuery, with the requests in Cloud Logging',
      'Run SafeSearch on a few sampled frames only',
      'Have people watch every asset and record results in a spreadsheet',
      'Keep no record, to save storage',
    ],
    answers: [0, 1],
    why: 'A multimodal model judges audio and video, and a per-asset record of scores, reasons and versions makes each decision explainable and auditable. Sampled frames miss audio, and manual review does not scale.',
  },
  {
    station: 'prebuilt-ai',
    prompt:
      'A team is about to switch its assistant from one Gemini model to a newer one. How should it decide whether the new model is better?',
    options: [
      'Run the same evaluation set on both models with the Gen AI evaluation service and compare the scores',
      'Try a few prompts by hand and pick the one that feels better',
      'Switch and wait for user complaints',
      'Always pick the newest model',
    ],
    answers: [0],
    why: 'A fixed evaluation set, scored the same way for both models, shows whether quality, safety and cost improve. Ad-hoc tries and complaints are not evidence.',
  },
  {
    station: 'prebuilt-ai',
    prompt:
      'Employees ask questions about policies that live in Google Drive and SharePoint, and must only see answers from files they are allowed to open. What should the company deploy?',
    options: [
      'Gemini Enterprise with connectors to Drive and SharePoint, which respect each user’s permissions',
      'A custom chatbot with one service account that reads every file',
      'NotebookLM with every policy file pasted in by an admin',
      'Fine-tune a model on all documents',
    ],
    answers: [0],
    why: 'Gemini Enterprise searches through connectors with the user’s own permissions. One service account that reads everything would leak files to people who may not open them.',
  },
];
