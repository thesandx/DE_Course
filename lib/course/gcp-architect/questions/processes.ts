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
];
