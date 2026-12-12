/**
 * Bank questions for line 4: Analyzing and optimizing technical and business
 * processes. Original questions, written for this course in the style of the
 * exam. The right option is listed first; every screen shuffles them.
 */

import type { BankQuestion } from '@/types/gcp';

export const QUESTIONS: readonly BankQuestion[] = [
  // 4.1 Technical processes
  {
    station: 'technical-processes',
    prompt:
      'Each environment gets its own container build, and production sometimes runs code that was never tested. What should you change?',
    options: [
      'Build the image once in Cloud Build, store it in Artifact Registry, and promote the same image through environments with Cloud Deploy',
      'Rebuild the image for production with a release flag',
      'Test only in production',
      'Let each team build its own images by hand',
    ],
    answers: [0],
    why: 'Promoting one tested artifact means production runs exactly what was tested.',
  },
  {
    station: 'technical-processes',
    prompt:
      'A team’s releases often need to be rolled back because problems appear only with real traffic. Which change reduces rollbacks most?',
    options: [
      'Canary releases with automated checks on error rate and latency before full rollout',
      'Bigger, less frequent releases',
      'Removing unit tests to release faster',
      'Releasing only on Fridays',
    ],
    answers: [0],
    why: 'A canary exposes a release to a small share of users and stops it automatically if signals go bad, so problems are caught before everyone is affected.',
  },
  {
    station: 'technical-processes',
    prompt:
      'A config change caused an outage. The team fixed it, but the same kind of outage happened again a month later. What process is missing?',
    options: [
      'A blameless postmortem with root cause analysis and tracked action items',
      'Firing the engineer who made the change',
      'A longer change freeze',
      'More dashboards',
    ],
    answers: [0],
    why: 'A postmortem finds the process gap behind the cause, and tracked actions close it. Blame makes people hide problems.',
  },
  {
    station: 'technical-processes',
    prompt:
      'An internal app has an RTO of 24 hours and an RPO of 12 hours. The budget is small. Which disaster recovery pattern fits?',
    options: [
      'Backup and restore to another region',
      'Multi-region active-active',
      'Warm standby',
      'Hot standby with synchronous replication',
    ],
    answers: [0],
    why: 'Long targets allow the cheapest pattern: back up regularly and rebuild in another region when needed.',
  },
  {
    station: 'technical-processes',
    prompt:
      'A trading app must keep running with no data loss if a whole region fails. Which pattern fits?',
    options: [
      'Active-active across regions on a database with synchronous multi-region replication, such as Spanner',
      'Nightly backups to another region',
      'Pilot light with hourly snapshots',
      'A single zone with a large VM',
    ],
    answers: [0],
    why: 'Near-zero RTO and RPO need both regions live and data written to more than one region before a commit returns.',
  },
  {
    station: 'technical-processes',
    prompt:
      'Teams create new projects in different ways and often miss logging and network settings. What should the platform team offer?',
    options: [
      'A catalogue of approved Terraform modules (a project factory) that teams use to create projects',
      'A checklist emailed to each team',
      'Owner rights for all developers',
      'A ban on new projects',
    ],
    answers: [0],
    why: 'Reusable, reviewed modules make the secure setup the easy one, and every new project gets the same baseline.',
  },
  {
    station: 'technical-processes',
    prompt:
      'A disaster recovery plan exists on paper but has never been run. What is the most important next step?',
    options: [
      'Run a scheduled DR test (a game day) and fix what fails',
      'Print the plan and store it safely',
      'Buy more backup storage',
      'Wait for a real disaster to test it',
    ],
    answers: [0],
    why: 'Only a test shows whether the plan works and whether people know their roles.',
  },

  // 4.2 Business processes
  {
    station: 'business-processes',
    prompt:
      'Long-serving operations staff resist the cloud migration because they fear for their jobs. What should the architect recommend first?',
    options: [
      'Explain the goals, offer training, and involve them in a pilot so they build cloud skills',
      'Move all systems at once before they can object',
      'Outsource operations to a partner without telling them',
      'Keep the plans secret until launch',
    ],
    answers: [0],
    why: 'Change works when people understand it and can succeed in it. Training and a pilot turn critics into skilled owners.',
  },
  {
    station: 'business-processes',
    prompt:
      'Finance needs a monthly report of cloud spend by product team and by service. What is the simplest reliable setup?',
    options: [
      'Labels on all resources by team, billing export to BigQuery, and a Looker Studio report',
      'Separate billing accounts for every VM',
      'Budget alerts only',
      'Each team estimates its spend in a spreadsheet',
    ],
    answers: [0],
    why: 'Labels give ownership, the billing export gives every cost line, and a report groups them. Budget alerts warn but do not report.',
  },
  {
    station: 'business-processes',
    prompt:
      'A team set a budget of $5,000 with an alert, expecting spending to stop at $5,000. It did not. Why?',
    options: [
      'Budgets send alerts; they do not cap spending unless you add automation, such as a Pub/Sub notification that triggers a function',
      'The budget was set in the wrong currency',
      'Budgets cap spending only for Compute Engine',
      'Budget alerts take 30 days to start',
    ],
    answers: [0],
    why: 'A budget is an alerting tool. To act on spend, connect its notifications to automation or use quotas.',
  },
  {
    station: 'business-processes',
    prompt:
      'The CFO asks how moving to the cloud changes the company’s spending. What is the best summary?',
    options: [
      'Spending moves from capital expenditure on hardware to operating expenditure for services used, which needs ongoing cost control',
      'Spending moves from operating expenditure to capital expenditure',
      'Costs stay the same, only the vendor changes',
      'The cloud is always cheaper with no work',
    ],
    answers: [0],
    why: 'Cloud is pay as you go: OpEx rather than CapEx. It gives flexibility but needs FinOps practices to control.',
  },
  {
    station: 'business-processes',
    prompt:
      'Before a company-wide rollout, the CTO wants to prove a new data platform on one business unit. What must be agreed before the proof of concept starts?',
    options: [
      'Measurable success criteria and who will decide on the result',
      'The final contract price',
      'The names of all users',
      'Nothing; the team will judge the results afterwards',
    ],
    answers: [0],
    why: 'Agreed criteria and a decision owner turn a proof of concept into a clear decision.',
  },
  {
    station: 'business-processes',
    prompt:
      'Steady workloads have run for a year at predictable sizes, and recommenders show many oversized VMs. What should you do? Choose two.',
    options: [
      'Apply the rightsizing recommendations',
      'Buy committed use discounts for the steady, right-sized usage',
      'Move all workloads to Spot VMs',
      'Turn off monitoring to save cost',
    ],
    answers: [0, 1],
    why: 'Rightsize first, then commit to the smaller steady baseline. Spot does not suit steady production, and monitoring is needed.',
  },
  {
    station: 'business-processes',
    prompt:
      'A business continuity plan covers server recovery but not who talks to customers, how staff work if the office closes, or which supplier is critical. What is the problem?',
    options: [
      'Business continuity is wider than IT recovery: it covers people, communication and suppliers too',
      'Nothing: continuity only means IT recovery',
      'The plan has too many people in it',
      'Suppliers are always responsible for themselves',
    ],
    answers: [0],
    why: 'Continuity keeps the business running. IT disaster recovery is one part of it.',
  },
  // Deeper scenario questions, added after the 100-question review
  {
    station: 'technical-processes',
    prompt:
      'A team manages 30 projects with Terraform. One change blocked health checks with a firewall rule; another exhausted a quota in a shared project. Leadership wants these caught before production without a permanent copy of production. What should the pipeline add? Choose three.',
    options: [
      'A short-lived project per pull request, built from the same modules, with integration and load tests, then destroyed',
      'Policy Simulator and organisation policy dry-run checks before apply',
      'Regular fault-injection and load tests of critical journeys in a staging environment sized like production',
      'A permanent, always-synchronised copy of the production landing zone',
      'Two more reviewers on every diff, with no automated checks',
    ],
    answers: [0, 1, 2],
    why: 'Ephemeral environments test the real change, policy checks catch permission and guardrail problems before apply, and staging tests catch runtime regressions. A permanent copy drifts and costs, and reviewers alone miss quota and runtime problems.',
  },
  {
    station: 'technical-processes',
    prompt:
      'A firm’s DR plan has never been run. Auditors want evidence that the RTO and RPO are achievable and that teams can run the service from the recovery region, without disrupting production. Which practices give that evidence? Choose three.',
    options: [
      'Restore databases and file stores into an isolated project and check data integrity at the application level',
      'Track replication lag and backup age as SLIs with alerts',
      'Run scheduled failovers to the recovery region with synthetic traffic, and record measured recovery time and data loss',
      'Quote the provider’s regional SLA',
      'Hold a yearly tabletop walk-through with no systems touched',
    ],
    answers: [0, 1, 2],
    why: 'Measured restores and failovers show the real RTO and RPO, and lag and freshness SLIs catch drift before a real event. An SLA and a tabletop exercise prove nothing about your own recovery.',
  },
  {
    station: 'technical-processes',
    prompt:
      'A dealer-facing order system is unreliable and must be modernised step by step. Dealers reach it only through their browsers, and they want to see order status. Which plan fits?',
    options: [
      'Put ordering behind an API layer, move capabilities to new services with the strangler pattern, release each through Cloud Deploy canaries gated on contract tests and synthetic dealer journeys, and publish status against SLOs',
      'Rehost the system on GKE and buy a three-year commitment',
      'Rewrite it as one new service and switch over in one release',
      'Keep it and fix errors by hand each night',
    ],
    answers: [0],
    why: 'Incremental strangling with safe releases improves reliability without a risky cut-over, and SLO-based status gives dealers transparency. A rehost keeps the same faults.',
  },
  {
    station: 'technical-processes',
    prompt:
      'Production outages keep coming from images that were rebuilt for production after testing. What should the team change?',
    options: [
      'Build the image once in CI, store it in Artifact Registry, and promote the same digest through each environment',
      'Rebuild in each environment with the same Dockerfile',
      'Test only in production',
      'Add a manual check of the Dockerfile before each build',
    ],
    answers: [0],
    why: 'A rebuild can pull different dependencies, so what runs is not what was tested. Promoting one digest makes the tested artifact the deployed one.',
  },
  {
    station: 'technical-processes',
    prompt:
      'During a checkout outage, the on-call engineer starts a deep root-cause analysis while customers still see errors. What should the incident process say to do first?',
    options: [
      'Mitigate first: roll back the recent release or fail over, then investigate',
      'Find the root cause before any change',
      'Wait for the next business day',
      'Restart every service at once',
    ],
    answers: [0],
    why: 'Users come first. A rollback or failover restores service, and the evidence stays in logs and traces for the root-cause analysis afterwards.',
  },
  {
    station: 'technical-processes',
    prompt:
      'After an outage, a manager wants to name the engineer who ran the bad command. What should the postmortem do instead? Choose two.',
    options: [
      'Describe the timeline, impact and contributing causes without blame',
      'Track each action item with an owner and a due date until done',
      'Add a rule that the engineer must not deploy again',
      'Keep the report secret from other teams',
      'Close the incident once service is back',
    ],
    answers: [0, 1],
    why: 'Blameless postmortems make people report problems early, and tracked action items fix the process gap. Blame hides problems, and an untracked report changes nothing.',
  },
  {
    station: 'technical-processes',
    prompt:
      'App teams create projects by hand in many different ways, and security baselines are often missed. What should the platform team offer?',
    options: [
      'A catalogue of approved Terraform modules (a project factory with network, logging and IAM) run by a pipeline or Infrastructure Manager',
      'A wiki page with the recommended settings',
      'A rule that only the platform team may create projects, by hand',
      'A quarterly review of all projects',
    ],
    answers: [0],
    why: 'Ready-made, reviewed modules make the secure setup the easy one, so teams move fast and meet the baseline. Manual gatekeeping slows everyone and still drifts.',
  },
  {
    station: 'technical-processes',
    prompt:
      'An app has an RTO of 24 hours and an RPO of 12 hours, and the budget is tight. Which DR pattern fits?',
    options: [
      'Backup and restore: regular backups to another region, and the app defined in code to rebuild there',
      'Active-active in two regions',
      'Warm standby at half capacity',
      'Synchronous replication to a second region',
    ],
    answers: [0],
    why: 'Generous RTO and RPO targets allow the cheapest pattern. Running a second copy all the time would cost far more than the business needs.',
  },
  {
    station: 'technical-processes',
    prompt:
      'A pipeline must catch infrastructure mistakes before they reach production. Which checks belong in the merge request stage? Choose two.',
    options: [
      'terraform validate and a reviewed terraform plan',
      'Policy validation of the plan against organisation rules',
      'A manual console change to test the idea first',
      'Deleting the Terraform state to start clean',
      'Skipping checks on small changes',
    ],
    answers: [0, 1],
    why: 'Validation and plan review catch errors early, and policy validation catches rule breaks before apply. Console changes and deleted state create drift.',
  },
  {
    station: 'business-processes',
    prompt:
      'An operations team resists a new GKE platform and fears it will be paged for things it does not understand. Which steps help adoption? Choose three.',
    options: [
      'Invite the operations team to co-design the platform and its runbooks',
      'Pair them with experienced engineers and let them shadow on-call before taking pages alone',
      'Start with one willing team as a pilot and share its results',
      'Announce the platform by email and switch everyone the next week',
      'Keep the old platform running forever as a fallback',
    ],
    answers: [0, 1, 2],
    why: 'Co-design gives ownership, pairing and shadowing build skills safely, and a pilot shows real results. A sudden switch causes resistance, and a permanent fallback doubles the work.',
  },
  {
    station: 'business-processes',
    prompt:
      'A company wants teams to own their cloud costs. Costs are not labelled today. What is the right order of work?',
    options: [
      'Enforce labels, export detailed billing to BigQuery, show each team its costs (showback), then charge them (chargeback)',
      'Start chargeback at once using a split by headcount',
      'Cut every budget by 20%',
      'Buy committed use discounts first',
    ],
    answers: [0],
    why: 'Teams trust and act on numbers they can see and check. Charging before costs are labelled and shown causes disputes instead of savings.',
  },
  {
    station: 'business-processes',
    prompt:
      'A team runs steady Compute Engine load that will move to a different machine family next year, and a nightly batch that can be interrupted. Which discounts fit? Choose two.',
    options: [
      'A flexible (spend-based) committed use discount for the steady load',
      'Spot VMs for the nightly batch',
      'A three-year resource-based CUD tied to today’s machine family',
      'Sole-tenant nodes for the batch',
      'Paying on-demand for everything to stay flexible',
    ],
    answers: [0, 1],
    why: 'A flexible CUD keeps its discount when the family or region changes, and Spot suits interruptible batch. A resource CUD locks in today’s family, and on-demand forgoes savings on steady use.',
  },
  {
    station: 'business-processes',
    prompt:
      'A data team runs heavy BigQuery queries all day, and on-demand bills are rising. What should the architect recommend? Choose two.',
    options: [
      'BigQuery editions with slot autoscaling and a baseline commitment',
      'Partition tables by date and cluster them on common filters',
      'Export the data to CSV and query it on VMs',
      'Raise the on-demand quota',
      'Duplicate every table into a new dataset',
    ],
    answers: [0, 1],
    why: 'Editions price steady heavy use per slot, and partitioning and clustering cut the bytes each query reads. Exporting to VMs adds work and loses BigQuery’s strengths.',
  },
  {
    station: 'business-processes',
    prompt:
      'Several teams across a large company adopt Google Cloud in different ways, with repeated mistakes. Leadership wants shared standards and coaching without slowing teams down. What should it create?',
    options: [
      'A cloud centre of excellence that builds the landing zone and templates and coaches teams',
      'A central board that must approve every deployment',
      'A rule that each team picks its own standards',
      'An outsourced help desk only',
    ],
    answers: [0],
    why: 'A CCoE sets standards and makes them easy to use, so teams move fast and safely. An approval board for every change becomes a bottleneck.',
  },
  {
    station: 'business-processes',
    prompt:
      'Before a company-wide rollout of a new data platform, the CTO wants proof that it works. What should the proof of concept include?',
    options: [
      'Success criteria agreed with the business before it starts, and a real workload to test against them',
      'A demo with sample data and no agreed goals',
      'As many features as possible in two weeks',
      'Only the vendor’s benchmark results',
    ],
    answers: [0],
    why: 'Agreed criteria make the result a clear yes or no. Without them, a proof of concept can neither pass nor fail.',
  },
  {
    station: 'business-processes',
    prompt: 'A business continuity plan lists only IT systems. What should the architect add?',
    options: [
      'The critical business processes, their owners, the people and suppliers they depend on, and how to communicate in a crisis',
      'More backups of the same systems',
      'A second data centre for every system',
      'Nothing, because the IT plan covers continuity',
    ],
    answers: [0],
    why: 'Continuity is about keeping the business running: processes, people, suppliers and communication. The IT DR plan follows from which processes matter most.',
  },
];
