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
          body: '### Two kinds of requirement\n\n- **Functional**: what the system does. "A customer can search the catalogue in plain language."\n- **Non-functional**: how well it does it. Availability, latency, throughput, security, compliance, cost, operability. Most exam answers turn on a non-functional requirement.\n\n### Read the case for the deciding words\n\n- "Global customers", "reduce latency to all customers" → global load balancing, a CDN, a multi-region database.\n- "Minimise operations", "small team" → managed or serverless services.\n- "Regulated", "health records", "EU data" → compliance controls and data location.\n- "Spiky traffic", "seasonal" → autoscaling and pay-per-use.\n\n### Success measures\n\n- **KPI**: a number the business watches, such as conversion rate, order time or call-centre cost.\n- **ROI**: (benefit - cost) / cost over a period. Count the old costs that go away: data-centre leases, licences, staff time.\n- **SLI and SLO**: the technical measures that support a KPI, such as 99.9% of searches in under 300 ms.\n- Agree the measures before you design. You can then show the design worked.\n\n### Requirements, constraints and wishes\n\nSort every line of a brief before you design:\n\n| Kind | What it is | Example |\n|---|---|---|\n| **Hard constraint** | Fixed by law, contract or physics. No trade is allowed. | Card data stays in the EU. A 99.99% SLA in a signed contract. |\n| **Requirement** | Measurable, and it decides the topology or the product. | RTO of 5 minutes. 200 ms p95 latency. |\n| **Goal or wish** | Important, but it does not pick the architecture. | A fresher web design. 15% lower cost. |\n\n- An availability target and an RTO decide how many zones and regions you need. A data-residency rule decides which regions you may use. A cost goal decides how you buy, not where you run.\n- When two answers both meet the functional need, the deciding word is a non-functional one or a constraint.\n\n### Make a vague goal measurable\n\n"Faster checkout" is not a requirement. "95% of checkout calls in under 300 ms, measured at the load balancer" is. Tie it to a business number: **unit cost** (cost per order, per stream or per patient record) shows value better than the total bill, because the total bill grows with the business.\n\n> [!trap] Exam traps\n> Picking the most powerful product when the case asks for the simplest one that meets the requirement.\n>\n> Ignoring a non-functional word, such as "existing team skills" or "no new hardware".\n>\n> Treating a wish ("modern look", "cut cost") as the thing that decides the topology. Availability, RTO, RPO and data location decide it.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| \'reduce operational overhead\' | Managed or serverless, not VMs you patch |\n| \'show the board the value\' | KPIs and ROI agreed up front |\n| \'which requirements constrain the topology\' | Availability target, RTO/RPO and data location |\n| \'prove the migration paid off\' | Unit cost and KPIs with a baseline taken before the move |',
        },
        {
          title: 'Build, buy, modify or deprecate, and the cost model',
          body: "### Workload disposition\n\nFor each workload, choose one path:\n\n- **Buy** (SaaS or a managed product) when the work is not your advantage. Example: email, CRM, a managed database.\n- **Build** when it is your advantage and nothing fits.\n- **Modify**: change an existing system so it fits the cloud (replatform, refactor).\n- **Deprecate** or retire what nobody needs. It is the cheapest migration of all.\n\n### Cost optimisation from day one\n\n- **Pay for use**: serverless (Cloud Run, Cloud Run functions, BigQuery on-demand) bills only when it works.\n- **Rightsizing**: the recommender suggests smaller machine types from real use.\n- **Committed use discounts**: commit to an amount for 1 or 3 years. Resource-based CUDs save up to about 55% on 3 years; spend-based (flexible) CUDs cover many services.\n- **Sustained use discounts**: automatic on some machine families when a VM runs most of the month.\n- **Spot VMs**: up to about 91% off, can stop at any time. Good for batch and fault-tolerant work.\n- **Labels, budgets and billing export to BigQuery** show who spends what.\n\n### CapEx and OpEx\n\nThe cloud moves spend from CapEx (buy servers up front) to OpEx (pay each month). It helps cash flow and lets you stop paying when you stop using.\n\n### Buy before you build, AI included\n\nGoogle sells finished products for common needs. Prefer them when the need is not your advantage:\n\n- Retail search and recommendations: **AI Commerce Search** (named Vertex AI Search for commerce until 2026).\n- Contact centre AI: **Gemini Enterprise for Customer Experience** (formerly Customer Engagement Suite).\n- Documents and forms: **Document AI**. Speech, translation and vision: the prebuilt AI APIs.\n- Build your own model only when your data and your use make it your advantage.\n\n### Discount types, side by side\n\n| Discount | How you get it | Typical saving | Fits |\n|---|---|---|---|\n| **Sustained use** | Automatic, on N1, N2, N2D, C2 and some others (not E2 or the newest families) | Up to about 20-30% | VMs that run most of the month, no commitment |\n| **Resource-based CUD** | Commit to vCPU and memory (or GPUs) in one region for 1 or 3 years | About 37% (1 year) to 55% (3 years), more for memory-optimised | A steady base load that will stay on VMs |\n| **Flexible (spend-based) CUD** | Commit to an hourly spend on Compute Engine, GKE and Cloud Run | About 28% (1 year) to 46% (3 years) | A steady spend that may change machine family or region |\n| **Service CUDs** | Commit spend on one service: Cloud SQL, AlloyDB, Spanner, Memorystore, BigQuery editions | Varies by service | A steady database or warehouse |\n| **Spot VMs** | Use spare capacity that can stop at any time | About 60-91% | Batch, CI runners, rendering, checkpointed training |\n\n- A CUD covers usage first. Sustained use discounts do not stack on the same usage.\n- Commit only to the base that will stay. Leave growth and peaks on demand with autoscaling.\n\n> [!trap] Exam traps\n> Building a custom tool when a managed product meets the need.\n>\n> Committing to 3 years of capacity for a workload that is still changing.\n>\n> Buying a three-year resource CUD for VMs that the roadmap moves to Cloud Run next year. A flexible CUD or no commitment fits better.\n>\n> Building a recommendation engine from scratch when the brief says \"small team\" and \"fast results\". Buy the managed product.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'steady 24/7 load for years' | Committed use discounts |\n| 'interruptible batch, lowest cost' | Spot VMs |\n| 'commit, but machine family and region may change' | Flexible (spend-based) CUD |\n| 'product search and recommendations, fast' | AI Commerce Search, not a custom model |",
        },
        {
          title: 'Continuity, integration, data movement and trade-offs',
          body: "### Business continuity\n\n- **RTO** (recovery time objective): how long the business can be down.\n- **RPO** (recovery point objective): how much data, in time, it can lose.\n- Lower RTO and RPO cost more. Let the business choose them per system, not one value for all.\n\n### Integration with external systems\n\n- **Synchronous APIs**: a partner calls you now and waits. Put Apigee or API Gateway in front for keys, quotas and versions.\n- **Asynchronous events**: Pub/Sub decouples producer and consumer. A slow partner does not slow you.\n- **Files**: legacy partners send files. Land them in Cloud Storage and process them on an event.\n\n### Movement of data\n\n- Online: Storage Transfer Service, Database Migration Service, Datastream for change data capture.\n- Offline: Transfer Appliance when the network is too slow for the volume.\n- Moving data costs money (egress) and time. Keep compute near the data.\n\n### Trade-offs\n\nEvery design gives up something. Write down what and why: consistency against latency, cost against availability, managed simplicity against control.\n\n### From RTO and RPO to a DR pattern\n\n| Pattern | Standby in the second site | RTO | RPO | Cost |\n|---|---|---|---|---|\n| **Backup and restore** | Only backups and IaC | Hours to days | Hours (the backup age) | Lowest |\n| **Cold standby** | Images and data copies, no running servers | Hours | Minutes to hours | Low |\n| **Warm standby** | A small copy runs, data replicates | Minutes | Seconds to minutes | Medium |\n| **Hot (active-active)** | Full capacity serves users in both | Near zero | Near zero | Highest |\n\nPick the cheapest pattern whose RTO and RPO meet the business numbers.\n\n### Reliable integration\n\n- Partners retry. Make each consumer **idempotent**: processing the same message twice must give the same result. Use a request id or a message id as a key.\n- Send messages that fail many times to a **dead-letter topic** for review. Do not drop them and do not block the queue.\n- **Change data capture**: Datastream reads database changes with low load on the source and lands them in BigQuery or Cloud Storage. A Dataflow step can mask or tokenise personal fields on the way.\n\n### Pick the right messenger\n\n| Need | Choose |\n|---|---|\n| Fan out one event to many independent consumers | **Pub/Sub** |\n| Call one handler at a controlled rate, with retries and scheduling | **Cloud Tasks** |\n| React to events from Google services (a file lands, a table changes) | **Eventarc** |\n| Run steps in order, with waits, branches and callbacks | **Workflows** |\n\nPub/Sub details that decide answers: **ordering keys** keep one customer's messages in order; **exactly-once delivery** is available for pull subscriptions; **seek** replays retained messages after a bad deploy; a **BigQuery subscription** writes messages straight into a table.\n\n> [!trap] Exam traps\n> Giving every system the lowest RTO and RPO. The cost explodes for systems that do not need it.\n>\n> Choosing active-active in two regions when the stated RTO is four hours. Warm standby or backup and restore meets it for much less.\n>\n> A consumer that charges a card again when Pub/Sub delivers a message twice. Pub/Sub is at-least-once by default: make consumers idempotent.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'partner systems are slow and unreliable' | Pub/Sub between you and them |\n| 'can lose at most 5 minutes of orders' | RPO of 5 minutes: replication, not nightly backups |\n| 'RTO of minutes, budget matters' | Warm standby |\n| 'replicate database changes to analytics with low source load' | Datastream (CDC), with Dataflow to mask fields |\n| 'call a partner API at most 10 times a second, with retries' | Cloud Tasks |\n| 'replay yesterday’s messages after a bug fix' | Pub/Sub seek on retained messages |",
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
        {
          point:
            'Hard constraints (law, data location, a contracted SLA) and the RTO and availability targets decide the topology. Wishes such as a new look or lower cost do not.',
          check: {
            type: 'choice',
            prompt:
              'A payments firm lists: card data must stay in the EU, 99.99% availability for the authorisation API, a refreshed web design, and 15% lower infrastructure cost. Which two items most decide the deployment topology? Choose two.',
            options: [
              'Card data must stay in the EU',
              '99.99% availability for the authorisation API',
              'A refreshed web design',
              '15% lower infrastructure cost',
            ],
            answers: [0, 1],
            why: 'Data location limits the regions you may use, and 99.99% needs a multi-zone or multi-region design. The web design and the cost goal shape the work, not where and how many copies run.',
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
          body: "### The six pillars\n\nThe Google Cloud Well-Architected Framework gives design principles in six pillars. The exam uses them as the lens for every answer.\n\n| Pillar | The question it asks |\n|---|---|\n| Operational excellence | Can we deploy, watch and fix it calmly? |\n| Security, privacy and compliance | Is access minimal and data protected? |\n| Reliability | Does it keep working when parts fail? |\n| Cost optimization | Do we pay only for value? |\n| Performance optimization | Is it fast enough as load grows? |\n| Sustainability | Does it use less energy and carbon? |\n\nThe framework also has views for some workload kinds, such as AI and ML, and some industries, such as financial services.\n\n### Gemini Cloud Assist\n\nGemini Cloud Assist is the AI helper in the Google Cloud console. It can:\n\n- Draft an architecture from a description (in Application Design Center) and explain it.\n- Investigate a problem: read logs, metrics and config, and suggest a likely cause.\n- Explain costs and suggest savings.\n\nTreat its output as a draft. A person checks it against the requirements.\n\n### Use the pillars to break a tie\n\nTwo answers often both work. Ask, in this order:\n\n1. Does one break a **constraint** (law, residency, SLA)? Drop it.\n2. Does one need **less operations** for the same result? Prefer it (operational excellence).\n3. Is one **cheaper** at the stated scale? Prefer it (cost optimisation).\n4. Does one **reduce risk** (no single point of failure, least privilege)? Prefer it.\n\n### Design and investigate with Cloud Assist\n\n- **Application Design Center** turns a description or a template into an architecture diagram and the Terraform to deploy it. The platform team can publish approved templates for app teams.\n- **Investigations**: start one from an alert, an incident or an error in the console. Cloud Assist reads the related logs, metrics, changes and configuration, and lists likely causes with evidence. The on-call engineer still decides and acts.\n\n> [!trap] Exam traps\n> Treating sustainability as optional. The framework lists it as a pillar: prefer low-carbon regions when the latency allows.\n>\n> Letting Gemini Cloud Assist change production on its own. It suggests; people and the pipeline apply.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'review the design against best practice' | Well-Architected Framework pillars |\n| 'help the team find why it failed, faster' | Gemini Cloud Assist investigations |\n| 'two options meet the need' | The one with less operations, lower cost and no single point of failure |\n| 'start triage from the alert itself' | Gemini Cloud Assist investigation |",
        },
        {
          title: 'High availability and failover',
          body: "### Failure domains\n\n- **Zone**: one data-centre area. A zonal resource fails with its zone.\n- **Region**: three or more zones. Spread over zones to survive a zone loss.\n- **Multi-region**: survive a whole region. Costs more and needs data replication.\n\n### Availability adds up\n\n- One VM: about 99.9% (SLA). VMs across two or more zones: 99.99%.\n- Parts in a chain multiply: 99.9% × 99.9% ≈ 99.8%. Each dependency lowers the total.\n- Parts in parallel add availability: two independent 99% copies give about 99.99%.\n\n### Common HA building blocks\n\n- **Regional managed instance group** behind a load balancer, with autohealing health checks.\n- **GKE regional cluster**: control plane and nodes in three zones.\n- **Cloud SQL HA**: a standby in another zone, automatic failover. Enterprise Plus adds near-zero downtime maintenance.\n- **Spanner**: 99.99% regional, 99.999% multi-region, with automatic failover.\n- **Cloud Storage dual-region or multi-region** for objects.\n- **Global external Application Load Balancer** sends users to the nearest healthy backend.\n\n### Service levels worth knowing\n\n| Service and setup | SLA |\n|---|---|\n| Compute Engine, instances in two or more zones | 99.99% |\n| Cloud SQL Enterprise Plus, HA | 99.99%, maintenance included |\n| Spanner regional / multi-region | 99.99% / 99.999% |\n| Bigtable replicated across regions, multi-cluster routing | 99.999% |\n| Cloud Storage Standard, multi-region or dual-region | 99.95% |\n| Cloud Run, GKE regional control plane | 99.95% |\n\nTo go above one region's SLA, run in two regions and route with a global load balancer or Cloud DNS.\n\n### Active-active or active-passive\n\n- **Active-active**: both regions serve users. The data layer must take writes in both (Spanner multi-region, Bigtable replication, Firestore multi-region) or route writes to one leader.\n- **Active-passive**: the second region waits. Replicate data (Cloud SQL cross-region replica, Cloud Storage dual-region with **turbo replication**, which targets an RPO of 15 minutes) and promote on failure.\n- **Cloud DNS routing policies** (failover, geolocation, weighted) with health checks move users when an endpoint fails.\n\n### Degrade gracefully\n\nWhen a dependency fails, serve a cached or read-only version instead of an error. A circuit breaker stops calls to a failing service so it can recover.\n\n> [!trap] Exam traps\n> A zonal managed instance group for a 99.99% target.\n>\n> Failover that needs a person to run a script at 3 a.m.\n>\n> Expecting a single-region design to reach 99.999%. Only a multi-region data layer and multi-region serving reach five nines.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'survive a zone failure' | Regional resources: regional MIG, regional GKE, Cloud SQL HA |\n| 'survive a region failure' | Multi-region data plus a global load balancer |\n| 'RPO of minutes for objects across regions' | Dual-region bucket with turbo replication |\n| 'both regions take writes, strongly consistent' | Spanner multi-region |",
        },
        {
          title: 'Scale, performance, latency, backup and recovery',
          body: "### Flexibility and scale\n\n- **Horizontal scale** (more copies) beats vertical scale (a bigger machine) for availability and range.\n- Autoscalers: managed instance groups (CPU, load balancer use, custom metrics, schedules), GKE (cluster autoscaler, HPA, VPA), Cloud Run (requests and concurrency).\n- Stateless app tiers scale freely. Keep state in a managed database, a cache or Cloud Storage.\n- Check **quotas** before a launch: CPUs, IP addresses, API calls.\n\n### Performance and latency\n\n- Put users near the service: global load balancing, Cloud CDN, regional copies of data.\n- Cache hot reads in Memorystore. Cache static content at the edge.\n- Choose the right database: Bigtable for single-digit millisecond key reads at scale, Spanner for global strong consistency.\n- Premium network tier carries traffic on Google's backbone; Standard tier is cheaper and uses the public internet more.\n\n### Backup and recovery\n\n- Backups protect against deletion and corruption; replication does not (it copies the mistake).\n- Use managed backups: Cloud SQL automated backups and point-in-time recovery, Compute Engine snapshots and machine images, **Backup and DR Service** with backup vaults that nobody can delete early.\n- Test restores. A backup you never restored is a hope, not a plan.\n\n### Backups an attacker cannot delete\n\n- **Backup and DR Service** stores backups of VMs, disks, Cloud SQL, Filestore and some databases in a **backup vault**. The vault enforces a minimum retention: nobody, not even a project owner, can delete a backup early.\n- Keep the vault in a **separate project** with separate admins. A stolen admin account in the app project then cannot remove the backups. Restore into the same project or another one.\n- **Cloud SQL**: automated backups plus point-in-time recovery from the logs. Keep backups after the instance is deleted (retained backups), and add a cross-region replica for regional DR.\n- **Backup for GKE** protects cluster resources and persistent volumes.\n\n### Plan capacity for known peaks\n\n- Raise **quotas** weeks before a launch.\n- **Reservations** (and future reservations) hold VM or GPU capacity in a zone for a date, so a sale or a training run gets the machines it needs.\n- Load test at the expected peak, plus a margin, before the event.\n\n> [!trap] Exam traps\n> Calling a read replica a backup.\n>\n> Scaling vertically to meet a growth requirement.\n>\n> Backups kept in the same project, with the same admins as production. One stolen account can delete both.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'traffic spikes overload the servers' | Autoscaling stateless tiers |\n| 'protect against an accidental delete' | Backups with retention, not replicas |\n| 'ransomware must not delete the backups' | Backup vault with enforced retention, in a separate project |\n| 'guaranteed GPUs for a fixed date' | Future reservation or Calendar mode |",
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
        {
          point:
            'Keep backups in a vault with enforced retention, in a separate project with separate admins. Above one region’s SLA, run in two regions.',
          check: {
            type: 'choice',
            prompt:
              'After a ransomware scare, a company wants backups that no project owner can delete early, and restores into a clean project. What should it use?',
            options: [
              'Backup and DR Service with a backup vault that enforces minimum retention, managed from a separate project',
              'Snapshot schedules in each project with 30-day retention',
              'Cloud SQL read replicas in another zone',
              'A nightly copy to a bucket in the same project',
            ],
            answers: [0],
            why: 'A vault enforces retention that even owners cannot shorten, and a separate project keeps one stolen admin account from reaching both. Snapshots in the same project and replicas do not meet the rule.',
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
          body: "### Start from the least work\n\n1. **Cloud Run functions**: one small function on an event (a file lands, a message arrives).\n2. **Cloud Run**: any container that answers HTTP or runs a job. Scales to zero, bills per use.\n3. **GKE Autopilot**: Kubernetes without node management. Pay per pod.\n4. **GKE Standard**: you manage node pools. Use for special nodes, daemons or deep control.\n5. **Compute Engine**: full VMs. Use for lift-and-shift, special OS or licences, or software that needs a whole machine.\n\nApp Engine still runs, but new designs usually choose Cloud Run.\n\n### Choosing machines\n\n- **Machine families**: general purpose (E2, N2, N4, C3, C4), compute optimised (C2, H3), memory optimised (M3), accelerator optimised (A3, A4, G2) for GPUs.\n- **Custom machine types**: pick the exact vCPU and memory. Good when a licence counts cores.\n- **Spot VMs**: deep discount, can stop at any time.\n- **Sole-tenant nodes**: a physical server only for you, for licences or isolation rules.\n- **TPUs** for large training and serving of models.\n\n### Cloud Run, in detail\n\n- **Concurrency**: one instance serves up to 80 requests at once by default, up to 1,000. Set 1 for code that is not thread-safe.\n- **Request timeout**: up to 60 minutes. HTTP/2 streaming, server-streaming **gRPC** and WebSockets work, so long streams are fine.\n- **Minimum instances** keep warm copies and remove cold starts; 0 means no cost when idle. **Maximum instances** protect a database behind the service.\n- **Cloud Run jobs** run to completion, not on a request: up to 10,000 parallel **tasks**, each with its own index, and a task timeout of up to 7 days. Use them for batch work such as nightly exports or splitting a large file.\n- **GPUs** (NVIDIA L4) attach to a service for model inference that scales to zero.\n- Cloud Run functions run on Cloud Run. Pick a function for one small event handler, a service for a full container.\n\n### What GKE Autopilot does not allow\n\nAutopilot manages the nodes, so it limits what a pod may do:\n\n- No **privileged** pods and no host access (except partner tools that Google allows). An eBPF or packet-capture DaemonSet with host networking needs **GKE Standard**.\n- No **Windows** node pools: Windows containers need GKE Standard.\n- No SSH to nodes and no custom node images.\n\nAutopilot does run GPUs and TPUs, and compute classes choose the machine series.\n\n> [!trap] Exam traps\n> Choosing GKE Standard for one small stateless web service.\n>\n> Choosing Spot VMs for a database that must not stop.\n>\n> Cloud Run functions for a 20-minute gRPC stream. A Cloud Run service with a longer timeout fits; functions are for short event handlers.\n>\n> GKE Autopilot for a privileged DaemonSet with host networking, or for Windows containers. Both need GKE Standard.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'container, HTTP, scale to zero' | Cloud Run |\n| 'licence is per physical core' | Sole-tenant nodes, bring your own licence |\n| 'privileged DaemonSet or Windows containers' | GKE Standard with separate node pools |\n| 'batch split into many parallel pieces, no server' | Cloud Run jobs with parallel tasks |",
        },
        {
          title: 'Choosing storage and databases',
          body: "### Storage types\n\n- **Object**: Cloud Storage. Files, media, backups, data-lake files. Classes Standard, Nearline (30-day minimum), Coldline (90-day), Archive (365-day). Autoclass moves objects for you.\n- **File**: Filestore (NFS) for apps that need a shared file system. Parallelstore and Managed Lustre for high-performance computing and AI.\n- **Block**: Persistent Disk and Hyperdisk for VM disks. Regional disks copy across two zones.\n\n### Databases\n\n| Need | Choose |\n|---|---|\n| Relational, one region, MySQL / PostgreSQL / SQL Server | Cloud SQL |\n| PostgreSQL with high performance and analytics | AlloyDB |\n| Relational, global, strong consistency, huge scale | Spanner |\n| Documents for mobile and web apps | Firestore |\n| Wide-column, very high throughput, time series and IoT | Bigtable |\n| In-memory cache | Memorystore (Valkey, Redis, Memcached) |\n| Analytics warehouse | BigQuery |\n\n### Move each database to its nearest managed twin\n\nWhen the brief says \"managed\" and \"least code change\", keep the engine:\n\n| Today | Managed on Google Cloud |\n|---|---|\n| MySQL, PostgreSQL, SQL Server | Cloud SQL for the same engine (AlloyDB for heavy PostgreSQL) |\n| Redis or Valkey | Memorystore for Redis or Valkey |\n| MongoDB | Firestore with MongoDB compatibility, or MongoDB Atlas from Cloud Marketplace |\n| Oracle | Oracle Database@Google Cloud, or Bare Metal Solution |\n| HBase | Bigtable (HBase API) |\n| Windows file shares (SMB) | NetApp Volumes |\n\nChange the engine (for example to Spanner) only when a requirement needs it: global writes, scale beyond one machine.\n\n> [!trap] Exam traps\n> BigQuery as the database behind an app that writes single rows all day.\n>\n> Cloud SQL for a global app that needs writes in many regions.\n>\n> Moving every database to one product, such as Spanner, when the brief asks for the smallest code change.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'petabytes of sensor readings, read by key' | Bigtable |\n| 'global inventory, strongly consistent' | Spanner |\n| 'MongoDB, managed, least code change' | Firestore with MongoDB compatibility or Atlas from Marketplace |\n| 'Oracle with its licences and features' | Oracle Database@Google Cloud |",
        },
        {
          title: 'Cloud-native networking and hybrid integration',
          body: "### VPC basics\n\n- A **VPC network** is global. Its **subnets** are regional. Firewall rules and routes belong to the network.\n- **Shared VPC**: one host project owns the network; service projects use its subnets. Central network team, separate app teams.\n- **VPC Network Peering**: joins two VPCs privately. It is not transitive, and the IP ranges must not overlap.\n- **Private Service Connect**: reach a service (Google APIs, a partner, another team) through a private IP in your own VPC.\n- **Private Google Access** lets VMs with no external IP reach Google APIs. **Cloud NAT** gives them outbound internet.\n\n### Load balancers in one line each\n\n- Global external Application LB: HTTP(S), global anycast IP, Cloud CDN, Cloud Armor.\n- Regional external or internal Application LB: HTTP(S) in one region, or inside the VPC.\n- Proxy Network LB: TCP with TLS offload, global or regional.\n- Passthrough Network LB: TCP/UDP, keeps the client IP, regional.\n\n### Hybrid and multicloud\n\n- **HA VPN**: encrypted tunnels over the internet, 99.99% with two tunnels. Quick and cheap.\n- **Dedicated Interconnect**: your own 10, 100 or 400 Gbps circuits at a Google colocation facility.\n- **Partner Interconnect**: through a provider, 50 Mbps to 50 Gbps.\n- **Cross-Cloud Interconnect**: a dedicated link to another cloud.\n- **Network Connectivity Center**: one hub that joins VPCs, VPN and Interconnect.\n- Containers: GKE uses VPC-native (alias IP) networking, so pods have real VPC addresses.\n\n### Private Service Connect: producer and consumer\n\n- The **producer** (a SaaS vendor or another team) puts its service behind an internal load balancer and publishes a **service attachment**. It lists which consumer projects it accepts.\n- The **consumer** creates a **PSC endpoint**: an internal IP in its own subnet that forwards to the attachment.\n- Traffic stays on Google's network. The two sides need no IP coordination, because PSC translates addresses. Only the consumer can open connections; the producer cannot reach into the consumer VPC.\n- Prefer PSC to peering for a service from another organisation: peering exposes whole ranges, needs non-overlapping IPs and is limited in number.\n\n### Interconnect choices\n\n- **Dedicated Interconnect**: your router sits in a Google colocation facility. 10, 100 or 400 Gbps circuits.\n- **Partner Interconnect**: a provider links you, from 50 Mbps up. Pick it when you are not in a colocation facility or need less than 10 Gbps.\n- **99.99% topology**: four connections, two in each of two metros, with Cloud Routers in two regions and global dynamic routing. **99.9%**: two connections in one metro, in different edge availability domains.\n- **HA VPN over Interconnect** encrypts traffic on the link when the rules need encryption.\n\n### Hub, firewalls and names\n\n- **Network Connectivity Center**: VPC spokes and hybrid spokes join one hub in a mesh or star. It avoids a web of peerings and lets branches reach each other through Google.\n- **Hierarchical firewall policies** at the organisation and folders: rules allow, deny or **goto_next**. goto_next passes the decision to the next level down, so a folder or VPC rule decides.\n- **Private NAT** and PSC solve overlapping IP ranges between VPCs or with on-premises networks.\n- **Cloud DNS** forwarding and peering zones resolve names across hybrid links.\n\n> [!trap] Exam traps\n> Expecting peering to pass traffic from A to C through B.\n>\n> VPC peering to a SaaS provider in another organisation. PSC gives private access with no IP coordination, and the provider cannot connect in.\n>\n> Two Interconnect connections in one metro for a 99.99% target. 99.99% needs two metros.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'central network team, many app projects' | Shared VPC |\n| 'private, high bandwidth, predictable link to the data centre' | Dedicated Interconnect |\n| 'SaaS in another organisation, private, no IP planning' | PSC endpoint to the provider service attachment |\n| '99.99% hybrid link' | Four Interconnect connections in two metros |",
        },
        {
          title: 'Choosing AI and data processing solutions',
          body: "### Generative AI building blocks\n\n- **Gemini models**: multimodal (text, images, audio, video, code). Pick a larger model for hard reasoning and a smaller, faster one (Flash, Flash-Lite) for volume and low cost.\n- **Model Garden**: one catalogue of Google, partner and open models (for example Gemma, Llama, Claude) to try, tune and deploy.\n- **Agent Platform** (named Vertex AI until April 2026): build, tune, evaluate and serve models and agents. Its agent tools (Agent Development Kit, Agent Studio, Agent Garden) succeed Agent Builder.\n- **AI Hypercomputer**: Google's system of TPUs, GPUs, storage, networking and software for big training and serving jobs.\n- **Grounding and RAG**: connect a model to your own data or to search, so answers cite real sources.\n\n### Choosing data processing\n\n| Need | Choose |\n|---|---|\n| SQL analytics on large data | BigQuery |\n| Batch and streaming pipelines, serverless | Dataflow |\n| Existing Spark or Hadoop jobs | Dataproc, or serverless Spark |\n| Messaging and events | Pub/Sub |\n| Workflow orchestration | Cloud Composer (Airflow) or Workflows |\n\n### The AI ladder: climb only as far as you need\n\n1. **Prebuilt API** (Vision, Speech, Translation, Document AI): no ML work.\n2. **Foundation model with a prompt** (Gemini, Imagen for images, Veo for video).\n3. **Grounding / RAG**: the model answers from your documents or from Google Search, with citations.\n4. **Tools / function calling**: the model asks your code to run a function, such as a BigQuery query or an order lookup, and uses the result. Live numbers come from the tool, not from the model.\n5. **Tuning**: adapt a model to your style or task with examples.\n6. **Custom training**: only when your data and task are unique and the value is large.\n\n### Choosing how the answer gets its facts\n\n| Need | Choose |\n|---|---|\n| Facts from your documents | Grounding with Vertex AI Search on the Agent Platform, or RAG Engine |\n| Live numbers from a database | Function calling to BigQuery or an API |\n| Recent public facts | Grounding with Google Search |\n| A fixed tone or format | Prompt design first, tuning if needed |\n\n### Share data without copies\n\n- **BigQuery sharing (Analytics Hub)**: publish datasets as listings that partners subscribe to. They query live data in place; you control access and can revoke it.\n- **Data clean rooms**: partners combine data for agreed queries without seeing each other's rows.\n- **BigLake** tables put open formats (Iceberg, Parquet) in Cloud Storage under BigQuery's security and governance.\n\n> [!trap] Exam traps\n> Training your own model when a prebuilt API or a foundation model with a prompt meets the need.\n>\n> Fine-tuning a model to learn facts that change every day. Use grounding or tools; tuning teaches style and tasks, not fresh facts.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'try several open and partner models' | Model Garden |\n| 'answers must cite our own documents' | Grounding / RAG on your data |\n| 'answer with this week's sales figures' | Function calling to BigQuery |\n| 'generate and edit product images' | Imagen on the Agent Platform |\n| 'sell or share data with partners, no copies' | BigQuery sharing (Analytics Hub) or a data clean room |",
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
        {
          point:
            'Reach a SaaS in another organisation through a PSC endpoint to its service attachment. Autopilot runs no privileged pods and no Windows nodes.',
          check: {
            type: 'match',
            prompt: 'Match each need to the design that fits.',
            pairs: [
              [
                'Private access to a partner SaaS, no IP coordination',
                'PSC endpoint to the service attachment',
              ],
              [
                'Privileged eBPF DaemonSet and Windows containers',
                'GKE Standard with separate node pools',
              ],
              [
                'Server-streaming gRPC for 20 minutes, scale to zero',
                'Cloud Run service with a longer timeout',
              ],
              ['A 40-minute batch split into 50 pieces', 'Cloud Run job with parallel tasks'],
            ],
            why: 'PSC gives private, one-way access with no address planning. Autopilot blocks privileged and Windows workloads. Cloud Run services stream for up to an hour; jobs run tasks in parallel to completion.',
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
          body: "### Discover and assess\n\n- **Migration Center** discovers servers and databases (with a discovery client or imported data), maps their use, and builds TCO and cost reports for Google Cloud.\n- Collect performance data over weeks, not one day, so month-end peaks show.\n- Map **dependencies**: which app calls which database and service. Move things that talk a lot together, in the same wave.\n\n### Plan the work\n\n1. Assess: inventory, dependencies, owners, licences.\n2. Plan: landing zone (organisation, folders, network, IAM, logging), waves, rollback.\n3. Deploy: move a wave, test, cut over.\n4. Optimise: rightsize, modernise, retire.\n\n### Pick a first wave\n\nStart with a low-risk, simple app that teaches the team. Do not start with the core database.\n\n### What Migration Center gives you\n\n- **Discovery**: a discovery client scans the data centre, or you import exports from tools such as RVTools or a CMDB.\n- **Utilisation**: CPU, memory and disk use over time, so recommendations fit the real load, not the old server size.\n- **TCO and pricing reports**: compare the current cost to Google Cloud options (Compute Engine shapes, GKE, Cloud SQL), with discounts.\n- **Groups and waves**: put servers that belong to one app in a group, and plan waves from the dependency map.\n\n### Choose the order of the waves\n\n- Wave 1: low risk, few dependencies, a team willing to learn.\n- Then apps that depend on what has already moved.\n- Last: the core systems with the most dependencies, once the landing zone and the team are proven.\n\n> [!trap] Exam traps\n> Moving VMs before the landing zone (IAM, network, logging) exists.\n>\n> Sizing VMs from one quiet day of data.\n>\n> Migrating by server count instead of by application. Servers of one app, and the database they call, move together.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'what do we have, and what will it cost on Google Cloud?' | Migration Center discovery and TCO |\n| 'which apps must move together?' | Dependency mapping |\n| 'right-size from real use before the move' | Migration Center utilisation data |\n| 'apps that talk constantly' | Same wave |",
        },
        {
          title: 'Migration paths and tools',
          body: '### The paths\n\n- **Rehost** (lift and shift): move the VM as it is. Fast, few changes.\n- **Replatform** (lift and optimise): small changes, such as a managed database instead of a self-run one.\n- **Refactor / re-architect**: change the code to use cloud services, such as containers or serverless.\n- **Rebuild or replace**: write it again, or buy SaaS.\n- **Retain or retire**: keep it where it is for now, or switch it off.\n\n### The tools\n\n| Move | Tool |\n|---|---|\n| VMs from VMware, AWS, Azure or physical | Migrate to Virtual Machines |\n| VMs into containers | Migrate to Containers |\n| MySQL, PostgreSQL, SQL Server, Oracle | Database Migration Service |\n| Object and file data, online | Storage Transfer Service |\n| Hundreds of TB with a slow link | Transfer Appliance |\n| Warehouse SQL and data | BigQuery Migration Service and Data Transfer Service |\n| VMware as it is | Google Cloud VMware Engine |\n\n### Test and cut over\n\n- Run the new copy in parallel, compare results, then switch traffic.\n- Keep a rollback plan and the old system until the new one has proven itself.\n\n### The 6 Rs, and the signal for each\n\n| Path | Pick it when the brief says |\n|---|---|\n| **Rehost** | "Lease ends soon", "no code changes" |\n| **Replatform** | "Small team", "faster releases", "no re-architecture": containerise as it is, managed database |\n| **Refactor** | "Independent releases", "scale parts separately", and time to do it |\n| **Repurchase** | A SaaS product does the job |\n| **Retire** | Nobody uses it |\n| **Retain** | Not ready, or rules keep it on-premises for now |\n\nA monolith in one container on Cloud Run is a replatform. It gives automated builds, revisions and traffic splits, which make weekly releases and one-click rollback possible without a rewrite.\n\n### Tool details that decide answers\n\n- **Migrate to Virtual Machines**: replicates disks continuously, runs **test clones** without touching the source, then cuts over with a short stop.\n- **Migrate to Containers**: turns Linux and Windows VM apps into container images and deployment files for GKE or Cloud Run.\n- **Database Migration Service**: continuous replication for MySQL and PostgreSQL (to Cloud SQL or AlloyDB) and SQL Server; Oracle to PostgreSQL with **conversion workspaces**, where Gemini helps convert code.\n- **GKE Enterprise** (fleets, Config Sync, Policy Controller) manages clusters on Google Cloud, on-premises and on other clouds with the same policy, during and after a migration.\n\n### Mainframes\n\n- **Mainframe Assessment Tool**: analyses the code and its dependencies, with Gemini to explain old programs.\n- **Mainframe Connector**: copies mainframe datasets to Cloud Storage and BigQuery, so analytics and AI can start before any code moves.\n- **Dual Run**: runs the new cloud system beside the mainframe on the same live input and compares the results, so you switch only when they match.\n\n> [!trap] Exam traps\n> Rewriting every app before the lease ends. Rehost first when time is short, modernise later.\n>\n> A full refactor to microservices when the brief says "no re-architecture" and "small team". Replatform into a container.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| \'data centre closes soon, minimal change\' | Rehost with Migrate to Virtual Machines |\n| \'keep VMware tools and skills\' | Google Cloud VMware Engine |\n| \'test the migrated VM without stopping the source\' | Migrate to VMs test clone |\n| \'same config and policy on on-premises and cloud clusters\' | GKE Enterprise fleet with Config Sync |\n| \'start analytics on mainframe data before the code moves\' | Mainframe Connector to BigQuery |\n| \'prove the new system matches the mainframe\' | Dual Run |',
        },
        {
          title: 'Network planning, licences and the money',
          body: "### Network planning\n\n- Plan IP ranges so they do not overlap with on-premises or other clouds.\n- Size the link: data volume ÷ bandwidth = transfer time. 100 TB over 1 Gbps takes about 10 days at full speed.\n- Put Interconnect or HA VPN in place before the waves that need it. Hybrid DNS (Cloud DNS forwarding) lets both sides find each other.\n\n### Software licences\n\n- **Pay-as-you-go images**: the licence is in the per-second price (Windows Server, SQL Server, RHEL, SLES).\n- **Bring your own licence (BYOL)**: some licences need **sole-tenant nodes**, because the licence counts physical cores.\n- Check the vendor terms: some licences bind to hardware or a cloud.\n\n### The financial impact\n\n- Compare a full **TCO**: hardware, data centre, power, staff, licences, against cloud run cost plus migration cost.\n- Running both sides during the move costs extra. Plan the overlap.\n- CapEx falls, OpEx rises. Committed use discounts lower OpEx once the load is known.\n\n### Microsoft licences, exactly\n\n- **Windows Server BYOL** needs **sole-tenant nodes**: its licence has no License Mobility.\n- **SQL Server** (and other server apps) with active **Software Assurance** can use **License Mobility** on shared VMs. Confirm it applies and keep the evidence for an audit.\n- SQL Server licences count **cores**. Right-size the vCPUs before the move. Custom machine types and a lower visible core count (or one thread per core) cut the licensed cores.\n- Small, unpredictable databases may cost less on **Cloud SQL for SQL Server** with the licence in the price.\n\n### Transfer time, worked\n\nTime = data size × 8 ÷ link speed ÷ use factor. 200 TB on a 1 Gbps link at 80% use: 200 × 8,000 ÷ 0.8 ≈ 2,000,000 seconds, about 23 days. If the cut-over window is shorter, ship a Transfer Appliance and sync the changes online.\n\n> [!trap] Exam traps\n> Moving a core-licensed product to shared VMs and breaking the licence terms.\n>\n> Sizing every licensed VM at the largest core count \"for growth\". Core-based licences then cost far more, and audits find it.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'licence tied to physical cores' | Sole-tenant nodes with BYOL |\n| 'IP ranges overlap with the data centre' | Re-plan ranges before peering or VPN |\n| 'SQL Server with Software Assurance on shared VMs' | License Mobility, documented |\n| 'Windows Server bring your own licence' | Sole-tenant nodes |",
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
        {
          point:
            'Windows Server BYOL needs sole-tenant nodes. SQL Server with Software Assurance can use License Mobility on shared VMs. Right-size cores before you move.',
          check: {
            type: 'match',
            prompt: 'Match each licence situation to the right plan.',
            pairs: [
              ['Windows Server, bring your own licence', 'Sole-tenant nodes'],
              [
                'SQL Server Enterprise with active Software Assurance',
                'License Mobility on shared VMs, with evidence kept',
              ],
              [
                'Small SQL Server databases with unpredictable use',
                'Cloud SQL for SQL Server, licence in the price',
              ],
              ['VMs sized far above their real CPU use', 'Right-size the vCPUs before the move'],
            ],
            why: 'Windows Server has no License Mobility, so its own licences need dedicated hosts. SQL Server with Software Assurance can move to shared VMs. Core-based licences reward right-sizing.',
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
          body: "### Cloud-first principles\n\n- Prefer **managed and serverless** services: Google patches, scales and backs them up.\n- Build **loosely coupled** parts with clear APIs and events, so you can change one without the rest.\n- Treat infrastructure as **code**, so you can rebuild or copy an environment in minutes.\n- Design for **automation**: deploy, scale and heal without a person.\n\n### A modernisation path\n\n1. VMs moved as they are (rehost).\n2. Managed databases and Cloud Storage instead of self-run ones (replatform).\n3. Containers on GKE or Cloud Run (refactor).\n4. Event-driven and serverless parts, with AI features added through APIs.\n\nEach step pays for itself. You do not have to reach step 4 for every app.\n\n### Modernise without a big bang\n\n- **Strangler fig**: put a façade (a load balancer path rule or Apigee) in front of the monolith. Route one feature at a time to a new service. The monolith shrinks until you retire it.\n- **Anti-corruption layer**: a small adapter translates between the old model and the new service, so legacy quirks do not leak into new code.\n- **Contract tests** check that a service still keeps the API promise its callers rely on. They let teams release services one at a time without a full end-to-end test.\n- **Events from the monolith**: change data capture (Datastream) or published events let new services react without new calls into old code.\n\n> [!trap] Exam traps\n> Locking a design to one machine type or one region when the business plans to grow.\n>\n> A \"big bang\" rewrite with one cut-over date. Incremental strangling keeps the business running and lowers risk.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'teams must release features independently' | Loosely coupled services with APIs |\n| 'rebuild an environment quickly' | Infrastructure as code |\n| 'replace the monolith piece by piece' | Strangler fig behind a façade |\n| 'services release on their own without breaking callers' | Contract tests |",
        },
        {
          title: 'Plan for new business needs and new technology',
          body: "### When the business changes\n\n- **New regions or markets**: data residency rules, latency, local languages. Choose services that run in many regions.\n- **New products**: APIs (Apigee) let partners and new apps use the same backend.\n- **More data and AI**: a governed data platform (BigQuery, Dataplex) makes new AI use cases cheap to start.\n- **Mergers**: an organisation with folders and policies takes in new teams cleanly.\n\n### When the cloud changes\n\n- Google releases new machine families, models and managed features often. Review the design each year.\n- Use the **Architecture Center** and the Well-Architected Framework for current patterns.\n- Record each big decision in an **architecture decision record (ADR)**: the context, the choice and what it gives up. A later team can then revisit it with facts.\n\n### Design so growth is a setting, not a project\n\n- **Scale-out stores**: Spanner, Bigtable, BigQuery and Firestore grow by adding capacity, not by migrating.\n- **Multi-tenant SaaS**: choose the tenancy model early. A project per tenant gives strong isolation and per-tenant billing; shared resources with a tenant id cost less. Big or regulated tenants can get their own.\n- **Data and AI ready**: keep data in governed, documented tables (BigQuery, Dataplex catalogue) so new AI features can use it on day one.\n- **Portability where it pays**: containers, open-source engines (PostgreSQL, Spark) and Terraform keep options open without avoiding managed services.\n\n> [!trap] Exam traps\n> A design that only meets today's numbers when the case says the business grows fast every year.\n>\n> Avoiding every managed service \"to stay portable\". It adds operations now to protect against a move that may never come.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'exponential growth year over year' | Autoscaling, managed services, no fixed capacity |\n| 'expand to new countries' | Multi-region services and data residency controls |\n| 'strong isolation and separate bills per customer' | A project per tenant |\n| 'ready for new AI use cases' | Governed data in BigQuery with a catalogue |",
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
        {
          point:
            'Replace a monolith piece by piece with the strangler fig pattern behind a façade, and protect each release with contract tests.',
          check: {
            type: 'choice',
            prompt:
              'A build-to-order system is unreliable, and dealers rely on it every day. The business wants it modernised without a risky cut-over. What should you propose?',
            options: [
              'Put an API façade in front, move one capability at a time to new services (strangler fig), and gate each release on contract tests and SLOs',
              'Rewrite the whole system and switch over in one release',
              'Rehost it on bigger VMs and buy a three-year commitment',
              'Freeze changes and fix data by hand each night',
            ],
            answers: [0],
            why: 'Strangling the monolith keeps dealers working while risk moves in small steps. A big-bang rewrite concentrates all the risk on one day.',
          },
        },
      ],
    },
  ],
};
