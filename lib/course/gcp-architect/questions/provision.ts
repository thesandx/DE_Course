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
];
