/**
 * Architect sprint rounds: a requirement, the product or pattern that fits,
 * and three distractors. Original text, written for this course.
 */

import type { SprintRound } from '@/types/gcp';

export const SPRINT: readonly SprintRound[] = [
  {
    scenario: 'Containers that scale to zero, no cluster to run',
    answer: 'Cloud Run',
    distractors: ['GKE Standard', 'Compute Engine', 'App Engine flexible'],
  },
  {
    scenario: 'Kubernetes with no nodes to manage',
    answer: 'GKE Autopilot',
    distractors: ['GKE Standard', 'Cloud Run functions', 'Compute Engine'],
  },
  {
    scenario: 'Custom kernel module, licence per physical core',
    answer: 'Sole-tenant nodes',
    distractors: ['Cloud Run', 'GKE Autopilot', 'Spot VMs'],
  },
  {
    scenario: 'Run code when a file lands in a bucket',
    answer: 'Cloud Run functions',
    distractors: ['Compute Engine', 'Bigtable', 'Cloud Interconnect'],
  },
  {
    scenario: 'Interruptible batch rendering at the lowest price',
    answer: 'Spot VMs',
    distractors: ['Sole-tenant nodes', 'Committed use discount', 'Memory-optimized VMs'],
  },
  {
    scenario: 'Keep vCenter and VMware skills after the move',
    answer: 'VMware Engine',
    distractors: ['Migrate to Containers', 'GKE Autopilot', 'Cloud Run'],
  },
  {
    scenario: 'Regional relational database for a web app',
    answer: 'Cloud SQL',
    distractors: ['Spanner', 'Bigtable', 'BigQuery'],
  },
  {
    scenario: 'Global relational ledger, strongly consistent',
    answer: 'Spanner',
    distractors: ['Cloud SQL', 'Firestore', 'Bigtable'],
  },
  {
    scenario: 'Millions of sensor writes per second, key lookups',
    answer: 'Bigtable',
    distractors: ['Cloud SQL', 'BigQuery', 'Filestore'],
  },
  {
    scenario: 'Mobile app documents with offline sync',
    answer: 'Firestore',
    distractors: ['Bigtable', 'Cloud SQL', 'Memorystore'],
  },
  {
    scenario: 'Petabyte SQL analytics, serverless',
    answer: 'BigQuery',
    distractors: ['Cloud SQL', 'Spanner', 'Bigtable'],
  },
  {
    scenario: 'Session cache shared by all web servers',
    answer: 'Memorystore',
    distractors: ['Archive storage', 'BigQuery', 'Persistent Disk'],
  },
  {
    scenario: 'Shared NFS file system for many VMs',
    answer: 'Filestore',
    distractors: ['Persistent Disk', 'Bigtable', 'Cloud CDN'],
  },
  {
    scenario: 'Objects kept 7 years, read almost never',
    answer: 'Archive class',
    distractors: ['Standard class', 'Nearline class', 'Memorystore'],
  },
  {
    scenario: 'Records nobody may delete for 5 years, admins too',
    answer: 'Bucket Lock',
    distractors: ['Object versioning', 'Autoclass', 'Turbo replication'],
  },
  {
    scenario: 'Unknown access pattern, cheapest class per object',
    answer: 'Autoclass',
    distractors: ['Bucket Lock', 'Requester pays', 'Archive class'],
  },
  {
    scenario: 'Encrypted hybrid link, set up this week',
    answer: 'HA VPN',
    distractors: ['Dedicated Interconnect', 'Cloud NAT', 'VPC peering'],
  },
  {
    scenario: '100 Gbps private link at a colocation facility',
    answer: 'Dedicated Interconnect',
    distractors: ['HA VPN', 'Partner Interconnect', 'Cloud NAT'],
  },
  {
    scenario: 'Private link through a provider, no colocation',
    answer: 'Partner Interconnect',
    distractors: ['Dedicated Interconnect', 'Direct Peering', 'Cloud CDN'],
  },
  {
    scenario: 'Exchange routes with on-premises by BGP',
    answer: 'Cloud Router',
    distractors: ['Cloud NAT', 'Cloud DNS', 'Cloud Armor'],
  },
  {
    scenario: 'Private VMs download updates, no inbound',
    answer: 'Cloud NAT',
    distractors: ['External IPs', 'Cloud Router', 'Network LB'],
  },
  {
    scenario: 'Route /v1 and /v2 to different backends',
    answer: 'Application Load Balancer',
    distractors: ['Network Load Balancer', 'Cloud NAT', 'Cloud Router'],
  },
  {
    scenario: 'UDP game servers that need the client IP',
    answer: 'Passthrough Network LB',
    distractors: ['Application Load Balancer', 'Cloud CDN', 'API Gateway'],
  },
  {
    scenario: 'Block a layer 7 flood at the edge',
    answer: 'Cloud Armor',
    distractors: ['VPC firewall rule', 'Cloud NAT', 'Cloud Router'],
  },
  {
    scenario: 'Central network team, many app projects',
    answer: 'Shared VPC',
    distractors: ['VPC peering mesh', 'One project for all', 'Classic VPN'],
  },
  {
    scenario: 'Reach a producer’s service by a private IP',
    answer: 'Private Service Connect',
    distractors: ['Cloud NAT', 'External IP', 'Cloud CDN'],
  },
  {
    scenario: 'SSH to private VMs with no bastion',
    answer: 'Identity-Aware Proxy',
    distractors: ['Cloud NAT', 'Cloud Armor', 'External IP'],
  },
  {
    scenario: 'Stop data leaving projects with valid credentials',
    answer: 'VPC Service Controls',
    distractors: ['Firewall rules', 'Cloud Armor', 'IAM Recommender'],
  },
  {
    scenario: 'Key must never be stored by Google',
    answer: 'Cloud EKM',
    distractors: ['Cloud KMS', 'Cloud HSM', 'Default encryption'],
  },
  {
    scenario: 'Database password for the app',
    answer: 'Secret Manager',
    distractors: ['VM metadata', 'Cloud KMS key ring', 'Environment file in Git'],
  },
  {
    scenario: 'GitHub Actions deploys with no stored key',
    answer: 'Workload Identity Federation',
    distractors: ['Service account key', 'API key', 'OS Login'],
  },
  {
    scenario: 'Only images from our pipeline may run',
    answer: 'Binary Authorization',
    distractors: ['Artifact Registry', 'Cloud Armor', 'Cloud Build'],
  },
  {
    scenario: 'Block prompt injection in a chatbot',
    answer: 'Model Armor',
    distractors: ['Cloud Armor', 'Cloud NAT', 'IAM Conditions'],
  },
  {
    scenario: 'Mask national IDs before analysts see data',
    answer: 'Sensitive Data Protection',
    distractors: ['VPC Service Controls', 'Cloud KMS', 'Cloud Armor'],
  },
  {
    scenario: 'Data location and personnel controls for a regime',
    answer: 'Assured Workloads',
    distractors: ['Cloud Armor', 'Cloud Deploy', 'Shared VPC'],
  },
  {
    scenario: 'Discover servers and estimate cloud cost',
    answer: 'Migration Center',
    distractors: ['Cloud Asset Inventory', 'Storage Transfer Service', 'Cloud Monitoring'],
  },
  {
    scenario: 'Move VMs from VMware or AWS as they are',
    answer: 'Migrate to Virtual Machines',
    distractors: ['Database Migration Service', 'Transfer Appliance', 'Cloud Deploy'],
  },
  {
    scenario: 'PostgreSQL to Cloud SQL with a short cutover',
    answer: 'Database Migration Service',
    distractors: ['Storage Transfer Service', 'Datastream to Bigtable', 'Transfer Appliance'],
  },
  {
    scenario: '400 TB over a slow link, in weeks',
    answer: 'Transfer Appliance',
    distractors: ['Storage Transfer Service', 'HA VPN', 'gcloud storage cp'],
  },
  {
    scenario: 'Partners, developer portal, monetised API',
    answer: 'Apigee',
    distractors: ['API Gateway', 'Cloud Armor', 'Cloud Endpoints'],
  },
  {
    scenario: 'Promote one release through targets, with approval',
    answer: 'Cloud Deploy',
    distractors: ['Cloud Scheduler', 'Cloud Build', 'Artifact Registry'],
  },
  {
    scenario: 'Every environment built the same way from Git',
    answer: 'Terraform',
    distractors: ['Console clicks', 'VM snapshots', 'Cloud Shell history'],
  },
  {
    scenario: 'Test Pub/Sub code in CI for free',
    answer: 'Pub/Sub emulator',
    distractors: ['Production topic', 'Cloud Tasks', 'Eventarc'],
  },
  {
    scenario: 'Memory metrics from inside a VM',
    answer: 'Ops Agent',
    distractors: ['VPC Flow Logs', 'Cloud Trace', 'Billing export'],
  },
  {
    scenario: 'Which microservice slows the request?',
    answer: 'Cloud Trace',
    distractors: ['Cloud Profiler', 'Error Reporting', 'Uptime checks'],
  },
  {
    scenario: 'Which function burns the CPU in production?',
    answer: 'Cloud Profiler',
    distractors: ['Cloud Trace', 'Cloud Logging', 'Billing export'],
  },
  {
    scenario: 'All projects’ logs to the SIEM, live',
    answer: 'Org sink to Pub/Sub',
    distractors: ['Sink to Archive', 'Daily export', 'Dashboard'],
  },
  {
    scenario: 'Which team spent this money?',
    answer: 'Labels and billing export',
    distractors: ['Budget alerts', 'Quotas', 'Cloud Trace'],
  },
  {
    scenario: 'Is it a Google incident or ours?',
    answer: 'Personalized Service Health',
    distractors: ['Cloud Profiler', 'Billing reports', 'Cloud Deploy'],
  },
  {
    scenario: '15-minute answer to P1 cases',
    answer: 'Premium Support',
    distractors: ['Enhanced Support', 'Standard Support', 'Basic Support'],
  },
  {
    scenario: 'Staff chat grounded on company documents',
    answer: 'Gemini Enterprise',
    distractors: ['Model Armor', 'Translation API', 'Looker'],
  },
  {
    scenario: 'Extract fields from scanned invoices',
    answer: 'Document AI',
    distractors: ['Vision API', 'Translation API', 'Speech-to-Text'],
  },
  {
    scenario: 'Repeatable ML training with a quality gate',
    answer: 'Agent Platform Pipelines',
    distractors: ['Notebooks', 'Cloud Scheduler', 'BigQuery'],
  },
  {
    scenario: 'Compare Gemini, Gemma and partner models',
    answer: 'Model Garden',
    distractors: ['Artifact Registry', 'Cloud Marketplace', 'BigQuery ML'],
  },
  // Added after the 100-question review
  {
    scenario: 'Private SaaS from another organisation, no IP planning',
    answer: 'PSC endpoint',
    distractors: ['VPC Network Peering', 'HA VPN', 'Shared VPC'],
  },
  {
    scenario: 'Privileged DaemonSet and Windows containers',
    answer: 'GKE Standard',
    distractors: ['GKE Autopilot', 'Cloud Run', 'App Engine flexible'],
  },
  {
    scenario: 'Nightly batch split into 50 parallel pieces',
    answer: 'Cloud Run jobs',
    distractors: ['Cloud Run functions', 'App Engine standard', 'Memorystore'],
  },
  {
    scenario: 'Transcode long videos when files land',
    answer: 'Transcoder API',
    distractors: ['Cloud Vision API', 'Video Intelligence API', 'Speech-to-Text'],
  },
  {
    scenario: 'Many VPCs and branches, no peering mesh',
    answer: 'Network Connectivity Center',
    distractors: ['VPC Network Peering', 'Cloud NAT', 'Cloud CDN'],
  },
  {
    scenario: 'Block a port everywhere, let folders decide the rest',
    answer: 'Hierarchical firewall policy',
    distractors: ['VPC firewall rule', 'Cloud Armor', 'Cloud IDS'],
  },
  {
    scenario: 'Certificates for 30 domains, renewed for you',
    answer: 'Certificate Manager',
    distractors: ['Secret Manager', 'Cloud KMS', 'Cloud DNS'],
  },
  {
    scenario: 'Backups nobody may delete for 30 days',
    answer: 'Backup vault',
    distractors: ['Object versioning', 'Snapshot schedule', 'Read replica'],
  },
  {
    scenario: 'Replace every host monthly from a vetted image',
    answer: 'Image pipeline and rolling MIG update',
    distractors: ['VM Manager patch jobs', 'OS Login', 'Shielded VMs'],
  },
  {
    scenario: 'Cloud resources as Kubernetes objects from Git',
    answer: 'Config Connector',
    distractors: ['Cloud Deployment Manager', 'Migrate to Containers', 'Cloud Shell'],
  },
  {
    scenario: 'Accelerators reserved for fixed dates, no preemption',
    answer: 'Calendar mode',
    distractors: ['Spot VMs', 'Flex-start', 'On-demand VMs'],
  },
  {
    scenario: 'Lineage of data, code and model for each run',
    answer: 'ML Metadata',
    distractors: ['Cloud Trace', 'Error Reporting', 'Cloud Profiler'],
  },
  {
    scenario: 'Recolour a product photo, no training',
    answer: 'Imagen editing',
    distractors: ['Cloud Vision API', 'Document AI', 'AutoML'],
  },
  {
    scenario: 'Live sales figures inside the assistant’s answer',
    answer: 'Function calling to BigQuery',
    distractors: ['Fine-tuning', 'Grounding with Google Search', 'A longer prompt'],
  },
  {
    scenario: 'Is the new model better than the old one?',
    answer: 'Gen AI evaluation service',
    distractors: ['Model Garden', 'Model Armor', 'Cloud Monitoring'],
  },
  {
    scenario: 'Google must be unable to decrypt the data',
    answer: 'Client-side encryption',
    distractors: ['CMEK', 'Cloud HSM', 'Default encryption'],
  },
  {
    scenario: 'Admin role for two hours, with approval',
    answer: 'Privileged Access Manager',
    distractors: ['IAM deny policy', 'Service account key', 'Basic Editor role'],
  },
  {
    scenario: 'AD stays the source of truth for people',
    answer: 'GCDS plus SAML SSO',
    distractors: ['Local Cloud Identity users', 'Shared accounts', 'Service account keys'],
  },
  {
    scenario: 'Partner project may query one view in the perimeter',
    answer: 'VPC-SC ingress rule',
    distractors: ['Authorised network', 'Firewall rule', 'Cloud NAT'],
  },
  {
    scenario: 'Follow a patient across visits, re-identify on request',
    answer: 'Deterministic encryption',
    distractors: ['Redaction', 'Plain SHA-256 hash', 'Random UUID per load'],
  },
  {
    scenario: 'Cache and scan public base images in our region',
    answer: 'Artifact Registry remote repository',
    distractors: ['Container Registry', 'Docker Hub', 'Cloud Storage bucket'],
  },
  {
    scenario: 'Mirror a bucket nightly, only the changes',
    answer: 'gcloud storage rsync',
    distractors: ['gcloud storage cp', 'gcloud compute scp', 'bq extract'],
  },
  {
    scenario: 'One noisy tenant causes 429 errors for all',
    answer: 'Separate projects per tenant tier',
    distractors: ['A bigger shared quota', 'Longer retries', 'A larger VM'],
  },
  {
    scenario: 'One pane for metrics of 40 projects',
    answer: 'Metrics scope',
    distractors: ['Log sink', 'Uptime check', 'Error Reporting'],
  },
  {
    scenario: 'Keep Grafana while moving monitoring to Google Cloud',
    answer: 'Managed Service for Prometheus',
    distractors: ['Cloud Trace', 'Cloud Profiler', 'Ops Agent alone'],
  },
  {
    scenario: 'A rule no built-in org policy covers',
    answer: 'Custom constraint',
    distractors: ['IAM Condition', 'Firewall policy', 'Budget alert'],
  },
];
