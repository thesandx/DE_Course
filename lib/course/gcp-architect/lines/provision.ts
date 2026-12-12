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
          body: "### Pick the link\n\n| Need | Choose | Notes |\n|---|---|---|\n| Quick, encrypted, modest bandwidth | HA VPN | 99.99% SLA with two tunnels on two interfaces; about 3 Gbps per tunnel |\n| Private, high bandwidth, you can reach a Google facility | Dedicated Interconnect | 10, 100 or 400 Gbps circuits |\n| Private, but no presence at a Google facility | Partner Interconnect | 50 Mbps to 50 Gbps per attachment |\n| Another cloud | Cross-Cloud Interconnect, or HA VPN to that cloud | Dedicated physical link to AWS, Azure, Oracle or Alibaba |\n\n- **Cloud Router** exchanges routes with BGP, so new subnets appear on both sides with no manual routes.\n- **Redundancy**: for 99.99% on Interconnect, use four connections in two metros. For 99.9%, two connections in one metro, in different edge availability domains.\n- Interconnect is not encrypted by itself. Add **HA VPN over Interconnect** or MACsec when the rules ask for encryption in transit.\n- **Network Connectivity Center** is a hub that joins VPN, Interconnect and VPC spokes, so sites can reach each other through Google.\n\n### Google Cloud to Google Cloud\n\n- VPC Network Peering, Shared VPC, Private Service Connect, or NCC VPC spokes join networks inside Google.\n- HA VPN between two VPCs works when you need transitive routing through Cloud Router.\n\n### Overlapping IP ranges during a migration\n\nOn-premises ranges often clash with cloud ranges, and renumbering takes months. Options:\n\n- **Private Service Connect endpoints**: publish Cloud SQL, Google APIs (including the Agent Platform) or your own services as one internal IP that on-premises hosts reach over Interconnect or VPN. Only that one address must be routable.\n- **Private NAT** (hybrid NAT): translate the overlapping on-premises or spoke ranges to a non-overlapping range as traffic crosses.\n- Never solve overlap by giving managed services public endpoints. Never expect peering to accept overlapping ranges.\n\n### Network Connectivity Center, in more detail\n\n- **VPC spokes** connect many VPCs through one hub, in a **mesh** (all reach all) or **star** (edge VPCs reach only the centre) topology. It replaces a mesh of peerings and avoids the peering limits.\n- **Hybrid spokes** (VPN, Interconnect attachments, router appliances) let branch sites reach each other across Google's network: **site-to-site data transfer**.\n- **Cloud WAN** packages this backbone for enterprises that join many offices and clouds.\n\n> [!trap] Exam traps\n> One Interconnect connection for a 99.99% requirement.\n>\n> Assuming Dedicated Interconnect encrypts traffic.\n>\n> Advertising the overlapping range with a longer prefix to \"win\" the route. It breaks one side. Use PSC endpoints or NAT.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'set up in days, encrypted, low cost' | HA VPN |\n| 'consistent latency, 20 Gbps, private' | Dedicated or Partner Interconnect |\n| 'on-premises ranges overlap the VPC, reach managed services privately' | PSC endpoints over the hybrid link, with NAT for the overlap |\n| 'many VPCs and branches, no peering mesh' | Network Connectivity Center hub |",
        },
        {
          title: 'VPC design and load balancing',
          body: "### VPC design\n\n- Use **custom mode** VPCs and plan ranges. Auto mode makes a subnet in every region with fixed ranges that can clash.\n- One **Shared VPC** per environment (prod, non-prod) is a common landing-zone pattern.\n- Keep VMs on **internal IPs**. Reach the internet out through **Cloud NAT**, reach Google APIs through **Private Google Access** or a PSC endpoint.\n- Managed services (Cloud SQL, Memorystore) connect with **private services access** or PSC.\n- **Cloud DNS**: private zones for internal names, forwarding zones and DNS peering for hybrid names.\n\n### Load balancer choice\n\n1. HTTP(S) traffic from the internet, global users → **global external Application LB** (Cloud CDN, Cloud Armor, managed certificates, URL maps).\n2. HTTP(S) in one region, or a rule to keep traffic in one country → **regional external Application LB**.\n3. HTTP(S) between services inside the VPC → **internal Application LB**.\n4. TCP with TLS offload → **proxy Network LB**.\n5. UDP, or you must see the client IP, or non-HTTP protocols → **passthrough Network LB** (external or internal).\n\n- Backends can be MIGs, network endpoint groups (GKE pods, Cloud Run, internet endpoints) or buckets.\n- A URL map can send «/api» to one backend and «/static» to a bucket.\n\n### Certificates and the front end\n\n- **Certificate Manager** issues and renews **Google-managed certificates** for the global external Application LB, many domains at once, and DNS authorisation lets you issue them before the cut-over.\n- **Network Service Tiers**: Premium (default) carries traffic on Google's backbone to the nearest edge; Standard tier is cheaper and regional. The global load balancers need Premium.\n- **Serverless NEGs** put Cloud Run, Cloud Run functions or App Engine behind the global load balancer, with Cloud Armor and Cloud CDN in front.\n\n### Egress control\n\n- **Secure Web Proxy** filters outbound web traffic by URL or host name and logs it. Use it when workloads may call only approved external sites.\n- **Cloud NAT** logs give the record of outbound connections.\n\n> [!trap] Exam traps\n> A passthrough Network LB for an app that needs URL routing or Cloud Armor.\n>\n> A self-managed certificate on each VM. Use Google-managed certificates on the load balancer, renewed for you.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'one IP for users worldwide, nearest backend' | Global external Application LB |\n| 'game server over UDP, keep client IP' | External passthrough Network LB |\n| 'many domains, certificates renewed automatically' | Certificate Manager with Google-managed certificates |\n| 'workloads may call only approved external sites' | Secure Web Proxy |",
        },
        {
          title: 'Network security: firewalls, Cloud Armor and IDS',
          body: "### Firewalls in layers\n\n- **VPC firewall rules**: allow or deny by IP range, protocol, port, network tag or service account. Use service accounts over tags: only IAM can change who has a service account.\n- **Network firewall policies**: a group of rules you attach to one or many networks.\n- **Hierarchical firewall policies**: rules at the organisation or folder, for rules no project may undo (block a port everywhere, allow a health-check range).\n- **Cloud Next Generation Firewall** (Cloud NGFW): adds FQDN and geo rules, threat intelligence, and in the Enterprise tier intrusion prevention (IPS).\n- **Cloud IDS**: detects intrusions on mirrored traffic and alerts.\n\n### At the front door\n\n- **Cloud Armor** on the external Application LB: WAF rules (OWASP top 10), IP allow and deny lists, geo rules, rate limiting, and adaptive protection against layer 7 DDoS.\n- Google's edge absorbs layer 3 and 4 DDoS for load-balanced traffic.\n\n### Access control for admins\n\n- **Identity-Aware Proxy (IAP)** TCP forwarding gives SSH and RDP to VMs with no external IP and no bastion host. Allow only the IAP range «35.235.240.0/20» on port 22.\n\n### How the firewall layers decide\n\nRules are evaluated from the top down: **organisation** policy, then **folder** policies, then the **VPC** (network firewall policies and VPC rules).\n\n- Each rule has an action: **allow**, **deny** or **goto_next**.\n- A deny at the organisation cannot be undone below it. An allow at the organisation also ends the evaluation.\n- **goto_next** hands the decision to the next level. Use it when the security team wants to block some traffic everywhere but let each folder or VPC decide the rest.\n- Use **secure tags** in firewall policies: IAM controls who can attach a tag, unlike network tags.\n\n### Cloud Armor, beyond WAF rules\n\n- **Adaptive Protection** learns normal traffic and proposes rules during a layer 7 attack.\n- **Bot management** with reCAPTCHA Enterprise; **rate-based bans** for abusive clients.\n- **Edge security policies** protect content served from Cloud CDN and buckets.\n\n> [!trap] Exam traps\n> A bastion VM with a public IP when IAP TCP forwarding would do.\n>\n> Using a project firewall rule for a control that must hold across the whole organisation.\n>\n> An allow rule at the organisation for traffic that a folder must be able to block. Use goto_next so the lower level decides.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'block SQL injection and limit requests per client' | Cloud Armor |\n| 'no project may open RDP to the internet' | Hierarchical firewall policy |\n| 'block it everywhere, let each team decide the rest' | Hierarchical policy with deny rules and goto_next |\n| 'layer 7 DDoS that changes shape' | Cloud Armor Adaptive Protection |",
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
        {
          point:
            'Hierarchical firewall rules allow, deny or goto_next. Overlapping ranges are solved with PSC endpoints or Private NAT, never with public endpoints.',
          check: {
            type: 'choice',
            prompt:
              'A security team must block Telnet in every project, but each business unit decides its other inbound rules. How should the organisation-level firewall policy be written?',
            options: [
              'Deny Telnet at the organisation, and goto_next for other traffic so folder and VPC rules decide',
              'Allow all traffic at the organisation, and deny Telnet in each VPC',
              'Deny all traffic at the organisation',
              'Ask each team to add a Telnet deny rule in its own VPC',
            ],
            answers: [0],
            why: 'A deny at the top holds everywhere. goto_next passes everything else down to the folder and VPC levels. An allow at the top would end evaluation and stop lower levels deciding.',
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
          body: "### Location\n\n- **Region**: lowest cost, data in one region.\n- **Dual-region**: two named regions. **Turbo replication** copies new objects within 15 minutes (RPO target).\n- **Multi-region** (US, EU, ASIA): highest availability for content served widely.\n\n### Classes and lifecycle\n\n| Class | Minimum storage | Use |\n|---|---|---|\n| Standard | none | Hot data |\n| Nearline | 30 days | Read about once a month |\n| Coldline | 90 days | Read about once a quarter |\n| Archive | 365 days | Kept for years, read rarely |\n\n- **Lifecycle rules** change the class or delete objects by age, version or prefix.\n- **Autoclass** moves each object by its own access pattern. Good when you cannot predict access.\n- Colder classes cost less to store and more to read. Every class reads in milliseconds.\n\n### Protection and access\n\n- **Object versioning** keeps old versions; **soft delete** keeps deleted objects for a set time (7 days by default).\n- **Retention policy** with **Bucket Lock** makes objects undeletable for a period: write once, read many (WORM).\n- **Uniform bucket-level access**: IAM only, no object ACLs. Turn on **public access prevention**.\n- **Signed URLs** give time-limited access to one object without an account.\n\n### Autoclass or lifecycle rules\n\n- **Autoclass**: each object starts in Standard and moves colder when nobody reads it (Nearline after 30 days, Coldline after 90, Archive after 365 if you turn that on). A read moves it back to Standard. No retrieval or early-delete fees for these moves. Best when access is **unpredictable** and the team does not want to tune rules.\n- **Lifecycle rules**: you decide the age for each move. Best when access is **predictable** (\"read for a week, then never\").\n- Autoclass and a lifecycle rule that changes class do not mix. Lifecycle **delete** rules still work with Autoclass.\n\n### Keep, and also save money\n\n- A **retention policy** (with Bucket Lock for WORM) works with Autoclass: objects get cheaper while nobody can delete them inside the period.\n- **Object holds**: an **event-based hold** starts the retention clock on an event (for example a contract ends); a **temporary hold** freezes an object for a legal case.\n- **Object retention lock** sets retention per object when objects in one bucket need different periods.\n\n> [!trap] Exam traps\n> Archive class for data read every week: the read and early-delete fees cost more.\n>\n> A lifecycle rule that deletes objects after 90 days on data that a regulation says to keep for seven years.\n>\n> Writing straight to Archive for data that is read again within weeks: retrieval fees and the 365-day minimum cost more.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'regulator: records must not be deleted for 7 years' | Retention policy with Bucket Lock |\n| 'access pattern unknown, keep cost low' | Autoclass |\n| 'access unpredictable, no tuning, no retrieval surprises' | Autoclass |\n| 'cheap over time but never deleted early' | Autoclass plus a retention policy |",
        },
        {
          title: 'Databases: capacity, replicas, growth and latency',
          body: "### Cloud SQL\n\n- **HA**: a standby in another zone with synchronous replication; Enterprise edition SLA 99.95%, Enterprise Plus 99.99%.\n- **Read replicas** spread reads, in the same or another region. A cross-region replica can be promoted for disaster recovery.\n- Storage can grow automatically. Plan CPU and memory with the machine tier; connection limits grow with memory.\n- Connect with the **Cloud SQL Auth Proxy** or the language connectors: IAM-based, encrypted, no IP allow lists.\n\n### Spanner\n\n- Size by **processing units** (100 PU = one tenth of a node) or nodes; add capacity with no downtime, or use autoscaling.\n- Choose a regional, dual-region or multi-region **instance configuration** by where users write.\n- Design keys that spread writes; avoid ever-rising keys like timestamps at the start.\n\n### Bigtable\n\n- Add nodes for throughput; **autoscaling** keeps CPU in a target band.\n- **Replication** between clusters in different zones or regions gives availability and lets you route reads near users.\n- Row-key design decides speed: put the field you read by first, and spread hot keys.\n\n### Firestore and Memorystore\n\n- Firestore scales by itself; choose a regional or multi-region location once.\n- Memorystore: pick the tier (with or without a replica) and size; use it to cut read latency.\n\n### Editions and features that decide answers\n\n- **Cloud SQL Enterprise Plus**: faster machines, a **data cache** on local SSD for reads, near-zero downtime maintenance, and 99.99% SLA. Use it for the busiest MySQL or PostgreSQL apps.\n- **AlloyDB for PostgreSQL**: PostgreSQL-compatible, much faster for transactions and with a columnar engine for analytics on the same data. Read pool instances scale reads.\n- **Spanner editions** (Standard, Enterprise, Enterprise Plus): multi-region configurations, and features such as geo-partitioning, need the higher editions.\n- **Bigtable app profiles** route each app to a cluster (single-cluster) or to the nearest healthy one (multi-cluster), so batch analytics do not slow the serving app.\n- **Memorystore for Valkey or Redis Cluster** scales out by shards, with replicas in other zones.\n\n> [!trap] Exam traps\n> Adding a read replica to fix slow writes. Replicas only take reads.\n>\n> A larger Cloud SQL machine to fix reporting load. A read replica, or AlloyDB with its columnar engine, separates the workloads.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'reporting queries slow down the app database' | Cloud SQL read replica |\n| 'writes grow ten times next year' | Spanner or Bigtable, sized by nodes or processing units |\n| 'PostgreSQL, fast transactions and live analytics on the same data' | AlloyDB |\n| 'batch jobs must not slow the serving app on Bigtable' | App profiles routing to separate clusters |",
        },
        {
          title: 'Data protection, retention and access',
          body: "### Backups by service\n\n- **Compute Engine**: snapshot schedules for disks, machine images for whole VMs.\n- **Cloud SQL**: automated backups and point-in-time recovery (binary logs or write-ahead logs).\n- **Spanner**: backups and point-in-time recovery up to 7 days.\n- **Bigtable** and **Firestore**: managed backups; Firestore also has point-in-time recovery.\n- **Backup and DR Service**: one place to manage backups of VMs, databases and more, with **backup vaults** that enforce a minimum retention nobody can shorten.\n\n### Retention and lifecycle\n\n- Keep each data class only as long as the policy says. Delete the rest: it costs money and raises risk.\n- Apply retention in the service (bucket retention policy, log bucket retention, table expiration in BigQuery).\n\n### Security and access for storage\n\n- IAM at the right level: a bucket or a dataset, not the whole project.\n- Encryption is on by default. Use **CMEK** when you must control or revoke keys.\n- Keep data near its users for speed, and in the allowed location for compliance.\n\n### Immutable backups, done centrally\n\nFor a rule such as \"nobody, not even a project owner, may delete or shorten backups for 30 days\":\n\n1. Turn on **Backup and DR Service** and create a **backup vault** with an enforced minimum retention of 30 days. The vault is immutable and indelible for that period.\n2. Attach **backup plans** to the VMs and Cloud SQL instances, by label or project, from one management project.\n3. Restore into a separate **recovery project** when the source project is compromised.\n\nPoint-in-time recovery, snapshot schedules and exports help, but each can be changed or deleted by a project owner, so none meets the rule alone.\n\n> [!trap] Exam traps\n> Relying on the same project for production and its only backups. An attacker or a mistake can remove both.\n>\n> Snapshot schedules with 30-day retention in each project. A project owner can still delete them, and each project is run separately.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'ransomware must not be able to delete backups' | Backup vault with enforced retention |\n| 'restore a VM exactly as it was' | Machine image |\n| 'nobody may delete backups, restore into another project' | Backup and DR Service vault with enforced retention |",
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
        {
          point:
            'Autoclass fits unpredictable access with no tuning; lifecycle rules fit predictable access. A retention policy works with either and stops early deletes.',
          check: {
            type: 'choice',
            prompt:
              'Generated product images are read heavily for a few weeks, then rarely, and must be kept for seven years. Which bucket design keeps cost low with no risk of deletion?',
            options: [
              'Autoclass on, plus a seven-year retention policy',
              'Nearline from day one, with no rules',
              'Standard, with a lifecycle rule that deletes after 90 days',
              'Archive from day one, with object versioning',
            ],
            answers: [0],
            why: 'Autoclass moves cold objects to cheaper classes with no retrieval fees, and the retention policy blocks deletion for seven years. The other options either delete too early or charge for early reads.',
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
          body: "### Managed instance groups\n\n- An **instance template** fixes the machine type, image, disks and metadata. A MIG makes identical VMs from it.\n- **Autoscaling** on CPU, load balancer use, a Cloud Monitoring metric, or a schedule (for a known sale).\n- **Autohealing**: a health check recreates a VM that stops answering.\n- **Regional MIG**: VMs spread over zones. **Rolling updates** replace VMs a few at a time with a new template; a canary can run a second template on a few VMs.\n- Stateful MIGs keep disks and names for apps that need them.\n\n### Spot or standard\n\n- **Spot VMs** may stop at any time (with about 30 seconds notice). Use for batch, CI runners and the extra workers of a fleet.\n- Keep a base of standard VMs for steady load and add Spot for the peak.\n\n### Keeping VMs patched\n\n- **VM Manager**: OS patch management (patch jobs and schedules), OS inventory and OS policies, through the agent.\n- Bake images with the latest patches and roll them out by updating the MIG template.\n\n### VMware workloads\n\n- **Google Cloud VMware Engine** runs your vSphere environment on dedicated nodes, with the same VMware tools. Its networks connect to your VPC.\n\n### Two ways to patch: in place or immutable\n\n| | VM Manager patch jobs | Immutable image pipeline |\n|---|---|---|\n| How | The agent installs updates on running VMs in a maintenance window | Build a new hardened image each month, then roll the MIG to it |\n| Drift | Each VM can still change by hand | Every VM matches a vetted image |\n| Rollback | Hard: uninstall packages | Easy: roll back to the previous template |\n| Fits | Long-lived VMs that cannot be replaced | Stateless VMs in MIGs, strict audit rules |\n\n- Build images with a pipeline (Cloud Build with Packer, or another image builder), scan them, and publish them to an **image family**. Templates point at the family or a fixed image.\n- **OS Login** with IAM replaces SSH keys in metadata; block SSH entirely when no one should log in.\n- **Shielded VMs** (secure boot, vTPM, integrity monitoring) and **Confidential VMs** (memory encrypted in use) harden the host.\n\n> [!trap] Exam traps\n> Patching VMs of a MIG by hand. Change the template and roll it out.\n>\n> VM Manager patching in place when the rule says \"no in-place patching\" and \"replace every host from a vetted image\". Use an image pipeline and rolling MIG updates.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'traffic doubles every Black Friday at 9 a.m.' | MIG with scheduled autoscaling |\n| 'VMs keep restarting behind the load balancer' | Health check or firewall for the health-check ranges |\n| 'no patching in place, documented rollback' | Image pipeline plus MIG rolling update |\n| 'data encrypted while in use' | Confidential VMs |",
        },
        {
          title: 'GKE: Autopilot or Standard, scaling and networking',
          body: "### Modes\n\n- **Autopilot**: Google manages nodes; you pay for pod requests. Good default.\n- **Standard**: you manage node pools (machine types, GPUs, Spot nodes, custom kernels).\n- **Regional clusters** run the control plane and nodes in three zones.\n\n### Scaling\n\n- **Horizontal Pod Autoscaler**: more pods on CPU, memory or custom metrics.\n- **Vertical Pod Autoscaler**: right-size requests.\n- **Cluster autoscaler** (Standard) or Autopilot adds nodes when pods cannot fit.\n- **Spot pods or Spot node pools** for fault-tolerant work.\n\n### Networking and security\n\n- **VPC-native** clusters give pods VPC IPs (alias ranges). Plan pod and service ranges.\n- **Private nodes** have no external IPs; reach the control plane through a private endpoint.\n- **Gateway API or Ingress** creates Google load balancers for services.\n- **Workload Identity Federation for GKE**: pods act as IAM principals with no keys.\n- **Fleets and GKE Enterprise**: manage many clusters, in the cloud and on premises (Google Distributed Cloud), with Config Sync and Policy Controller.\n\n### Upgrades without surprises\n\n- **Release channels** (Rapid, Regular, Stable, Extended) pick how soon a cluster gets new versions. Google upgrades the control plane and nodes for you.\n- **Maintenance windows** and **exclusions** keep upgrades out of busy periods.\n- **Surge** or **blue-green** node upgrades, with **Pod Disruption Budgets**, keep enough pods running.\n- **Backup for GKE** saves cluster resources and volumes for restore into the same or another cluster.\n\n### Manage Google Cloud resources from Kubernetes\n\n**Config Connector** lets a team declare buckets, Pub/Sub topics, Cloud SQL instances and IAM as Kubernetes resources. Config Sync applies them from Git. It suits a platform team that already runs everything through Kubernetes and GitOps.\n\n> [!trap] Exam traps\n> Storing a service account key in a Kubernetes secret instead of Workload Identity Federation.\n>\n> Turning off auto-upgrades to avoid disruption. Use a release channel with maintenance windows, exclusions and Pod Disruption Budgets instead.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'no node management' | GKE Autopilot |\n| 'consistent policy for clusters on premises and in the cloud' | GKE Enterprise fleets |\n| 'manage cloud resources with kubectl and GitOps' | Config Connector with Config Sync |\n| 'no upgrades during the holiday sale' | Maintenance exclusion |",
        },
        {
          title: 'Serverless compute and infrastructure as code',
          body: "### Cloud Run\n\n- **Services** answer requests; **jobs** run to completion; **worker pools** pull work.\n- **Concurrency**: one instance takes many requests at once (default 80, up to 1000). Raise it to cut cost, lower it for heavy requests.\n- **Min instances** remove cold starts; **max instances** protect a database behind it.\n- **Direct VPC egress** or a Serverless VPC Access connector reaches private IPs (Cloud SQL, Memorystore).\n- Traffic splits between **revisions** give canary releases and instant rollback.\n\n### Cloud Run functions\n\n- One function per event: Pub/Sub, Cloud Storage, Eventarc, HTTP. Built and run on Cloud Run.\n\n### Orchestration and configuration\n\n- Write infrastructure as code: **Terraform** (or **Infrastructure Manager**, which runs Terraform for you).\n- Configure VMs with startup scripts, images, or OS policies; configure clusters with Config Sync.\n- Keep configuration in Git, review it, and apply it through a pipeline, not by hand.\n\n### Cloud Run jobs for batch\n\n- A job runs one or more **tasks** and exits. Set the task count and the **parallelism**; each task reads its index and takes its share, such as one supplier feed.\n- Failed tasks retry on their own. You pay only while tasks run.\n- Start jobs with **Cloud Scheduler**, or from **Workflows**, which an Eventarc event can start.\n\n### Where Infrastructure as Code runs\n\n- **Infrastructure Manager** runs Terraform for you, keeps the state and logs each run.\n- **Config Connector** declares resources as Kubernetes objects.\n- Whatever the tool, the pipeline applies changes and people review pull requests. Console changes cause drift that the next run reverts or that a drift check reports.\n\n> [!trap] Exam traps\n> Cloud Run reaching a private Cloud SQL IP with no VPC egress set up.\n>\n> A Cloud Run service called once per feed for a 40-minute batch. Jobs with parallel tasks are built for run-to-completion work.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'run a container nightly until it finishes' | Cloud Run jobs |\n| 'avoid cold starts for the checkout API' | Min instances |\n| '40-minute nightly batch, splits by feed, nothing runs the rest of the day' | Cloud Run jobs with parallel tasks |",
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
        {
          point:
            'For "no patching in place", build a hardened image each month and roll the MIG to it. VM Manager patches long-lived VMs in place.',
          check: {
            type: 'choice',
            prompt:
              'Auditors found drift on hand-patched VMs. The new rule: no host is patched in place, each is replaced monthly from a vetted image, with a documented rollback. What should you build?',
            options: [
              'A monthly image pipeline that publishes to an image family, and rolling MIG updates to the new template',
              'VM Manager patch jobs in a maintenance window',
              'unattended-upgrades in each VM with a monthly reboot',
              'A configuration tool that upgrades packages over SSH',
            ],
            answers: [0],
            why: 'An image pipeline gives identical, vetted hosts, and rolling back is switching the template back. The other options change running VMs in place.',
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
          body: "### The Agent Platform\n\nGemini Enterprise Agent Platform is the new name (April 2026) for Vertex AI. Older docs, questions and code still say Vertex AI. The parts for classic ML keep their roles:\n\n- **Data**: BigQuery and Cloud Storage as sources; **Feature Store** to serve the same features online and offline.\n- **Train**: AutoML for tabular, image or text data with no code; **custom training** with your own container and framework.\n- **Track**: experiments, metadata, and the **Model Registry** for versions.\n- **Serve**: online prediction **endpoints** (autoscaling, traffic split between model versions) and **batch prediction**.\n- **Watch**: **model monitoring** for skew and drift.\n\n### Pipelines\n\n- **Agent Platform Pipelines** (Vertex AI Pipelines) runs Kubeflow Pipelines or TFX definitions, serverless.\n- A pipeline makes the lifecycle repeatable: ingest → validate → train → evaluate → register → deploy, with a gate that deploys only if the new model is better.\n- Trigger it on a schedule, on new data, or from CI/CD.\n\n### Data integration\n\n- Keep training data where it lives: read from BigQuery directly, or from Cloud Storage files.\n- Use Dataflow to clean and join data at scale before training.\n\n### Lineage, reproducibility and approvals\n\n- **ML Metadata** records each pipeline run: input data version, code version, parameters, metrics and the model it made. Auditors can trace a deployed model back to its data.\n- The **Model Registry** holds versions with aliases (such as «champion»). A deploy step promotes a version only after an evaluation gate, and, when the rules ask, a person's approval.\n- **Pipeline caching** skips steps whose inputs did not change, so a retry does not repeat expensive work.\n- Pipelines are serverless: no Kubernetes or Airflow to run. Choose Cloud Composer when the wider data platform already runs on Airflow.\n\n### Human in the loop, without a waiting process\n\nWhen people review AI output days later, do not keep a process waiting:\n\n1. A batch step writes the proposals to a **review queue** (a table or Firestore collection, keyed by item).\n2. Reviewers approve or reject in an app.\n3. Each decision sends an event. A **Workflows callback** or a Pub/Sub trigger resumes the publish step for the approved items only.\n\n> [!trap] Exam traps\n> Retraining by running notebooks by hand each week. Use a pipeline.\n>\n> A pipeline step that blocks for days until people finish reviewing. Store the proposals, end the run, and resume on approval events.\n>\n> Running weekly retraining from notebooks. It gives no lineage and no gate.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'automate retraining and deployment' | Agent Platform Pipelines |\n| 'same features in training and serving' | Feature Store |\n| 'lineage and reproducible runs, no Kubernetes to operate' | Agent Platform Pipelines with ML Metadata and Model Registry |\n| 'human approval days later' | Review queue plus a workflow that resumes on approval |",
        },
        {
          title: 'AI Hypercomputer, accelerators and consumption models',
          body: "### Hardware\n\n- **GPUs** (NVIDIA, on A-series and G-series machines): flexible, wide framework support.\n- **TPUs**: Google's chips for large training and serving, very efficient for big matrix work (JAX, PyTorch/XLA, TensorFlow).\n- **AI Hypercomputer** combines the chips with fast networking, storage (Cloud Storage FUSE, Managed Lustre, Hyperdisk ML) and software (GKE, Slurm through Cluster Toolkit) for large jobs.\n\n### Where to run\n\n- **Agent Platform custom training** or serving: managed, least operations.\n- **GKE** with GPU or TPU node pools: control and sharing across teams.\n- **Cloud Run** with GPUs: serverless inference for models that fit one GPU, scaling to zero.\n- **Cloud Run functions** for small glue steps around the pipeline.\n\n### Consumption models\n\n| Need | Choose |\n|---|---|\n| Steady, long-running use | Committed use discounts or reservations |\n| A big job that can wait for capacity | Dynamic Workload Scheduler (Flex-start) |\n| A fixed training window | Calendar-mode reservations |\n| Fault-tolerant, lowest price | Spot GPUs or TPUs with checkpoints |\n| Short tests | On-demand |\n\n### Pathways and very large jobs\n\n- **Pathways** is Google's runtime that coordinates one model across many TPU hosts and slices. It runs large JAX training and serving jobs as one program, and it handles failures and restarts.\n- A three-week pretraining run on hundreds of chips needs: **multi-host TPU slices** (or GPU clusters with fast networking), **checkpoints** to Cloud Storage, and queued capacity from **Dynamic Workload Scheduler**.\n\n### Dynamic Workload Scheduler, two modes\n\n| Mode | What you get | Fits |\n|---|---|---|\n| **Flex-start** | The job waits in a queue, then gets all its accelerators at once, for up to 7 days, at a discount | Start time flexible |\n| **Calendar mode** | A reservation of GPUs or TPUs for fixed dates you choose, up to 90 days | A run that must start on a fixed date and must not be stopped |\n\n> [!trap] Exam traps\n> Spot accelerators for a training job that cannot checkpoint.\n>\n> Spot capacity for a run that must not be stopped and must start on a fixed date. Calendar mode reserves exactly that window.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'train a very large model efficiently on Google hardware' | TPUs on AI Hypercomputer |\n| 'GPUs for a batch job, start time flexible' | Dynamic Workload Scheduler, Flex-start |\n| 'fixed dates, no preemption, pay only for the window' | Calendar mode reservation |\n| 'JAX across hundreds of TPU chips as one program' | Pathways on AI Hypercomputer |",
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
        {
          point:
            'A fixed-date run that must not stop: Calendar mode. A flexible start: Flex-start. Very large JAX jobs across TPU slices: Pathways. Human approval days later: a review queue and an event that resumes the workflow.',
          check: {
            type: 'match',
            prompt: 'Match each training need to the capacity choice.',
            pairs: [
              [
                'Three weeks of 512 accelerators from a fixed date, no preemption',
                'Dynamic Workload Scheduler Calendar mode',
              ],
              ['A job that can wait in a queue for its GPUs', 'Flex-start'],
              ['Cheapest, can restart from checkpoints any time', 'Spot VMs with checkpoints'],
              ['Steady inference all year', 'Committed use discounts or reservations'],
            ],
            why: 'Calendar mode reserves a fixed window, Flex-start queues for capacity at a discount, Spot is cheapest for work that can stop, and commitments fit steady use.',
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
          body: "### By data type\n\n| Data | Prebuilt choice | Typical use |\n|---|---|---|\n| Images | Cloud Vision API | Labels, text (OCR), faces, SafeSearch for unsafe content |\n| Images to make or edit | Imagen | New images, variants, background change, text overlays |\n| Video | Video Intelligence API | Labels, shot changes, explicit content, text |\n| Video to make | Veo | Generate short videos |\n| Speech | Speech-to-Text (Chirp models), Text-to-Speech | Transcripts, voices |\n| Text | Natural Language API, Translation API | Entities, sentiment, translation |\n| Documents | Document AI | Forms, invoices, IDs to structured data |\n| Search | Vertex AI Search, and AI Commerce Search for retail (formerly Search for commerce) | Search and recommendations over your own content and products |\n| Conversation | Conversational Agents (Dialogflow CX), Gemini Enterprise for Customer Experience (formerly Customer Engagement Suite) | Virtual agents for chat and voice, contact centre |\n\n### When to choose a prebuilt API\n\n- The task is common and the API does it well enough.\n- You have no labelled data, or no ML team.\n- Move to a Gemini model when the task needs reasoning across types, or a custom prompt.\n\n### Generate and edit images and video\n\n- **Imagen** generates images and **edits** them: mask-based inpainting (change one area, such as a product colour), outpainting, background replacement and upscaling. No training or hosting.\n- Give **Gemini** the supplier's spec sheet as context, so product text stays true to the facts.\n- **SynthID** watermarks AI-made images, video and audio, so they can be identified later.\n- **Veo** generates short videos from text or an image.\n\n> [!trap] Exam traps\n> Training an image classifier to detect unsafe images, when SafeSearch already does it.\n>\n> Fine-tuning an image model for colour variants and background swaps. Imagen editing does both with no training.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'extract fields from scanned invoices' | Document AI |\n| 'customers search the catalogue in natural language' | Vertex AI Search for commerce |\n| 'recolour the product and swap the background, no training' | Imagen editing |\n| 'descriptions must match the spec sheet' | Gemini with the spec sheet as grounding context |",
        },
        {
          title: 'Gemini Enterprise, agents and NotebookLM',
          body: "### Gemini Enterprise\n\n**Gemini Enterprise** (it took over Google Agentspace in late 2025) is the workplace product for employees:\n\n- A chat assistant grounded on company data, through connectors to Drive, SharePoint, Jira, Salesforce and more, with the user's own permissions.\n- **Agents**: prebuilt ones (research, idea generation) and agents your teams build and publish.\n- **NotebookLM Enterprise**: notebooks that answer only from the sources you add, with citations. Good for a team that studies one set of documents.\n\n### Building your own agents\n\n- The Agent Platform gives the **Agent Development Kit** (code), **Agent Studio** (low code) and **Agent Garden** (samples).\n- **Agent Runtime** (formerly Agent Engine) hosts, scales and secures agents in production.\n- Ground agents with RAG on your data; give them tools (APIs) with the least privilege.\n\n### Choose\n\n- Employees need answers from internal documents → Gemini Enterprise or NotebookLM Enterprise.\n- Customers need a branded assistant in your app → your own agent, or Conversational Agents, on the Agent Platform.\n\n> [!trap] Exam traps\n> Building a custom internal search bot when Gemini Enterprise with connectors meets the need.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'employees ask questions across Drive and SharePoint' | Gemini Enterprise |\n| 'analysts study a fixed set of reports with citations' | NotebookLM Enterprise |",
        },
        {
          title: 'Integrating models from Model Garden',
          body: "### What Model Garden holds\n\n- **Google models**: Gemini, Imagen, Veo, Chirp, Gemma (open).\n- **Partner models** as a managed API (for example Anthropic Claude, Mistral).\n- **Open models** (Llama, Gemma and others) that you deploy to an endpoint or GKE.\n\n### How to use a model\n\n1. Try it in the console with sample prompts.\n2. Call it as a **managed API** (pay per token) or **deploy** it to your own endpoint (pay for the machine).\n3. Improve results with **prompt design**, then **grounding/RAG**, then **tuning** only if needed.\n4. **Evaluate** with a fixed test set before you switch models.\n\n### Pick a model\n\n- Quality against cost and latency: smaller models (Flash, Flash-Lite) for high volume.\n- Data rules: where the model runs and what it logs.\n- Licences of open models.\n\n> [!trap] Exam traps\n> Fine-tuning before trying prompt changes and grounding.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'compare several third-party and open models' | Model Garden |\n| 'host an open model on our own infrastructure' | Deploy from Model Garden to an endpoint or GKE |",
        },
        {
          title: 'Grounding, tools, evaluation and responsible AI',
          body: "### Ground every answer\n\n- **Grounding with Google Search** for recent public facts.\n- **Grounding with Vertex AI Search** data stores, or **RAG Engine**, for your own documents. Answers carry citations.\n- **Tools (function calling)**: the model asks your code to run a function, such as a BigQuery query on a sales view, and answers from the result. Give the tool's service account read access to only that view.\n- An **agent** combines a model, instructions, tools and memory. Agent Runtime hosts it with its own identity.\n\n### Evaluate before and after launch\n\n- Keep a fixed **evaluation set**: prompts with expected answers, including hard and unsafe cases. Run it on every prompt, model or data change.\n- The **Gen AI evaluation service** scores answers on metrics such as groundedness, fluency, safety and task success, and compares two models side by side. A strong model acts as the judge (an autorater); people check a sample of its scores.\n- In production, sample live answers for human review, collect user feedback, and watch cost and latency per request.\n\n### Responsible and auditable AI\n\n- **Safety filters** and **Model Armor** block harmful prompts and outputs, prompt injection and data leaks.\n- **Explain each decision**: store the input reference, the model and prompt versions, the scores, the model's stated reason and its sources in BigQuery, and the request in Cloud Logging. Reviewers can then see why an item was flagged, and you can reproduce it.\n- For tabular models, **Explainable AI** feature attributions show which inputs drove a prediction.\n- Send low-confidence or high-impact cases to people (human in the loop).\n- Mark generated media with **SynthID**.\n\n> [!trap] Exam traps\n> Launching because \"the demo looked good\", with no evaluation set. You cannot tell later whether a change made it better or worse.\n>\n> An agent tool that runs with BigQuery Admin. Give each tool the least privilege it needs.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'reviewers must see why an asset was flagged' | Store scores, rationale and model version per item in BigQuery and Logging |\n| 'is the new model better than the current one?' | Gen AI evaluation service on a fixed evaluation set |\n| 'answers must use live figures from the warehouse' | Function calling to a BigQuery view |",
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
        {
          point:
            'Ground answers in search or your data, fetch live numbers with tools, evaluate on a fixed set, and log each decision with its reason and model version.',
          check: {
            type: 'choice',
            prompt:
              'A media company uses Gemini to flag harmful clips before publishing. A rule says every AI decision must be auditable and explainable to a reviewer. What should the design add?',
            options: [
              'Store each clip’s scores, the model’s stated reason, the model and prompt versions and the policy that matched in BigQuery, with the request in Cloud Logging',
              'Ask the model for a yes or no answer only, to keep decisions simple',
              'Turn off logging of prompts to save storage',
              'Retrain the model every week so it stays current',
            ],
            answers: [0],
            why: 'Auditable means you can see why and reproduce it: the inputs, versions, scores and rationale per decision. A bare yes or no, or no logs, gives reviewers nothing.',
          },
        },
      ],
    },
  ],
};
