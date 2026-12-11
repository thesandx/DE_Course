/**
 * The EHR Healthcare case study, in the course's own words, with its drill.
 * The official text is Google's: the page links to it and never copies it.
 */

import type { CaseStudy } from '@/types/gcp';

export const study: CaseStudy = {
  slug: 'ehr-healthcare',
  company: 'EHR Healthcare',
  tagline: 'A health-record software company leaving its colocation sites for Google Cloud',
  hue: 9,
  source:
    'https://services.google.com/fh/files/misc/v6.1_pca_ehr_healthcare_case_study_english.pdf',
  overview:
    'EHR sells electronic health record software as a service to medical offices, hospitals and insurers in many countries. The business is growing very fast. It runs in several **colocation facilities**, and one lease is about to end. Its web apps are mostly **containerised on Kubernetes clusters**. Data sits in **MySQL, SQL Server, Redis and MongoDB**. Old file and API **integrations with insurers stay on premises** for years. Users are in **Microsoft Active Directory**. Monitoring uses open-source tools, and the **email alerts are ignored**.\n\n### What they want\n\nScale with the growth, a new disaster recovery plan, and continuous deployment. Outages so far came from **misconfiguration, traffic spikes and patchy monitoring**.\n\n### How to read it\n\n- **99.9%** for customer-facing systems, **regulatory compliance** (health data: think HIPAA and a BAA), lower latency for customers, and lower admin cost.\n- Hybrid for years: a **secure, fast link** to on premises, and legacy interfaces that keep working.\n- Containers everywhere, managed **the same way**, and environments created on demand.',
  business: [
    'Onboard new insurance providers as fast as possible',
    'At least 99.9% availability for customer-facing systems',
    'Central visibility and proactive action on performance and use',
    'More insight into healthcare trends, with predictions and reports',
    'Lower latency for every customer',
    'Stay compliant with health regulations',
    'Cut infrastructure administration costs',
  ],
  technical: [
    'Keep the legacy insurer interfaces, reachable from on premises and the cloud',
    'One consistent way to manage container apps',
    'A secure, high-performance link between on premises and Google Cloud',
    'Consistent logging, retention, monitoring and alerting',
    'Several container environments, created and scaled on demand',
    'Interfaces to take in and process data from new providers',
  ],
  solutions: [
    {
      need: 'Leave the colocation site before the lease ends',
      answer:
        'Move the containerised apps to **GKE** first; move databases with **Database Migration Service**',
      why: 'Containers move with little change, which fits a deadline. Legacy insurer systems stay on premises, as the case says.',
    },
    {
      need: 'Secure, fast hybrid link',
      answer:
        '**Dedicated Interconnect** (two connections in different edge availability domains of one metro for 99.9%, four across two metros for 99.99%), with Cloud Router',
      why: 'Steady, private bandwidth to the systems that stay on premises. Add HA VPN over it or MACsec when encryption is required.',
    },
    {
      need: '99.9% for customer-facing apps, and lower latency',
      answer:
        '**Regional GKE** clusters in more than one region behind a **global external Application Load Balancer** with Cloud CDN',
      why: 'Regional clusters survive a zone; the global load balancer sends users to the nearest healthy region.',
    },
    {
      need: 'One way to manage many container environments, with fewer misconfigurations',
      answer:
        '**GKE Enterprise** fleets, **Config Sync** and Policy Controller, and environments built with **Terraform**',
      why: 'Configuration lives in Git and is applied the same way everywhere, which removes the drift that caused outages.',
    },
    {
      need: 'Managed databases',
      answer:
        '**Cloud SQL** for MySQL and SQL Server, **Memorystore** for Redis, **Firestore with MongoDB compatibility** or MongoDB Atlas',
      why: 'Managed services cut admin cost and add HA and backups.',
    },
    {
      need: 'Users stay in Active Directory',
      answer:
        '**Google Cloud Directory Sync** to Cloud Identity, and SAML or OIDC single sign-on to AD FS or Entra ID',
      why: 'People keep one identity, and access is managed with groups in IAM.',
    },
    {
      need: 'Central logging and alerts people act on',
      answer:
        '**Cloud Logging** with an organisation sink and retention, **Cloud Monitoring** dashboards, **SLO alerts** to on-call channels',
      why: 'Email alerts are ignored today. Symptom alerts with runbooks are what get action.',
    },
    {
      need: 'Onboard insurers fast, take in new provider data',
      answer:
        '**Apigee** for partner APIs, **Pub/Sub** and **Dataflow** for data intake, **BigQuery** for trends and BigQuery ML or the Agent Platform for predictions',
      why: 'A managed API layer and a standard intake path make each new insurer a configuration, not a project.',
    },
    {
      need: 'Health-data compliance',
      answer:
        'A **BAA** with Google, covered products only, **CMEK** where required, **VPC Service Controls** around patient data, audit logs kept and locked',
      why: 'Compliance is shared: the BAA covers Google’s part, and the design covers EHR’s part.',
    },
  ],
  traps: [
    'Moving the legacy insurer integrations now. The case says they stay on premises for years.',
    'Single-zone clusters. 99.9% for customer-facing systems needs at least regional resources.',
    'Keeping email alerts. They are named as ignored.',
    'Forgetting the BAA and covered products for health data.',
  ],
  diagram: {
    kind: 'flow',
    title: 'How a clinic request reaches EHR on Google Cloud',
    scenario:
      'A doctor in a clinic opens a patient record. The request must be fast wherever the clinic is, keep working if a zone fails, and reach both cloud databases and an insurer system that still runs on premises.',
    steps: [
      {
        n: 1,
        icon: 'user',
        zone: 'Clinic',
        label: 'Doctor opens a record',
        note: 'Signs in with the company’s identity (SSO)',
      },
      {
        n: 2,
        icon: 'globe',
        label: 'Global Application LB',
        note: 'Nearest healthy region, Cloud Armor, Cloud CDN',
        chips: ['Cloud Armor'],
      },
      {
        n: 3,
        icon: 'gke',
        label: 'Regional GKE clusters',
        note: 'Same config everywhere through Config Sync',
        tone: 'brand',
      },
      {
        n: 4,
        icon: 'cloud-sql',
        label: 'Cloud SQL and Memorystore',
        note: 'HA, backups, CMEK, inside a perimeter',
      },
      {
        n: 5,
        icon: 'interconnect',
        zone: 'On premises',
        label: 'Insurer systems via Interconnect',
        note: 'Legacy file and API integrations stay put',
      },
    ],
    edges: ['HTTPS', 'routes', 'queries', 'private link'],
    walk: [
      'The doctor signs in with single sign-on, because EHR’s users stay in Active Directory and sync to Cloud Identity.',
      'The global external Application Load Balancer sends the request to the nearest healthy region, with Cloud Armor and Cloud CDN at the edge.',
      'Regional GKE clusters run the app across zones, and Config Sync applies the same reviewed configuration to every cluster.',
      'The app reads Cloud SQL and Memorystore, which have high availability and backups and sit inside a VPC Service Controls perimeter.',
      'Calls to insurers go over Dedicated Interconnect to the legacy systems that stay on premises, as the case requires.',
    ],
    caption:
      'EHR is hybrid for years: Interconnect to the insurers, GKE in the cloud with one configuration, regional resources for 99.9%, and a BAA for health data.',
  },
  questions: [
    {
      station: 'network-topologies',
      prompt:
        'EHR needs a secure, high-performance connection from its colocation site to Google Cloud for the systems that stay on premises. Its routers are in a facility where Google has a point of presence. What should you recommend?',
      options: [
        'Dedicated Interconnect with redundant connections and Cloud Router',
        'Classic VPN with a single tunnel',
        'The public internet with TLS only',
        'Direct Peering',
      ],
      answers: [0],
      why: 'Dedicated Interconnect gives private, steady bandwidth at the facility, and redundant links meet the availability need.',
    },
    {
      station: 'technical-requirements',
      prompt:
        'EHR must give customer-facing apps at least 99.9% availability and lower latency for users in several continents. What is the best design?',
      options: [
        'Regional GKE clusters in several regions behind a global external Application Load Balancer',
        'One zonal GKE cluster in us-central1',
        'One large VM per customer',
        'A single region with nightly backups to another region',
      ],
      answers: [0],
      why: 'Regional clusters survive a zone failure, and the global load balancer sends users to the closest healthy region.',
    },
    {
      station: 'technical-processes',
      prompt:
        'EHR’s outages often came from misconfigured systems. How should they manage many container environments to stop this?',
      options: [
        'Keep configuration in Git and apply it to every cluster with Config Sync and Policy Controller, and build environments with Terraform',
        'Let each team configure its clusters by hand',
        'Write a longer runbook',
        'Freeze all changes',
      ],
      answers: [0],
      why: 'Declarative, reviewed configuration applied the same way everywhere removes drift and catches bad settings before they go live.',
    },
    {
      station: 'security-design',
      prompt:
        'EHR manages users in Microsoft Active Directory and wants them to sign in to Google Cloud with the same accounts. What should you do?',
      options: [
        'Sync users and groups with Google Cloud Directory Sync to Cloud Identity and set up SAML single sign-on to AD',
        'Create new Google accounts by hand and give users new passwords',
        'Share one admin account',
        'Use service account keys for each person',
      ],
      answers: [0],
      why: 'GCDS keeps users and groups in step, and SSO keeps AD as the source of passwords and sign-in rules.',
    },
    {
      station: 'observability',
      prompt:
        'EHR wants consistent logging and log retention for all projects, and alerts that are not ignored. What should you set up? Choose two.',
      options: [
        'An organisation-level log sink with a retention policy that meets compliance',
        'SLO-based alerts in Cloud Monitoring sent to an on-call paging channel, with runbooks',
        'More email alerts with a higher priority flag',
        'A separate open-source tool per team',
      ],
      answers: [0, 1],
      why: 'One sink covers every project with the right retention, and symptom alerts to on-call channels get action, unlike today’s email.',
    },
    {
      station: 'compliance',
      prompt:
        'EHR stores patient records for US clinics on Google Cloud. What must they do to stay compliant?',
      options: [
        'Sign a BAA with Google, keep patient data only in covered products, and configure access, encryption and audit logs',
        'Nothing; Google handles all compliance',
        'Store the records only in Archive storage',
        'Turn off logging to protect privacy',
      ],
      answers: [0],
      why: 'HIPAA is shared responsibility: the BAA covers Google’s part, and EHR must configure its own controls.',
    },
    {
      station: 'migration-plan',
      prompt:
        'One colocation lease ends soon. EHR’s apps are mostly containerised; the insurer integrations will be replaced in a few years. What migration plan fits?',
      options: [
        'Move the containerised apps and their databases to GKE and managed databases first, and leave the insurer integrations on premises, connected by Interconnect',
        'Rewrite the insurer integrations before anything else moves',
        'Move everything as VMs in one weekend',
        'Renew the lease for ten years',
      ],
      answers: [0],
      why: 'It follows the case: containers move easily, and the legacy integrations stay where they are until they are replaced.',
    },
    {
      station: 'network-storage-compute',
      prompt:
        'EHR runs MySQL, SQL Server, Redis and MongoDB today and wants to cut admin costs. Which targets fit best?',
      options: [
        'Cloud SQL for MySQL and SQL Server, Memorystore for Redis, and Firestore with MongoDB compatibility',
        'Bigtable for all four',
        'Self-managed databases on Compute Engine VMs',
        'BigQuery for all four',
      ],
      answers: [0],
      why: 'Managed services that match each engine keep app changes small and remove patching, backups and failover work.',
    },
    {
      station: 'advising-teams',
      prompt:
        'EHR wants to onboard new insurance providers as fast as possible, each with its own API needs and quotas. What should you recommend?',
      options: [
        'Apigee to publish partner APIs with products, keys and quotas per insurer',
        'A new VPN for each insurer',
        'A shared FTP server',
        'A custom gateway written by each team',
      ],
      answers: [0],
      why: 'Apigee makes onboarding a partner a configuration task: a product, credentials and a quota.',
    },
    {
      station: 'ml-workflows',
      prompt:
        'EHR wants to predict healthcare trends from provider data and create reports. The data already lands in BigQuery. What is the simplest start?',
      options: [
        'BigQuery ML models and Looker reports on the BigQuery data',
        'Export the data to laptops for analysis',
        'Build a custom GPU cluster first',
        'Store the data in Memorystore',
      ],
      answers: [0],
      why: 'BigQuery ML trains models with SQL where the data already is, and Looker gives reports; heavier ML on the Agent Platform can come later.',
    },
  ],
};
