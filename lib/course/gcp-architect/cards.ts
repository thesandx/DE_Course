/**
 * Cloud Architect flashcards, grouped by line. Original text, written for
 * this course. A card's progress id is its position in its line's deck, so
 * add new cards at the end of a line and never reorder them.
 */

import type { Flashcard } from '@/types/gcp';

export const CARDS: readonly Flashcard[] = [
  // Line 1: design
  {
    line: 'design',
    front: 'RTO vs RPO',
    back: 'RTO: how long the system may be down. RPO: how much data (in time) you may lose. Set both per system, from the business.',
  },
  {
    line: 'design',
    front: 'Build, buy, modify or retire',
    back: 'Build only what makes you different. Buy SaaS or managed products for the rest. Modify when a product nearly fits. Retire what nobody needs.',
  },
  {
    line: 'design',
    front: 'Committed use discount vs Spot vs on-demand',
    back: 'Commit for the steady base load, use Spot for interruptible batch work, and pay on demand (with autoscaling) for peaks.',
  },
  {
    line: 'design',
    front: 'The six pillars of the Well-Architected Framework',
    back: 'Operational excellence, security (privacy and compliance), reliability, cost optimization, performance optimization, sustainability.',
  },
  {
    line: 'design',
    front: 'Availability of parts in series',
    back: 'Multiply them: 99.9% × 99.9% ≈ 99.8%. A chain is less available than its weakest part. Redundant parts in parallel raise it.',
  },
  {
    line: 'design',
    front: 'Zonal vs regional vs multi-regional',
    back: 'Zonal survives nothing beyond a VM. Regional (several zones) survives a zone. Multi-regional survives a region.',
  },
  {
    line: 'design',
    front: 'A replica is not a backup',
    back: 'Replicas copy mistakes (a dropped table) at once. Backups and point-in-time recovery take you back to before the mistake.',
  },
  {
    line: 'design',
    front: 'Least-managed compute, in order',
    back: 'Cloud Run functions → Cloud Run → GKE Autopilot → GKE Standard → Compute Engine. Move right only when a need forces you.',
  },
  {
    line: 'design',
    front: 'Database by access pattern',
    back: 'Cloud SQL or AlloyDB: regional relational. Spanner: global relational. Bigtable: huge key-value at low latency. Firestore: documents, mobile sync. BigQuery: analytics.',
  },
  {
    line: 'design',
    front: 'Shared VPC vs VPC peering',
    back: 'Shared VPC: one host project owns the network; service projects use its subnets. Peering: private routes between two VPCs, not transitive.',
  },
  {
    line: 'design',
    front: 'Private Service Connect',
    back: 'Reach a Google API or a producer’s service through a private IP in your own VPC, with no peering of whole networks.',
  },
  {
    line: 'design',
    front: 'Migration paths',
    back: 'Rehost (as it is), replatform (small changes), refactor (change the code), rebuild or replace, retain, retire.',
  },
  {
    line: 'design',
    front: 'Migration Center',
    back: 'Discovers on-premises servers and their use, maps them, and estimates the cost of running them on Google Cloud.',
  },
  {
    line: 'design',
    front: 'Licences tied to physical cores',
    back: 'Bring your own licence on sole-tenant nodes, which give you whole physical servers.',
  },
  {
    line: 'design',
    front: 'Transfer time rule of thumb',
    back: '100 TB over 1 Gbps takes about 10 days at full speed. If the link is too slow for the deadline, use Transfer Appliance.',
  },
  {
    line: 'design',
    front: 'Cloud-first habits',
    back: 'Managed services, loose coupling with APIs and events, infrastructure as code, and automation for deploy, scale and heal.',
  },
  {
    line: 'design',
    front: 'Architecture decision record (ADR)',
    back: 'A short note of a big decision: the context, the options, the choice and what it gives up. Lets a later team revisit it with facts.',
  },

  // Line 2: provision
  {
    line: 'provision',
    front: 'HA VPN vs Dedicated vs Partner Interconnect',
    back: 'HA VPN: encrypted over the internet, quick, 99.99% SLA. Dedicated: your own 10, 100 or 400 Gbps circuits at a colocation facility. Partner: through a provider, 50 Mbps to 50 Gbps.',
  },
  {
    line: 'provision',
    front: 'Is Interconnect encrypted?',
    back: 'Not by itself. Add HA VPN over Interconnect, or MACsec, when traffic must be encrypted in transit.',
  },
  {
    line: 'provision',
    front: 'Cloud Router',
    back: 'Exchanges routes with your network by BGP over VPN or Interconnect, so new subnets are learned without static routes.',
  },
  {
    line: 'provision',
    front: 'Application LB vs passthrough Network LB',
    back: 'Application LB: HTTP(S), routes by host and path, Cloud CDN and Cloud Armor. Passthrough Network LB: TCP or UDP, keeps the client IP.',
  },
  {
    line: 'provision',
    front: 'Health check source ranges',
    back: '35.191.0.0/16 and 130.211.0.0/22. Allow them in the firewall, or every backend looks unhealthy.',
  },
  {
    line: 'provision',
    front: 'Cloud NAT',
    back: 'Outbound internet for VMs with no external IP. It never accepts unsolicited inbound connections.',
  },
  {
    line: 'provision',
    front: 'Cloud Storage classes and minimum storage time',
    back: 'Standard: none. Nearline: 30 days. Coldline: 90 days. Archive: 365 days. Colder classes cost less to keep and more to read.',
  },
  {
    line: 'provision',
    front: 'Bucket Lock',
    back: 'Locks a retention policy so no one, including admins, can delete or shorten it: write once, read many.',
  },
  {
    line: 'provision',
    front: 'Cloud SQL HA vs read replica',
    back: 'HA: a standby in another zone with automatic failover; it serves no reads. Read replica: serves reads; it is not a failover by itself.',
  },
  {
    line: 'provision',
    front: 'Backup vault',
    back: 'Backup and DR Service storage that enforces a minimum retention, so backups cannot be deleted early, even by an admin.',
  },
  {
    line: 'provision',
    front: 'Managed instance group',
    back: 'Identical VMs from an instance template, with autoscaling, autohealing (health checks) and rolling or canary updates.',
  },
  {
    line: 'provision',
    front: 'GKE Autopilot vs Standard',
    back: 'Autopilot: Google runs the nodes, you pay per pod. Standard: you design and pay for node pools, with full control.',
  },
  {
    line: 'provision',
    front: 'Workload Identity Federation for GKE',
    back: 'Pods act as a Google identity through their Kubernetes service account, with no key file.',
  },
  {
    line: 'provision',
    front: 'Cloud Run settings that matter',
    back: 'Concurrency (requests per instance), min instances (no cold starts), max instances (protect the database), VPC egress (private IPs).',
  },
  {
    line: 'provision',
    front: 'Agent Platform Pipelines',
    back: 'The repeatable ML workflow (formerly Vertex AI Pipelines): prepare, train, evaluate, register and deploy, with a gate on quality.',
  },
  {
    line: 'provision',
    front: 'TPU vs GPU',
    back: 'TPU: Google’s chips for large training and serving jobs. GPU: wide framework support. Pick by model, framework and price.',
  },
  {
    line: 'provision',
    front: 'Flex-start',
    back: 'GPU or TPU capacity for short, flexible jobs at a lower price: the job waits until capacity is free.',
  },
  {
    line: 'provision',
    front: 'Prebuilt AI APIs by data type',
    back: 'Images: Vision. Video: Video Intelligence. Audio: Speech-to-Text and Text-to-Speech. Text: Natural Language, Translation. Forms: Document AI.',
  },
  {
    line: 'provision',
    front: 'Gemini Enterprise',
    back: 'For employees: chat, search and agents grounded on company data, with NotebookLM for research on sources.',
  },
  {
    line: 'provision',
    front: 'Prompt, ground, tune',
    back: 'Try prompting first, then ground the model on your data (RAG), and tune only when those are not enough. Evaluate each step.',
  },

  // Line 3: security
  {
    line: 'security',
    front: 'Least privilege on Google Cloud',
    back: 'Predefined roles, granted to groups, at the lowest level (resource, project, folder). Avoid basic roles in production.',
  },
  {
    line: 'security',
    front: 'IAM deny policy',
    back: 'Blocks a permission for some principals whatever roles they have. Use it where an inherited allow cannot be removed.',
  },
  {
    line: 'security',
    front: 'Service account impersonation',
    back: 'A user or workload gets short-lived tokens for a service account, logged in audit logs, with no key file.',
  },
  {
    line: 'security',
    front: 'CMEK vs Cloud HSM vs Cloud EKM vs CSEK',
    back: 'CMEK: your key in Cloud KMS. HSM: the key in FIPS 140-2 Level 3 hardware. EKM: the key outside Google. CSEK: you send the key with each call (Compute Engine and Cloud Storage only).',
  },
  {
    line: 'security',
    front: 'Crypto-shredding',
    back: 'Destroy or disable the key version, and the data it encrypted becomes unreadable.',
  },
  {
    line: 'security',
    front: 'VPC Service Controls',
    back: 'A perimeter around projects: data in Google APIs cannot be copied out, even with valid credentials. Start in dry-run mode.',
  },
  {
    line: 'security',
    front: 'Organization Policy Service',
    back: 'Guardrails inherited down the hierarchy: allowed regions, no external IPs, no service account keys, domain-restricted sharing.',
  },
  {
    line: 'security',
    front: 'Identity-Aware Proxy',
    back: 'Checks identity and context before each request to a web app, and forwards SSH and RDP with no bastion host or public IP.',
  },
  {
    line: 'security',
    front: 'Binary Authorization',
    back: 'Admits only container images with the required attestations (built by your pipeline, scanned) to GKE or Cloud Run.',
  },
  {
    line: 'security',
    front: 'Model Armor',
    back: 'Screens AI prompts and responses for prompt injection, jailbreaks, harmful content, sensitive data and malicious URLs.',
  },
  {
    line: 'security',
    front: 'HIPAA on Google Cloud',
    back: 'Sign a Business Associate Agreement, keep PHI in covered services, and configure them correctly. Responsibility is shared.',
  },
  {
    line: 'security',
    front: 'Assured Workloads',
    back: 'A folder with controls for a compliance regime: data location, personnel access, and allowed services.',
  },
  {
    line: 'security',
    front: 'Shrink PCI DSS scope',
    back: 'Tokenise card numbers with a payment provider and isolate any cardholder systems in their own project and network.',
  },
  {
    line: 'security',
    front: 'Admin Activity vs Data Access audit logs',
    back: 'Admin Activity: configuration changes, always on, free. Data Access: reads and writes of data, mostly off by default, billed.',
  },
  {
    line: 'security',
    front: 'Sensitive Data Protection',
    back: 'Finds personal data (formerly Cloud DLP) and de-identifies it: masking, tokenisation, redaction, bucketing.',
  },

  // Line 4: processes
  {
    line: 'processes',
    front: 'Build once, deploy many',
    back: 'Build the image once in Cloud Build, store it in Artifact Registry, and promote the same image through every environment.',
  },
  {
    line: 'processes',
    front: 'First move in an incident',
    back: 'Mitigate first (roll back, fail over, add capacity). Find the root cause after users recover.',
  },
  {
    line: 'processes',
    front: 'Blameless postmortem',
    back: 'Timeline, impact, causes and action items with owners. Blame the process, not people, so problems are reported early.',
  },
  {
    line: 'processes',
    front: 'DR patterns, cheapest first',
    back: 'Backup and restore → pilot light → warm standby → active-active. Each step costs more and recovers faster.',
  },
  {
    line: 'processes',
    front: 'Service catalogue',
    back: 'Approved, reusable setups (Terraform modules, templates) that teams use to get secure, consistent resources fast.',
  },
  {
    line: 'processes',
    front: 'Change management',
    back: 'Explain the why, start with a pilot, train people, and give support. A cloud centre of excellence sets standards.',
  },
  {
    line: 'processes',
    front: 'Proof of concept rule',
    back: 'Agree measurable success criteria and the decision owner before it starts.',
  },
  {
    line: 'processes',
    front: 'CapEx vs OpEx',
    back: 'CapEx: buy assets up front. OpEx: pay for what you use. Cloud moves spend to OpEx and needs ongoing cost control.',
  },
  {
    line: 'processes',
    front: 'FinOps tools',
    back: 'See: labels and billing export to BigQuery. Control: budgets, quotas, policies. Optimise: recommenders, CUDs, Spot, autoscaling.',
  },
  {
    line: 'processes',
    front: 'Does a budget stop spending?',
    back: 'No. A budget alerts. To act, send its notifications to Pub/Sub and automate, or use quotas.',
  },

  // Line 5: implementation
  {
    line: 'implementation',
    front: 'Rolling vs canary vs blue-green',
    back: 'Rolling: replace a few at a time. Canary: a small share of traffic first. Blue-green: two full versions, switch all traffic, switch back to roll back.',
  },
  {
    line: 'implementation',
    front: 'Apigee vs API Gateway',
    back: 'Apigee: full API management (portal, products, quotas, analytics, monetisation). API Gateway: a light gateway for serverless backends.',
  },
  {
    line: 'implementation',
    front: 'API versioning',
    back: 'Publish breaking changes as a new version, run old and new side by side, and announce a retirement date.',
  },
  {
    line: 'implementation',
    front: 'Three levels of testing',
    back: 'Unit on each commit, integration with emulators or a test project, load tests at and above the peak before launch.',
  },
  {
    line: 'implementation',
    front: 'Migration tools by source',
    back: 'VMs: Migrate to Virtual Machines. Databases: Database Migration Service. Files: Storage Transfer Service. Warehouse SQL: BigQuery Migration Service.',
  },
  {
    line: 'implementation',
    front: 'Gemini Cloud Assist',
    back: 'An AI helper in the console: design, explain errors, write gcloud and Terraform, investigate causes, and suggest savings.',
  },
  {
    line: 'implementation',
    front: 'Cloud Shell',
    back: 'A browser terminal with gcloud, bq, kubectl and Terraform installed, and a 5 GB home folder that persists.',
  },
  {
    line: 'implementation',
    front: 'gcloud vs gcloud storage vs bq vs kubectl',
    back: 'gcloud: most services. gcloud storage: buckets and objects. bq: BigQuery. kubectl: objects inside a Kubernetes cluster.',
  },
  {
    line: 'implementation',
    front: 'Local emulators',
    back: 'Pub/Sub, Bigtable, Spanner, Firestore and Datastore. Set the emulator host variable and the client library uses it.',
  },
  {
    line: 'implementation',
    front: 'Terraform state',
    back: 'Keep it in a versioned Cloud Storage backend with locking, and apply through a pipeline or Infrastructure Manager.',
  },
  {
    line: 'implementation',
    front: 'Application Default Credentials',
    back: 'The client library finds credentials itself: gcloud application-default login on a laptop, the attached service account on Google Cloud.',
  },
  {
    line: 'implementation',
    front: 'Retrying API calls',
    back: 'Retry 429 and 503 with exponential backoff and jitter. Never retry a 400. Ask for quota ahead of a launch.',
  },

  // Line 6: operations
  {
    line: 'operations',
    front: 'The five principles of operational excellence',
    back: 'Operational readiness (CloudOps), incident and problem management, resource optimisation, automated change, continuous improvement.',
  },
  {
    line: 'operations',
    front: 'SLI, SLO, SLA, error budget',
    back: 'SLI: a measure of user experience. SLO: its target. SLA: a contract with penalties. Error budget: what the SLO lets fail.',
  },
  {
    line: 'operations',
    front: 'Toil',
    back: 'Manual, repetitive work that grows with the service and has no lasting value. Measure it and automate it away.',
  },
  {
    line: 'operations',
    front: 'Ops Agent',
    back: 'Collects in-guest metrics (memory, disk) and logs from Compute Engine VMs for Cloud Monitoring and Cloud Logging.',
  },
  {
    line: 'operations',
    front: 'Log sink destinations',
    back: 'Cloud Storage (cheap, long keep), BigQuery (analysis), Pub/Sub (other tools, SIEM), another log bucket. Aggregate at the organisation.',
  },
  {
    line: 'operations',
    front: 'Trace vs Profiler vs Error Reporting',
    back: 'Trace: which service is slow in a request. Profiler: which code uses CPU and memory. Error Reporting: which crashes are new or growing.',
  },
  {
    line: 'operations',
    front: 'Good alerting',
    back: 'Page on user-facing symptoms with SLO burn-rate alerts; send cause metrics to dashboards; link a runbook to each alert.',
  },
  {
    line: 'operations',
    front: 'Cloud Deploy',
    back: 'Delivery pipelines with ordered targets, releases, rollouts, approvals, canary steps and one-click rollback, for GKE and Cloud Run.',
  },
  {
    line: 'operations',
    front: 'Feature flag',
    back: 'Deploy code turned off, then release it to users by a switch, and turn it off in seconds with no deploy.',
  },
  {
    line: 'operations',
    front: 'DORA metrics',
    back: 'Deployment frequency, lead time for changes, change failure rate, time to restore service.',
  },
  {
    line: 'operations',
    front: 'Customer Care response times',
    back: 'Standard: 4 hours (P2). Enhanced: 1 hour (P1). Premium: 15 minutes (P1) plus a Technical Account Manager.',
  },
  {
    line: 'operations',
    front: 'Personalized Service Health',
    back: 'Shows Google Cloud incidents that affect your projects and resources, with alerts and updates.',
  },
  {
    line: 'operations',
    front: 'Chaos experiment steps',
    back: 'Steady state, hypothesis, inject a fault with a small blast radius and an abort plan, watch the SLIs, learn and fix.',
  },
  {
    line: 'operations',
    front: 'Pen testing on Google Cloud',
    back: 'No need to tell Google. Follow the Acceptable Use Policy and Terms of Service, and test only your own resources.',
  },
  {
    line: 'operations',
    front: 'Load test checklist',
    back: 'Real traffic mix, above the forecast peak, from many regions; watch SLIs, autoscaling, database limits and quotas.',
  },
];
