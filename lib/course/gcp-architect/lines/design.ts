/**
 * Cloud Architect course, line 1: Designing and planning a cloud solution
 * architecture. Section 1 of the exam guide, about 25% of the exam.
 *
 * Original text, written for this course. Edit it here; the rules are in
 * lib/course/gcp-architect/README.md.
 */

import type { GcpLine } from '@/types/gcp';

export const line: GcpLine = {
  slug: 'design',
  number: 1,
  title: 'Designing and planning a cloud solution architecture',
  short: 'Design & plan',
  weight: 25,
  hue: 1,
  intro:
    'Turn business goals and technical requirements into a design: what to build or buy, how available and fast it must be, which network, storage and compute to pick, how to migrate, and how the design grows.',
  boss: {
    title: 'The Architecture Review Board',
    story:
      'Five senior architects read your design and ask why. Every answer must name the requirement that decided it.',
  },
  stations: [
    {
      slug: 'business-requirements',
      code: '1.1',
      title: 'Designing for business requirements',
      mission:
        'Cymbal Retail wants to "move to the cloud and use AI". Turn that sentence into requirements, success measures and a design that the CFO and the CTO both sign.',
      concepts: [
        {
          title: 'From business goals to requirements and success measures',
          body: '### Two kinds of requirement\n\n- **Functional**: what the system does. "A customer can search the catalogue in plain language."\n- **Non-functional**: how well it does it. Availability, latency, throughput, security, compliance, cost, operability. Most exam answers turn on a non-functional requirement.\n\n### Read the case for the deciding words\n\n- "Global customers", "reduce latency to all customers" → global load balancing, a CDN, a multi-region database.\n- "Minimise operations", "small team" → managed or serverless services.\n- "Regulated", "health records", "EU data" → compliance controls and data location.\n- "Spiky traffic", "seasonal" → autoscaling and pay-per-use.\n\n### Success measures\n\n- **KPI**: a number the business watches, such as conversion rate, order time or call-centre cost.\n- **ROI**: (benefit - cost) / cost over a period. Count the old costs that go away: data-centre leases, licences, staff time.\n- **SLI and SLO**: the technical measures that support a KPI, such as 99.9% of searches in under 300 ms.\n- Agree the measures before you design. You can then show the design worked.\n\n> [!trap] Exam traps\n> Picking the most powerful product when the case asks for the simplest one that meets the requirement.\n>\n> Ignoring a non-functional word, such as "existing team skills" or "no new hardware".\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| \'reduce operational overhead\' | Managed or serverless, not VMs you patch |\n| \'show the board the value\' | KPIs and ROI agreed up front |',
        },
        {
          title: 'Build, buy, modify or deprecate, and the cost model',
          body: "### Workload disposition\n\nFor each workload, choose one path:\n\n- **Buy** (SaaS or a managed product) when the work is not your advantage. Example: email, CRM, a managed database.\n- **Build** when it is your advantage and nothing fits.\n- **Modify**: change an existing system so it fits the cloud (replatform, refactor).\n- **Deprecate** or retire what nobody needs. It is the cheapest migration of all.\n\n### Cost optimisation from day one\n\n- **Pay for use**: serverless (Cloud Run, Cloud Run functions, BigQuery on-demand) bills only when it works.\n- **Rightsizing**: the recommender suggests smaller machine types from real use.\n- **Committed use discounts**: commit to an amount for 1 or 3 years. Resource-based CUDs save up to about 55% on 3 years; spend-based (flexible) CUDs cover many services.\n- **Sustained use discounts**: automatic on some machine families when a VM runs most of the month.\n- **Spot VMs**: up to about 91% off, can stop at any time. Good for batch and fault-tolerant work.\n- **Labels, budgets and billing export to BigQuery** show who spends what.\n\n### CapEx and OpEx\n\nThe cloud moves spend from CapEx (buy servers up front) to OpEx (pay each month). It helps cash flow and lets you stop paying when you stop using.\n\n> [!trap] Exam traps\n> Building a custom tool when a managed product meets the need.\n>\n> Committing to 3 years of capacity for a workload that is still changing.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'steady 24/7 load for years' | Committed use discounts |\n| 'interruptible batch, lowest cost' | Spot VMs |",
        },
        {
          title: 'Continuity, integration, data movement and trade-offs',
          body: "### Business continuity\n\n- **RTO** (recovery time objective): how long the business can be down.\n- **RPO** (recovery point objective): how much data, in time, it can lose.\n- Lower RTO and RPO cost more. Let the business choose them per system, not one value for all.\n\n### Integration with external systems\n\n- **Synchronous APIs**: a partner calls you now and waits. Put Apigee or API Gateway in front for keys, quotas and versions.\n- **Asynchronous events**: Pub/Sub decouples producer and consumer. A slow partner does not slow you.\n- **Files**: legacy partners send files. Land them in Cloud Storage and process them on an event.\n\n### Movement of data\n\n- Online: Storage Transfer Service, Database Migration Service, Datastream for change data capture.\n- Offline: Transfer Appliance when the network is too slow for the volume.\n- Moving data costs money (egress) and time. Keep compute near the data.\n\n### Trade-offs\n\nEvery design gives up something. Write down what and why: consistency against latency, cost against availability, managed simplicity against control.\n\n> [!trap] Exam traps\n> Giving every system the lowest RTO and RPO. The cost explodes for systems that do not need it.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'partner systems are slow and unreliable' | Pub/Sub between you and them |\n| 'can lose at most 5 minutes of orders' | RPO of 5 minutes: replication, not nightly backups |",
        },
      ],
      keyPoints: [
        {
          point:
            'Most answers turn on a non-functional requirement: availability, latency, cost, operations, security or compliance.',
          check: {
            type: 'choice',
            prompt:
              'A retailer has two engineers and wants a new product API live in four weeks. Traffic is low on weekdays and high during sales. What fits best?',
            options: [
              'Containers on Cloud Run, which scale to zero and need no servers to manage',
              'A regional managed instance group of VMs with a custom image',
              'A GKE Standard cluster with three node pools',
              'Bare metal servers in a colocation facility',
            ],
            answers: [0],
            why: 'The deciding words are "two engineers" and "spiky traffic". Cloud Run removes server work and bills per use. VMs and GKE Standard need more operations, and bare metal ignores the cloud brief.',
          },
        },
        {
          point:
            'Buy or use a managed product when the work is not your advantage. Retire what nobody needs.',
          check: {
            type: 'match',
            prompt: 'Match each workload to the disposition that fits.',
            pairs: [
              ['An old report nobody has opened in a year', 'Deprecate'],
              ['Email and calendar for staff', 'Buy (SaaS)'],
              ['The pricing engine that wins the company its deals', 'Build'],
              ['A Java app that runs well, but on an old app server', 'Modify (replatform)'],
            ],
            why: 'Retire unused systems, buy commodity work, build what makes you different, and modify what is valuable but not cloud-ready.',
          },
        },
        {
          point:
            'Pick a cost model per workload: CUDs for steady load, Spot for interruptible batch, serverless for spiky use.',
          check: {
            type: 'choice',
            prompt:
              'A rendering farm runs every night. Jobs can restart from a checkpoint. The goal is the lowest compute cost.',
            options: [
              'Spot VMs in a managed instance group',
              'A 3-year committed use discount on the machines',
              'Sole-tenant nodes',
              'Standard VMs with sustained use discounts',
            ],
            answers: [0],
            why: 'Restartable batch is the textbook case for Spot VMs, up to about 91% off. A 3-year commitment pays for idle daytime hours, and sole-tenant nodes cost more.',
          },
        },
        {
          point:
            'RTO is how long you may be down; RPO is how much data you may lose. Set them per system.',
          check: {
            type: 'choice',
            prompt:
              'The order system may lose no more than one minute of data and must be back within an hour. Which statement is right?',
            options: [
              'RPO is 1 minute and RTO is 1 hour',
              'RTO is 1 minute and RPO is 1 hour',
              'RPO and RTO are both 1 hour',
              'Nightly backups meet both targets',
            ],
            answers: [0],
            why: 'RPO measures data loss in time, RTO measures downtime. Nightly backups give an RPO of up to 24 hours.',
          },
        },
      ],
    },
    {
      slug: 'technical-requirements',
      code: '1.2',
      title: 'Designing for technical requirements',
      mission:
        'EHR Healthcare promises 99.9% availability and wants to stop the outages that spikes cause. Design for availability, scale, speed and recovery, and use the Well-Architected Framework to prove it.',
      concepts: [
        {
          title: 'The Well-Architected Framework and Gemini Cloud Assist',
          body: "### The six pillars\n\nThe Google Cloud Well-Architected Framework gives design principles in six pillars. The exam uses them as the lens for every answer.\n\n| Pillar | The question it asks |\n|---|---|\n| Operational excellence | Can we deploy, watch and fix it calmly? |\n| Security, privacy and compliance | Is access minimal and data protected? |\n| Reliability | Does it keep working when parts fail? |\n| Cost optimization | Do we pay only for value? |\n| Performance optimization | Is it fast enough as load grows? |\n| Sustainability | Does it use less energy and carbon? |\n\nThe framework also has views for some workload kinds, such as AI and ML, and some industries, such as financial services.\n\n### Gemini Cloud Assist\n\nGemini Cloud Assist is the AI helper in the Google Cloud console. It can:\n\n- Draft an architecture from a description (in Application Design Center) and explain it.\n- Investigate a problem: read logs, metrics and config, and suggest a likely cause.\n- Explain costs and suggest savings.\n\nTreat its output as a draft. A person checks it against the requirements.\n\n> [!trap] Exam traps\n> Treating sustainability as optional. The framework lists it as a pillar: prefer low-carbon regions when the latency allows.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'review the design against best practice' | Well-Architected Framework pillars |\n| 'help the team find why it failed, faster' | Gemini Cloud Assist investigations |",
        },
        {
          title: 'High availability and failover',
          body: "### Failure domains\n\n- **Zone**: one data-centre area. A zonal resource fails with its zone.\n- **Region**: three or more zones. Spread over zones to survive a zone loss.\n- **Multi-region**: survive a whole region. Costs more and needs data replication.\n\n### Availability adds up\n\n- One VM: about 99.9% (SLA). VMs across two or more zones: 99.99%.\n- Parts in a chain multiply: 99.9% × 99.9% ≈ 99.8%. Each dependency lowers the total.\n- Parts in parallel add availability: two independent 99% copies give about 99.99%.\n\n### Common HA building blocks\n\n- **Regional managed instance group** behind a load balancer, with autohealing health checks.\n- **GKE regional cluster**: control plane and nodes in three zones.\n- **Cloud SQL HA**: a standby in another zone, automatic failover. Enterprise Plus adds near-zero downtime maintenance.\n- **Spanner**: 99.99% regional, 99.999% multi-region, with automatic failover.\n- **Cloud Storage dual-region or multi-region** for objects.\n- **Global external Application Load Balancer** sends users to the nearest healthy backend.\n\n> [!trap] Exam traps\n> A zonal managed instance group for a 99.99% target.\n>\n> Failover that needs a person to run a script at 3 a.m.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'survive a zone failure' | Regional resources: regional MIG, regional GKE, Cloud SQL HA |\n| 'survive a region failure' | Multi-region data plus a global load balancer |",
        },
        {
          title: 'Scale, performance, latency, backup and recovery',
          body: "### Flexibility and scale\n\n- **Horizontal scale** (more copies) beats vertical scale (a bigger machine) for availability and range.\n- Autoscalers: managed instance groups (CPU, load balancer use, custom metrics, schedules), GKE (cluster autoscaler, HPA, VPA), Cloud Run (requests and concurrency).\n- Stateless app tiers scale freely. Keep state in a managed database, a cache or Cloud Storage.\n- Check **quotas** before a launch: CPUs, IP addresses, API calls.\n\n### Performance and latency\n\n- Put users near the service: global load balancing, Cloud CDN, regional copies of data.\n- Cache hot reads in Memorystore. Cache static content at the edge.\n- Choose the right database: Bigtable for single-digit millisecond key reads at scale, Spanner for global strong consistency.\n- Premium network tier carries traffic on Google's backbone; Standard tier is cheaper and uses the public internet more.\n\n### Backup and recovery\n\n- Backups protect against deletion and corruption; replication does not (it copies the mistake).\n- Use managed backups: Cloud SQL automated backups and point-in-time recovery, Compute Engine snapshots and machine images, **Backup and DR Service** with backup vaults that nobody can delete early.\n- Test restores. A backup you never restored is a hope, not a plan.\n\n> [!trap] Exam traps\n> Calling a read replica a backup.\n>\n> Scaling vertically to meet a growth requirement.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'traffic spikes overload the servers' | Autoscaling stateless tiers |\n| 'protect against an accidental delete' | Backups with retention, not replicas |",
        },
      ],
      keyPoints: [
        {
          point:
            'The Well-Architected Framework has six pillars: operational excellence, security, reliability, cost, performance and sustainability.',
          check: {
            type: 'choice',
            prompt:
              'Which of these is NOT a pillar of the Google Cloud Well-Architected Framework?',
            options: [
              'Vendor neutrality',
              'Sustainability',
              'Operational excellence',
              'Cost optimization',
            ],
            answers: [0],
            why: 'The pillars are operational excellence, security (with privacy and compliance), reliability, cost optimization, performance optimization and sustainability.',
          },
        },
        {
          point:
            'Spread over zones to survive a zone, over regions to survive a region. A chain of parts multiplies its availabilities.',
          check: {
            type: 'choice',
            prompt:
              'A web tier must survive the loss of one zone with no manual step. What do you deploy?',
            options: [
              'A regional managed instance group with autohealing, behind a load balancer',
              'One large VM with a nightly snapshot',
              'A zonal managed instance group with autoscaling',
              'Two VMs in the same zone with a shared persistent disk',
            ],
            answers: [0],
            why: 'A regional MIG spreads VMs over zones and the load balancer stops sending traffic to the lost zone. The other designs all live in one zone.',
          },
        },
        {
          point:
            'Scale out stateless tiers and keep state in managed stores. Replicas are not backups.',
          check: {
            type: 'choice',
            prompt:
              'A developer drops a table in the production Cloud SQL database. What lets you get the data back with the least loss?',
            options: [
              'Point-in-time recovery to just before the drop',
              'Promote the cross-region read replica',
              'Fail over to the HA standby',
              'Restore last week’s export',
            ],
            answers: [0],
            why: 'Replicas and the HA standby copy the drop at once. Point-in-time recovery restores to a moment before it. A weekly export loses up to a week.',
          },
        },
      ],
    },
    {
      slug: 'network-storage-compute',
      code: '1.3',
      title: 'Designing network, storage and compute resources',
      mission:
        'Altostrat runs media on GKE, keeps files in Cloud Storage and wants AI features. Pick the right compute, storage, database, network and AI building blocks, and say why each one fits.',
      concepts: [
        {
          title: 'Choosing compute: VMs, GKE, Cloud Run and functions',
          body: "### Start from the least work\n\n1. **Cloud Run functions**: one small function on an event (a file lands, a message arrives).\n2. **Cloud Run**: any container that answers HTTP or runs a job. Scales to zero, bills per use.\n3. **GKE Autopilot**: Kubernetes without node management. Pay per pod.\n4. **GKE Standard**: you manage node pools. Use for special nodes, daemons or deep control.\n5. **Compute Engine**: full VMs. Use for lift-and-shift, special OS or licences, or software that needs a whole machine.\n\nApp Engine still runs, but new designs usually choose Cloud Run.\n\n### Choosing machines\n\n- **Machine families**: general purpose (E2, N2, N4, C3, C4), compute optimised (C2, H3), memory optimised (M3), accelerator optimised (A3, A4, G2) for GPUs.\n- **Custom machine types**: pick the exact vCPU and memory. Good when a licence counts cores.\n- **Spot VMs**: deep discount, can stop at any time.\n- **Sole-tenant nodes**: a physical server only for you, for licences or isolation rules.\n- **TPUs** for large training and serving of models.\n\n> [!trap] Exam traps\n> Choosing GKE Standard for one small stateless web service.\n>\n> Choosing Spot VMs for a database that must not stop.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'container, HTTP, scale to zero' | Cloud Run |\n| 'licence is per physical core' | Sole-tenant nodes, bring your own licence |",
        },
        {
          title: 'Choosing storage and databases',
          body: "### Storage types\n\n- **Object**: Cloud Storage. Files, media, backups, data-lake files. Classes Standard, Nearline (30-day minimum), Coldline (90-day), Archive (365-day). Autoclass moves objects for you.\n- **File**: Filestore (NFS) for apps that need a shared file system. Parallelstore and Managed Lustre for high-performance computing and AI.\n- **Block**: Persistent Disk and Hyperdisk for VM disks. Regional disks copy across two zones.\n\n### Databases\n\n| Need | Choose |\n|---|---|\n| Relational, one region, MySQL / PostgreSQL / SQL Server | Cloud SQL |\n| PostgreSQL with high performance and analytics | AlloyDB |\n| Relational, global, strong consistency, huge scale | Spanner |\n| Documents for mobile and web apps | Firestore |\n| Wide-column, very high throughput, time series and IoT | Bigtable |\n| In-memory cache | Memorystore (Valkey, Redis, Memcached) |\n| Analytics warehouse | BigQuery |\n\n> [!trap] Exam traps\n> BigQuery as the database behind an app that writes single rows all day.\n>\n> Cloud SQL for a global app that needs writes in many regions.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'petabytes of sensor readings, read by key' | Bigtable |\n| 'global inventory, strongly consistent' | Spanner |",
        },
        {
          title: 'Cloud-native networking and hybrid integration',
          body: "### VPC basics\n\n- A **VPC network** is global. Its **subnets** are regional. Firewall rules and routes belong to the network.\n- **Shared VPC**: one host project owns the network; service projects use its subnets. Central network team, separate app teams.\n- **VPC Network Peering**: joins two VPCs privately. It is not transitive, and the IP ranges must not overlap.\n- **Private Service Connect**: reach a service (Google APIs, a partner, another team) through a private IP in your own VPC.\n- **Private Google Access** lets VMs with no external IP reach Google APIs. **Cloud NAT** gives them outbound internet.\n\n### Load balancers in one line each\n\n- Global external Application LB: HTTP(S), global anycast IP, Cloud CDN, Cloud Armor.\n- Regional external or internal Application LB: HTTP(S) in one region, or inside the VPC.\n- Proxy Network LB: TCP with TLS offload, global or regional.\n- Passthrough Network LB: TCP/UDP, keeps the client IP, regional.\n\n### Hybrid and multicloud\n\n- **HA VPN**: encrypted tunnels over the internet, 99.99% with two tunnels. Quick and cheap.\n- **Dedicated Interconnect**: your own 10, 100 or 400 Gbps circuits at a Google colocation facility.\n- **Partner Interconnect**: through a provider, 50 Mbps to 50 Gbps.\n- **Cross-Cloud Interconnect**: a dedicated link to another cloud.\n- **Network Connectivity Center**: one hub that joins VPCs, VPN and Interconnect.\n- Containers: GKE uses VPC-native (alias IP) networking, so pods have real VPC addresses.\n\n> [!trap] Exam traps\n> Expecting peering to pass traffic from A to C through B.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'central network team, many app projects' | Shared VPC |\n| 'private, high bandwidth, predictable link to the data centre' | Dedicated Interconnect |",
        },
        {
          title: 'Choosing AI and data processing solutions',
          body: "### Generative AI building blocks\n\n- **Gemini models**: multimodal (text, images, audio, video, code). Pick a larger model for hard reasoning and a smaller, faster one (Flash, Flash-Lite) for volume and low cost.\n- **Model Garden**: one catalogue of Google, partner and open models (for example Gemma, Llama, Claude) to try, tune and deploy.\n- **Agent Platform** (named Vertex AI until April 2026): build, tune, evaluate and serve models and agents. Its agent tools (Agent Development Kit, Agent Studio, Agent Garden) succeed Agent Builder.\n- **AI Hypercomputer**: Google's system of TPUs, GPUs, storage, networking and software for big training and serving jobs.\n- **Grounding and RAG**: connect a model to your own data or to search, so answers cite real sources.\n\n### Choosing data processing\n\n| Need | Choose |\n|---|---|\n| SQL analytics on large data | BigQuery |\n| Batch and streaming pipelines, serverless | Dataflow |\n| Existing Spark or Hadoop jobs | Dataproc, or serverless Spark |\n| Messaging and events | Pub/Sub |\n| Workflow orchestration | Cloud Composer (Airflow) or Workflows |\n\n> [!trap] Exam traps\n> Training your own model when a prebuilt API or a foundation model with a prompt meets the need.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'try several open and partner models' | Model Garden |\n| 'answers must cite our own documents' | Grounding / RAG on your data |",
        },
      ],
      keyPoints: [
        {
          point:
            'Choose the least-managed compute that fits: functions, Cloud Run, GKE Autopilot, GKE Standard, then VMs.',
          check: {
            type: 'match',
            prompt: 'Match each workload to the compute that fits best.',
            pairs: [
              ['Resize an image when it lands in a bucket', 'Cloud Run functions', 'functions'],
              ['A stateless container API with spiky traffic', 'Cloud Run', 'cloud-run'],
              ['Forty microservices with a platform team', 'GKE', 'gke'],
              ['A licensed app that needs Windows Server', 'Compute Engine', 'compute-engine'],
            ],
            why: 'Events go to functions, single containers to Cloud Run, many services with a platform team to GKE, and OS-bound software to VMs.',
          },
        },
        {
          point:
            'Match the store to the access pattern: Cloud SQL and AlloyDB relational, Spanner global, Bigtable wide-column, Firestore documents, BigQuery analytics.',
          check: {
            type: 'choice',
            prompt:
              'A game stores player profiles for mobile clients that work offline and sync later. Which database fits?',
            options: ['Firestore', 'Bigtable', 'BigQuery', 'Spanner'],
            answers: [0],
            why: 'Firestore is a document database with mobile and web SDKs and offline sync. Bigtable and BigQuery are not app databases for mobile clients, and Spanner is more than this needs.',
          },
        },
        {
          point:
            'Shared VPC centralises the network; peering is private but not transitive; PSC reaches a service by a private IP.',
          check: {
            type: 'choice',
            prompt:
              'Network team A must own all firewall rules and subnets, while ten app teams deploy in their own projects. What do you use?',
            options: [
              'Shared VPC with a host project and ten service projects',
              'Ten VPCs joined by VPC Network Peering',
              'One project for all eleven teams',
              'HA VPN tunnels between ten VPCs',
            ],
            answers: [0],
            why: 'Shared VPC keeps the network in one host project that the network team controls, while app teams keep their own projects and billing.',
          },
        },
        {
          point:
            'Start AI with a foundation model, grounding or a prebuilt API; Model Garden holds Google, partner and open models.',
          check: {
            type: 'choice',
            prompt:
              'A support bot must answer from the company’s own policy documents and cite them. What is the first design to try?',
            options: [
              'A Gemini model grounded on the documents (retrieval-augmented generation)',
              'Train a new language model from scratch on the documents',
              'A keyword search page with no model',
              'Fine-tune a model on the documents and skip retrieval',
            ],
            answers: [0],
            why: 'Grounding gives current answers with sources, and needs no training. Training from scratch is costly, and a fine-tuned model alone cannot cite or stay current.',
          },
        },
      ],
    },
    {
      slug: 'migration-plan',
      code: '1.4',
      title: 'Creating a migration plan',
      mission:
        'EHR Healthcare must leave a data centre whose lease ends in nine months. Assess what is there, choose a path for each system, plan the network and the waves, and count the licence cost.',
      concepts: [
        {
          title: 'Assess first: Migration Center and dependencies',
          body: "### Discover and assess\n\n- **Migration Center** discovers servers and databases (with a discovery client or imported data), maps their use, and builds TCO and cost reports for Google Cloud.\n- Collect performance data over weeks, not one day, so month-end peaks show.\n- Map **dependencies**: which app calls which database and service. Move things that talk a lot together, in the same wave.\n\n### Plan the work\n\n1. Assess: inventory, dependencies, owners, licences.\n2. Plan: landing zone (organisation, folders, network, IAM, logging), waves, rollback.\n3. Deploy: move a wave, test, cut over.\n4. Optimise: rightsize, modernise, retire.\n\n### Pick a first wave\n\nStart with a low-risk, simple app that teaches the team. Do not start with the core database.\n\n> [!trap] Exam traps\n> Moving VMs before the landing zone (IAM, network, logging) exists.\n>\n> Sizing VMs from one quiet day of data.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'what do we have, and what will it cost on Google Cloud?' | Migration Center discovery and TCO |\n| 'which apps must move together?' | Dependency mapping |",
        },
        {
          title: 'Migration paths and tools',
          body: "### The paths\n\n- **Rehost** (lift and shift): move the VM as it is. Fast, few changes.\n- **Replatform** (lift and optimise): small changes, such as a managed database instead of a self-run one.\n- **Refactor / re-architect**: change the code to use cloud services, such as containers or serverless.\n- **Rebuild or replace**: write it again, or buy SaaS.\n- **Retain or retire**: keep it where it is for now, or switch it off.\n\n### The tools\n\n| Move | Tool |\n|---|---|\n| VMs from VMware, AWS, Azure or physical | Migrate to Virtual Machines |\n| VMs into containers | Migrate to Containers |\n| MySQL, PostgreSQL, SQL Server, Oracle | Database Migration Service |\n| Object and file data, online | Storage Transfer Service |\n| Hundreds of TB with a slow link | Transfer Appliance |\n| Warehouse SQL and data | BigQuery Migration Service and Data Transfer Service |\n| VMware as it is | Google Cloud VMware Engine |\n\n### Test and cut over\n\n- Run the new copy in parallel, compare results, then switch traffic.\n- Keep a rollback plan and the old system until the new one has proven itself.\n\n> [!trap] Exam traps\n> Rewriting every app before the lease ends. Rehost first when time is short, modernise later.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'data centre closes soon, minimal change' | Rehost with Migrate to Virtual Machines |\n| 'keep VMware tools and skills' | Google Cloud VMware Engine |",
        },
        {
          title: 'Network planning, licences and the money',
          body: "### Network planning\n\n- Plan IP ranges so they do not overlap with on-premises or other clouds.\n- Size the link: data volume ÷ bandwidth = transfer time. 100 TB over 1 Gbps takes about 10 days at full speed.\n- Put Interconnect or HA VPN in place before the waves that need it. Hybrid DNS (Cloud DNS forwarding) lets both sides find each other.\n\n### Software licences\n\n- **Pay-as-you-go images**: the licence is in the per-second price (Windows Server, SQL Server, RHEL, SLES).\n- **Bring your own licence (BYOL)**: some licences need **sole-tenant nodes**, because the licence counts physical cores.\n- Check the vendor terms: some licences bind to hardware or a cloud.\n\n### The financial impact\n\n- Compare a full **TCO**: hardware, data centre, power, staff, licences, against cloud run cost plus migration cost.\n- Running both sides during the move costs extra. Plan the overlap.\n- CapEx falls, OpEx rises. Committed use discounts lower OpEx once the load is known.\n\n> [!trap] Exam traps\n> Moving a core-licensed product to shared VMs and breaking the licence terms.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'licence tied to physical cores' | Sole-tenant nodes with BYOL |\n| 'IP ranges overlap with the data centre' | Re-plan ranges before peering or VPN |",
        },
      ],
      keyPoints: [
        {
          point:
            'Assess before you move: discover, map dependencies, and build the landing zone first.',
          check: {
            type: 'order',
            prompt: 'Put the migration phases in order.',
            steps: [
              'Assess: inventory, dependencies and TCO',
              'Plan: landing zone and waves',
              'Deploy: move a wave and cut over',
              'Optimise: rightsize and modernise',
            ],
            why: 'Google’s migration journey is assess, plan, deploy, optimise. The landing zone comes before the first VM.',
          },
        },
        {
          point:
            'Rehost when time is short, replatform for quick wins, refactor when the business needs cloud-native benefits.',
          check: {
            type: 'choice',
            prompt:
              'A data-centre lease ends in four months. There are 300 VMs on VMware and the team knows VMware well. What is the fastest safe path?',
            options: [
              'Google Cloud VMware Engine, or rehost with Migrate to Virtual Machines',
              'Rewrite every app as Cloud Run services',
              'Move every database to Spanner first',
              'Buy new hardware for another data centre',
            ],
            answers: [0],
            why: 'With little time, keep the platform the team knows or rehost. Modernise after the deadline. Rewrites and database changes take far longer.',
          },
        },
        {
          point:
            'Some licences need sole-tenant nodes; check transfer time and IP ranges before the move.',
          check: {
            type: 'choice',
            prompt:
              'You must move 400 TB of archives within two weeks. The site has a 500 Mbps link that is busy in the day. What do you use?',
            options: [
              'Transfer Appliance',
              'Storage Transfer Service over the link',
              'gcloud storage cp from one laptop',
              'Database Migration Service',
            ],
            answers: [0],
            why: '400 TB at 500 Mbps takes more than 70 days at full speed. Transfer Appliance ships the data physically. The other tools all use the slow link or are for databases.',
          },
        },
      ],
    },
    {
      slug: 'future-improvements',
      code: '1.5',
      title: 'Envisioning future solution improvements',
      mission:
        'KnightMotives wants a five-year plan, not only a migration. Design so the platform can take new products, new markets and new technology without a rebuild.',
      concepts: [
        {
          title: 'Cloud-first design and modernisation paths',
          body: "### Cloud-first principles\n\n- Prefer **managed and serverless** services: Google patches, scales and backs them up.\n- Build **loosely coupled** parts with clear APIs and events, so you can change one without the rest.\n- Treat infrastructure as **code**, so you can rebuild or copy an environment in minutes.\n- Design for **automation**: deploy, scale and heal without a person.\n\n### A modernisation path\n\n1. VMs moved as they are (rehost).\n2. Managed databases and Cloud Storage instead of self-run ones (replatform).\n3. Containers on GKE or Cloud Run (refactor).\n4. Event-driven and serverless parts, with AI features added through APIs.\n\nEach step pays for itself. You do not have to reach step 4 for every app.\n\n> [!trap] Exam traps\n> Locking a design to one machine type or one region when the business plans to grow.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'teams must release features independently' | Loosely coupled services with APIs |\n| 'rebuild an environment quickly' | Infrastructure as code |",
        },
        {
          title: 'Plan for new business needs and new technology',
          body: "### When the business changes\n\n- **New regions or markets**: data residency rules, latency, local languages. Choose services that run in many regions.\n- **New products**: APIs (Apigee) let partners and new apps use the same backend.\n- **More data and AI**: a governed data platform (BigQuery, Dataplex) makes new AI use cases cheap to start.\n- **Mergers**: an organisation with folders and policies takes in new teams cleanly.\n\n### When the cloud changes\n\n- Google releases new machine families, models and managed features often. Review the design each year.\n- Use the **Architecture Center** and the Well-Architected Framework for current patterns.\n- Record each big decision in an **architecture decision record (ADR)**: the context, the choice and what it gives up. A later team can then revisit it with facts.\n\n> [!trap] Exam traps\n> A design that only meets today's numbers when the case says the business grows fast every year.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'exponential growth year over year' | Autoscaling, managed services, no fixed capacity |\n| 'expand to new countries' | Multi-region services and data residency controls |",
        },
      ],
      keyPoints: [
        {
          point:
            'Cloud-first means managed services, loose coupling, infrastructure as code and automation.',
          check: {
            type: 'choice',
            prompt:
              'Which design best lets a company add new channels (app, partners, kiosks) over the next five years?',
            options: [
              'Backend services behind a managed API layer, with events between them',
              'One large application that each new channel connects to its database directly',
              'A copy of the whole system for each new channel',
              'Nightly file exports to each channel',
            ],
            answers: [0],
            why: 'An API layer and events let new channels reuse the backend without touching its database. Direct database access and copies make every change harder.',
          },
        },
        {
          point:
            'Record big decisions in ADRs and review the design as the business and the cloud change.',
          check: {
            type: 'choice',
            prompt:
              'A new team asks why the company chose Spanner over Cloud SQL three years ago. What should exist?',
            options: [
              'An architecture decision record with the context, the choice and the trade-offs',
              'The original Terraform files only',
              'A billing report from that year',
              'Nothing: decisions should be made again by each team',
            ],
            answers: [0],
            why: 'An ADR keeps the reason, not just the result, so a later team can check whether the reason still holds.',
          },
        },
      ],
    },
  ],
};
