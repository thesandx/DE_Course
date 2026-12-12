/**
 * Bank questions for line 1: Designing and planning a cloud solution
 * architecture. Original questions, written for this course in the style of
 * the exam. The right option is listed first; every screen shuffles them.
 */

import type { BankQuestion } from '@/types/gcp';

export const QUESTIONS: readonly BankQuestion[] = [
  // 1.1 Business requirements
  {
    station: 'business-requirements',
    prompt:
      'A media start-up has three developers and must launch a video upload API in six weeks. Traffic is near zero at night and spikes after marketing emails. The CFO wants no idle spend. What should you recommend?',
    options: [
      'Cloud Run services behind an external Application Load Balancer',
      'A GKE Standard cluster with a node pool sized for the peak',
      'A managed instance group of VMs with a minimum of four instances',
      'Sole-tenant nodes with committed use discounts',
    ],
    answers: [0],
    why: 'Cloud Run scales with requests and to zero at night, and a small team runs no servers. A cluster or a VM group sized for the peak pays for idle capacity.',
  },
  {
    station: 'business-requirements',
    prompt:
      'The board asks how the cloud migration will be judged a success. Which set of measures should you propose?',
    options: [
      'Agreed KPIs such as cost per order, release frequency and checkout availability, measured before and after',
      'The number of VMs moved each month',
      'The number of Google Cloud services in use',
      'The size of the monthly cloud bill alone',
    ],
    answers: [0],
    why: 'Success measures follow the business goals and need a baseline. Counting VMs or services measures activity, and the bill alone ignores the value gained.',
  },
  {
    station: 'business-requirements',
    prompt:
      'A retailer runs its own email marketing system. It needs constant patching, and no customer has ever chosen the retailer because of it. What is the best long-term choice?',
    options: [
      'Replace it with a SaaS email marketing product',
      'Move it to Compute Engine as it is',
      'Rewrite it as microservices on GKE',
      'Keep it on premises and hire another administrator',
    ],
    answers: [0],
    why: 'The system is not a differentiator, so buying it as a service removes the work. Moving or rewriting it keeps the cost of running something that adds no advantage.',
  },
  {
    station: 'business-requirements',
    prompt:
      'A web shop’s steady base load needs 40 vCPUs all year, and sales add up to 200 vCPUs for a few days. Which pricing mix gives the lowest cost?',
    options: [
      'A committed use discount for the 40-vCPU base and autoscaled on-demand capacity for the sales',
      'A committed use discount for 240 vCPUs',
      'Spot VMs for the whole web tier',
      'On-demand VMs for everything, sized for 240 vCPUs',
    ],
    answers: [0],
    why: 'Commit only to what always runs and pay on demand for short peaks. Committing to the peak wastes most of the year, and Spot VMs can stop during a sale.',
  },
  {
    station: 'business-requirements',
    prompt:
      'Finance can accept losing at most 15 minutes of orders, and the order system must be back within 4 hours of a regional outage. Which statement describes the targets?',
    options: [
      'RPO is 15 minutes and RTO is 4 hours',
      'RTO is 15 minutes and RPO is 4 hours',
      'Both RTO and RPO are 4 hours',
      'The SLA is 99.99%',
    ],
    answers: [0],
    why: 'RPO measures the data you may lose, and RTO the time you may be down. The SLA is a separate contract.',
  },
  {
    station: 'business-requirements',
    prompt:
      'A partner sends nightly CSV files that must reach BigQuery by 06:00 for reports. Data volume is 20 GB. What integration is simplest to run?',
    options: [
      'The partner uploads to a Cloud Storage bucket, and a scheduled load or BigQuery Data Transfer Service job loads the files',
      'A streaming Dataflow job that reads the files row by row all day',
      'A VM that polls the partner’s FTP server every minute',
      'Ask the partner to write directly into the production tables',
    ],
    answers: [0],
    why: 'A batch file drop and a scheduled load meet a daily deadline with almost nothing to run. Streaming and polling add cost, and direct writes give a partner access it does not need.',
  },
  {
    station: 'business-requirements',
    prompt:
      'An insurer must design a claims system. The CTO wants the most available design; the CFO caps the budget. The system’s SLA to customers is 99.5%. What is the best approach?',
    options: [
      'Design to the 99.5% target with a margin, in one region over several zones, and record the trade-off',
      'Run active-active in three regions to be safe',
      'Use a single VM, because 99.5% is low',
      'Ask the CTO and CFO to decide after launch',
    ],
    answers: [0],
    why: 'The requirement sets the target. A multi-zone regional design meets 99.5% at a fair cost, and writing the trade-off down lets both sides agree. Three regions overspend; one VM risks the SLA.',
  },

  // 1.2 Technical requirements
  {
    station: 'technical-requirements',
    prompt:
      'A stateless web tier must keep serving if one zone fails, with no manual step. What should you deploy?',
    options: [
      'A regional managed instance group with autohealing behind a load balancer',
      'A zonal managed instance group with autoscaling',
      'One large VM with live migration turned on',
      'Two VMs in one zone with a shared disk',
    ],
    answers: [0],
    why: 'A regional MIG spreads VMs across zones and the load balancer sends traffic to the healthy ones. Live migration helps during host maintenance, not when a zone fails.',
  },
  {
    station: 'technical-requirements',
    prompt:
      'A request passes through a load balancer (99.99%), an app tier (99.95%) and a database (99.95%) in series. What is the best estimate of the end-to-end availability?',
    options: ['About 99.89%', '99.99%', '99.95%', 'About 99.999%'],
    answers: [0],
    why: 'Parts in series multiply: 0.9999 × 0.9995 × 0.9995 is about 0.9989. The chain is always less available than its weakest part.',
  },
  {
    station: 'technical-requirements',
    prompt:
      'A developer accidentally deletes rows from a Cloud SQL for PostgreSQL table at 10:42. You need the data back with the least loss. What do you do?',
    options: [
      'Clone the instance with point-in-time recovery to 10:41 and copy the rows back',
      'Promote the cross-region read replica',
      'Trigger a failover to the high availability standby',
      'Restore the export from last Sunday',
    ],
    answers: [0],
    why: 'Point-in-time recovery restores to the minute before the mistake. Replicas and the HA standby copy the delete at once, and last week’s export loses days.',
  },
  {
    station: 'technical-requirements',
    prompt:
      'Your team asks for a structured way to review a new design for security, reliability, cost and performance before launch. What should you use?',
    options: [
      'The Google Cloud Well-Architected Framework, pillar by pillar',
      'The Cloud Monitoring default dashboards',
      'A penetration test only',
      'The billing report',
    ],
    answers: [0],
    why: 'The Well-Architected Framework is Google’s checklist across all those areas. The other choices each cover one narrow part.',
  },
  {
    station: 'technical-requirements',
    prompt:
      'A web app stores user session data in the memory of each VM. During scale-in events, users are logged out. What is the best fix?',
    options: [
      'Move session state to a shared store such as Memorystore for Redis or Firestore',
      'Turn on session affinity and stop scale-in',
      'Use bigger VMs so the group never scales',
      'Store sessions on each VM’s local SSD',
    ],
    answers: [0],
    why: 'Stateless app servers with state in a managed store can scale in and out safely. Affinity and bigger VMs hide the problem and block elastic scaling.',
  },
  {
    station: 'technical-requirements',
    prompt:
      'A read-heavy product catalogue on Cloud SQL slows down at peak. Writes are low. What is the most direct way to scale it?',
    options: [
      'Add read replicas and send read traffic to them, and cache hot items in Memorystore',
      'Move the catalogue to BigQuery',
      'Raise the HA standby’s machine type',
      'Shard the table by hand across ten instances',
    ],
    answers: [0],
    why: 'Read replicas and a cache take reads off the primary. The HA standby does not serve reads, BigQuery is not for app lookups, and manual sharding is heavy work.',
  },
  {
    station: 'technical-requirements',
    prompt:
      'Users in Europe and Asia complain that pages load slowly from a US region. Content is mostly images and scripts. What should you add first?',
    options: [
      'Cloud CDN on the global external Application Load Balancer',
      'A bigger machine type in the US region',
      'A Classic VPN to each user country',
      'A second database in the US',
    ],
    answers: [0],
    why: 'Cloud CDN caches static content at the edge close to users. A bigger VM or a VPN does not cut the distance.',
  },

  // 1.3 Network, storage and compute
  {
    station: 'network-storage-compute',
    prompt:
      'A company must store and analyse petabytes of clickstream data with SQL and pay little when nobody queries it. Which storage should you choose?',
    options: ['BigQuery', 'Cloud SQL', 'Bigtable', 'Memorystore'],
    answers: [0],
    why: 'BigQuery is the serverless warehouse for petabyte SQL analytics, with cheap storage. Cloud SQL does not scale to petabytes, and Bigtable has no SQL joins for analysts.',
  },
  {
    station: 'network-storage-compute',
    prompt:
      'Ten thousand factory sensors each send a reading every second. Engineers need single-digit millisecond reads of the last hour for one sensor. Which database fits?',
    options: [
      'Bigtable with a row key that starts with the sensor ID',
      'BigQuery',
      'Cloud SQL for MySQL',
      'Firestore in Datastore mode',
    ],
    answers: [0],
    why: 'Bigtable takes very high write rates and serves fast key-range reads. A sensor-first key keeps one sensor’s rows together and spreads writes across sensors.',
  },
  {
    station: 'network-storage-compute',
    prompt:
      'A global payments ledger needs relational SQL, strong consistency across continents and 99.999% availability. What should you use?',
    options: [
      'Spanner with a multi-region configuration',
      'Cloud SQL with cross-region read replicas',
      'AlloyDB in one region',
      'Firestore in Native mode',
    ],
    answers: [0],
    why: 'Spanner gives externally consistent relational transactions across regions with a 99.999% SLA in multi-region setups. Cloud SQL replicas are not consistent writable copies.',
  },
  {
    station: 'network-storage-compute',
    prompt:
      'An app needs a custom Linux kernel module and a licensed product priced per physical core. Which compute fits?',
    options: [
      'Compute Engine on sole-tenant nodes',
      'Cloud Run',
      'GKE Autopilot',
      'Cloud Run functions',
    ],
    answers: [0],
    why: 'Only VMs give kernel control, and sole-tenant nodes give dedicated physical cores for per-core licences. Serverless and Autopilot do not allow kernel modules.',
  },
  {
    station: 'network-storage-compute',
    prompt:
      'A central network team must own subnets and firewall rules, while 15 app teams deploy VMs in their own projects. What should you design?',
    options: [
      'Shared VPC with one host project and the app projects as service projects',
      'VPC peering between all 15 projects',
      'One project for all teams',
      'A separate VPC per team joined by Cloud VPN',
    ],
    answers: [0],
    why: 'Shared VPC keeps network control in one host project while teams keep their own projects. Full-mesh peering is hard to manage and is not transitive.',
  },
  {
    station: 'network-storage-compute',
    prompt:
      'VPC A is peered with VPC B, and VPC B is peered with VPC C. A VM in A cannot reach a VM in C. Why?',
    options: [
      'VPC Network Peering is not transitive',
      'Firewall rules always block peered traffic',
      'Peering works only inside one project',
      'VMs need external IPs to cross a peering',
    ],
    answers: [0],
    why: 'Peering exchanges routes only between the two peered networks. A needs its own peering with C, or a hub design such as Network Connectivity Center.',
  },
  {
    station: 'network-storage-compute',
    prompt:
      'A support team wants a chatbot that answers from 4,000 internal policy documents and shows its sources. What is the best first design?',
    options: [
      'A Gemini model grounded on the documents with retrieval (RAG), with answers citing the source',
      'Train a new language model from scratch on the documents',
      'Fine-tune a model and turn off grounding',
      'A keyword search box with no model',
    ],
    answers: [0],
    why: 'Grounding with retrieval lets a model answer from current documents and cite them. Training from scratch is costly and slow, and a tuned model without grounding cannot show sources.',
  },

  // 1.4 Migration plan
  {
    station: 'migration-plan',
    prompt:
      'Before planning waves, the CIO wants an inventory of 900 servers, their utilisation over a month, and an estimated Google Cloud cost. What should you use?',
    options: [
      'Migration Center with its discovery client',
      'Cloud Asset Inventory',
      'Storage Transfer Service',
      'Cloud Monitoring uptime checks',
    ],
    answers: [0],
    why: 'Migration Center discovers on-premises servers, collects performance data and builds cost estimates. Cloud Asset Inventory lists resources that are already in Google Cloud.',
  },
  {
    station: 'migration-plan',
    prompt:
      'The data centre closes in five months. Most apps are VMs with few cloud-ready features. What migration path should most apps take first?',
    options: [
      'Rehost with Migrate to Virtual Machines, then modernise later',
      'Refactor every app to microservices first',
      'Rebuild each app on Cloud Run before the move',
      'Retain everything on premises',
    ],
    answers: [0],
    why: 'A fixed deadline favours a lift and shift. Modernising after the move removes the deadline risk.',
  },
  {
    station: 'migration-plan',
    prompt:
      'A company is moving a large J2EE application to Google Cloud. Which approach is the best practice for the first step?',
    options: [
      'Move it to Compute Engine with few changes, prove it works, then plan modernisation in steps',
      'Rewrite it in a new language during the move',
      'Move the database last, a year after the app',
      'Skip testing because the code does not change',
    ],
    answers: [0],
    why: 'A careful rehost with testing lowers risk, and modernisation follows in smaller steps. A rewrite during the move mixes two big risks.',
  },
  {
    station: 'migration-plan',
    prompt:
      'You must copy 300 TB from a data centre whose internet link is 500 Mbps, within three weeks. What should you use?',
    options: [
      'Transfer Appliance',
      'Storage Transfer Service over the internet',
      'gcloud storage cp from one server',
      'A Classic VPN tunnel',
    ],
    answers: [0],
    why: 'At 500 Mbps, 300 TB takes almost two months. Transfer Appliance ships the data physically and meets the deadline.',
  },
  {
    station: 'migration-plan',
    prompt:
      'A team plans to move its production PostgreSQL database to Cloud SQL with minimal downtime. What should you recommend?',
    options: [
      'Database Migration Service with continuous replication, then a short cutover',
      'A nightly pg_dump copied to Cloud Storage for a month',
      'Stop the app for a week and copy the files',
      'Migrate to Bigtable instead',
    ],
    answers: [0],
    why: 'Database Migration Service keeps the target in sync while the source runs, so the cutover is short. Dumps need long downtime or lose changes.',
  },
  {
    station: 'migration-plan',
    prompt:
      'An on-premises range 10.10.0.0/16 overlaps with the planned VPC subnets. Hybrid connectivity is next month. What should you do first?',
    options: [
      'Re-plan the VPC IP ranges so they do not overlap, before you build the connection',
      'Build the VPN and let Cloud Router choose',
      'Use public IPs for every VM',
      'Turn off the on-premises routes during business hours',
    ],
    answers: [0],
    why: 'Overlapping ranges cannot be routed cleanly. Fix the address plan before connecting the networks.',
  },
  {
    station: 'migration-plan',
    prompt:
      'A team wants to start the migration with its core billing database because it is the most important system. What is the best advice?',
    options: [
      'Start with a simpler, low-risk app to build skills and the landing zone, and move billing in a later wave',
      'Move billing first; the team will learn on the most important system',
      'Move all systems in one weekend',
      'Never move the billing database',
    ],
    answers: [0],
    why: 'A low-risk first wave proves the landing zone and builds skills. The critical system moves once the process works.',
  },

  // 1.5 Future improvements
  {
    station: 'future-improvements',
    prompt:
      'Product teams wait weeks to release because every change touches one large codebase and one shared database. What design direction helps most?',
    options: [
      'Split into loosely coupled services with clear APIs and their own data, step by step',
      'Move the monolith to a bigger VM',
      'Add more manual testers',
      'Freeze all changes for a quarter',
    ],
    answers: [0],
    why: 'Loose coupling lets teams change and release parts on their own. Bigger hardware or more people do not remove the coupling.',
  },
  {
    station: 'future-improvements',
    prompt:
      'The business expects user numbers to grow tenfold each year, but the design was sized for today’s traffic on fixed VMs. What should you change?',
    options: [
      'Use autoscaling managed and serverless services so capacity follows demand',
      'Buy three-year commitments for ten times today’s VMs',
      'Add a manual scaling runbook',
      'Keep the design and review it in three years',
    ],
    answers: [0],
    why: 'Elastic services grow with demand without guessing capacity. Large commitments for future growth pay for unused capacity now.',
  },
  {
    station: 'future-improvements',
    prompt:
      'A new architect asks why the team chose Spanner over Cloud SQL two years ago, and nobody remembers. What practice would have prevented this?',
    options: [
      'Record each important decision in an architecture decision record with context and trade-offs',
      'Keep the decision in a chat thread',
      'Ask the vendor',
      'Avoid writing anything down to move faster',
    ],
    answers: [0],
    why: 'ADRs keep the reason and the trade-off, so a later team can revisit a choice with facts.',
  },
  {
    station: 'future-improvements',
    prompt:
      'Operations rebuild test environments by hand and each one differs from production. What should you introduce?',
    options: [
      'Infrastructure as code (Terraform) so every environment is built from the same reviewed files',
      'A wiki page with the console steps',
      'Golden VM snapshots copied by email',
      'More staff in the operations team',
    ],
    answers: [0],
    why: 'Infrastructure as code makes environments repeatable and reviewable. Manual steps drift, whatever the documentation.',
  },
  {
    station: 'future-improvements',
    prompt:
      'A company plans to expand into the EU next year, where customer data must stay in the EU. How should today’s design prepare? Choose two.',
    options: [
      'Pick services that run in EU regions and keep data location configurable',
      'Plan an organisation policy that restricts resource locations for EU projects',
      'Hard-code us-central1 into every script',
      'Store all data in one US multi-region bucket',
    ],
    answers: [0, 1],
    why: 'Regional services and a location policy make an EU deployment a configuration change. Hard-coded regions and US-only storage block the expansion.',
  },
  {
    station: 'future-improvements',
    prompt:
      'The CIO asks how to keep the architecture current as Google Cloud releases new services. What is the best practice?',
    options: [
      'Review the design on a schedule against the Well-Architected Framework and current reference architectures',
      'Adopt every new service as soon as it launches',
      'Never change a design after go-live',
      'Wait for an outage before reviewing',
    ],
    answers: [0],
    why: 'A regular review finds real gains without chasing every launch. Freezing the design misses improvements.',
  },
  // Deeper scenario questions, added after the 100-question review
  {
    station: 'business-requirements',
    prompt:
      'An insurer’s brief for a new claims platform says: claims data must stay in Canada, the claims API needs 99.95% availability, the CIO wants "a modern look", and finance hopes to spend 10% less than today. Which two items should drive the choice of regions and the number of zones? Choose two.',
    options: [
      'Claims data must stay in Canada',
      '99.95% availability for the claims API',
      'A modern look for the portal',
      '10% lower spend than today',
      'The CIO’s preferred programming language',
    ],
    answers: [0, 1],
    why: 'Data residency limits the regions you may use, and an availability target decides how many zones or regions run copies. The look, the language and a savings hope shape the project but not the topology.',
  },
  {
    station: 'business-requirements',
    prompt:
      'A logistics firm runs a Java monolith on eight VMs. Four engineers with no Kubernetes skills must move from releases every six weeks to weekly releases this year, and the CTO forbids a re-architecture. What should you recommend?',
    options: [
      'Package the monolith as one container on Cloud Run, with a Cloud Build pipeline and revision-based rollbacks',
      'Split the monolith into microservices on GKE Autopilot',
      'Keep the VMs and add a weekly change-board meeting',
      'Rehost the VMs to sole-tenant nodes',
    ],
    answers: [0],
    why: 'A replatform into one container keeps the code as it is, and Cloud Run plus a pipeline gives fast, repeatable releases and instant rollback with no cluster to learn. Microservices break the no-re-architecture rule.',
  },
  {
    station: 'business-requirements',
    prompt:
      'A subscription video service wants to show its board that the move to Google Cloud improved efficiency, even though the total bill grows as subscribers grow. Which measure should it report?',
    options: [
      'Infrastructure cost per active subscriber, compared with a baseline from before the move',
      'The total monthly cloud bill',
      'The number of projects created',
      'The number of VMs retired',
    ],
    answers: [0],
    why: 'A unit cost shows efficiency while the business grows. The total bill rises with success, and counts of projects or VMs measure activity, not value.',
  },
  {
    station: 'business-requirements',
    prompt:
      'A retailer with a five-person platform team wants product search that understands plain-language requests and personalised recommendations within one quarter. Which approach fits best?',
    options: [
      'Import the catalogue into AI Commerce Search and use its search and recommendation serving configs',
      'Train a custom two-tower retrieval model on clickstream data',
      'Run a self-managed open-source search cluster on GKE',
      'Build keyword search with SQL LIKE queries on Cloud SQL',
    ],
    answers: [0],
    why: 'AI Commerce Search (formerly Vertex AI Search for commerce) is a managed product built for retail search and recommendations, so a small team can launch quickly. Custom models and self-run clusters add months of work.',
  },
  {
    station: 'business-requirements',
    prompt:
      'A payroll company’s monthly run must finish in a six-hour window, and the business accepts losing at most one hour of input data if a region fails, with service back within four hours. Which DR approach meets this at the lowest cost?',
    options: [
      'Replicate data to a second region and keep the app defined in Terraform and images, ready to start there (pilot light or cold standby)',
      'Active-active in two regions at full capacity',
      'Nightly backups kept in the same region',
      'No DR, because the run is only monthly',
    ],
    answers: [0],
    why: 'An RPO of one hour and an RTO of four hours allow a scaled-down second site that starts on failure. Active-active is far more than needed, and same-region backups do not survive a region loss.',
  },
  {
    station: 'business-requirements',
    prompt:
      'An online travel agency sends booking events to five partner systems. Two partners are often slow or down, and bookings must never wait for them. Retries sometimes deliver the same event twice. What should you design? Choose two.',
    options: [
      'Publish each booking to Pub/Sub, with a subscription per partner and a dead-letter topic',
      'Make each partner consumer idempotent, keyed on the booking id',
      'Call each partner API in turn inside the booking request',
      'Retry failed partner calls in a tight loop until they succeed',
      'Store events only in the app server’s memory until partners recover',
    ],
    answers: [0, 1],
    why: 'Pub/Sub decouples bookings from slow partners and parks failing messages in a dead-letter topic. Because delivery is at least once, consumers must be idempotent. Synchronous calls and memory queues make bookings wait or lose events.',
  },
  {
    station: 'technical-requirements',
    prompt:
      'A trading app needs to survive the loss of a whole region with no lost trades and keep accepting writes in both regions. Which data layer fits?',
    options: [
      'Spanner with a multi-region configuration',
      'Cloud SQL with a cross-region read replica',
      'Memorystore with a replica in another zone',
      'Firestore in a single region',
    ],
    answers: [0],
    why: 'Spanner multi-region replicates synchronously and takes writes with strong consistency, so a region loss loses no committed trade. A Cloud SQL replica is asynchronous and read-only until promoted.',
  },
  {
    station: 'technical-requirements',
    prompt:
      'A news site must serve images and videos to readers worldwide with low latency, and survive the loss of one region. The origin is in Cloud Storage. What should you set up? Choose two.',
    options: [
      'A multi-region or dual-region bucket as the origin',
      'A global external Application Load Balancer with Cloud CDN',
      'A regional bucket and a regional load balancer per continent',
      'A passthrough Network Load Balancer in front of the bucket',
      'VMs that copy the files to each reader’s nearest zone',
    ],
    answers: [0, 1],
    why: 'A multi-region or dual-region bucket survives a region loss, and the global load balancer with Cloud CDN caches content near readers. Regional setups and passthrough load balancers do not cache at the edge.',
  },
  {
    station: 'technical-requirements',
    prompt:
      'A SaaS provider promises 99.99% availability for its API. Today it runs on one zonal managed instance group with a Cloud SQL instance in the same zone. Which change is needed first?',
    options: [
      'Move to a regional managed instance group and turn on Cloud SQL high availability',
      'Add more VMs to the zonal group',
      'Buy a committed use discount',
      'Enable Cloud CDN on the API',
    ],
    answers: [0],
    why: 'A single zone cannot reach 99.99%. Spreading VMs over zones and adding a standby database in another zone removes the zone as a single point of failure. More VMs in one zone still fail together.',
  },
  {
    station: 'technical-requirements',
    prompt:
      'A company’s backups are in the same project as production, and one compromised owner account could delete both. Which design removes that risk with the least daily effort?',
    options: [
      'Backup and DR Service with a backup vault that enforces retention, in a separate project with separate admins',
      'A second copy of each snapshot in the same project',
      'An org policy that denies the delete permission on snapshots to everyone',
      'Daily database exports to a bucket in the production project',
    ],
    answers: [0],
    why: 'The vault blocks early deletion for everyone, and the separate project keeps one stolen account from reaching both copies. Same-project copies share the risk, and blanket deny policies break normal operations.',
  },
  {
    station: 'technical-requirements',
    prompt:
      'An e-commerce site expects ten times its normal traffic during a one-day sale next month. Which steps should the architect take before the day? Choose three.',
    options: [
      'Load test above the expected peak in a production-like environment',
      'Request quota increases for CPUs, IP addresses and APIs in good time',
      'Set scheduled autoscaling or higher minimum instances ahead of the sale',
      'Move the database to a larger zonal VM the night before',
      'Turn off health checks so instances are not replaced during the sale',
    ],
    answers: [0, 1, 2],
    why: 'Load tests find the first limit, quotas are often that limit, and pre-scaling avoids a slow ramp at the opening minute. A last-minute database move adds risk, and disabling health checks hides failures.',
  },
  {
    station: 'technical-requirements',
    prompt:
      'Two designs both meet a startup’s functional needs: GKE Standard with self-managed node pools, or Cloud Run. The team has two engineers and steady but low traffic. Using the Well-Architected Framework, which should you choose and why?',
    options: [
      'Cloud Run, because it meets the need with far less operational work for a small team',
      'GKE Standard, because it gives the most control',
      'Either, because both meet the functional needs',
      'GKE Standard, because Kubernetes is the industry standard',
    ],
    answers: [0],
    why: 'When both work, the pillars break the tie: operational excellence and cost favour the option a small team can run with little effort. Control the team does not need is a cost, not a benefit.',
  },
  {
    station: 'technical-requirements',
    prompt:
      'An architect must show that a regional design meets 99.99% when the web tier (99.99%) calls the API tier (99.99%), which calls the database (99.99%) in series. What is the problem?',
    options: [
      'Availabilities in series multiply, so the whole chain is about 99.97%, below the target',
      'Nothing, because each tier meets 99.99%',
      'The database SLA does not count',
      'Availability in series adds up, so the total is higher',
    ],
    answers: [0],
    why: '0.9999 × 0.9999 × 0.9999 ≈ 0.9997. Each dependency in a chain lowers the total, so you need redundancy across regions, fewer hard dependencies, or graceful degradation.',
  },
  {
    station: 'network-storage-compute',
    prompt:
      'A security vendor needs a privileged eBPF agent with host networking on every node, plus a set of Windows container agents. The team is small and wants autoscaling. What should it run?',
    options: [
      'GKE Standard with a Linux node pool and a Windows node pool, cluster autoscaler on, and the agent as a DaemonSet on the Linux pool',
      'GKE Autopilot with the agent as a normal DaemonSet',
      'Cloud Run for both agents',
      'A single Linux node pool running the Windows agents in a compatibility layer',
    ],
    answers: [0],
    why: 'Autopilot does not allow privileged host-network pods or Windows nodes, and Cloud Run has no nodes. GKE Standard with separate pools runs both, and the autoscaler keeps node work low.',
  },
  {
    station: 'network-storage-compute',
    prompt:
      'A start-up streams live updates to clients over server-streaming gRPC for up to 20 minutes per call. Traffic is bursty with long quiet hours, and it wants to pay nothing while idle. Everything is already in a container. Where should it run?',
    options: [
      'A Cloud Run service with a longer request timeout, tuned concurrency and minimum instances set to zero',
      'Cloud Run functions with an HTTP trigger',
      'GKE Autopilot with a fixed number of replicas',
      'App Engine standard',
    ],
    answers: [0],
    why: 'Cloud Run services support HTTP/2 and gRPC streaming with timeouts up to 60 minutes and scale to zero. Functions suit short event handlers, and a fixed set of replicas pays while idle.',
  },
  {
    station: 'network-storage-compute',
    prompt:
      'A bank must consume a market-data service that a vendor runs in its own Google Cloud organisation. Traffic must stay private, the bank chooses which VPCs connect, there must be no IP range planning with the vendor, and the vendor must never open connections into the bank. What should the bank use?',
    options: [
      'A Private Service Connect endpoint that targets the vendor’s published service attachment',
      'VPC Network Peering with the vendor’s VPC',
      'HA VPN tunnels between the two organisations',
      'A Shared VPC owned by the vendor',
    ],
    answers: [0],
    why: 'PSC gives a private IP in the bank’s VPC that only the bank can connect from, with address translation so ranges need no coordination. Peering and VPN need non-overlapping ranges and allow two-way routing.',
  },
  {
    station: 'network-storage-compute',
    prompt:
      'A retailer is moving off its data centre. Its app uses MySQL for the catalogue, Redis for sessions, MongoDB for product attributes and SQL Server for reports. It wants managed services with the least code change. Which mapping fits?',
    options: [
      'Cloud SQL for MySQL, Memorystore for Redis, Firestore with MongoDB compatibility (or MongoDB Atlas), and Cloud SQL for SQL Server',
      'Spanner for all four',
      'Bigtable for the catalogue and reports, Memorystore for sessions',
      'BigQuery for all four',
    ],
    answers: [0],
    why: 'Keeping each engine on its managed twin avoids code changes. Spanner, Bigtable or BigQuery would each need a rewrite of the data access code.',
  },
  {
    station: 'network-storage-compute',
    prompt:
      'A media company needs a nightly batch that transcodes thousands of files. The work splits into independent pieces, takes about an hour, and nothing runs for the rest of the day. The team does not want to run a cluster. What fits best?',
    options: [
      'Cloud Run jobs with many parallel tasks, each taking its share of the files by task index',
      'A GKE cluster with a node pool that scales to zero',
      'A Cloud Run service called once per file',
      'A managed instance group that runs all day',
    ],
    answers: [0],
    why: 'Cloud Run jobs run tasks in parallel to completion and bill only while they run. A cluster adds operations, a service is built for requests, and a VM group that runs all day pays for idle hours.',
  },
  {
    station: 'network-storage-compute',
    prompt:
      'A company wants its support assistant to answer questions like "how many of my orders shipped this week?" using live data in BigQuery. What should the design use?',
    options: [
      'A Gemini agent with a function-calling tool that queries a read-only BigQuery view for the signed-in customer',
      'Fine-tune Gemini on last month’s order data',
      'Paste the whole orders table into every prompt',
      'Grounding with Google Search',
    ],
    answers: [0],
    why: 'Function calling fetches live, per-customer numbers at answer time, under least privilege. Tuning cannot learn tomorrow’s orders, whole tables do not fit in a prompt, and web search does not see private data.',
  },
  {
    station: 'network-storage-compute',
    prompt:
      'A research group is pretraining a large model in JAX for three weeks on hundreds of accelerators, and must survive interruptions by restarting from checkpoints. It wants queued access to capacity rather than managing hosts. Which platform fits?',
    options: [
      'Multi-host TPU slices on AI Hypercomputer with Pathways, checkpoints in Cloud Storage, and capacity from Dynamic Workload Scheduler',
      'One large GPU VM with eight GPUs',
      'Notebooks in Colab Enterprise',
      'GKE Autopilot with a CPU node pool',
    ],
    answers: [0],
    why: 'Pathways coordinates JAX across TPU slices, checkpoints allow restarts, and Dynamic Workload Scheduler queues for the capacity. One VM is far too small, and notebooks are for exploration.',
  },
  {
    station: 'network-storage-compute',
    prompt:
      'An analytics team wants to compare several open and partner models, such as Gemma and Claude, against Gemini for a summarisation task, using one console and one billing account. Where should it start?',
    options: [
      'Model Garden on the Agent Platform, with an evaluation set run against each model',
      'Download each model and host it on separate VMs',
      'Sign up with each model vendor separately',
      'Train a new model from scratch',
    ],
    answers: [0],
    why: 'Model Garden lists Google, partner and open models in one place, as managed APIs or deployable endpoints. A shared evaluation set makes the comparison fair.',
  },
  {
    station: 'migration-plan',
    prompt:
      'A software vendor will move 30 SQL Server Enterprise VMs to Compute Engine. It has active Software Assurance, past audits flagged oversized core counts, and several databases are small with unpredictable use. Which actions belong in the plan? Choose three.',
    options: [
      'Right-size vCPUs before the move, because SQL Server licences count cores',
      'Confirm License Mobility through Software Assurance covers the workloads, and keep the evidence',
      'Consider Cloud SQL for SQL Server for the small, unpredictable databases',
      'Give every VM the largest core count so it never needs resizing',
      'Assume licensing no longer matters once the VMs run in the cloud',
    ],
    answers: [0, 1, 2],
    why: 'Core-based licences reward right-sizing, License Mobility needs proof of Software Assurance, and Cloud SQL with the licence in the price can cost less for small databases. Oversizing and ignoring licences invite audit findings.',
  },
  {
    station: 'migration-plan',
    prompt:
      'A company must move 300 TB to Cloud Storage within two weeks, but its internet link is 1 Gbps and already half used. What should it do?',
    options: [
      'Order a Transfer Appliance for the bulk data, then sync the changes online',
      'Copy everything over the 1 Gbps link with gcloud storage cp',
      'Ask Google to raise the network quota',
      'Compress the files and send them by email',
    ],
    answers: [0],
    why: '300 TB at about 0.5 Gbps would take around two months. A Transfer Appliance moves the bulk offline, and an online sync catches up on what changed.',
  },
  {
    station: 'migration-plan',
    prompt: 'An enterprise plans its first migration waves. Which app is the best first candidate?',
    options: [
      'An internal reporting tool with few dependencies and a team keen to learn',
      'The core order database that every system calls',
      'The mainframe billing system',
      'Every app at once, to finish sooner',
    ],
    answers: [0],
    why: 'A first wave should be low risk and teach the team. The most connected systems move last, once the landing zone and the skills are proven.',
  },
  {
    station: 'migration-plan',
    prompt:
      'A company wants to test migrated VMs in Google Cloud without stopping or changing the VMware originals, then cut over with a short outage. Which tool and feature fit?',
    options: [
      'Migrate to Virtual Machines, with test clones before the final cut-over',
      'Database Migration Service with a continuous job',
      'Storage Transfer Service for each VM disk',
      'Manual disk exports and imports',
    ],
    answers: [0],
    why: 'Migrate to VMs replicates disks continuously and lets you start test clones while the source keeps running. The cut-over then needs only a short stop.',
  },
  {
    station: 'migration-plan',
    prompt:
      'A company has decided to retire its own data centre. Its on-premises Kubernetes clusters will run for another year beside new GKE clusters. Platform engineers want the same configuration and policies on both. What should they use?',
    options: [
      'GKE Enterprise fleets with Config Sync and Policy Controller across both sets of clusters',
      'Separate scripts for each environment',
      'A wiki page that lists the settings',
      'A second platform team for the on-premises clusters',
    ],
    answers: [0],
    why: 'Fleets group clusters wherever they run, Config Sync applies the same configuration from Git, and Policy Controller enforces the same rules. Scripts and wikis drift.',
  },
  {
    station: 'future-improvements',
    prompt:
      'A company wants to replace a large order monolith without stopping the business. Which approach should the architect recommend? Choose two.',
    options: [
      'Put a façade in front of the monolith and move one capability at a time to new services',
      'Gate each new service release on contract tests with its callers',
      'Freeze the monolith and rewrite everything for a single cut-over date',
      'Move every feature to microservices in the first sprint',
      'Let each new service read the monolith’s tables directly',
    ],
    answers: [0, 1],
    why: 'The strangler fig pattern moves risk in small steps, and contract tests keep each release from breaking callers. A big-bang rewrite concentrates risk, and shared tables couple the new services to the old schema.',
  },
  {
    station: 'future-improvements',
    prompt:
      'A SaaS provider serves 4,000 small customers and a few large regulated ones that demand strong isolation and their own bills. Which tenancy model fits?',
    options: [
      'Shared resources with a tenant id for small customers, and a dedicated project per large regulated customer',
      'A separate project for every one of the 4,000 customers',
      'One shared project for all customers with no tenant separation',
      'A separate organisation for each customer',
    ],
    answers: [0],
    why: 'A mixed model gives isolation and separate billing where it is needed, and low cost for the many small tenants. A project for each small tenant adds overhead, and no separation fails the regulated ones.',
  },
  {
    station: 'future-improvements',
    prompt:
      'Leadership asks for a platform that can support AI use cases quickly next year, but no use case is defined yet. What is the best preparation now?',
    options: [
      'Put data in governed, documented BigQuery tables with a catalogue and clear owners',
      'Train a general model on all company data now',
      'Buy GPUs on a three-year commitment',
      'Wait until a use case is approved before touching data',
    ],
    answers: [0],
    why: 'Clean, governed and discoverable data is what every later AI use case needs. Training or buying capacity without a use case wastes money.',
  },
  {
    station: 'future-improvements',
    prompt:
      'An architect wants a later team to understand why the company chose Spanner over Cloud SQL three years ago. What should be written at decision time?',
    options: [
      'An architecture decision record with the context, the options, the choice and what it gives up',
      'A slide deck for the launch party',
      'A comment in the Terraform file only',
      'Nothing, because the code explains itself',
    ],
    answers: [0],
    why: 'An ADR keeps the reasoning, so a later team can revisit the decision with facts when the requirements change.',
  },
  // More decision questions on messaging, mainframes and data sharing
  {
    station: 'business-requirements',
    prompt:
      'An order service must call a partner’s fragile API at no more than 10 requests a second, retry failures with backoff, and schedule some calls for later. Which service fits best?',
    options: [
      'Cloud Tasks with a queue rate limit and a retry policy',
      'A Pub/Sub topic with many push subscribers',
      'Eventarc triggers on the orders table',
      'A cron job on a VM',
    ],
    answers: [0],
    why: 'Cloud Tasks delivers each task to one handler at a controlled rate, with retries and scheduled delivery. Pub/Sub fans out events and does not cap the rate to one partner as simply.',
  },
  {
    station: 'business-requirements',
    prompt:
      'A bank publishes account events to Pub/Sub. Each account’s events must be processed in order, and after a bad release the team must re-process the last day of messages. What should it use? Choose two.',
    options: [
      'Ordering keys set to the account id',
      'Message retention with seek to replay the last day',
      'A separate topic per account',
      'A larger number of subscribers with no other change',
      'Synchronous calls instead of messaging',
    ],
    answers: [0, 1],
    why: 'Ordering keys keep each account’s messages in order, and seek replays retained messages after a fix. A topic per account does not scale, and more subscribers alone can reorder messages.',
  },
  {
    station: 'migration-plan',
    prompt:
      'A car maker is moving supply-chain logic off a mainframe. The business will switch only when the new system gives the same results as the old one on real data. What should the plan include? Choose two.',
    options: [
      'Dual Run, feeding the same live input to both systems and comparing the outputs',
      'Mainframe Connector to copy datasets to BigQuery so analytics can start early',
      'Switch off the mainframe on the first day of the project',
      'Rewrite all programs by hand before any testing',
      'Move only the reports and keep all logic on the mainframe forever',
    ],
    answers: [0, 1],
    why: 'Dual Run proves the new system matches before cut-over, and Mainframe Connector unlocks the data for analytics early. A big-bang switch-off risks the business.',
  },
  {
    station: 'network-storage-compute',
    prompt:
      'A manufacturer wants to sell anonymised fleet data to insurers. Insurers must query current data without receiving copies, and access must be revocable. What should it use?',
    options: [
      'BigQuery sharing (Analytics Hub) listings of curated, de-identified datasets',
      'Nightly CSV exports emailed to each insurer',
      'A public bucket with the data files',
      'Service account keys for each insurer on the raw tables',
    ],
    answers: [0],
    why: 'Listings let subscribers query live data in place, with access you can revoke and no copies to track. Exports and public buckets lose control, and keys on raw tables break privacy.',
  },
];
