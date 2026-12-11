/**
 * Diagrams for line 1: Designing and planning a cloud solution architecture.
 * Keyed by station slug; each diagram names the concept it explains. See
 * lib/course/gcp/README.md > Diagrams.
 */

import type { GcpDiagram } from '@/types/gcp';

export const DIAGRAMS: Readonly<Record<string, readonly GcpDiagram[]>> = {
  'business-requirements': [
    {
      concept: 1,
      kind: 'flow',
      title: 'From a business goal to a design you can measure',
      scenario:
        'A ticket-booking company loses buyers when its checkout is slow on sale days. The board says "fix checkout". An architect turns that wish into numbers before choosing any product.',
      steps: [
        {
          n: 1,
          icon: 'users',
          label: 'Business goal',
          note: 'Sell more tickets on sale days.',
          tone: 'gold',
        },
        {
          n: 2,
          icon: 'file',
          label: 'Requirement',
          note: 'Checkout survives 20 times normal traffic.',
          tone: 'brand',
        },
        {
          n: 3,
          icon: 'chart',
          label: 'Success measure',
          note: 'KPI: abandoned carts. SLO: 99% of checkouts under 2 s.',
          tone: 'iris',
        },
        {
          n: 4,
          icon: 'cloud-run',
          label: 'Design choice',
          note: 'Autoscaling, a queue in front of payments, a CDN for pages.',
          tone: 'easy',
        },
      ],
      edges: ['becomes', 'is measured by', 'drives'],
      walk: [
        'Start from what the business wants, in its own words.',
        'Write a requirement that a test can pass or fail, such as a traffic level.',
        'Pick a business KPI and a technical SLO, so success has a number.',
        'Only now choose products. Each one must serve a requirement above it.',
      ],
      caption:
        'On the exam, the right answer meets the stated business goal with the least effort. A clever design that serves no stated need is a wrong answer.',
    },
    {
      concept: 2,
      kind: 'decision',
      title: 'Build, buy, modify or deprecate',
      scenario:
        'A logistics firm has forty old applications. Some are payroll and email, some are its route planner, which wins it customers. It must decide what to do with each one before it moves.',
      questions: [
        {
          ask: 'Does nobody use it, or does another system already do its job?',
          yes: {
            n: 1,
            icon: 'warning',
            label: 'Deprecate',
            note: 'Retire it and save the cost of moving it.',
            tone: 'hard',
          },
        },
        {
          ask: 'Is it a common need, such as email, payroll or CRM?',
          yes: {
            n: 2,
            icon: 'dollar',
            label: 'Buy',
            note: 'Use a SaaS or managed product. Pay per use, no servers.',
            tone: 'brand',
          },
        },
        {
          ask: 'Does it set the company apart from rivals?',
          yes: {
            n: 3,
            icon: 'code',
            label: 'Build',
            note: 'Write it on managed services. Spend effort where it earns.',
            tone: 'easy',
          },
        },
      ],
      otherwise: {
        n: 4,
        icon: 'refresh',
        label: 'Modify',
        note: 'Keep it, with small changes so it runs well in the cloud.',
        tone: 'gold',
      },
      walk: [
        'Remove what nobody needs first. It is the cheapest migration of all.',
        'Buy what every company needs. Building it again adds no value.',
        'Build what wins customers, and build it on managed services.',
        'Modify the rest: replatform it with small changes and move on.',
      ],
      caption:
        'The cloud moves money from capital spend to operating spend: you pay for use, not for boxes up front. Count licences, staff time and egress in the cost model, not only the VM price.',
    },
    {
      concept: 3,
      kind: 'hub',
      title: 'Four forces every design must balance',
      scenario:
        'A media company plans its new platform. The business asks for no data loss, links to partner systems, large video moves and a strict budget. These pull against each other, so the architect writes down the trade-offs.',
      center: {
        icon: 'cloud',
        label: 'The design',
        note: 'One set of choices, written down with the reasons.',
        tone: 'plain',
      },
      spokes: [
        {
          n: 1,
          icon: 'refresh',
          label: 'Continuity',
          note: 'RTO and RPO per system decide the backup and DR pattern.',
          tone: 'hard',
        },
        {
          n: 2,
          icon: 'apis',
          label: 'Integration',
          note: 'APIs and events (Pub/Sub) connect partners loosely.',
          tone: 'brand',
        },
        {
          n: 3,
          icon: 'storage-transfer',
          label: 'Data movement',
          note: 'Size and network decide: online transfer or an appliance.',
          tone: 'iris',
        },
        {
          n: 4,
          icon: 'dollar',
          label: 'Trade-offs',
          note: 'More regions and copies buy uptime, and cost more.',
          tone: 'gold',
        },
      ],
      walk: [
        'Set a recovery time and a data-loss limit for each system, not one for all.',
        'Connect systems through APIs and events, so one can change without the others.',
        'Plan how the data gets there: the bandwidth, the time it takes, and the tool.',
        'Write each trade-off down, such as cost against availability, and who agreed to it.',
      ],
      caption:
        'No design wins on every force. When an exam answer is the most available and also the cheapest, read it again: one of the two claims is usually false.',
    },
  ],

  'technical-requirements': [
    {
      concept: 1,
      kind: 'hub',
      title: 'The six pillars of the Well-Architected Framework',
      scenario:
        'An architect reviews a design for a health-records platform before launch. She checks it against the six pillars of the framework, one question each, and asks Gemini Cloud Assist to find gaps.',
      center: {
        icon: 'layers',
        label: 'Well-Architected Framework',
        note: 'Design principles and recommendations from Google Cloud.',
        tone: 'brand',
      },
      spokes: [
        {
          icon: 'refresh',
          label: 'Operational excellence',
          note: 'Can we deploy, watch and fix it calmly?',
          tone: 'iris',
        },
        {
          icon: 'shield',
          label: 'Security, privacy and compliance',
          note: 'Is access minimal and is data protected?',
          tone: 'hard',
        },
        {
          icon: 'monitoring',
          label: 'Reliability',
          note: 'Does it keep working when parts fail?',
          tone: 'easy',
        },
        {
          icon: 'dollar',
          label: 'Cost optimization',
          note: 'Do we pay only for the value we get?',
          tone: 'gold',
        },
        {
          icon: 'spark',
          label: 'Performance optimization',
          note: 'Is it fast enough as the load grows?',
          tone: 'sky',
        },
        {
          icon: 'globe',
          label: 'Sustainability',
          note: 'Does it use less energy and carbon?',
          tone: 'teal',
        },
      ],
      walk: [
        'Ask the question of each pillar about the design. A weak answer is a gap to fix.',
        'Gemini Cloud Assist in the console can draft a design, explain costs and help find the cause of a problem.',
      ],
      caption:
        'When two exam answers both work, the pillars break the tie: prefer the managed, secure, observable and right-sized one.',
    },
    {
      concept: 2,
      kind: 'spectrum',
      title: 'Failure domains: how much can fail before users notice',
      scenario:
        'A booking service must stay up. Each step to the right survives a bigger failure, from one machine to a whole region, and each step costs more and adds work.',
      from: 'Survives a machine',
      to: 'Survives a region',
      stops: [
        {
          n: 1,
          icon: 'compute-engine',
          label: 'One zonal VM',
          note: 'Live migration helps, but the zone is a single point of failure.',
          tone: 'hard',
        },
        {
          n: 2,
          icon: 'compute-engine',
          label: 'Regional MIG',
          note: 'Copies in three zones, autohealing, a load balancer in front.',
          tone: 'gold',
        },
        {
          n: 3,
          icon: 'cloud-sql',
          label: 'Active-passive regions',
          note: 'A warm copy in a second region. Fail over when the first is down.',
          tone: 'brand',
        },
        {
          n: 4,
          icon: 'spanner',
          label: 'Active-active regions',
          note: 'Global load balancer and a multi-region database such as Spanner.',
          tone: 'easy',
        },
      ],
      walk: [
        'A single VM fails with its zone. Use it only when downtime is acceptable.',
        'A regional managed instance group spreads copies over zones and replaces failed ones.',
        'A passive second region adds disaster recovery, with a failover step and some data lag.',
        'Two serving regions survive a region loss with no failover step, at the highest cost.',
      ],
      caption:
        'Parts in a chain multiply: two 99.9% parts in series give about 99.8%. To raise availability, run parts in parallel in different failure domains.',
    },
    {
      concept: 3,
      kind: 'timeline',
      title: 'RPO and RTO on one clock',
      scenario:
        'A payments database fails at noon. The last good backup was at 11:30, and the service is back at 13:00. Two numbers in the requirement decide which backup and recovery design is good enough.',
      axis: { start: 'Last backup', end: 'Service back' },
      lanes: [
        {
          label: 'Data you lose (RPO)',
          spans: [{ start: 0, end: 40, label: 'Writes since the backup', tone: 'hard' }],
        },
        {
          label: 'Time you are down (RTO)',
          spans: [{ start: 40, end: 100, label: 'Detect, restore, test, switch', tone: 'gold' }],
        },
        {
          label: 'Replication shrinks both',
          spans: [{ start: 36, end: 52, label: 'Replica takes over', tone: 'easy' }],
          dots: [{ at: 40, tone: 'hard' }],
        },
      ],
      marks: [{ at: 40, label: 'Failure' }],
      walk: [
        'RPO is how much data, measured in time, the business accepts to lose.',
        'RTO is how long the business accepts to be down, from the failure to service again.',
        'Backups give a large RPO and RTO. A replica in another zone or region makes both small.',
      ],
      caption:
        'A smaller RPO and RTO cost more. Match them to each system: hours may be fine for reports, seconds are needed for payments.',
    },
  ],

  'network-storage-compute': [
    {
      concept: 1,
      kind: 'decision',
      title: 'Where should this code run?',
      scenario:
        'A retailer has four workloads: a store-receipt handler, a web API, thirty microservices, and an old licensed ERP server. Each one fits a different compute product.',
      questions: [
        {
          ask: 'A small piece of code that runs when an event arrives?',
          yes: {
            n: 1,
            icon: 'functions',
            label: 'Cloud Run functions',
            note: 'One function per trigger. No container to build.',
            tone: 'gold',
          },
        },
        {
          ask: 'A stateless container or job that may scale to zero?',
          yes: {
            n: 2,
            icon: 'cloud-run',
            label: 'Cloud Run',
            note: 'Any language in a container. Pay per use.',
            tone: 'brand',
          },
        },
        {
          ask: 'Many containers that need Kubernetes control or portability?',
          yes: {
            n: 3,
            icon: 'gke',
            label: 'GKE',
            note: 'Autopilot for less work, Standard for node control.',
            tone: 'iris',
          },
        },
      ],
      otherwise: {
        n: 4,
        icon: 'compute-engine',
        label: 'Compute Engine',
        note: 'Full OS control, special licences, lift and shift.',
        tone: 'plain',
      },
      walk: [
        'Event glue, such as a file landing in a bucket, fits a function.',
        'A stateless web API or batch job fits Cloud Run: no servers, scale to zero.',
        'A large set of services that needs Kubernetes features fits GKE.',
        'Anything that needs the whole machine stays on Compute Engine VMs.',
      ],
      caption:
        'The exam prefers the most managed option that meets the need. Pick a VM only when a fact in the question rules out the others, such as an OS licence or a kernel module.',
    },
    {
      concept: 2,
      kind: 'decision',
      title: 'Which storage or database fits the data?',
      scenario:
        'A game studio stores player files, account records, a global leaderboard, click events and match history for analysis. The shape of the data and the way it is read pick the product.',
      questions: [
        {
          ask: 'Files, images, backups or other objects?',
          yes: {
            n: 1,
            icon: 'cloud-storage',
            label: 'Cloud Storage',
            note: 'Pick the class by how often you read it.',
            tone: 'brand',
          },
        },
        {
          ask: 'Relational data with strong consistency across regions?',
          yes: {
            n: 2,
            icon: 'spanner',
            label: 'Spanner',
            note: 'Global scale and up to 99.999% in multi-region.',
            tone: 'iris',
          },
        },
        {
          ask: 'Relational data in one region, with a standard engine?',
          yes: {
            n: 2,
            icon: 'cloud-sql',
            label: 'Cloud SQL or AlloyDB',
            note: 'MySQL, PostgreSQL or SQL Server, managed.',
            tone: 'sky',
          },
        },
        {
          ask: 'Huge volumes of key reads or time series, in milliseconds?',
          yes: {
            n: 3,
            icon: 'bigtable',
            label: 'Bigtable',
            note: 'Wide-column, scales by adding nodes.',
            tone: 'teal',
          },
        },
        {
          ask: 'SQL analysis over terabytes or more?',
          yes: {
            n: 3,
            icon: 'bigquery',
            label: 'BigQuery',
            note: 'Serverless warehouse, pay per query or slot.',
            tone: 'gold',
          },
        },
      ],
      otherwise: {
        n: 4,
        icon: 'firestore',
        label: 'Firestore',
        note: 'Documents for web and mobile apps, with live sync.',
        tone: 'easy',
      },
      walk: [
        'Objects go to Cloud Storage. It is not a database.',
        'Relational data goes to Spanner when it spans regions, and to Cloud SQL or AlloyDB when it does not.',
        'Bigtable serves fast key reads at scale; BigQuery answers analytical SQL.',
        'Flexible documents for apps go to Firestore.',
      ],
      caption:
        'Words in the question point to the product: "global" and "strongly consistent" mean Spanner, "time series" and "low latency" mean Bigtable, "analytics" means BigQuery.',
    },
    {
      concept: 3,
      kind: 'flow',
      title: 'A hybrid network from the data centre to the cloud',
      scenario:
        'A bank keeps its core ledger on premises for two more years. New apps run in Google Cloud and must reach the ledger privately, with steady bandwidth, and every team must share one network.',
      steps: [
        {
          n: 1,
          icon: 'server',
          zone: 'On premises',
          label: 'Data centre',
          note: 'The ledger and the old systems.',
          tone: 'plain',
        },
        {
          n: 2,
          icon: 'interconnect',
          label: 'Cloud Interconnect',
          note: 'Private, steady bandwidth. HA VPN as a backup.',
          tone: 'brand',
        },
        {
          n: 3,
          icon: 'vpc',
          label: 'Shared VPC',
          note: 'One network in a host project, with Cloud Router and BGP.',
          tone: 'iris',
        },
      ],
      edges: ['private link', 'routes learned by BGP'],
      fork: {
        label: 'step 4: service projects attach to the shared network',
        boxes: [
          {
            n: 4,
            icon: 'gke',
            label: 'App team A',
            note: 'GKE cluster in its own project.',
            tone: 'easy',
          },
          {
            n: 4,
            icon: 'cloud-run',
            label: 'App team B',
            note: 'Cloud Run reaches the VPC through a connector or direct egress.',
            tone: 'gold',
          },
        ],
      },
      walk: [
        'The data centre keeps systems that cannot move yet.',
        'Interconnect gives private bandwidth; HA VPN is cheaper and runs over the internet, encrypted.',
        'A central network team owns the Shared VPC; Cloud Router exchanges routes with on premises.',
        'App teams deploy in service projects and use subnets that the network team shares with them.',
      ],
      caption:
        'Plan IP ranges first: on-premises and cloud ranges must not overlap, or routing fails. Choose Interconnect for steady high bandwidth and HA VPN for a quick, encrypted start.',
    },
    {
      concept: 4,
      kind: 'spectrum',
      title: 'AI and data processing: from ready-made to custom',
      scenario:
        'An insurer wants to read claim forms, answer agent questions about policies, predict fraud and train its own risk model. Each need sits at a different point between ready-made and fully custom.',
      from: 'Ready to use',
      to: 'Build your own',
      stops: [
        {
          n: 1,
          icon: 'document-ai',
          label: 'AI APIs',
          note: 'Document AI, Vision, Speech: call an API, no training.',
          tone: 'easy',
        },
        {
          n: 2,
          icon: 'vertex-ai',
          label: 'Gemini models',
          note: 'Prompt a foundation model on Agent Platform; ground it in your data.',
          tone: 'brand',
        },
        {
          n: 3,
          icon: 'bigquery',
          label: 'BigQuery ML',
          note: 'Train a model with SQL where the data already is.',
          tone: 'gold',
        },
        {
          n: 4,
          icon: 'ai-hypercomputer',
          label: 'Custom training',
          note: 'Your code on GPUs or TPUs, through Agent Platform.',
          tone: 'iris',
        },
      ],
      walk: [
        'Use a pre-trained API when the task is common, such as reading a form.',
        'Use Gemini for language tasks, and ground it in company data for answers.',
        'Train in BigQuery ML when analysts and data are already in BigQuery.',
        'Train your own model only when nothing ready-made is good enough.',
      ],
      caption:
        'Move right only when you must: each step adds data work, ML skills and cost. For data processing, Dataflow runs pipelines and Dataproc runs existing Spark jobs.',
    },
  ],

  'migration-plan': [
    {
      concept: 1,
      kind: 'flow',
      title: 'The four phases of a migration',
      scenario:
        'A retailer must leave its data centre in 18 months. It has 600 servers and nobody knows all the links between them. It follows the four phases and starts with facts, not guesses.',
      steps: [
        {
          n: 1,
          icon: 'search',
          label: 'Assess',
          note: 'Migration Center: inventory, use data, cost estimate.',
          tone: 'brand',
        },
        {
          n: 2,
          icon: 'workflows',
          label: 'Plan',
          note: 'Landing zone, then waves grouped by dependency.',
          tone: 'iris',
        },
        {
          n: 3,
          icon: 'cloud',
          label: 'Deploy',
          note: 'Move each wave, test, cut over.',
          tone: 'gold',
        },
        {
          n: 4,
          icon: 'chart',
          label: 'Optimize',
          note: 'Right-size, autoscale, modernise.',
          tone: 'easy',
        },
      ],
      edges: ['facts', 'waves', 'running'],
      walk: [
        'Discover every server and measure its real use. Map which servers talk to which.',
        'Build the landing zone (organisation, network, IAM) and group servers that depend on each other into the same wave.',
        'Migrate one wave at a time, starting with a low-risk one, and keep a way back.',
        'After the move, right-size machines and modernise the parts that are worth it.',
      ],
      caption:
        'Assess before you move. The exam answer that starts by moving servers without an inventory and a dependency map is wrong.',
    },
    {
      concept: 2,
      kind: 'pairs',
      title: 'What moves, and the tool that moves it',
      scenario:
        'A manufacturer moves VMs, a VMware estate, databases, file shares, a 400 TB archive and a data warehouse. Each kind of thing has its own Google migration tool.',
      left: 'What moves',
      right: 'The tool',
      pairs: [
        ['Physical servers and VMs', 'Migrate to Virtual Machines', 'compute-engine'],
        ['A VMware estate, as is', 'Google Cloud VMware Engine', 'server'],
        ['VMs that become containers', 'Migrate to Containers', 'gke'],
        ['MySQL, PostgreSQL, SQL Server, Oracle', 'Database Migration Service', 'dms'],
        ['Files and other clouds, online', 'Storage Transfer Service', 'storage-transfer'],
        ['Hundreds of terabytes, slow network', 'Transfer Appliance', 'transfer-appliance'],
        ['A data warehouse and SaaS data', 'BigQuery Data Transfer Service', 'bq-transfer'],
      ],
      walk: [
        'Match each kind of source to its tool; the exam often lists a wrong but plausible tool.',
        'Estimate transfer time: data size divided by bandwidth. When it takes weeks, ship an appliance.',
      ],
      caption:
        'Rule of thumb: online transfer when the network can move the data in about a week; Transfer Appliance when it cannot. Database Migration Service keeps the source live with continuous replication.',
    },
    {
      concept: 3,
      kind: 'compare',
      title: 'Three things that sink a migration plan',
      scenario:
        'A migration plan looks fine on paper. Then the network ranges clash, a database licence does not move, and the bill doubles because both sites run at once. Check these three areas early.',
      columns: [
        {
          n: 1,
          icon: 'vpc',
          label: 'Network',
          tone: 'brand',
          points: [
            'IP ranges that do not overlap',
            'Interconnect ordered weeks ahead',
            'Bandwidth for the bulk copy',
            'DNS and firewall rules planned',
          ],
        },
        {
          n: 2,
          icon: 'key',
          label: 'Licences',
          tone: 'gold',
          points: [
            'Pay-as-you-go images include the licence',
            'Bring your own licence may need sole-tenant nodes',
            'Check the vendor terms for the cloud',
          ],
        },
        {
          n: 3,
          icon: 'dollar',
          label: 'Money',
          tone: 'easy',
          points: [
            'TCO, not only the VM price',
            'Both sites run during the move',
            'Committed use discounts after right-sizing',
            'Egress and support costs',
          ],
        },
      ],
      walk: [
        'Network work has a long lead time; start it first.',
        'Some licences are tied to physical cores and need dedicated hardware in the cloud.',
        'Budget for a period of double running, and buy commitments only after you right-size.',
      ],
      caption:
        'A committed use discount bought before right-sizing locks in waste. Measure for a few weeks after the move, then commit.',
    },
  ],

  'future-improvements': [
    {
      concept: 1,
      kind: 'spectrum',
      title: 'Modernisation paths, from move to rebuild',
      scenario:
        'An insurer has moved its apps to the cloud as they were. Now it asks which ones to improve, and how far. Each path to the right gives more cloud value for more work.',
      from: 'Least change',
      to: 'Most cloud value',
      stops: [
        {
          n: 1,
          icon: 'compute-engine',
          label: 'Rehost',
          note: 'Lift and shift VMs as they are.',
          tone: 'plain',
        },
        {
          n: 2,
          icon: 'cloud-sql',
          label: 'Replatform',
          note: 'Same code, managed parts: Cloud SQL, GKE.',
          tone: 'gold',
        },
        {
          n: 3,
          icon: 'cloud-run',
          label: 'Refactor',
          note: 'Split into services on Cloud Run or GKE.',
          tone: 'brand',
        },
        {
          n: 4,
          icon: 'pubsub',
          label: 'Rebuild',
          note: 'Cloud-native: events, serverless, managed data.',
          tone: 'easy',
        },
      ],
      walk: [
        'Rehost is fast and keeps every old problem.',
        'Replatform swaps self-run parts for managed ones with little code change.',
        'Refactor changes the code to scale and deploy each part on its own.',
        'Rebuild designs the app again for the cloud, for the parts that matter most.',
      ],
      caption:
        'Modernise in steps: move first when there is a deadline, then improve the apps that earn the most. A cloud-first design uses managed services, autoscaling and loose coupling from day one.',
    },
    {
      concept: 2,
      kind: 'flow',
      title: 'A loop for adopting new technology safely',
      scenario:
        'A new Gemini feature could cut support costs at a retailer. The architect wants to try it without risking production, and to keep the design open for the next change.',
      steps: [
        {
          n: 1,
          icon: 'search',
          label: 'Watch',
          note: 'Release notes, product roadmaps, business plans.',
          tone: 'sky',
        },
        {
          n: 2,
          icon: 'project',
          label: 'Try',
          note: 'A pilot in a sandbox project with a budget alert.',
          tone: 'gold',
        },
        {
          n: 3,
          icon: 'file',
          label: 'Decide',
          note: 'Measure against the goal; write a decision record.',
          tone: 'iris',
        },
        {
          n: 4,
          icon: 'code',
          label: 'Adopt',
          note: 'Roll out through IaC and the pipeline.',
          tone: 'easy',
        },
      ],
      edges: ['idea', 'results', 'yes'],
      walk: [
        'Keep track of new products and of where the business is going.',
        'Try new things in an isolated project, with a cost limit and real data rules.',
        'Measure the pilot against the business goal and record the decision and why.',
        'Adopt it through the normal pipeline, so it is repeatable and easy to roll back.',
      ],
      caption:
        'Loose coupling makes the future cheap: APIs, events and containers let you replace one part without rewriting the rest.',
    },
  ],
};
