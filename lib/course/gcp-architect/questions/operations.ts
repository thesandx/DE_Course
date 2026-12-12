/**
 * Bank questions for line 6: Ensuring solution and operations excellence.
 * Original questions, written for this course in the style of the exam. The
 * right option is listed first; every screen shuffles them.
 */

import type { BankQuestion } from '@/types/gcp';

export const QUESTIONS: readonly BankQuestion[] = [
  // 6.1 Operational excellence
  {
    station: 'operational-excellence',
    prompt:
      'Product and operations teams argue about whether to ship features or fix stability. What gives them a shared, objective rule?',
    options: [
      'An SLO with an error budget and an agreed error budget policy',
      'A weekly vote',
      'The CEO decides each release',
      'Freeze all changes until stability is perfect',
    ],
    answers: [0],
    why: 'The error budget turns reliability into a number: while budget remains, ship; when it is spent, reliability work comes first.',
  },
  {
    station: 'operational-excellence',
    prompt: 'Which SLI best reflects what users of a web checkout experience?',
    options: [
      'The share of checkout requests that succeed in under 500 ms',
      'The average CPU of the web servers',
      'The number of VMs running',
      'The size of the database',
    ],
    answers: [0],
    why: 'An SLI measures the user’s experience directly: success and speed of their requests. CPU and VM counts are causes, not experience.',
  },
  {
    station: 'operational-excellence',
    prompt:
      'Engineers spend half of each week restarting stuck jobs and resizing disks by hand. What does the operational excellence pillar recommend?',
    options: [
      'Treat it as toil: measure it and automate it, or fix the root cause',
      'Hire more engineers to share the work',
      'Ignore it because the jobs eventually finish',
      'Move the work to the night shift',
    ],
    answers: [0],
    why: 'Toil grows with the service and adds no lasting value. Automating it frees time for improvements.',
  },
  {
    station: 'operational-excellence',
    prompt:
      'A new service will launch next month. Which item belongs in a production readiness review?',
    options: [
      'SLOs, alerts with runbooks, a tested rollback, a load test and a restored backup',
      'The colour scheme of the dashboards',
      'The number of commits last month',
      'The office seating plan',
    ],
    answers: [0],
    why: 'Readiness means the team can see, operate and recover the service before users depend on it.',
  },
  {
    station: 'operational-excellence',
    prompt: 'Why should an SLO be set below 100%?',
    options: [
      'Nothing is perfectly reliable, and a 100% target leaves no room for any change or failure',
      'Google does not allow 100% in Cloud Monitoring',
      'Lower SLOs always save money',
      'Users never notice outages',
    ],
    answers: [0],
    why: 'A realistic target leaves an error budget for releases and the failures that will happen anyway.',
  },

  // 6.2 Observability
  {
    station: 'observability',
    prompt:
      'You need memory use and application logs from Compute Engine VMs in Cloud Monitoring and Cloud Logging. What should you do?',
    options: [
      'Install the Ops Agent on the VMs',
      'Turn on VPC Flow Logs',
      'Use the default metrics only',
      'Create a log-based metric for memory',
    ],
    answers: [0],
    why: 'Memory and in-guest logs come from inside the VM, so the Ops Agent must collect them.',
  },
  {
    station: 'observability',
    prompt:
      'A security team’s SIEM must receive the logs of every project in the organisation in near real time. What should you set up?',
    options: [
      'An aggregated sink at the organisation that routes logs to a Pub/Sub topic the SIEM reads',
      'A sink to Cloud Storage in each project',
      'A daily export to BigQuery',
      'Email alerts for every log line',
    ],
    answers: [0],
    why: 'Pub/Sub delivers logs as they arrive, and an organisation sink covers new projects too.',
  },
  {
    station: 'observability',
    prompt:
      'A request passes through six microservices and is slow. Which tool shows how long each service takes for that request?',
    options: ['Cloud Trace', 'Cloud Profiler', 'Error Reporting', 'Cloud Asset Inventory'],
    answers: [0],
    why: 'Cloud Trace records spans for each step of a request across services.',
  },
  {
    station: 'observability',
    prompt:
      'After a release, CPU cost doubled in production. Which tool finds the functions that use the most CPU, with low overhead?',
    options: ['Cloud Profiler', 'Cloud Trace', 'Uptime checks', 'Billing reports'],
    answers: [0],
    why: 'Cloud Profiler samples CPU and memory use continuously in production and shows the hot functions.',
  },
  {
    station: 'observability',
    prompt:
      'On-call engineers get dozens of CPU and disk alerts every night that need no action, and they have started to ignore pages. What should you change?',
    options: [
      'Page only on SLO-based symptoms, such as error-budget burn rate, and move cause metrics to dashboards and tickets',
      'Lower every alert threshold',
      'Add a second on-call engineer',
      'Turn off alerts outside working hours',
    ],
    answers: [0],
    why: 'Symptom-based alerts page only when users are affected, which ends alert fatigue without hiding real problems.',
  },
  {
    station: 'observability',
    prompt:
      'A nightly batch job sometimes stops without an error and nobody notices. Which alert would catch it?',
    options: [
      'A metric-absence condition on the job’s success metric',
      'A CPU threshold alert',
      'An uptime check on the website',
      'A budget alert',
    ],
    answers: [0],
    why: 'A metric-absence condition fires when data stops arriving, which is how a silent failure shows.',
  },

  // 6.3 Release management
  {
    station: 'release-management',
    prompt:
      'A team wants each release promoted from dev to staging to production, with a manager’s approval before production and one-click rollback. What should they use?',
    options: [
      'Cloud Deploy with a delivery pipeline, targets and an approval on the production target',
      'Cloud Scheduler',
      'A shell script run by hand',
      'Cloud Build triggers only',
    ],
    answers: [0],
    why: 'Cloud Deploy manages promotion between targets, approvals, canary steps and rollback.',
  },
  {
    station: 'release-management',
    prompt:
      'Marketing wants a new feature live at a launch event, and engineering wants to turn it off within seconds if it fails, with no deploy. What should you use?',
    options: [
      'A feature flag, with the code deployed turned off beforehand',
      'A deploy at the start of the event',
      'A change freeze',
      'A new GKE cluster',
    ],
    answers: [0],
    why: 'Feature flags separate deploy from release: the code is already tested in production, and the flag is the switch.',
  },
  {
    station: 'release-management',
    prompt:
      'A release renames a database column, and the rollback fails because the old code expects the old name. How should schema changes be released?',
    options: [
      'In backwards-compatible steps: add the new column, deploy code that uses both, migrate data, then remove the old column later',
      'Rename the column and deploy the code at the same moment',
      'Never change the schema',
      'Restore the database from backup on every rollback',
    ],
    answers: [0],
    why: 'Expand, migrate, then contract keeps old and new code working during the rollout, so rollback stays safe.',
  },
  {
    station: 'release-management',
    prompt: 'Which set of measures shows whether a team’s software delivery is improving?',
    options: [
      'Deployment frequency, lead time for changes, change failure rate and time to restore service',
      'Lines of code, number of meetings and team size',
      'Number of servers and the cloud bill',
      'Number of tickets opened',
    ],
    answers: [0],
    why: 'These are the DORA metrics: two for speed and two for stability.',
  },
  {
    station: 'release-management',
    prompt:
      'Large quarterly releases often fail and take days to debug. What is the best change to the release process?',
    options: [
      'Release smaller changes more often, each tested and easy to roll back',
      'Release once a year with more testing at the end',
      'Add a second approval board',
      'Skip testing to release faster',
    ],
    answers: [0],
    why: 'Small, frequent releases reduce the blast radius and make the cause of a failure easy to find.',
  },

  // 6.4 Supporting solutions
  {
    station: 'supporting-solutions',
    prompt:
      'A business-critical production system needs a 15-minute first response from Google for its most urgent cases, and a named technical contact. Which plan fits?',
    options: ['Premium Support', 'Enhanced Support', 'Standard Support', 'Basic Support'],
    answers: [0],
    why: 'Premium answers P1 cases in 15 minutes and includes a Technical Account Manager.',
  },
  {
    station: 'supporting-solutions',
    prompt:
      'Errors start from a managed database in one region, and nothing changed in your project. What should you check first?',
    options: [
      'Personalized Service Health for a Google incident in that region',
      'Rebuild the database',
      'Raise the instance size',
      'Open a case with no details',
    ],
    answers: [0],
    why: 'Personalized Service Health shows Google incidents that affect your resources, which may explain the errors at once.',
  },
  {
    station: 'supporting-solutions',
    prompt: 'What makes a support case with Google get solved fastest?',
    options: [
      'A correct priority, the business impact, the project and resource IDs, the start time, error messages and what you tried',
      'The highest priority for every case',
      'A short case with no details, to save time',
      'Many separate cases for the same problem',
    ],
    answers: [0],
    why: 'Complete, accurate details let the support engineer start at once instead of asking questions.',
  },
  {
    station: 'supporting-solutions',
    prompt:
      'The help desk gets the same password-reset ticket hundreds of times a month. What should the team do?',
    options: [
      'Fix the cause or add self-service, and turn the steps into a runbook',
      'Hire more help desk staff',
      'Close the tickets without action',
      'Escalate each ticket to Google',
    ],
    answers: [0],
    why: 'Repeat tickets are a signal: remove the cause or automate the answer.',
  },
  {
    station: 'supporting-solutions',
    prompt: 'Users reported an outage an hour before any alert fired. What should the team change?',
    options: [
      'Add the missing SLI or an uptime check that measures what users saw, with an alert',
      'Tell users to report problems more slowly',
      'Remove all alerts',
      'Buy a bigger support plan',
    ],
    answers: [0],
    why: 'When users find a problem first, the monitoring is missing a user-facing signal.',
  },

  // 6.5 Quality control
  {
    station: 'quality-control',
    prompt:
      'A team wants to stop container images with critical vulnerabilities from reaching production. What should the pipeline include?',
    options: [
      'Vulnerability scanning in Artifact Registry and a Binary Authorization policy that requires a passing attestation',
      'A manual review once a quarter',
      'A larger GKE cluster',
      'Budget alerts',
    ],
    answers: [0],
    why: 'Scanning finds the problems, and Binary Authorization blocks any image without the attestation.',
  },
  {
    station: 'quality-control',
    prompt: 'A test fails the night before a release deadline. What is the right action?',
    options: [
      'Stop the release and fix the code or the test; do not skip the gate',
      'Disable the test and release',
      'Release and fix it next week',
      'Delete the test file',
    ],
    answers: [0],
    why: 'A skipped gate hides the risk it was built to catch.',
  },
  {
    station: 'quality-control',
    prompt: 'Which single number best shows whether releases are getting safer over time?',
    options: [
      'Change failure rate',
      'Number of commits',
      'Lines of code changed',
      'Number of tests written',
    ],
    answers: [0],
    why: 'Change failure rate is the share of releases that cause a failure in production.',
  },
  {
    station: 'quality-control',
    prompt:
      'Bad data from a source system keeps breaking a revenue dashboard. Where should quality checks go?',
    options: [
      'In the data pipeline, checking schema, ranges, nulls and freshness before data reaches the dashboard',
      'In the dashboard’s colour settings',
      'Only in a monthly audit',
      'Nowhere: the source owner is responsible',
    ],
    answers: [0],
    why: 'Checks inside the pipeline stop bad data early, with alerts to the owners.',
  },
  {
    station: 'quality-control',
    prompt: 'In what order should a pipeline run its quality gates, from first to last?',
    options: [
      'Code review and static checks, then tests, then image scans and attestation, then a canary',
      'Canary first, then code review',
      'Image scans first, then code review, then unit tests',
      'All gates at once after production deploy',
    ],
    answers: [0],
    why: 'Fast, cheap checks run first; the canary, with real users, runs last.',
  },

  // 6.6 Production reliability
  {
    station: 'production-reliability',
    prompt:
      'The team claims a regional design survives a zone failure, but has never tested it. What should you do before peak season?',
    options: [
      'Run a controlled chaos test that stops one zone’s instances, watch the SLIs, and keep an abort plan',
      'Trust the design document',
      'Add more zones without testing',
      'Turn off health checks during the season',
    ],
    answers: [0],
    why: 'A chaos test turns the claim into evidence, with a small blast radius and a way to stop.',
  },
  {
    station: 'production-reliability',
    prompt:
      'The security team plans a penetration test of the company’s own Compute Engine web app. What must they do about Google?',
    options: [
      'Nothing extra: follow the Acceptable Use Policy and Terms of Service and test only your own resources',
      'Get written approval from Google two weeks ahead',
      'Open a P1 support case during the test',
      'Move the app to another cloud first',
    ],
    answers: [0],
    why: 'Google does not need to be told about pen tests of your own projects, as long as they follow its policies.',
  },
  {
    station: 'production-reliability',
    prompt:
      'During a load test, the app stops scaling at 300 VMs although the autoscaler maximum is 1,000 and CPU is high. What is the most likely cause?',
    options: [
      'A regional CPU or instance quota',
      'The load balancer’s backend limit',
      'The autoscaler only works by day',
      'The test tool is too fast',
    ],
    answers: [0],
    why: 'Quotas cap resources per project and region. Check and raise them before the real peak.',
  },
  {
    station: 'production-reliability',
    prompt:
      'You want to see how checkout behaves when the payment service adds two seconds of delay, without changing its code. What can you use?',
    options: [
      'Fault injection in Cloud Service Mesh (delay rules on the payment route)',
      'A bigger payment VM',
      'Cloud CDN',
      'A budget alert',
    ],
    answers: [0],
    why: 'Service mesh fault injection adds delays or errors to chosen routes, which is a controlled way to test resilience.',
  },
  {
    station: 'production-reliability',
    prompt:
      'Which tool finds common web flaws such as cross-site scripting and outdated libraries in an app on App Engine, Compute Engine or GKE?',
    options: [
      'Web Security Scanner in Security Command Center',
      'Cloud Profiler',
      'Cloud Trace',
      'Billing export',
    ],
    answers: [0],
    why: 'Web Security Scanner crawls the app and reports common vulnerabilities.',
  },
  // Deeper scenario questions, added after the 100-question review
  {
    station: 'observability',
    prompt:
      'Checkout on GKE has eight services. p99 latency doubled last week, but no service shows more errors and each median looks normal. The team must see where time goes inside one request and which code is hot, without replaying traffic. What should it use? Choose two.',
    options: [
      'Cloud Trace with OpenTelemetry in every service, comparing slow traces with normal ones',
      'Cloud Profiler on the service with the slow spans',
      'Uptime checks every minute from several regions',
      'Log-based metrics on request duration only',
      'Network Intelligence Center dashboards only',
    ],
    answers: [0, 1],
    why: 'Trace shows the slow span across service boundaries, and Profiler shows the hot function in production. Uptime checks and averages cannot point at the code.',
  },
  {
    station: 'observability',
    prompt:
      'A financial group has 40 workload projects under one folder. Regulators require seven years of audit logs, security needs one place to search all projects, and each team must be paged only for its own services. What should you design? Choose three.',
    options: [
      'A central log bucket in an observability project, fed by aggregated sinks, with the required retention',
      'A metrics scope in the observability project that includes all 40 projects',
      'Alerting policies and channels defined as code and routed to each team’s on-call',
      'Project Editor on the observability project for every engineer',
      'Logs kept only in each project’s own bucket',
    ],
    answers: [0, 1, 2],
    why: 'Aggregated sinks give one retained store, the metrics scope gives one view, and routed alert policies page only the owning team. Editor for all breaks least privilege, and per-project logs defeat central search.',
  },
  {
    station: 'observability',
    prompt:
      'A retailer monitors with Grafana, Nagios and Elastic across on-premises and cloud systems, and is moving to GKE and managed databases. It wants to standardise without losing its dashboards during the move. What should it adopt?',
    options: [
      'Cloud Monitoring and Logging with the Ops Agent on VMs, Managed Service for Prometheus so Grafana dashboards and alert rules keep working, and SLOs for key journeys',
      'A second Nagios server for the cloud',
      'Cloud Audit Logs as the only monitoring source',
      'Trace on one new service only',
    ],
    answers: [0],
    why: 'Managed Prometheus accepts the existing queries and dashboards, the Ops Agent covers VMs, and SLOs focus alerts on what customers feel. Audit logs record API calls, not service health.',
  },
  {
    station: 'observability',
    prompt:
      'A nightly import job sometimes stops without any error, and nobody notices for days. Which alert catches it?',
    options: [
      'A metric-absence condition on the job’s success metric',
      'A CPU threshold alert on the VM',
      'An uptime check on the home page',
      'A log-based metric for error lines only',
    ],
    answers: [0],
    why: 'When the job stops, it stops sending data, so an absence condition fires. Error-based alerts stay silent when nothing runs.',
  },
  {
    station: 'observability',
    prompt:
      'On-call engineers ignore pages because most are about CPU and disk and need no action. What should the team change? Choose two.',
    options: [
      'Page on SLO burn rate for user-facing symptoms such as errors and latency',
      'Move cause metrics like CPU to dashboards, and delete alerts nobody acts on',
      'Page on every metric above 80%',
      'Send all alerts to a shared email inbox',
      'Add more people to the rotation',
    ],
    answers: [0, 1],
    why: 'Burn-rate alerts page only when users are hurt and the error budget is at risk, and removing noisy alerts restores trust in the pager. More alerts or more people do not fix alert fatigue.',
  },
  {
    station: 'release-management',
    prompt:
      'A health insurer had incidents from a console edit during an outage and an unreviewed Terraform apply from a laptop. The CTO wants the safe path to be the only path, with emergency fixes still possible. What should change? Choose three.',
    options: [
      'Only a pipeline service account may write to production; people get reviewed, time-bound break-glass roles',
      'Each production promotion records an independent approver, the artifact digest and the change ticket',
      'A blocking pipeline stage runs terraform plan with policy validation before any apply',
      'Engineers keep local state to apply when the pipeline is down',
      'Staging is removed so changes reach production faster',
    ],
    answers: [0, 1, 2],
    why: 'Pipeline-only writes close the side doors, recorded approvals give traceability, and blocking policy checks stop bad plans. Local state and fewer stages bring back the risks.',
  },
  {
    station: 'release-management',
    prompt:
      'A team must release a schema change that renames a column, while old and new versions of the app run together during a canary. How should it roll out the database change?',
    options: [
      'Expand: add the new column, write to both, migrate the data, switch reads, and remove the old column in a later release',
      'Rename the column in the same release as the code',
      'Stop all traffic, rename, then deploy',
      'Keep both versions of the database forever',
    ],
    answers: [0],
    why: 'Expand and contract keeps the schema compatible with both versions, so the canary and a rollback both work. Renaming in one step breaks the version still running.',
  },
  {
    station: 'release-management',
    prompt:
      'Marketing wants a feature live at 09:00 on launch day, but the code was deployed a week earlier. What should the team use?',
    options: [
      'A feature flag, turned on for staff first, then for all users at 09:00',
      'A new deployment at 09:00',
      'A DNS change at 09:00',
      'A blue-green switch of the whole app at 09:00',
    ],
    answers: [0],
    why: 'A flag separates release from deploy, so the launch is a switch with no new code, and it can be turned off at once if something is wrong.',
  },
  {
    station: 'release-management',
    prompt:
      'A team uses Cloud Deploy to release to GKE and wants each canary phase checked by automated tests, with an automatic rollback when they fail, and no releases during the holiday freeze. What should it configure? Choose two.',
    options: [
      'A canary strategy with a verification step after each phase',
      'A deploy policy that blocks rollouts during the freeze window',
      'Manual kubectl applies for each phase',
      'A rolling update with no checks',
      'Releases only on Fridays',
    ],
    answers: [0, 1],
    why: 'Verification runs tests after each phase and stops a bad rollout, and deploy policies block rollouts in a freeze. Manual applies skip the pipeline’s records.',
  },
  {
    station: 'supporting-solutions',
    prompt:
      'A bank’s trading platform needs a 15-minute response for critical cases and a named Google contact who knows its architecture. Which support plan fits?',
    options: [
      'Premium Support, with a Technical Account Manager',
      'Enhanced Support',
      'Standard Support',
      'Basic Support',
    ],
    answers: [0],
    why: 'Only Premium answers P1 cases in 15 minutes and includes a Technical Account Manager. Enhanced answers P1 in one hour.',
  },
  {
    station: 'supporting-solutions',
    prompt:
      'Users report errors in one region, and the team suspects a Google incident. What should it check first?',
    options: [
      'Personalized Service Health for incidents that affect its projects',
      'Restart every service in the region',
      'Open a P1 case with no details',
      'Wait for the next status email',
    ],
    answers: [0],
    why: 'Personalized Service Health shows Google incidents that touch your resources. If there is none, the cause is probably your own change or configuration.',
  },
  {
    station: 'quality-control',
    prompt:
      'An AI pipeline generates product attributes and images at scale. People cannot review everything, but unreviewed content must not reach the sales channels. Which design fits?',
    options: [
      'A staging layer, automated checks on schema, plausibility and policy, and human review of the flagged items plus a random sample before publishing',
      'Publish at once and fix what customers report',
      'Review one percent each month in a report',
      'Review every item by hand before publishing',
    ],
    answers: [0],
    why: 'Automated checks handle volume, people review the risky items, and a sample measures quality, so humans are not the bottleneck and nothing unchecked goes live.',
  },
  {
    station: 'quality-control',
    prompt:
      'Leaders want to know if software delivery is improving. Which measures should the team report? Choose two.',
    options: [
      'Deployment frequency and lead time for changes',
      'Change failure rate and time to restore service',
      'Lines of code written each week',
      'Number of tests in the repository',
      'Hours worked by each engineer',
    ],
    answers: [0, 1],
    why: 'The four DORA measures cover speed and stability. Lines, test counts and hours measure activity, not outcomes.',
  },
  {
    station: 'quality-control',
    prompt:
      'A security rule says every GKE cluster must have Binary Authorization turned on, and no built-in organisation policy covers it. How should the platform team enforce it?',
    options: [
      'Write a custom organisation policy constraint on the cluster resource, test it in dry-run, then enforce it on the folders',
      'Check clusters by hand each quarter',
      'Add a line to the onboarding guide',
      'Ask teams to enable it when they remember',
    ],
    answers: [0],
    why: 'Custom constraints enforce rules on resource fields at the API, for every project in the folder. Dry-run shows what would break before you enforce.',
  },
  {
    station: 'production-reliability',
    prompt:
      'Before a peak season, a company wants evidence that its platform will hold. Which tests should it run? Choose three.',
    options: [
      'A load test above the expected peak in a production-like environment',
      'A restore test of the main databases, checked at the application level',
      'A chaos test that removes a zone and slows a dependency while watching SLOs',
      'A survey asking engineers if they feel ready',
      'Turning off monitoring to reduce noise during the test',
    ],
    answers: [0, 1, 2],
    why: 'Load, restore and chaos tests each prove a different part of readiness against the SLOs. A survey proves nothing, and the tests need monitoring to be useful.',
  },
  {
    station: 'production-reliability',
    prompt:
      'A team wants to know whether checkout stays within its SLO if the payment API becomes slow. What should it do?',
    options: [
      'Inject latency on calls to the payment API in a controlled test with a small blast radius, and watch the checkout SLIs',
      'Wait for the payment API to fail in production',
      'Add more checkout instances',
      'Remove timeouts from the payment client',
    ],
    answers: [0],
    why: 'Fault injection shows how the system behaves under that failure before it happens for real. Removing timeouts makes a slow dependency far worse.',
  },
  {
    station: 'production-reliability',
    prompt:
      'A team wants to run a penetration test against its own Google Cloud projects. What must it do?',
    options: [
      'Follow the Acceptable Use Policy and Terms of Service and test only its own resources; no request to Google is needed',
      'Get written approval from Google first',
      'Test other customers’ projects for comparison',
      'Turn off Cloud Armor permanently',
    ],
    answers: [0],
    why: 'Google does not require notice for tests of your own projects, as long as you follow its policies and stay within your own resources.',
  },
];
