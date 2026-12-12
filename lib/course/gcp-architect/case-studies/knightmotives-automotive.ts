/**
 * The KnightMotives Automotive case study, in the course's own words, with
 * its drill. The official text is Google's: the page links to it and never
 * copies it.
 */

import type { CaseStudy } from '@/types/gcp';

export const study: CaseStudy = {
  slug: 'knightmotives-automotive',
  company: 'KnightMotives Automotive',
  tagline: 'A car maker turning vehicles, dealers and data into one AI-driven experience',
  hue: 11,
  source:
    'https://services.google.com/fh/files/misc/v6.1_pca_knightmotives_automotive_case_study_english.pdf',
  overview:
    'KnightMotives builds self-driving electric, hybrid and petrol cars. Only the electric cars have a modern in-car experience, and sales of the others suffer. The **online build-to-order system is unreliable**, which hurts the relationship with **dealers**, who have **no budget for new hardware**. IT is mostly **on premises**, with some apps on other clouds. The supply chain runs on an **old mainframe** and the ERP is outdated. Car software is split across many code bases. **Connectivity** to plants and to cars in rural areas is weak. There were **data breaches** in the past.\n\n### What they want\n\nWithin five years, one consistent, AI-powered experience in every model, better tools for dealers and mechanics, a reliable build-to-order flow, **money from data** to pay for new technology, autonomous driving in friendly regions, strong security, **EU data protection**, and upskilled staff who talk across business and tech.\n\n### How to read it\n\n- **Hybrid and gradual**: modernise or replace the mainframe and ERP step by step, not in one jump.\n- **Security and EU rules** are top concerns: perimeters, data location, incident response, training.\n- **Data platform first**: siloed data blocks both AI and monetisation.\n- Dealers need **browser-based tools**, because they cannot buy hardware.',
  business: [
    'A personal relationship with each driver, and one experience across all models',
    'A better build-to-order process: less time on the lot, clear status for dealers and buyers',
    'Make money from corporate data to fund new technology',
    'Security first, after past breaches',
    'Follow EU data protection rules, especially for autonomous driving',
    'Upskill staff, hire top talent, and improve business and tech communication',
  ],
  technical: [
    'AI features on one UX across all models, with updated in-car software and hardware',
    'Reliable connectivity for cars, including rural areas, and better links between plants and HQ',
    'Hybrid cloud, with legacy systems modernised or replaced over time',
    'ML and a simulation environment for autonomous driving, within evolving rules',
    'A data platform with strict security and privacy, and scalable AI',
    'A security framework, an incident response plan and staff training',
    'Better build-to-order, dealer tools and a CRM',
  ],
  solutions: [
    {
      need: 'Break data silos and prepare data for AI and sale',
      answer:
        '**BigQuery** as the central platform, **Dataplex** for governance and lineage, **Analytics Hub** (BigQuery sharing) to share or sell data sets',
      why: 'One governed platform makes data usable for AI and safe to share with partners under contract.',
    },
    {
      need: 'Telemetry from millions of cars, even with weak rural links',
      answer:
        'Cars buffer data and send it when connected, to **Pub/Sub**, processed by **Dataflow** into BigQuery and **Bigtable**',
      why: 'Buffering copes with gaps in coverage; Pub/Sub and Dataflow scale to millions of devices.',
    },
    {
      need: 'Reliable build-to-order and dealer tools without new hardware',
      answer:
        'A web app on **Cloud Run** or GKE with **Cloud SQL** or **Spanner**, APIs through **Apigee**, and a SaaS CRM',
      why: 'Browser-based tools need no dealer hardware; managed services fix the reliability problem.',
    },
    {
      need: 'Gradual modernisation of the mainframe and ERP',
      answer:
        'A **hybrid** plan: connect with **Interconnect**, expose mainframe data through APIs, replicate it to BigQuery, and replace parts step by step',
      why: 'A big-bang replacement of the supply chain is too risky. Strangle the old systems piece by piece.',
    },
    {
      need: 'Autonomous driving ML and simulation',
      answer:
        '**Agent Platform** pipelines and training on **TPUs and GPUs** (AI Hypercomputer), simulation on **GKE** or Batch with Spot capacity',
      why: 'Large-scale training and many simulation runs need elastic accelerators; Spot cuts the cost of restartable simulation jobs.',
    },
    {
      need: 'Security after past breaches',
      answer:
        '**Security Command Center**, **VPC Service Controls**, organisation policies, least-privilege IAM, CMEK, and a tested **incident response** plan with Google Security Operations',
      why: 'Layered controls plus detection and a practised response plan meet the framework, incident and training requirements.',
    },
    {
      need: 'EU data protection',
      answer:
        '**Resource location** policies, **Assured Workloads** or sovereign controls for EU data, **Sensitive Data Protection** to de-identify data before it is shared',
      why: 'Location controls keep EU data in the EU, and de-identification lets data be monetised without exposing people.',
    },
    {
      need: 'Better communication and skills',
      answer:
        'A cloud centre of excellence, training and certifications, and shared decision records between business and tech',
      why: 'The case lists upskilling and communication as critical objectives, not just technology.',
    },
  ],
  traps: [
    'Replacing the mainframe and ERP in one step. The case asks for a gradual, hybrid modernisation.',
    'Selling raw driver data. Monetisation must follow privacy rules: de-identify and govern it first.',
    'Requiring dealers to buy new equipment. They have no budget.',
    'Designs that need constant connectivity from cars in rural areas.',
  ],
  diagram: {
    kind: 'hub',
    title: 'KnightMotives: one governed data platform in the middle',
    scenario:
      'KnightMotives wants cars, dealers, plants and AI teams to share one view of the customer and the vehicle, sell some data to partners, and keep EU data protected, after years of siloed systems and past breaches.',
    center: {
      n: 1,
      icon: 'bigquery',
      label: 'BigQuery with Dataplex',
      note: 'One governed data platform, with lineage and quality rules',
      tone: 'brand',
    },
    spokes: [
      { n: 2, icon: 'pubsub', label: 'Cars', note: 'Telemetry buffered, then sent to Pub/Sub' },
      {
        n: 3,
        icon: 'cloud-run',
        label: 'Dealers',
        note: 'Browser tools and build-to-order on Cloud Run',
      },
      {
        n: 4,
        icon: 'interconnect',
        label: 'Plants and mainframe',
        note: 'Hybrid link, data replicated',
      },
      { n: 5, icon: 'vertex-ai', label: 'AI teams', note: 'Agent Platform, TPUs, simulation' },
      {
        n: 6,
        icon: 'analytics-hub',
        label: 'Data partners',
        note: 'Shared through Analytics Hub, de-identified',
      },
      {
        n: 7,
        icon: 'scc',
        label: 'Security and EU rules',
        note: 'SCC, VPC Service Controls, location policy',
        tone: 'hard',
      },
    ],
    walk: [
      'BigQuery with Dataplex is the governed centre: every team reads the same data, with owners, lineage and quality rules.',
      'Cars buffer telemetry when coverage is weak and send it to Pub/Sub when they can; Dataflow loads it.',
      'Dealers use browser-based tools on Cloud Run, so they need no new hardware, and build-to-order data is reliable.',
      'Plants and the old mainframe connect over Interconnect, and their data is replicated in while the systems are replaced step by step.',
      'AI teams train and evaluate driving and experience models on the Agent Platform with TPUs and GPUs.',
      'Partners receive de-identified data sets through Analytics Hub, which turns data into revenue under control.',
      'Security Command Center, VPC Service Controls and location policies guard all of it and keep EU data in the EU.',
    ],
    caption:
      'Data first: break the silos with a governed platform, then build AI and data products on it. Modernise the mainframe gradually, and put security and EU rules around everything.',
  },
  questions: [
    {
      station: 'network-storage-compute',
      prompt:
        'KnightMotives’ corporate data is siloed, which blocks both AI projects and data monetisation. What should come first?',
      options: [
        'A central, governed data platform: BigQuery with Dataplex for catalogue, quality and lineage',
        'A separate AI team per silo',
        'Copying all data to spreadsheets',
        'Buying more on-premises storage',
      ],
      answers: [0],
      why: 'AI and data products need one trustworthy, governed source. The platform comes before the use cases.',
    },
    {
      station: 'compliance',
      prompt:
        'KnightMotives wants to sell driving data to insurance partners while following EU data protection rules. What should the design include? Choose two.',
      options: [
        'De-identify personal data with Sensitive Data Protection before sharing',
        'Share curated data sets through Analytics Hub with access controls and contracts',
        'Email raw CSV exports to partners',
        'Store EU data in any region to cut cost',
      ],
      answers: [0, 1],
      why: 'De-identification protects drivers, and governed sharing controls who sees what. Raw exports and wrong regions break the rules.',
    },
    {
      station: 'migration-plan',
      prompt:
        'The supply chain runs on an outdated mainframe and the ERP makes promotions hard. How should KnightMotives modernise?',
      options: [
        'Gradually: connect on premises with Interconnect, expose mainframe data through APIs and replicate it to the cloud, and replace parts step by step',
        'Switch off the mainframe next month and rebuild everything at once',
        'Leave it untouched forever',
        'Move the mainframe hardware to a new data centre',
      ],
      answers: [0],
      why: 'The case asks for a hybrid, gradual modernisation. A big-bang replacement of the supply chain is too risky.',
    },
    {
      station: 'network-storage-compute',
      prompt:
        'Cars in rural areas lose signal for hours, but their telemetry must reach the cloud. What design fits?',
      options: [
        'Cars buffer events on board and publish to Pub/Sub when connected, with Dataflow processing them into BigQuery',
        'Cars write directly to Cloud SQL over each request',
        'Drop any data sent while offline',
        'Require 5G in every region before launch',
      ],
      answers: [0],
      why: 'Store-and-forward copes with gaps in coverage, and Pub/Sub absorbs the bursts when cars reconnect.',
    },
    {
      station: 'compute-systems',
      prompt:
        'Dealers need new sales and service tools, but they have no budget for equipment. What should KnightMotives build?',
      options: [
        'Browser-based tools on a managed platform such as Cloud Run, behind a global load balancer',
        'A desktop app that needs new PCs in every dealership',
        'Servers shipped to each dealer',
        'Tablets bought by each dealer',
      ],
      answers: [0],
      why: 'Web tools run on what dealers already have, and managed hosting improves reliability.',
    },
    {
      station: 'security-design',
      prompt:
        'KnightMotives had data breaches before. Which set of measures best answers the security requirement?',
      options: [
        'Security Command Center, VPC Service Controls, organisation policies, least-privilege IAM, and a tested incident response plan with staff training',
        'A stronger firewall only',
        'A yearly password change',
        'Moving all data back on premises',
      ],
      answers: [0],
      why: 'The case asks for a full framework, an incident plan and training. Layered controls plus detection and practice meet it.',
    },
    {
      station: 'ml-workflows',
      prompt:
        'Autonomous driving teams need to train large models and run millions of simulation scenarios at the lowest cost. What should you recommend?',
      options: [
        'TPUs or GPUs for training on the Agent Platform, and simulation jobs on GKE or Batch with Spot VMs and checkpoints',
        'One large on-premises server',
        'Cloud Run functions for the training',
        'On-demand VMs kept running all year',
      ],
      answers: [0],
      why: 'Accelerators speed training, and restartable simulation jobs suit cheap Spot capacity.',
    },
    {
      station: 'business-processes',
      prompt:
        'KnightMotives’ business and technical teams rarely agree on priorities, and staff lack cloud skills. What should the architect recommend?',
      options: [
        'A cloud centre of excellence, a training and certification plan, and shared decision records with clear owners',
        'Let the tech team decide everything',
        'Outsource all IT',
        'Delay the programme until staff learn on their own',
      ],
      answers: [0],
      why: 'The case lists upskilling and communication as critical. A CCoE and clear decisions address both.',
    },
    {
      station: 'technical-requirements',
      prompt:
        'The online build-to-order system is unreliable, which strains dealer relationships. What should the redesign focus on?',
      options: [
        'Managed, regional services with health checks and autoscaling, clear SLOs, and order status that dealers and buyers can see',
        'A larger single server',
        'A manual order form',
        'Nightly batch updates of order status',
      ],
      answers: [0],
      why: 'Reliability comes from redundancy, autoscaling and SLOs; real-time status gives the transparency the case asks for.',
    },
    {
      station: 'compliance',
      prompt:
        'KnightMotives will launch autonomous features first in regions with friendly regulation, and must follow EU data rules. How should data location be controlled?',
      options: [
        'Organisation policies that restrict resource locations per folder, with EU projects in an Assured Workloads folder',
        'Ask each engineer to pick the right region',
        'Use a single US multi-region for everything',
        'Encrypt data and ignore its location',
      ],
      answers: [0],
      why: 'Location policies enforce where data lives, per region of the business, instead of relying on people to choose correctly.',
    },
    {
      station: 'network-storage-compute',
      prompt:
        'KnightMotives receives time-series telemetry from millions of connected cars and needs per-vehicle lookups in milliseconds plus fleet-wide analytics. Which design fits?',
      options: [
        'Pub/Sub for ingest, Dataflow to process, Bigtable for per-vehicle reads, and BigQuery for analytics',
        'Cloud SQL for all telemetry',
        'Write every reading to a Cloud Storage object and query by listing files',
        'Firestore for all telemetry and analytics',
      ],
      answers: [0],
      why: 'Pub/Sub absorbs bursts, Dataflow cleans and routes the stream, Bigtable serves fast reads by vehicle and time, and BigQuery handles fleet-wide analysis. One relational database cannot take this write rate.',
    },
    {
      station: 'network-topologies',
      prompt:
        'KnightMotives needs better links between its plants, headquarters and several Google Cloud VPCs, with plants able to reach each other through Google, and plant-floor systems kept off the public internet. What should it use? Choose two.',
      options: [
        'Network Connectivity Center with hybrid spokes for the plants and VPC spokes for the cloud networks',
        'Dedicated or Partner Interconnect (or HA VPN) from each plant, with no public IPs on plant-floor systems',
        'Public IPs on plant systems protected by firewall rules',
        'A full mesh of VPC peerings',
        'Separate internet links with no routing between sites',
      ],
      answers: [0, 1],
      why: 'NCC joins plants and VPCs in one hub with site-to-site transfer, and private links keep plant systems off the internet. Public IPs break the isolation, and peering meshes do not carry hybrid site-to-site traffic.',
    },
    {
      station: 'security-design',
      prompt:
        'After past breaches, KnightMotives wants to find misconfigurations and threats across all projects and stop data leaving its analytics projects. What should it put in place? Choose two.',
      options: [
        'Security Command Center across the organisation, with findings routed to the incident response team',
        'A VPC Service Controls perimeter around the data projects',
        'Manual reviews of each project twice a year',
        'A single shared admin account for faster response',
        'Public buckets for easier data sharing with partners',
      ],
      answers: [0, 1],
      why: 'SCC gives continuous findings and threat detection across the estate, and the perimeter stops copies out of the data projects. Manual reviews are too slow, and shared admins and public buckets add risk.',
    },
    {
      station: 'business-processes',
      prompt:
        'KnightMotives’ staff lack cloud skills, and business and technical teams struggle to agree on priorities. What should the architect recommend? Choose two.',
      options: [
        'A skills plan with training, certifications and pairing with experienced engineers',
        'A cloud centre of excellence with business and technical members that sets standards and priorities together',
        'Hire only outside contractors and keep staff away from the cloud',
        'Let each team choose its own tools and standards',
        'Delay the move until everyone is certified',
      ],
      answers: [0, 1],
      why: 'Training and pairing build lasting skills, and a cross-functional CCoE aligns business and technical goals. Relying only on contractors or waiting for everyone to certify stalls the change.',
    },
    {
      station: 'release-management',
      prompt:
        'KnightMotives ships new in-car software over the air to all models. A bad release could affect millions of cars. How should releases roll out?',
      options: [
        'In stages: a small ring of test and employee cars first, then growing rings, with health checks that pause the rollout automatically',
        'To every car at once, to keep versions the same',
        'Only to cars at dealers, installed by hand',
        'To a random 50% first, with no checks',
      ],
      answers: [0],
      why: 'Staged rings limit the blast radius, and automatic health checks stop a bad release early. Releasing to all cars at once risks the whole fleet.',
    },
  ],
};
