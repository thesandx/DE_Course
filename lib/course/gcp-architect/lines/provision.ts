/**
 * Cloud Architect course, line 2: Managing and provisioning a solution
 * infrastructure. Section 2 of the exam guide, about 17.5% of the exam.
 *
 * Original text, written for this course. Edit it here; the rules are in
 * lib/course/gcp-architect/README.md.
 */

import type { GcpLine } from '@/types/gcp';

export const line: GcpLine = {
  slug: 'provision',
  number: 2,
  title: 'Managing and provisioning a solution infrastructure',
  short: 'Provision',
  weight: 17.5,
  hue: 2,
  intro:
    'Build what the design says: hybrid and multicloud networks, VPCs and load balancers, storage with lifecycle and protection, compute that scales and heals, ML workflows on the Agent Platform, and prebuilt AI.',
  boss: {
    title: 'Go-Live Night',
    story:
      'The design is approved and launch is tomorrow. Wire the network, the storage, the compute and the AI features, and nothing may fall over.',
  },
  stations: [
    {
      slug: 'network-topologies',
      code: '2.1',
      title: 'Configuring network topologies',
      mission:
        'EHR Healthcare needs a secure, fast link to the colocation site, private access between projects, and a front door that stops attacks. Wire it.',
      concepts: [
        {
          title: 'Hybrid and multicloud connectivity',
          body: "### Pick the link\n\n| Need | Choose | Notes |\n|---|---|---|\n| Quick, encrypted, modest bandwidth | HA VPN | 99.99% SLA with two tunnels on two interfaces; about 3 Gbps per tunnel |\n| Private, high bandwidth, you can reach a Google facility | Dedicated Interconnect | 10, 100 or 400 Gbps circuits |\n| Private, but no presence at a Google facility | Partner Interconnect | 50 Mbps to 50 Gbps per attachment |\n| Another cloud | Cross-Cloud Interconnect, or HA VPN to that cloud | Dedicated physical link to AWS, Azure, Oracle or Alibaba |\n\n- **Cloud Router** exchanges routes with BGP, so new subnets appear on both sides with no manual routes.\n- **Redundancy**: for 99.99% on Interconnect, use four connections in two metros. For 99.9%, two connections in one metro, in different edge availability domains.\n- Interconnect is not encrypted by itself. Add **HA VPN over Interconnect** or MACsec when the rules ask for encryption in transit.\n- **Network Connectivity Center** is a hub that joins VPN, Interconnect and VPC spokes, so sites can reach each other through Google.\n\n### Google Cloud to Google Cloud\n\n- VPC Network Peering, Shared VPC, Private Service Connect, or NCC VPC spokes join networks inside Google.\n- HA VPN between two VPCs works when you need transitive routing through Cloud Router.\n\n> [!trap] Exam traps\n> One Interconnect connection for a 99.99% requirement.\n>\n> Assuming Dedicated Interconnect encrypts traffic.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'set up in days, encrypted, low cost' | HA VPN |\n| 'consistent latency, 20 Gbps, private' | Dedicated or Partner Interconnect |",
        },
        {
          title: 'VPC design and load balancing',
          body: "### VPC design\n\n- Use **custom mode** VPCs and plan ranges. Auto mode makes a subnet in every region with fixed ranges that can clash.\n- One **Shared VPC** per environment (prod, non-prod) is a common landing-zone pattern.\n- Keep VMs on **internal IPs**. Reach the internet out through **Cloud NAT**, reach Google APIs through **Private Google Access** or a PSC endpoint.\n- Managed services (Cloud SQL, Memorystore) connect with **private services access** or PSC.\n- **Cloud DNS**: private zones for internal names, forwarding zones and DNS peering for hybrid names.\n\n### Load balancer choice\n\n1. HTTP(S) traffic from the internet, global users → **global external Application LB** (Cloud CDN, Cloud Armor, managed certificates, URL maps).\n2. HTTP(S) in one region, or a rule to keep traffic in one country → **regional external Application LB**.\n3. HTTP(S) between services inside the VPC → **internal Application LB**.\n4. TCP with TLS offload → **proxy Network LB**.\n5. UDP, or you must see the client IP, or non-HTTP protocols → **passthrough Network LB** (external or internal).\n\n- Backends can be MIGs, network endpoint groups (GKE pods, Cloud Run, internet endpoints) or buckets.\n- A URL map can send «/api» to one backend and «/static» to a bucket.\n\n> [!trap] Exam traps\n> A passthrough Network LB for an app that needs URL routing or Cloud Armor.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'one IP for users worldwide, nearest backend' | Global external Application LB |\n| 'game server over UDP, keep client IP' | External passthrough Network LB |",
        },
        {
          title: 'Network security: firewalls, Cloud Armor and IDS',
          body: "### Firewalls in layers\n\n- **VPC firewall rules**: allow or deny by IP range, protocol, port, network tag or service account. Use service accounts over tags: only IAM can change who has a service account.\n- **Network firewall policies**: a group of rules you attach to one or many networks.\n- **Hierarchical firewall policies**: rules at the organisation or folder, for rules no project may undo (block a port everywhere, allow a health-check range).\n- **Cloud Next Generation Firewall** (Cloud NGFW): adds FQDN and geo rules, threat intelligence, and in the Enterprise tier intrusion prevention (IPS).\n- **Cloud IDS**: detects intrusions on mirrored traffic and alerts.\n\n### At the front door\n\n- **Cloud Armor** on the external Application LB: WAF rules (OWASP top 10), IP allow and deny lists, geo rules, rate limiting, and adaptive protection against layer 7 DDoS.\n- Google's edge absorbs layer 3 and 4 DDoS for load-balanced traffic.\n\n### Access control for admins\n\n- **Identity-Aware Proxy (IAP)** TCP forwarding gives SSH and RDP to VMs with no external IP and no bastion host. Allow only the IAP range «35.235.240.0/20» on port 22.\n\n> [!trap] Exam traps\n> A bastion VM with a public IP when IAP TCP forwarding would do.\n>\n> Using a project firewall rule for a control that must hold across the whole organisation.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'block SQL injection and limit requests per client' | Cloud Armor |\n| 'no project may open RDP to the internet' | Hierarchical firewall policy |",
        },
      ],
      keyPoints: [
        {
          point:
            'HA VPN is quick and encrypted; Interconnect is private and fast but not encrypted by itself; Cloud Router shares routes by BGP.',
          check: {
            type: 'choice',
            prompt:
              'A company needs 10 Gbps of private, steady bandwidth from its data centre, which is in a Google colocation facility, and the security team requires encryption in transit. What do you set up?',
            options: [
              'Dedicated Interconnect with HA VPN over it (or MACsec)',
              'Dedicated Interconnect alone, because it is private',
              'Classic VPN with one tunnel',
              'Public internet with TLS on every app',
            ],
            answers: [0],
            why: 'Dedicated Interconnect gives the bandwidth and steady latency, but it does not encrypt. HA VPN over Interconnect, or MACsec, adds the encryption.',
          },
        },
        {
          point:
            'Pick the load balancer by protocol, scope and needs: global Application LB for web traffic worldwide, passthrough Network LB for UDP or client IPs.',
          check: {
            type: 'match',
            prompt: 'Match each need to the load balancer.',
            pairs: [
              ['A website for users worldwide, with Cloud CDN', 'Global external Application LB'],
              [
                'Microservices calling each other over HTTP, inside the VPC',
                'Internal Application LB',
              ],
              ['A UDP game server that must see client IPs', 'External passthrough Network LB'],
              ['HTTP traffic that must stay in one region', 'Regional external Application LB'],
            ],
            why: 'Application LBs handle HTTP(S) and routing; global for worldwide users, regional for locality, internal inside the VPC. Passthrough Network LBs keep the client IP and carry UDP.',
          },
        },
        {
          point:
            'Hierarchical firewall policies hold across the organisation; Cloud Armor protects the front door; IAP replaces bastion hosts.',
          check: {
            type: 'choice',
            prompt:
              'Admins need SSH to VMs that have no external IP, and the security team forbids bastion hosts. What do you use?',
            options: [
              'IAP TCP forwarding, with a firewall rule that allows 35.235.240.0/20 on port 22',
              'Give each VM an external IP and allow port 22 from anywhere',
              'Cloud NAT for inbound SSH',
              'A passthrough Network LB in front of port 22',
            ],
            answers: [0],
            why: 'IAP checks the admin’s identity and tunnels SSH to the internal IP. Cloud NAT is for outbound traffic only, and public SSH breaks the rule.',
          },
        },
      ],
    },
    {
      slug: 'storage-systems',
      code: '2.2',
      title: 'Configuring individual storage systems',
      mission:
        'Altostrat’s media library grows by terabytes each week and must stay cheap, available and safe from deletion. Configure buckets, databases and backups for growth.',
      concepts: [
        {
          title: 'Cloud Storage: classes, location, lifecycle and protection',
          body: "### Location\n\n- **Region**: lowest cost, data in one region.\n- **Dual-region**: two named regions. **Turbo replication** copies new objects within 15 minutes (RPO target).\n- **Multi-region** (US, EU, ASIA): highest availability for content served widely.\n\n### Classes and lifecycle\n\n| Class | Minimum storage | Use |\n|---|---|---|\n| Standard | none | Hot data |\n| Nearline | 30 days | Read about once a month |\n| Coldline | 90 days | Read about once a quarter |\n| Archive | 365 days | Kept for years, read rarely |\n\n- **Lifecycle rules** change the class or delete objects by age, version or prefix.\n- **Autoclass** moves each object by its own access pattern. Good when you cannot predict access.\n- Colder classes cost less to store and more to read. Every class reads in milliseconds.\n\n### Protection and access\n\n- **Object versioning** keeps old versions; **soft delete** keeps deleted objects for a set time (7 days by default).\n- **Retention policy** with **Bucket Lock** makes objects undeletable for a period: write once, read many (WORM).\n- **Uniform bucket-level access**: IAM only, no object ACLs. Turn on **public access prevention**.\n- **Signed URLs** give time-limited access to one object without an account.\n\n> [!trap] Exam traps\n> Archive class for data read every week: the read and early-delete fees cost more.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'regulator: records must not be deleted for 7 years' | Retention policy with Bucket Lock |\n| 'access pattern unknown, keep cost low' | Autoclass |",
        },
        {
          title: 'Databases: capacity, replicas, growth and latency',
          body: "### Cloud SQL\n\n- **HA**: a standby in another zone with synchronous replication; Enterprise edition SLA 99.95%, Enterprise Plus 99.99%.\n- **Read replicas** spread reads, in the same or another region. A cross-region replica can be promoted for disaster recovery.\n- Storage can grow automatically. Plan CPU and memory with the machine tier; connection limits grow with memory.\n- Connect with the **Cloud SQL Auth Proxy** or the language connectors: IAM-based, encrypted, no IP allow lists.\n\n### Spanner\n\n- Size by **processing units** (100 PU = one tenth of a node) or nodes; add capacity with no downtime, or use autoscaling.\n- Choose a regional, dual-region or multi-region **instance configuration** by where users write.\n- Design keys that spread writes; avoid ever-rising keys like timestamps at the start.\n\n### Bigtable\n\n- Add nodes for throughput; **autoscaling** keeps CPU in a target band.\n- **Replication** between clusters in different zones or regions gives availability and lets you route reads near users.\n- Row-key design decides speed: put the field you read by first, and spread hot keys.\n\n### Firestore and Memorystore\n\n- Firestore scales by itself; choose a regional or multi-region location once.\n- Memorystore: pick the tier (with or without a replica) and size; use it to cut read latency.\n\n> [!trap] Exam traps\n> Adding a read replica to fix slow writes. Replicas only take reads.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'reporting queries slow down the app database' | Cloud SQL read replica |\n| 'writes grow ten times next year' | Spanner or Bigtable, sized by nodes or processing units |",
        },
        {
          title: 'Data protection, retention and access',
          body: "### Backups by service\n\n- **Compute Engine**: snapshot schedules for disks, machine images for whole VMs.\n- **Cloud SQL**: automated backups and point-in-time recovery (binary logs or write-ahead logs).\n- **Spanner**: backups and point-in-time recovery up to 7 days.\n- **Bigtable** and **Firestore**: managed backups; Firestore also has point-in-time recovery.\n- **Backup and DR Service**: one place to manage backups of VMs, databases and more, with **backup vaults** that enforce a minimum retention nobody can shorten.\n\n### Retention and lifecycle\n\n- Keep each data class only as long as the policy says. Delete the rest: it costs money and raises risk.\n- Apply retention in the service (bucket retention policy, log bucket retention, table expiration in BigQuery).\n\n### Security and access for storage\n\n- IAM at the right level: a bucket or a dataset, not the whole project.\n- Encryption is on by default. Use **CMEK** when you must control or revoke keys.\n- Keep data near its users for speed, and in the allowed location for compliance.\n\n> [!trap] Exam traps\n> Relying on the same project for production and its only backups. An attacker or a mistake can remove both.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'ransomware must not be able to delete backups' | Backup vault with enforced retention |\n| 'restore a VM exactly as it was' | Machine image |",
        },
      ],
      keyPoints: [
        {
          point:
            'Choose location and class by access: Standard, Nearline, Coldline, Archive. Lifecycle rules or Autoclass move objects; Bucket Lock makes them WORM.',
          check: {
            type: 'choice',
            prompt:
              'Finished videos are watched heavily for a month, rarely for a year, then almost never, but must be kept for 7 years. What is the cheapest correct setup?',
            options: [
              'Standard class with lifecycle rules to Coldline after 30 days and Archive after a year, plus a 7-year retention policy',
              'Archive class from day one',
              'Standard class for all 7 years',
              'Nearline class with object versioning only',
            ],
            answers: [0],
            why: 'Lifecycle rules follow the access curve and the retention policy keeps every object for 7 years. Archive from day one would make the first month expensive to read.',
          },
        },
        {
          point:
            'Read replicas scale reads, HA standbys survive a zone, and only backups survive a mistake.',
          check: {
            type: 'choice',
            prompt:
              'A Cloud SQL database must survive a zone failure automatically, and the reporting team must not slow the app. What do you configure?',
            options: [
              'High availability for the primary, plus a read replica for reporting',
              'Two read replicas and no HA',
              'Point-in-time recovery only',
              'A bigger machine type',
            ],
            answers: [0],
            why: 'HA gives automatic zone failover; the read replica takes the reporting reads. PITR helps after a mistake but does not fail over.',
          },
        },
        {
          point:
            'Protect backups from the system they back up: separate projects, backup vaults, enforced retention.',
          check: {
            type: 'choice',
            prompt:
              'The security team fears an attacker with project owner access could delete the VM backups. What helps most?',
            options: [
              'Backup and DR Service with a backup vault that enforces a minimum retention',
              'More frequent snapshots in the same project',
              'A larger persistent disk',
              'Turning on object versioning on a bucket',
            ],
            answers: [0],
            why: 'A backup vault keeps backups outside the source project and blocks early deletion, even by an admin of the source project.',
          },
        },
      ],
    },
    {
      slug: 'compute-systems',
      code: '2.3',
      title: 'Configuring compute systems',
      mission:
        'Cymbal Retail’s storefront must scale for a holiday sale, heal itself, stay patched and cost little on quiet days. Configure VMs, GKE and serverless to do it.',
      concepts: [
        {
          title: 'Compute Engine: MIGs, Spot, patching and VMware',
          body: "### Managed instance groups\n\n- An **instance template** fixes the machine type, image, disks and metadata. A MIG makes identical VMs from it.\n- **Autoscaling** on CPU, load balancer use, a Cloud Monitoring metric, or a schedule (for a known sale).\n- **Autohealing**: a health check recreates a VM that stops answering.\n- **Regional MIG**: VMs spread over zones. **Rolling updates** replace VMs a few at a time with a new template; a canary can run a second template on a few VMs.\n- Stateful MIGs keep disks and names for apps that need them.\n\n### Spot or standard\n\n- **Spot VMs** may stop at any time (with about 30 seconds notice). Use for batch, CI runners and the extra workers of a fleet.\n- Keep a base of standard VMs for steady load and add Spot for the peak.\n\n### Keeping VMs patched\n\n- **VM Manager**: OS patch management (patch jobs and schedules), OS inventory and OS policies, through the agent.\n- Bake images with the latest patches and roll them out by updating the MIG template.\n\n### VMware workloads\n\n- **Google Cloud VMware Engine** runs your vSphere environment on dedicated nodes, with the same VMware tools. Its networks connect to your VPC.\n\n> [!trap] Exam traps\n> Patching VMs of a MIG by hand. Change the template and roll it out.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'traffic doubles every Black Friday at 9 a.m.' | MIG with scheduled autoscaling |\n| 'VMs keep restarting behind the load balancer' | Health check or firewall for the health-check ranges |",
        },
        {
          title: 'GKE: Autopilot or Standard, scaling and networking',
          body: "### Modes\n\n- **Autopilot**: Google manages nodes; you pay for pod requests. Good default.\n- **Standard**: you manage node pools (machine types, GPUs, Spot nodes, custom kernels).\n- **Regional clusters** run the control plane and nodes in three zones.\n\n### Scaling\n\n- **Horizontal Pod Autoscaler**: more pods on CPU, memory or custom metrics.\n- **Vertical Pod Autoscaler**: right-size requests.\n- **Cluster autoscaler** (Standard) or Autopilot adds nodes when pods cannot fit.\n- **Spot pods or Spot node pools** for fault-tolerant work.\n\n### Networking and security\n\n- **VPC-native** clusters give pods VPC IPs (alias ranges). Plan pod and service ranges.\n- **Private nodes** have no external IPs; reach the control plane through a private endpoint.\n- **Gateway API or Ingress** creates Google load balancers for services.\n- **Workload Identity Federation for GKE**: pods act as IAM principals with no keys.\n- **Fleets and GKE Enterprise**: manage many clusters, in the cloud and on premises (Google Distributed Cloud), with Config Sync and Policy Controller.\n\n> [!trap] Exam traps\n> Storing a service account key in a Kubernetes secret instead of Workload Identity Federation.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'no node management' | GKE Autopilot |\n| 'consistent policy for clusters on premises and in the cloud' | GKE Enterprise fleets |",
        },
        {
          title: 'Serverless compute and infrastructure as code',
          body: "### Cloud Run\n\n- **Services** answer requests; **jobs** run to completion; **worker pools** pull work.\n- **Concurrency**: one instance takes many requests at once (default 80, up to 1000). Raise it to cut cost, lower it for heavy requests.\n- **Min instances** remove cold starts; **max instances** protect a database behind it.\n- **Direct VPC egress** or a Serverless VPC Access connector reaches private IPs (Cloud SQL, Memorystore).\n- Traffic splits between **revisions** give canary releases and instant rollback.\n\n### Cloud Run functions\n\n- One function per event: Pub/Sub, Cloud Storage, Eventarc, HTTP. Built and run on Cloud Run.\n\n### Orchestration and configuration\n\n- Write infrastructure as code: **Terraform** (or **Infrastructure Manager**, which runs Terraform for you).\n- Configure VMs with startup scripts, images, or OS policies; configure clusters with Config Sync.\n- Keep configuration in Git, review it, and apply it through a pipeline, not by hand.\n\n> [!trap] Exam traps\n> Cloud Run reaching a private Cloud SQL IP with no VPC egress set up.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'run a container nightly until it finishes' | Cloud Run jobs |\n| 'avoid cold starts for the checkout API' | Min instances |",
        },
      ],
      keyPoints: [
        {
          point:
            'A MIG gives identical VMs from a template, with autoscaling, autohealing and rolling updates; patch by changing the template or with VM Manager.',
          check: {
            type: 'order',
            prompt: 'Put the steps of a safe OS update for a managed instance group in order.',
            steps: [
              'Build a new image with the patches',
              'Create a new instance template that uses it',
              'Start a rolling update on a few VMs first',
              'Watch health checks, then finish the rollout',
            ],
            why: 'A MIG is changed through its template. A rolling update with a small first step limits the blast radius of a bad image.',
          },
        },
        {
          point:
            'GKE Autopilot removes node work; Standard gives node control. Workload Identity Federation replaces keys in pods.',
          check: {
            type: 'choice',
            prompt:
              'Pods in GKE must read a Cloud Storage bucket. The security team bans downloaded service account keys. What do you do?',
            options: [
              'Use Workload Identity Federation for GKE, and grant the Kubernetes service account access to the bucket',
              'Put a key file in a Kubernetes secret',
              'Give the node service account Storage Admin on the project',
              'Make the bucket public and filter by IP',
            ],
            answers: [0],
            why: 'Workload Identity Federation lets each pod use its own identity with no key. Node-wide roles give every pod the access, and public buckets break the rules.',
          },
        },
        {
          point:
            'Cloud Run scales on requests and concurrency; min instances stop cold starts; VPC egress reaches private IPs.',
          check: {
            type: 'choice',
            prompt:
              'A Cloud Run service must connect to a Cloud SQL instance that has only a private IP. What is needed?',
            options: [
              'Direct VPC egress (or a Serverless VPC Access connector) into the VPC',
              'A public IP on the Cloud SQL instance',
              'Cloud NAT on the Cloud Run service',
              'A higher max instances setting',
            ],
            answers: [0],
            why: 'Cloud Run needs a path into the VPC to reach private IPs: Direct VPC egress or a connector. Cloud NAT is for outbound internet traffic.',
          },
        },
      ],
    },
    {
      slug: 'ml-workflows',
      code: '2.4',
      title: 'End-to-end ML workflows on the Agent Platform',
      mission:
        'KnightMotives trains driving models on huge sensor datasets and must retrain them each week. Build a repeatable ML workflow, and pick the right accelerators and consumption model.',
      concepts: [
        {
          title: 'The ML lifecycle and Agent Platform Pipelines',
          body: "### The Agent Platform\n\nGemini Enterprise Agent Platform is the new name (April 2026) for Vertex AI. Older docs, questions and code still say Vertex AI. The parts for classic ML keep their roles:\n\n- **Data**: BigQuery and Cloud Storage as sources; **Feature Store** to serve the same features online and offline.\n- **Train**: AutoML for tabular, image or text data with no code; **custom training** with your own container and framework.\n- **Track**: experiments, metadata, and the **Model Registry** for versions.\n- **Serve**: online prediction **endpoints** (autoscaling, traffic split between model versions) and **batch prediction**.\n- **Watch**: **model monitoring** for skew and drift.\n\n### Pipelines\n\n- **Agent Platform Pipelines** (Vertex AI Pipelines) runs Kubeflow Pipelines or TFX definitions, serverless.\n- A pipeline makes the lifecycle repeatable: ingest → validate → train → evaluate → register → deploy, with a gate that deploys only if the new model is better.\n- Trigger it on a schedule, on new data, or from CI/CD.\n\n### Data integration\n\n- Keep training data where it lives: read from BigQuery directly, or from Cloud Storage files.\n- Use Dataflow to clean and join data at scale before training.\n\n> [!trap] Exam traps\n> Retraining by running notebooks by hand each week. Use a pipeline.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'automate retraining and deployment' | Agent Platform Pipelines |\n| 'same features in training and serving' | Feature Store |",
        },
        {
          title: 'AI Hypercomputer, accelerators and consumption models',
          body: "### Hardware\n\n- **GPUs** (NVIDIA, on A-series and G-series machines): flexible, wide framework support.\n- **TPUs**: Google's chips for large training and serving, very efficient for big matrix work (JAX, PyTorch/XLA, TensorFlow).\n- **AI Hypercomputer** combines the chips with fast networking, storage (Cloud Storage FUSE, Managed Lustre, Hyperdisk ML) and software (GKE, Slurm through Cluster Toolkit) for large jobs.\n\n### Where to run\n\n- **Agent Platform custom training** or serving: managed, least operations.\n- **GKE** with GPU or TPU node pools: control and sharing across teams.\n- **Cloud Run** with GPUs: serverless inference for models that fit one GPU, scaling to zero.\n- **Cloud Run functions** for small glue steps around the pipeline.\n\n### Consumption models\n\n| Need | Choose |\n|---|---|\n| Steady, long-running use | Committed use discounts or reservations |\n| A big job that can wait for capacity | Dynamic Workload Scheduler (Flex-start) |\n| A fixed training window | Calendar-mode reservations |\n| Fault-tolerant, lowest price | Spot GPUs or TPUs with checkpoints |\n| Short tests | On-demand |\n\n> [!trap] Exam traps\n> Spot accelerators for a training job that cannot checkpoint.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'train a very large model efficiently on Google hardware' | TPUs on AI Hypercomputer |\n| 'GPUs for a batch job, start time flexible' | Dynamic Workload Scheduler, Flex-start |",
        },
      ],
      keyPoints: [
        {
          point:
            'Agent Platform (formerly Vertex AI) Pipelines make the ML lifecycle repeatable, from data to a gated deployment.',
          check: {
            type: 'order',
            prompt: 'Put the steps of a retraining pipeline in order.',
            steps: [
              'Read and validate the new data',
              'Train the model',
              'Evaluate it against the current model',
              'Register it and deploy only if it is better',
            ],
            why: 'A pipeline validates data first, trains, compares with the current model, and gates the deployment on the result.',
          },
        },
        {
          point:
            'Pick hardware and a consumption model by job: TPUs or GPUs; CUDs for steady use, Flex-start for flexible jobs, Spot with checkpoints.',
          check: {
            type: 'choice',
            prompt:
              'A team needs 64 GPUs for a two-day fine-tuning job next month. The start time can move by a few days, and cost matters.',
            options: [
              'Dynamic Workload Scheduler with Flex-start',
              'A 3-year committed use discount on 64 GPUs',
              'On-demand GPUs started today and left running',
              'Cloud Run functions',
            ],
            answers: [0],
            why: 'Flex-start queues the job until the capacity is free, at a lower price, which suits a flexible start. A 3-year commitment is for steady use.',
          },
        },
      ],
    },
    {
      slug: 'prebuilt-ai',
      code: '2.5',
      title: 'Prebuilt AI APIs and models on the Agent Platform',
      mission:
        'Cymbal Retail wants product descriptions, image variants, a shopping assistant and smarter search, this quarter, with no data-science team. Assemble it from prebuilt AI.',
      concepts: [
        {
          title: 'The Google AI APIs: pick by data type',
          body: "### By data type\n\n| Data | Prebuilt choice | Typical use |\n|---|---|---|\n| Images | Cloud Vision API | Labels, text (OCR), faces, SafeSearch for unsafe content |\n| Images to make or edit | Imagen | New images, variants, background change, text overlays |\n| Video | Video Intelligence API | Labels, shot changes, explicit content, text |\n| Video to make | Veo | Generate short videos |\n| Speech | Speech-to-Text (Chirp models), Text-to-Speech | Transcripts, voices |\n| Text | Natural Language API, Translation API | Entities, sentiment, translation |\n| Documents | Document AI | Forms, invoices, IDs to structured data |\n| Search | Vertex AI Search, and AI Commerce Search for retail (formerly Search for commerce) | Search and recommendations over your own content and products |\n| Conversation | Conversational Agents (Dialogflow CX), Gemini Enterprise for Customer Experience (formerly Customer Engagement Suite) | Virtual agents for chat and voice, contact centre |\n\n### When to choose a prebuilt API\n\n- The task is common and the API does it well enough.\n- You have no labelled data, or no ML team.\n- Move to a Gemini model when the task needs reasoning across types, or a custom prompt.\n\n> [!trap] Exam traps\n> Training an image classifier to detect unsafe images, when SafeSearch already does it.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'extract fields from scanned invoices' | Document AI |\n| 'customers search the catalogue in natural language' | Vertex AI Search for commerce |",
        },
        {
          title: 'Gemini Enterprise, agents and NotebookLM',
          body: "### Gemini Enterprise\n\n**Gemini Enterprise** (it took over Google Agentspace in late 2025) is the workplace product for employees:\n\n- A chat assistant grounded on company data, through connectors to Drive, SharePoint, Jira, Salesforce and more, with the user's own permissions.\n- **Agents**: prebuilt ones (research, idea generation) and agents your teams build and publish.\n- **NotebookLM Enterprise**: notebooks that answer only from the sources you add, with citations. Good for a team that studies one set of documents.\n\n### Building your own agents\n\n- The Agent Platform gives the **Agent Development Kit** (code), **Agent Studio** (low code) and **Agent Garden** (samples).\n- **Agent Runtime** (formerly Agent Engine) hosts, scales and secures agents in production.\n- Ground agents with RAG on your data; give them tools (APIs) with the least privilege.\n\n### Choose\n\n- Employees need answers from internal documents → Gemini Enterprise or NotebookLM Enterprise.\n- Customers need a branded assistant in your app → your own agent, or Conversational Agents, on the Agent Platform.\n\n> [!trap] Exam traps\n> Building a custom internal search bot when Gemini Enterprise with connectors meets the need.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'employees ask questions across Drive and SharePoint' | Gemini Enterprise |\n| 'analysts study a fixed set of reports with citations' | NotebookLM Enterprise |",
        },
        {
          title: 'Integrating models from Model Garden',
          body: "### What Model Garden holds\n\n- **Google models**: Gemini, Imagen, Veo, Chirp, Gemma (open).\n- **Partner models** as a managed API (for example Anthropic Claude, Mistral).\n- **Open models** (Llama, Gemma and others) that you deploy to an endpoint or GKE.\n\n### How to use a model\n\n1. Try it in the console with sample prompts.\n2. Call it as a **managed API** (pay per token) or **deploy** it to your own endpoint (pay for the machine).\n3. Improve results with **prompt design**, then **grounding/RAG**, then **tuning** only if needed.\n4. **Evaluate** with a fixed test set before you switch models.\n\n### Pick a model\n\n- Quality against cost and latency: smaller models (Flash, Flash-Lite) for high volume.\n- Data rules: where the model runs and what it logs.\n- Licences of open models.\n\n> [!trap] Exam traps\n> Fine-tuning before trying prompt changes and grounding.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'compare several third-party and open models' | Model Garden |\n| 'host an open model on our own infrastructure' | Deploy from Model Garden to an endpoint or GKE |",
        },
      ],
      keyPoints: [
        {
          point:
            'Pick a prebuilt API by data type: Vision, Video Intelligence, Speech, Natural Language, Translation, Document AI, Search, Conversational Agents.',
          check: {
            type: 'match',
            prompt: 'Match each need to the prebuilt service.',
            pairs: [
              [
                'Flag unsafe images that users upload',
                'Cloud Vision API (SafeSearch)',
                'vertex-ai',
              ],
              ['Turn scanned claim forms into fields', 'Document AI', 'document-ai'],
              ['Make colour variants of a product photo', 'Imagen'],
              ['Transcribe call recordings', 'Speech-to-Text'],
            ],
            why: 'Each prebuilt service covers a common task for one data type, with no model to train.',
          },
        },
        {
          point:
            'Gemini Enterprise serves employees with grounded chat, agents and NotebookLM; build customer agents on the Agent Platform.',
          check: {
            type: 'choice',
            prompt:
              'Employees want one place to ask questions across Google Drive, Jira and SharePoint, and see only what they are allowed to see. What fits?',
            options: [
              'Gemini Enterprise with connectors to those sources',
              'A custom chatbot that copies all files into one public bucket',
              'The Cloud Vision API',
              'A BigQuery dataset of every document',
            ],
            answers: [0],
            why: 'Gemini Enterprise connects to those sources and respects each user’s permissions. Copying files into one place breaks the permissions.',
          },
        },
        {
          point:
            'Model Garden holds Google, partner and open models. Prompt, then ground, then tune, and evaluate before you switch.',
          check: {
            type: 'order',
            prompt: 'Put the ways to improve a model’s answers in the order to try them.',
            steps: ['Improve the prompt', 'Ground the model on your data (RAG)', 'Tune the model'],
            why: 'Prompting is cheapest and fastest, grounding adds your facts with no training, and tuning costs the most.',
          },
        },
      ],
    },
  ],
};
