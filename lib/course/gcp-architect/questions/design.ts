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
];
