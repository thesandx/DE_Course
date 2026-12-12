/**
 * Diagrams for line 2: Managing and provisioning a solution infrastructure.
 * Keyed by station slug; each diagram names the concept it explains. See
 * lib/course/gcp/README.md > Diagrams.
 */

import type { GcpDiagram } from '@/types/gcp';

export const DIAGRAMS: Readonly<Record<string, readonly GcpDiagram[]>> = {
  'network-topologies': [
    {
      concept: 1,
      kind: 'decision',
      title: 'Which link to the cloud?',
      scenario:
        'Three companies connect to Google Cloud. One has racks in a colocation building, one has only an office line, and one runs half its apps in another cloud. Each needs a different link.',
      questions: [
        {
          ask: 'Private link to another public cloud?',
          yes: {
            n: 1,
            icon: 'interconnect',
            label: 'Cross-Cloud Interconnect',
            note: 'Google builds the physical link to the other cloud.',
            tone: 'iris',
          },
        },
        {
          ask: 'Steady 10 Gbps or more, and a presence in a colocation facility?',
          yes: {
            n: 2,
            icon: 'interconnect',
            label: 'Dedicated Interconnect',
            note: '10, 100 or 400 Gbps circuits straight to Google.',
            tone: 'brand',
          },
        },
        {
          ask: 'Private bandwidth, but no colocation presence?',
          yes: {
            n: 3,
            icon: 'interconnect',
            label: 'Partner Interconnect',
            note: '50 Mbps to 50 Gbps through a service provider.',
            tone: 'sky',
          },
        },
      ],
      otherwise: {
        n: 4,
        icon: 'vpn',
        label: 'HA VPN',
        note: 'Encrypted over the internet. 99.99% with two tunnels.',
        tone: 'gold',
      },
      walk: [
        'Another cloud: Cross-Cloud Interconnect gives a private, high-bandwidth link.',
        'Large, steady traffic and a colocation site: Dedicated Interconnect.',
        'No colocation site: a partner carries the link for you, at smaller sizes too.',
        'Small traffic, a quick start or a backup path: HA VPN with two tunnels.',
      ],
      caption:
        'Interconnect traffic is private but not encrypted by default. When the question asks for encryption over Interconnect, add HA VPN over it or MACsec.',
    },
    {
      concept: 2,
      kind: 'decision',
      title: 'Which load balancer?',
      scenario:
        'A streaming company has a public website, a game server on UDP, and internal services that call each other. The type of traffic and who calls decide the load balancer.',
      questions: [
        {
          ask: 'HTTP or HTTPS from users around the world?',
          yes: {
            n: 1,
            icon: 'globe',
            label: 'Global external Application LB',
            note: 'One anycast IP, Cloud CDN and Cloud Armor, URL routing.',
            tone: 'brand',
          },
        },
        {
          ask: 'HTTP between services inside the VPC?',
          yes: {
            n: 2,
            icon: 'vpc',
            label: 'Internal Application LB',
            note: 'Layer 7 routing on private IP addresses.',
            tone: 'iris',
          },
        },
        {
          ask: 'TCP or UDP where the backend must see the client IP?',
          yes: {
            n: 3,
            icon: 'server',
            label: 'Passthrough Network LB',
            note: 'Regional, packets reach the backend unchanged.',
            tone: 'gold',
          },
        },
      ],
      otherwise: {
        n: 4,
        icon: 'shield',
        label: 'Proxy Network LB',
        note: 'TCP with TLS offload, global or regional.',
        tone: 'plain',
      },
      walk: [
        'Web traffic for the world goes through the global Application Load Balancer.',
        'Service-to-service HTTP stays private on the internal Application Load Balancer.',
        'Protocols such as UDP for games, or a need to keep the client IP, use the passthrough Network Load Balancer.',
        'Other TCP traffic that needs a proxy uses the proxy Network Load Balancer.',
      ],
      caption:
        'Health checks come from 35.191.0.0/16 and 130.211.0.0/22. A firewall rule must allow them, or every backend shows unhealthy.',
    },
    {
      concept: 3,
      kind: 'layers',
      title: 'Defence in depth on the network path',
      scenario:
        'An online shop is hit by a bot attack and an injection attempt on the same day. Several layers check the traffic before it reaches a VM, so one missed rule is not a breach.',
      rail: 'Each request passes every layer',
      layers: [
        {
          n: 1,
          icon: 'shield',
          label: 'Cloud Armor',
          note: 'At the edge: DDoS protection, WAF rules, rate limits, geo rules.',
          tone: 'hard',
        },
        {
          n: 2,
          icon: 'globe',
          label: 'Load balancer',
          note: 'Ends TLS; only the listed ports and paths go through.',
          tone: 'brand',
        },
        {
          n: 3,
          icon: 'firewall',
          label: 'Firewall policies',
          note: 'Hierarchical rules from the organisation, then VPC rules by tag or service account.',
          tone: 'gold',
        },
        {
          n: 4,
          icon: 'security',
          label: 'Cloud NGFW and Cloud IDS',
          note: 'Inspect traffic for threats and known attack patterns.',
          tone: 'iris',
        },
        {
          n: 5,
          icon: 'compute-engine',
          label: 'Workload',
          note: 'No external IP; reaches the internet only through Cloud NAT.',
          tone: 'easy',
        },
      ],
      walk: [
        'Cloud Armor blocks attacks at Google’s edge, before they use your capacity.',
        'The load balancer is the only public entry point.',
        'Firewall rules allow only the traffic each tier needs. Target them by service account.',
        'Intrusion detection and next-generation firewall rules look inside the allowed traffic.',
        'The VM has no public address, so nobody can reach it around the layers.',
      ],
      caption:
        'For Google APIs such as Cloud Storage, network firewalls do not help. Use VPC Service Controls to stop data leaving the perimeter.',
    },
  ],

  'storage-systems': [
    {
      concept: 1,
      kind: 'spectrum',
      title: 'Cloud Storage classes by how often you read',
      scenario:
        'A hospital keeps scans that doctors open daily, monthly reports, yearly audits and records it must keep for ten years. One bucket can hold all of them, each object in the cheapest fitting class.',
      from: 'Read often',
      to: 'Read rarely',
      stops: [
        {
          n: 1,
          icon: 'cloud-storage',
          label: 'Standard',
          note: 'No minimum time, no read fee.',
          tone: 'brand',
        },
        {
          n: 2,
          icon: 'cloud-storage',
          label: 'Nearline',
          note: 'About once a month. 30-day minimum.',
          tone: 'sky',
        },
        {
          n: 3,
          icon: 'cloud-storage',
          label: 'Coldline',
          note: 'About once a quarter. 90-day minimum.',
          tone: 'iris',
        },
        {
          n: 4,
          icon: 'cloud-storage',
          label: 'Archive',
          note: 'Less than once a year. 365-day minimum.',
          tone: 'plain',
        },
      ],
      walk: [
        'Hot data stays in Standard: storage costs more, reads are free.',
        'Nearline and Coldline cost less to store and charge per read.',
        'Archive is the cheapest to store, and still returns data in milliseconds.',
        'A lifecycle rule moves objects to colder classes by age, or Autoclass does it by use.',
      ],
      caption:
        'Every class reads in milliseconds; colder means a cheaper store and a dearer read. Choose the location too: region, dual-region or multi-region for availability.',
    },
    {
      concept: 2,
      kind: 'flow',
      title: 'Growing a Cloud SQL database safely',
      scenario:
        'An ordering app on Cloud SQL slows down as reports run during the day, and the business wants it to survive a zone failure. Each replica type solves a different problem.',
      steps: [
        {
          n: 1,
          icon: 'cloud-run',
          label: 'App',
          note: 'Writes go to the primary only.',
          tone: 'plain',
        },
        {
          n: 2,
          icon: 'cloud-sql',
          label: 'Primary',
          note: 'Regional HA: a standby in another zone, automatic failover.',
          tone: 'brand',
        },
      ],
      edges: ['writes'],
      fork: {
        label: 'step 3: copies for reads and disaster recovery',
        boxes: [
          {
            n: 3,
            icon: 'cloud-sql',
            label: 'Read replica',
            note: 'Takes report queries off the primary.',
            tone: 'easy',
          },
          {
            n: 3,
            icon: 'cloud-sql',
            label: 'Cross-region replica',
            note: 'Promote it if the region fails.',
            tone: 'gold',
          },
        ],
      },
      walk: [
        'The app sends every write to the primary instance.',
        'High availability keeps a standby in a second zone; it is for failover, not for reads.',
        'Read replicas carry read traffic; a cross-region replica is the disaster recovery copy.',
      ],
      caption:
        'The HA standby cannot serve reads. When reads overload the primary, add read replicas or a cache. When writes outgrow one machine, move to AlloyDB or Spanner.',
    },
    {
      concept: 3,
      kind: 'layers',
      title: 'Protecting stored data, layer by layer',
      scenario:
        'A bank must keep trade records unchanged for seven years, survive a bad deletion script, and let only the audit team read them. No single feature does all three.',
      rail: 'Each layer covers a different risk',
      layers: [
        {
          n: 1,
          icon: 'iam',
          label: 'Access',
          note: 'Uniform bucket-level access and IAM; signed URLs for short shares.',
          tone: 'brand',
        },
        {
          n: 2,
          icon: 'refresh',
          label: 'Undo mistakes',
          note: 'Soft delete and object versioning bring back deleted or overwritten data.',
          tone: 'easy',
        },
        {
          n: 3,
          icon: 'lock',
          label: 'Retention',
          note: 'A retention policy, locked with Bucket Lock, blocks deletes until it ends.',
          tone: 'gold',
        },
        {
          n: 4,
          icon: 'database',
          label: 'Backups',
          note: 'Backup and DR Service, with backup vaults that even admins cannot clear early.',
          tone: 'iris',
        },
      ],
      walk: [
        'Grant read access to a group, at the bucket, with no per-object lists.',
        'Soft delete and versioning give a way back from an accidental delete.',
        'A locked retention policy makes the data write-once, read-many, for regulators.',
        'Database and VM backups go to a backup vault that enforces its own retention.',
      ],
      caption:
        'A locked retention policy cannot be shortened or removed, not even by an owner. Lock it only when the rule is final.',
    },
  ],

  'compute-systems': [
    {
      concept: 1,
      kind: 'flow',
      title: 'A self-healing, autoscaling VM tier',
      scenario:
        'A web app runs on VMs. Traffic doubles at lunchtime, and a VM sometimes hangs. A managed instance group keeps the right number of healthy VMs without anyone logging in.',
      steps: [
        {
          n: 1,
          icon: 'file',
          label: 'Instance template',
          note: 'Machine type, image, startup script. Never edited, only replaced.',
          tone: 'plain',
        },
        {
          n: 2,
          icon: 'compute-engine',
          label: 'Regional MIG',
          note: 'Identical VMs in three zones.',
          tone: 'brand',
        },
        {
          n: 3,
          icon: 'monitoring',
          label: 'Autoscaler and autohealing',
          note: 'Adds VMs on load; replaces VMs that fail a health check.',
          tone: 'easy',
        },
        {
          n: 4,
          icon: 'globe',
          label: 'Load balancer',
          note: 'Sends users only to healthy VMs.',
          tone: 'iris',
        },
      ],
      edges: ['creates', 'watched by', 'serves'],
      walk: [
        'The template describes one VM. A new version means a new template and a rolling update.',
        'The group spreads the VMs over zones, so a zone failure leaves copies running.',
        'The autoscaler follows load, and autohealing recreates a VM that stops answering.',
        'The load balancer hides the changes from users.',
      ],
      caption:
        'For batch work that can restart, use Spot VMs at a large discount. Patch fleets with VM Manager. Move a VMware estate unchanged to Google Cloud VMware Engine.',
    },
    {
      concept: 2,
      kind: 'compare',
      title: 'GKE Autopilot or Standard',
      scenario:
        'Two teams start on GKE. One wants to ship apps and never think about nodes. The other needs special node settings and GPUs it tunes by hand. The cluster mode follows who manages the nodes.',
      columns: [
        {
          n: 1,
          icon: 'gke',
          label: 'Autopilot',
          tone: 'easy',
          points: [
            'Google manages nodes, scaling and security',
            'Pay for the pods you request',
            'Hardened defaults',
            'The default for new clusters',
          ],
        },
        {
          n: 2,
          icon: 'gke',
          label: 'Standard',
          tone: 'iris',
          points: [
            'You manage node pools',
            'Pay for the nodes, used or not',
            'Full control of node settings',
            'Fits special setups',
          ],
        },
      ],
      walk: [
        'Autopilot removes node work and charges per pod, so idle nodes cost nothing.',
        'Standard gives full control of node pools, and you pay for the whole node.',
      ],
      caption:
        'In both modes: a regional cluster for availability, the Horizontal Pod Autoscaler for pods, a private cluster for security, and VPC-native networking.',
    },
    {
      concept: 3,
      kind: 'flow',
      title: 'Serverless apps built from code, not clicks',
      scenario:
        'A team wants every environment, from the network to the Cloud Run service, to be created the same way each time. They describe it in Terraform and let a pipeline apply it.',
      steps: [
        {
          n: 1,
          icon: 'code',
          label: 'Git repository',
          note: 'Terraform files and app code, reviewed in pull requests.',
          tone: 'plain',
        },
        {
          n: 2,
          icon: 'cloud-build',
          label: 'Cloud Build',
          note: 'Runs plan on a pull request, apply after merge.',
          tone: 'gold',
        },
        {
          n: 3,
          icon: 'layers',
          label: 'Terraform',
          note: 'Or Infrastructure Manager, which runs Terraform for you.',
          tone: 'iris',
        },
        {
          n: 4,
          icon: 'cloud-run',
          label: 'Cloud Run and friends',
          note: 'The service, its network, IAM and database.',
          tone: 'brand',
        },
      ],
      edges: ['triggers', 'runs', 'creates'],
      walk: [
        'All infrastructure lives as code in Git, so every change is reviewed and logged.',
        'A build runs the plan for review, then applies it once the change is merged.',
        'Terraform compares the code with what exists and makes only the difference.',
        'Cloud Run serves the app and scales to zero when idle.',
      ],
      caption:
        'Keep Terraform state in a Cloud Storage bucket with versioning. Make changes through the pipeline only; a manual change in the console drifts from the code.',
    },
  ],

  'ml-workflows': [
    {
      concept: 1,
      kind: 'flow',
      title: 'A repeatable ML lifecycle',
      scenario:
        'A lender retrains its credit model every week by hand in a notebook, and nobody can say which data built the model in production. A pipeline makes each step repeatable and traceable.',
      steps: [
        {
          n: 1,
          icon: 'bigquery',
          label: 'Prepare data',
          note: 'From BigQuery; Dataflow cleans it; Feature Store serves features.',
          tone: 'sky',
        },
        {
          n: 2,
          icon: 'vertex-ai',
          label: 'Train',
          note: 'AutoML or custom training on Agent Platform.',
          tone: 'brand',
        },
        {
          n: 3,
          icon: 'catalog',
          label: 'Evaluate and register',
          note: 'Only a better model goes to the Model Registry.',
          tone: 'gold',
        },
        {
          n: 4,
          icon: 'cloud',
          label: 'Deploy',
          note: 'An endpoint with a traffic split, or batch prediction.',
          tone: 'iris',
        },
        {
          n: 5,
          icon: 'monitoring',
          label: 'Monitor',
          note: 'Model monitoring watches for skew and drift.',
          tone: 'easy',
        },
      ],
      edges: ['features', 'model', 'version', 'predictions'],
      walk: [
        'Data comes from where it lives; the same features feed training and serving.',
        'Training runs as a managed job, with experiments tracked.',
        'An evaluation gate compares the new model with the current one before it is registered.',
        'Deployment sends a small share of traffic to the new version first.',
        'When the data drifts, monitoring alerts and the pipeline retrains.',
      ],
      caption:
        'Agent Platform Pipelines (formerly Vertex AI Pipelines) runs the whole loop on a schedule or on new data. Weekly manual notebook runs are the wrong answer.',
    },
    {
      concept: 2,
      kind: 'spectrum',
      title: 'Paying for accelerators: cheap and flexible to guaranteed',
      scenario:
        'A research team needs 64 GPUs. One job can restart from checkpoints, one can wait a few days, and one must run at a fixed time next month. Each fits a different way to get capacity.',
      from: 'Cheapest, least sure',
      to: 'Guaranteed capacity',
      stops: [
        {
          n: 1,
          icon: 'dollar',
          label: 'Spot',
          note: 'Large discount, can stop at any time. Checkpoint often.',
          tone: 'easy',
        },
        {
          n: 2,
          icon: 'clock',
          label: 'Flex-start',
          note: 'Dynamic Workload Scheduler finds capacity when it can.',
          tone: 'gold',
        },
        {
          n: 3,
          icon: 'compute-engine',
          label: 'On-demand',
          note: 'Pay as you go, if capacity is free.',
          tone: 'plain',
        },
        {
          n: 4,
          icon: 'ai-hypercomputer',
          label: 'Reservations',
          note: 'Calendar mode for a fixed window; commitments for steady use.',
          tone: 'brand',
        },
      ],
      walk: [
        'Spot is the cheapest, for jobs that save checkpoints and can restart.',
        'Flex-start queues a job that can wait, and gets the hardware for a set time.',
        'On-demand suits short tests when capacity is there.',
        'Reservations guarantee the hardware for a planned window or for long, steady use.',
      ],
      caption:
        'AI Hypercomputer is the stack around the chips: GPUs or TPUs, fast networking and storage, and GKE or Slurm to run the jobs.',
    },
  ],

  'prebuilt-ai': [
    {
      concept: 1,
      kind: 'pairs',
      title: 'Pick the AI API by the type of data',
      scenario:
        'An insurer gets photos of damage, scanned claim forms, phone calls, emails in many languages and dashcam video. Each type of data has a ready-made Google API, with no model to train.',
      left: 'The data',
      right: 'The API',
      pairs: [
        ['Photos: labels, text, faces', 'Cloud Vision API', 'search'],
        ['Scanned forms and invoices', 'Document AI', 'document-ai'],
        ['Phone calls to text', 'Speech-to-Text', 'device'],
        ['Text: sentiment, entities', 'Natural Language API', 'natural-language'],
        ['Text in another language', 'Translation API', 'globe'],
        ['Video: shots, objects, text', 'Video Intelligence API', 'stream'],
      ],
      walk: [
        'Name the input type first, then the API follows.',
        'Use AutoML or tuning only when the ready-made API misses your own labels.',
      ],
      caption:
        'For structured fields from forms, the answer is Document AI, not Vision OCR plus your own parser. For searching your own documents, think Vertex AI Search on the Agent Platform.',
    },
    {
      concept: 2,
      kind: 'hub',
      title: 'Gemini Enterprise for employees',
      scenario:
        'Staff at a law firm waste hours looking for answers across Drive, SharePoint and the ticket system. The firm wants one assistant that answers from all of them, and only shows each person what they may see.',
      center: {
        icon: 'brain',
        label: 'Gemini Enterprise',
        note: 'Chat grounded on company data, with each user’s own permissions.',
        tone: 'brand',
      },
      spokes: [
        {
          n: 1,
          icon: 'apis',
          label: 'Connectors',
          note: 'Drive, SharePoint, Jira, Salesforce and more.',
          tone: 'sky',
        },
        {
          n: 2,
          icon: 'spark',
          label: 'Agents',
          note: 'Prebuilt agents, and agents your teams build and publish.',
          tone: 'gold',
        },
        {
          n: 3,
          icon: 'file',
          label: 'NotebookLM Enterprise',
          note: 'Answers only from the sources you add, with citations.',
          tone: 'iris',
        },
        {
          n: 4,
          icon: 'code',
          label: 'Agent Platform',
          note: 'Agent Development Kit and Agent Runtime for custom agents.',
          tone: 'easy',
        },
      ],
      walk: [
        'Connectors index company systems and keep their access rules.',
        'Agents do tasks, such as research or drafting, from the same chat.',
        'NotebookLM Enterprise fits a team that studies one fixed set of documents.',
        'A custom agent for customers is built and hosted on the Agent Platform.',
      ],
      caption:
        'Building your own internal search bot is the wrong answer when Gemini Enterprise with connectors meets the need.',
    },
    {
      concept: 3,
      kind: 'flow',
      title: 'Using a model from Model Garden',
      scenario:
        'A retailer wants product descriptions in five languages. It compares a Gemini model, a partner model and an open model, then picks the cheapest one that passes its quality test.',
      steps: [
        {
          n: 1,
          icon: 'catalog',
          label: 'Model Garden',
          note: 'Google, partner and open models in one catalogue.',
          tone: 'sky',
        },
        {
          n: 2,
          icon: 'chart',
          label: 'Evaluate',
          note: 'The same test prompts for each model.',
          tone: 'gold',
        },
      ],
      edges: ['shortlist'],
      fork: {
        label: 'step 3: how the chosen model runs',
        boxes: [
          {
            n: 3,
            icon: 'apis',
            label: 'Managed API',
            note: 'Pay per token. No machines to run.',
            tone: 'brand',
          },
          {
            n: 3,
            icon: 'gke',
            label: 'Your endpoint',
            note: 'Deploy an open model to an endpoint or GKE. Pay for the machine.',
            tone: 'iris',
          },
        ],
      },
      walk: [
        'Model Garden lists Gemini, partner models such as Claude, and open models such as Gemma and Llama.',
        'Evaluate with a fixed test set before you choose or switch a model.',
        'Call the model as a managed API, or host an open model yourself for control.',
      ],
      caption:
        'Improve results in this order: better prompts, then grounding with your data, then tuning. Tuning first is an exam trap.',
    },
    {
      concept: 4,
      kind: 'hub',
      title: 'What surrounds a model in production',
      scenario:
        'A retailer’s shopping assistant must answer from the real catalogue and live stock, refuse unsafe requests, prove each new model is better before switching, and let reviewers see why it said what it said.',
      center: {
        icon: 'vertex-ai',
        label: 'Gemini agent',
        note: 'A model with instructions, tools and memory, on Agent Runtime.',
        tone: 'brand',
      },
      spokes: [
        {
          n: 1,
          icon: 'search',
          label: 'Grounding',
          note: 'Vertex AI Search, RAG Engine or Google Search, with citations.',
          tone: 'sky',
        },
        {
          n: 2,
          icon: 'bigquery',
          label: 'Tools',
          note: 'Function calls to a read-only BigQuery view or an API.',
          tone: 'teal',
        },
        {
          n: 3,
          icon: 'shield',
          label: 'Model Armor',
          note: 'Screens prompts and answers for injection, harm and data leaks.',
          tone: 'hard',
        },
        {
          n: 4,
          icon: 'chart',
          label: 'Evaluation',
          note: 'A fixed set, scored by the Gen AI evaluation service.',
          tone: 'gold',
        },
        {
          n: 5,
          icon: 'logging',
          label: 'Decision log',
          note: 'Scores, reason and model version per answer.',
          tone: 'iris',
        },
        {
          n: 6,
          icon: 'users',
          label: 'Human review',
          note: 'Low-confidence and sampled answers.',
          tone: 'easy',
        },
      ],
      walk: [
        'Grounding gives the model your documents or search results, so answers cite real sources.',
        'Tools fetch live numbers, such as stock levels, under a service account that can read only what the tool needs.',
        'Model Armor checks what goes in and what comes out.',
        'Before any switch, run the same evaluation set on the old and the new model and compare the scores.',
        'Store each decision with its inputs, reason and versions in BigQuery and Cloud Logging, so it can be explained and reproduced.',
        'People review the cases the system is unsure about, plus a random sample.',
      ],
      caption:
        'Prompt design and grounding come before tuning. Evaluation and the decision log turn a demo into a system you can audit.',
    },
  ],
};
