/**
 * Cloud Architect course, line 6: Ensuring solution and operations excellence.
 * Section 6 of the exam guide, about 12.5% of the exam.
 *
 * Original text, written for this course. Edit it here; the rules are in
 * lib/course/gcp-architect/README.md.
 */

import type { GcpLine } from '@/types/gcp';

export const line: GcpLine = {
  slug: 'operations',
  number: 6,
  title: 'Ensuring solution and operations excellence',
  short: 'Operations',
  weight: 12.5,
  hue: 6,
  intro:
    'Keeping the system healthy after launch: the operational excellence pillar, monitoring, logging, profiling and alerts, safe releases, support, quality measures, and the chaos, penetration and load tests that prove reliability.',
  boss: {
    title: 'The SRE On-Call',
    story:
      'Your pager goes off at 03:00. Latency climbs, a release is half rolled out, and support asks what to tell the customers. Run the night well.',
  },
  stations: [
    {
      slug: 'operational-excellence',
      code: '6.1',
      title: 'The operational excellence pillar',
      mission:
        'Altostrat Media’s platform works, but every release is a late-night event and nobody knows if the service is healthy. Apply the operational excellence pillar of the Well-Architected Framework.',
      concepts: [
        {
          title: 'The five principles',
          body: "### Operational excellence in the Well-Architected Framework\n\n1. **Ensure operational readiness and performance (CloudOps)**: define SLOs, monitor them, test performance and plan capacity before launch.\n2. **Manage incidents and problems**: observability, clear response steps and on-call, blameless reviews, and fixes that stop repeats.\n3. **Manage and optimise cloud resources**: rightsizing, autoscaling, and watching cost.\n4. **Automate and manage change**: infrastructure as code, CI/CD, and small, frequent, reversible changes.\n5. **Continuously improve and innovate**: learn from incidents and metrics, and adopt new services when they help.\n\n### SLIs, SLOs and error budgets\n\n- **SLI**: a measure of user experience, such as the share of requests served in under 300 ms.\n- **SLO**: the target for the SLI over a window, such as 99.9% over 28 days.\n- **Error budget**: what the SLO allows to fail (here 0.1%). While budget is left, ship features; when it runs out, the error budget policy puts reliability work first.\n- An **SLA** is a contract with money back; set the SLO stricter than the SLA.\n\n> [!trap] Exam traps\n> An SLO of 100%. Nothing is that reliable, and the team can then never change anything.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'how do we know if the service is good enough?' | SLIs and SLOs from the user's view |\n| 'balance new features against stability' | Error budget and its policy |",
        },
        {
          title: 'Operational readiness: runbooks, on-call and toil',
          body: "### Before launch\n\n- A **production readiness review**: SLOs set, dashboards and alerts in place, runbooks written, capacity tested, rollback tried, backups restored once.\n- **Capacity planning**: forecast the peak, load test it, and request **quota** increases in good time.\n\n### Running it\n\n- **Runbooks** (playbooks): the steps for each alert, so any on-call engineer can act at 03:00.\n- **On-call** with a fair rotation, handoffs and an escalation path.\n- **Incident roles**: an incident commander, a communications lead and the people doing the fix.\n\n### Toil\n\n- **Toil** is manual, repeated work that grows with the service and adds no lasting value.\n- Measure it, cap it (SRE practice aims to keep it under half of the time), and automate it away: scripts, autoscaling, managed services.\n\n> [!trap] Exam traps\n> Hiring more operators to keep up with manual work. Automate the toil first.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'engineers restart the same service by hand every week' | Toil: automate, or fix the cause |\n| 'new on-call staff do not know what to do for an alert' | Runbooks linked from each alert |",
        },
      ],
      keyPoints: [
        {
          point:
            'Operational excellence: readiness with SLOs, incident and problem management, resource optimisation, automated change, and continuous improvement.',
          check: {
            type: 'choice',
            prompt:
              'Which pair of practices belongs to the principle “automate and manage change”?',
            options: [
              'Infrastructure as code and CI/CD with small, reversible releases',
              'Budgets and committed use discounts',
              'Blameless postmortems and on-call rotations',
              'Load testing and capacity planning',
            ],
            answers: [0],
            why: 'Automated, reviewed and reversible change is that principle. The others belong to resource optimisation, incident management and readiness.',
          },
        },
        {
          point:
            'An SLO is a user-centred target below 100%; the error budget is what it lets fail, and its policy decides when reliability work comes first.',
          check: {
            type: 'choice',
            prompt:
              'A service has a 99.9% monthly availability SLO and has used all of its error budget by day 20. What does a typical error budget policy say?',
            options: [
              'Pause feature releases and put the team on reliability work until the budget recovers',
              'Raise the SLO to 99.99% to motivate the team',
              'Keep releasing; the budget resets next month anyway',
              'Lower the SLO so the budget is not used up',
            ],
            answers: [0],
            why: 'The budget is spent, so risky change stops and reliability work starts. Moving the target does not fix the users’ experience.',
          },
        },
      ],
    },
    {
      slug: 'observability',
      code: '6.2',
      title: 'Google Cloud Observability',
      mission:
        'EHR Healthcare’s on-call team hears about outages from doctors, not from alerts. Set up monitoring, logging, tracing, profiling and alerts that find problems first, without paging people for noise.',
      concepts: [
        {
          title: 'Monitoring and logging',
          body: "### Cloud Monitoring\n\n- **Metrics** from Google Cloud services arrive by themselves. On VMs, install the **Ops Agent** for memory, disk and app metrics and logs.\n- **Google Cloud Managed Service for Prometheus** collects Prometheus metrics from GKE and elsewhere, with no Prometheus servers to run.\n- **Dashboards**, **uptime checks** and **synthetic monitors** test the service from outside, like a user.\n- A **metrics scope** lets one project see metrics from many projects: one view for the whole platform.\n\n### Cloud Logging\n\n| Item | What to know |\n|---|---|\n| «_Required» bucket | Admin Activity and system audit logs; 400 days; cannot change; free |\n| «_Default» bucket | Most other logs; 30 days by default, you can change it |\n| **Sinks** | Route logs to Cloud Storage (cheap, long keep), BigQuery (analysis), Pub/Sub (other tools, SIEM) or another log bucket |\n| **Exclusion filters** | Drop noisy logs before you pay to store them |\n| **Log Analytics** | Query log buckets with SQL |\n| **Log-based metrics** | Count matching log lines, then chart or alert on them |\n\n- An **aggregated sink** at the organisation or folder collects logs from every project into one place.\n- **Data Access audit logs** are off by default for most services (BigQuery is on) and cost money: turn them on where a rule needs them.\n\n### One view for many projects\n\n- A **metrics scope**: one scoping project (the observability project) adds up to hundreds of workload projects. Dashboards, alerts and SLOs there see them all.\n- A **central log bucket** in the observability project, fed by **aggregated sinks** at the folder or organisation, with the retention the rules ask for (for example 7 years, or a locked bucket).\n- **Log views** grant each team read access to only its own logs in a shared bucket.\n- Define alerting policies and notification channels **as code**, and route each policy to the owning team's on-call channel.\n\n### Moving from open-source monitoring\n\n- **Managed Service for Prometheus** accepts existing Prometheus scrape configs and PromQL, so **Grafana dashboards and alert rules keep working** during the move.\n- The **Ops Agent** collects VM metrics and logs, and can scrape Prometheus endpoints.\n- **OpenTelemetry** instruments apps once; the collector sends traces, metrics and logs to Google Cloud Observability.\n\n> [!trap] Exam traps\n> Expecting memory metrics from a VM with no agent. Install the Ops Agent.\n>\n> Giving every engineer Editor on the observability project so nobody is blocked. Use log views and read roles.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'keep all audit logs for 7 years, cheaply' | Aggregated sink to a Cloud Storage bucket with a retention policy |\n| 'send every project's logs to the SIEM' | Aggregated sink to Pub/Sub |\n| 'one pane for 40 projects' | Metrics scope in an observability project |\n| 'keep the Grafana dashboards while moving' | Managed Service for Prometheus |",
        },
        {
          title: 'Tracing, profiling and benchmarking',
          body: "### Find where time and resources go\n\n| Tool | Answers |\n|---|---|\n| **Cloud Trace** | Which service in a request chain is slow? (spans from OpenTelemetry) |\n| **Cloud Profiler** | Which functions use the CPU and memory, in production, at low cost? |\n| **Error Reporting** | Which crashes and exceptions are new or growing? It groups them for you. |\n| **Cloud Logging** | What exactly happened in this request? Join logs to traces with the trace id. |\n\n### Benchmarking\n\n- Measure a **baseline** before a change: latency percentiles (p50, p95, p99), throughput, error rate, cost per request.\n- Run the same test after the change and compare. Change one thing at a time.\n- Test with real data shapes and sizes, at the target scale, in an environment like production.\n- Look at **tail latency** (p99), not only the average: users feel the slow requests.\n\n### Trace first, then profile\n\nWhen p99 latency rises but each service looks normal at the median:\n\n1. **Cloud Trace** with **OpenTelemetry** in every service shows one request across all of them. Compare slow traces with normal ones to find the slow span.\n2. **Cloud Profiler** on that service shows the hot function, from production, with no load test needed.\n3. Logs carry the trace id, so you jump from the slow span to its log lines.\n\n> [!trap] Exam traps\n> Using logs to find which function burns the CPU. That is what Cloud Profiler does, continuously and cheaply.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'a request through six microservices is slow; which one?' | Cloud Trace |\n| 'CPU cost doubled after the release; which code?' | Cloud Profiler |\n| 'p99 doubled, medians look fine, eight services' | Cloud Trace with OpenTelemetry, then Cloud Profiler |",
        },
        {
          title: 'Alerting strategies',
          body: "### Alert on what users feel\n\n- Page on **symptoms**: errors and latency against the SLO. Show causes (CPU, disk) on dashboards, not on the pager.\n- **SLO burn-rate alerts**: a fast burn (for example 2% of the monthly budget in one hour) pages at once; a slow burn opens a ticket.\n- Every page must be **urgent, real and actionable**, with a runbook link.\n\n### Set up alerts in Cloud Monitoring\n\n- An **alerting policy** has a condition (a metric threshold, a metric absence, a log match or an SLO burn rate), a duration, and **notification channels** (email, SMS, mobile app, Slack, PagerDuty, Pub/Sub, webhooks).\n- **Metric-absence** conditions catch a job that has stopped sending data.\n- Group related alerts and add **snooze** windows for planned work, so people are not flooded.\n- Review alerts often: delete the ones nobody acts on (**alert fatigue** makes people ignore the real one).\n\n> [!trap] Exam traps\n> Paging on CPU above 80%. High CPU is often fine; page on what users see.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'too many alerts, on-call ignores them' | Fewer, symptom-based, SLO burn-rate alerts |\n| 'know when the nightly job stops reporting' | A metric-absence condition |",
        },
      ],
      keyPoints: [
        {
          point:
            'Monitoring collects metrics (Ops Agent on VMs, Managed Prometheus on GKE); Logging keeps logs in buckets and routes them with sinks, aggregated at the organisation.',
          check: {
            type: 'choice',
            prompt:
              'Compliance needs every project’s audit logs kept for 6 years at the lowest cost, and new projects must be covered with no extra work. What should you set up?',
            options: [
              'An aggregated log sink at the organisation to a Cloud Storage bucket with a 6-year retention policy',
              'A sink in each project to BigQuery',
              'Raise the _Default bucket retention to 6 years in each project',
              'Export logs by hand once a month',
            ],
            answers: [0],
            why: 'An organisation sink covers every project, new ones included. Cloud Storage with a retention policy is the cheapest long keep and stops early deletion.',
          },
        },
        {
          point:
            'Trace finds the slow service, Profiler the hungry code, Error Reporting the new crashes; benchmark against a baseline and watch p99.',
          check: {
            type: 'match',
            prompt: 'Match each question to the tool.',
            pairs: [
              ['Which microservice in the chain adds the delay?', 'Cloud Trace'],
              ['Which function uses most of the CPU in production?', 'Cloud Profiler'],
              [
                'Which new exception started after the release?',
                'Error Reporting',
                'error-reporting',
              ],
              ['How many 500 errors per minute did the logs show?', 'Log-based metric', 'logging'],
            ],
            why: 'Each tool answers one kind of question. Together they take you from the symptom to the line of code.',
          },
        },
        {
          point:
            'Page on symptoms against the SLO with burn-rate alerts, use metric absence for silent jobs, and remove alerts nobody acts on.',
          check: {
            type: 'choice',
            prompt:
              'On-call gets 60 pages a night, mostly CPU and disk warnings that need no action. What is the best change?',
            options: [
              'Page only on SLO burn-rate alerts for errors and latency, and move cause metrics to dashboards and tickets',
              'Raise every CPU threshold to 99%',
              'Add a second on-call engineer',
              'Turn off all alerts at night',
            ],
            answers: [0],
            why: 'Symptom-based SLO alerts page only when users are hurt. Cause metrics still help, on a dashboard, when someone investigates.',
          },
        },
        {
          point:
            'Monitor many projects from one metrics scope, collect logs in a central bucket with aggregated sinks, and keep Grafana working with Managed Service for Prometheus.',
          check: {
            type: 'choice',
            prompt:
              'A group has 40 workload projects. Security wants one place to search all logs for 7 years, and each team must be paged only for its own services. What should you set up? Choose two.',
            options: [
              'A central log bucket in an observability project, fed by aggregated sinks, with the required retention',
              'A metrics scope in the observability project, with alert policies as code routed to each team',
              'Editor on the observability project for every engineer',
              'Logs kept only in each project’s own bucket',
            ],
            answers: [0, 1],
            why: 'Aggregated sinks and a central bucket give one searchable, retained store. A metrics scope gives one view, and alert routing pages only the owning team. Editor for all breaks least privilege.',
          },
        },
      ],
    },
    {
      slug: 'release-management',
      code: '6.3',
      title: 'Deployment and release management',
      mission:
        'Cymbal Retail ships once a quarter in a big, risky release. Move it to small, frequent, controlled releases that can be stopped and rolled back.',
      concepts: [
        {
          title: 'Release pipelines with Cloud Deploy',
          body: "### The parts\n\n- A **delivery pipeline** lists the **targets** in order (dev, staging, prod), each a GKE cluster, a Cloud Run service or another runtime.\n- A **release** is one built version (the images plus the config). A **rollout** puts a release on one target.\n- **Promote** the same release to the next target. Add **approvals** for production.\n- **Strategies**: standard, **canary** (by percent: 10%, 50%, then all) and parallel deploys to many regions.\n- **Verification** and **automation** steps can run tests after a deploy and move a canary on or stop it.\n- **Rollback** is one click to the last good release.\n\n### Release practice\n\n- **Small and frequent** beats big and rare: less to go wrong, easier to find the cause.\n- Use **semantic versioning** (major.minor.patch) and write release notes.\n- Keep the same artifact from test to production: **build once, deploy many**.\n- Plan the **database change** first: make it backwards-compatible (expand, migrate, contract) so the old and new code both work during the rollout.\n\n### Make the pipeline the only path\n\n- Only the **pipeline service account** can change production. People have read access, plus **time-bound break-glass** roles (Privileged Access Manager) that need approval and are reviewed after use.\n- Record each promotion: the **approver**, the **artifact digest** and the **change ticket**. Cloud Deploy keeps the approval in its audit log.\n- **Deploy policies** in Cloud Deploy block rollouts in freeze windows.\n- A required, blocking stage runs «terraform plan» with **policy validation** before any apply.\n\n> [!trap] Exam traps\n> A release that drops a database column the old version still reads. Roll out schema changes in compatible steps.\n>\n> Letting engineers keep local Terraform state \"in case the pipeline is down\". It invites unreviewed applies. Use break-glass roles instead.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'promote the same release through environments with a sign-off' | Cloud Deploy targets and approvals |\n| 'roll back must not need a database restore' | Backwards-compatible schema changes |\n| 'changes outside the pipeline caused incidents' | Pipeline-only production writes, break-glass for emergencies |\n| 'no deploys during the sale week' | Cloud Deploy deploy policy (freeze window) |",
        },
        {
          title: 'Separate deploy from release',
          body: "### Feature flags\n\n- **Deploy** puts new code on the servers; **release** turns the feature on for users.\n- A **feature flag** lets you deploy turned off, then turn it on for staff, then 5%, then everyone, and off again in seconds without a deploy.\n- Clean up old flags; each one is a branch in the code.\n\n### Change control without slowness\n\n- Automated checks (tests, scans, policy) replace most manual review boards.\n- **Change windows and freezes** only for the riskiest times, such as the days before Black Friday.\n- Link every change to a ticket and a commit, so an incident review can see what changed when.\n- Measure delivery with the **DORA metrics**: deployment frequency, lead time for changes, change failure rate, and time to restore service.\n\n> [!trap] Exam traps\n> Calling a weekly change board meeting the best way to reduce failed changes. Small, automated, tested changes do it better.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'launch the feature for marketing at 09:00, code is already deployed' | Feature flag |\n| 'how do we measure if delivery is getting better?' | The DORA metrics |",
        },
      ],
      keyPoints: [
        {
          point:
            'Cloud Deploy promotes one release through ordered targets with approvals, canary steps and one-click rollback.',
          check: {
            type: 'order',
            prompt: 'Put the production release in order.',
            steps: [
              'Create a release in Cloud Deploy from the tested image',
              'Roll it out to the staging target and run the checks',
              'A release manager approves promotion to production',
              'A canary sends 10% of traffic to it, then the rollout completes',
            ],
            why: 'The same release moves forward only after checks and approval, and the canary limits harm if production differs.',
          },
        },
        {
          point:
            'Feature flags separate deploy from release; DORA metrics measure delivery; schema changes must stay backwards-compatible.',
          check: {
            type: 'choice',
            prompt:
              'Product wants a new checkout to go live at a launch event, and to turn it off at once if it fails, with no deploy. What should the team use?',
            options: [
              'A feature flag around the new checkout, deployed turned off in advance',
              'A deploy at the start of the event',
              'A blue-green switch with a database restore as rollback',
              'A change freeze',
            ],
            answers: [0],
            why: 'A flag turns the feature on and off in seconds. The code is already in production and tested, so the event is a switch, not a deploy.',
          },
        },
        {
          point:
            'Make the pipeline the only way to change production: pipeline service account, time-bound break-glass for people, and a blocking policy check before apply.',
          check: {
            type: 'choice',
            prompt:
              'Two incidents came from a console edit and an unreviewed apply from a laptop. What should change?',
            options: [
              'Only the pipeline service account writes to production; people get time-bound break-glass roles with approval',
              'Engineers keep local Terraform state to apply when the pipeline is slow',
              'Remove staging so fixes reach production faster',
              'Add a weekly meeting to review manual changes',
            ],
            answers: [0],
            why: 'When only the pipeline can write, every change is reviewed, checked and logged. Break-glass covers emergencies. The other options keep the unsafe path open.',
          },
        },
      ],
    },
    {
      slug: 'supporting-solutions',
      code: '6.4',
      title: 'Assisting with the support of deployed solutions',
      mission:
        'KnightMotives’ new connected-car platform is live. Decide how problems reach the right people, when Google gets involved, and how the team learns from each ticket.',
      concepts: [
        {
          title: 'Support levels and escalation',
          body: "### Cloud Customer Care\n\n| Plan | Fastest first answer | Adds |\n|---|---|---|\n| Basic | Billing questions only | Docs, community, Service Health |\n| Standard | 4 hours (P2) | Technical cases in business hours |\n| Enhanced | 1 hour (P1) | 24/7 for urgent cases, third-party help |\n| Premium | 15 minutes (P1) | A Technical Account Manager, reviews, event support |\n\n- Choose the plan by the cost of downtime: a business-critical production system needs Enhanced or Premium.\n- Open a case with the **priority, impact, project and resource ids, the time it started and what you tried**. Good cases are solved faster.\n\n### Your own support tiers\n\n- **L1** takes the call and uses runbooks; **L2** fixes known problems; **L3** (engineering) fixes code and design.\n- Escalate to Google when evidence points to the platform: check **Personalized Service Health** first for a Google incident that touches your projects.\n\n> [!trap] Exam traps\n> Basic support for a production system with a 15-minute response need. Only Premium answers P1 in 15 minutes.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'a named Google contact who knows our architecture' | Premium support with a Technical Account Manager |\n| 'is this our bug or a Google outage?' | Personalized Service Health |",
        },
        {
          title: 'Tools that help support',
          body: "### Find and fix faster\n\n- **Gemini Cloud Assist** explains errors, answers questions about your resources and runs investigations on logs and metrics.\n- **Active Assist** recommenders: idle resources, rightsizing, IAM permissions to remove, security fixes.\n- **Error Reporting** and **Cloud Logging** link a ticket to the exact failure.\n- **Personalized Service Health** sends alerts for Google incidents that affect your resources.\n\n### Learn from support\n\n- Tag tickets by cause. The top causes each month become engineering work.\n- Turn repeat tickets into **self-service** fixes or runbook steps, and good answers into a knowledge base.\n- Feed support data into the SLOs: if users report a problem that no alert caught, add the missing signal.\n\n> [!trap] Exam traps\n> Treating support as only the help desk. The architect designs the system to be supported: logs, ids, runbooks and dashboards.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'the same ticket comes back every week' | Fix the cause or automate the fix |\n| 'users found the outage before our alerts did' | A missing SLI or uptime check |",
        },
      ],
      keyPoints: [
        {
          point:
            'Pick the Customer Care plan by the cost of downtime: Standard 4 h P2, Enhanced 1 h P1, Premium 15 min P1 with a TAM.',
          check: {
            type: 'match',
            prompt: 'Match each need to the support plan.',
            pairs: [
              ['Billing questions only', 'Basic'],
              ['Technical help in business hours, no urgent cases', 'Standard'],
              ['A 1-hour answer to urgent cases, 24/7', 'Enhanced'],
              ['A 15-minute P1 answer and a Technical Account Manager', 'Premium'],
            ],
            why: 'Each plan step adds faster answers and more help. Match it to how much an outage costs.',
          },
        },
        {
          point:
            'Check Personalized Service Health before you escalate, give Google full case details, and turn repeat tickets into fixes.',
          check: {
            type: 'choice',
            prompt:
              'Users report errors from a Cloud SQL database at 10:05. Nothing changed in your project. What should you check first?',
            options: [
              'Personalized Service Health for a Google incident on that service and region',
              'Rebuild the database from a backup',
              'Open a P1 case with no details to save time',
              'Change the database tier',
            ],
            answers: [0],
            why: 'If Google already has an incident open, you know the cause and can follow its updates. Your case then adds impact, not a new search.',
          },
        },
      ],
    },
    {
      slug: 'quality-control',
      code: '6.5',
      title: 'Evaluating quality control measures',
      mission:
        'EHR Healthcare’s auditors and doctors both ask: how do you know a release is good before patients see it? Define the quality gates and the numbers that prove quality.',
      concepts: [
        {
          title: 'Quality gates in the pipeline',
          body: "### Gates a change must pass\n\n1. **Code review** by a second person on every pull request.\n2. **Static checks**: linters, type checks, and security scanning of code and dependencies.\n3. **Tests**: unit and integration, with a coverage floor that new code must meet.\n4. **Image checks**: Artifact Analysis vulnerability scans, and Binary Authorization attestations before deploy.\n5. **Infrastructure checks**: «terraform plan» review and policy as code.\n6. **Post-deploy checks**: smoke tests and a canary judged against SLIs.\n\nA failed gate **stops** the pipeline. Nobody skips a gate to hit a date.\n\n### Quality of data and AI\n\n- Validate data at each stage: schema, ranges, nulls, freshness (for example with Dataplex data quality scans).\n- Evaluate models before release against a held-out set and agreed metrics, and watch them after release for drift.\n\n### Quality control for generated content\n\nWhen AI generates content at volume, human review of everything becomes the bottleneck, and no review is a risk. Combine:\n\n1. A **staging layer**: nothing generated goes straight to the live catalogue.\n2. **Automated checks**: schema, allowed values, plausibility, policy (Model Armor), duplicates.\n3. **Human review** for items the checks flag, plus a **random sample** of the rest, so you measure quality without reviewing all.\n4. Track the reviewers' reject rate. If it rises, tighten the checks or the prompts.\n\n> [!trap] Exam traps\n> Turning off a failing test to release on time. Fix the code or the test; a skipped gate hides the risk.\n>\n> Reviewing 100% of generated items by hand at scale, or publishing with no review. Check automatically, then review the flagged items and a sample.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'stop vulnerable images reaching production' | Artifact Analysis scan plus Binary Authorization |\n| 'make sure bad data never reaches the dashboard' | Data quality checks in the pipeline |\n| 'humans are the bottleneck, but unreviewed content is a risk' | Automated checks, then review of flagged and sampled items |",
        },
        {
          title: 'Measuring quality',
          body: "### Numbers that show quality\n\n| Measure | Tells you |\n|---|---|\n| **SLO attainment** | Do users get the service they expect? |\n| **Change failure rate** (DORA) | How often a release causes a failure |\n| **Time to restore** (DORA) | How fast you recover |\n| **Escaped defects** | Bugs users found that tests missed |\n| **Test pass rate and flaky tests** | Can you trust the pipeline? |\n| **Security findings** | Open critical issues in Security Command Center |\n\n### Use them\n\n- Show them on a shared dashboard, review them in a regular quality meeting, and set targets.\n- When a measure gets worse, find the gate that let the problem through and make it stronger.\n- Balance speed and quality: good teams are fast **and** stable, and the DORA research shows the two go together.\n\n> [!trap] Exam traps\n> Judging quality by lines of code or number of tests. Measure outcomes users feel.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'releases often break production' | Change failure rate, then stronger tests and canaries |\n| 'prove to auditors that every change was reviewed' | Required reviews plus build provenance and audit logs |",
        },
        {
          title: 'Policy as code and continuous compliance',
          body: "### Prevent, detect, correct\n\n| Layer | Tool | Example |\n|---|---|---|\n| Prevent at the API | **Organization Policy**: built-in and **custom constraints** | No external IPs; public access prevention on buckets |\n| Prevent in the pipeline | Policy validation of the Terraform plan; **Policy Controller** on GKE | Fail the build if a firewall rule opens port 22 to the internet |\n| Detect | **Security Command Center**, Cloud Asset Inventory feeds, drift checks | A rule opened by hand for debugging and never closed |\n| Correct | Automated fixes and tickets with an owner | Close the rule, tell the owner |\n\nEnforce at the API layer too. A check that lives only in the pipeline does not stop a console change.\n\n### Custom organisation policy constraints\n\n- When no built-in constraint covers a rule, write a **custom constraint**: a condition (in CEL) on a resource's fields. Example: every GKE cluster must have Binary Authorization turned on.\n- Set it on a folder, try it in **dry-run** first, then enforce.\n\n### Drift\n\n- **Drift**: the live estate no longer matches the code.\n- Find it: a scheduled «terraform plan» (or Infrastructure Manager) lists differences; Cloud Asset Inventory feeds report changes within minutes.\n- Fix it: re-apply the code, and remove the access that allowed the change by hand.\n\n### Evidence\n\nPolicy denials in the audit logs, SCC findings, pipeline logs and asset history are the audit evidence. They cover the whole estate all the time, not a sample each quarter.\n\n> [!trap] Exam traps\n> Bigger quarterly samples or signed attestations. They find problems late and miss most of them. Prevent with policy and detect continuously.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'continuous assurance, with evidence, across 300 projects' | Org policies and custom constraints, a pipeline policy gate, continuous drift detection |\n| 'a rule no built-in constraint covers' | Custom organisation policy constraint |",
        },
      ],
      keyPoints: [
        {
          point:
            'Every change passes review, static checks, tests, image scans and attestations, and a canary; a failed gate stops the release.',
          check: {
            type: 'order',
            prompt: 'Put the quality gates in pipeline order.',
            steps: [
              'A second engineer reviews the pull request',
              'Unit tests and static checks run in Cloud Build',
              'Artifact Analysis scans the image and Binary Authorization checks its attestation',
              'A canary is judged against the SLIs before full rollout',
            ],
            why: 'Cheap, fast checks run first; the canary is the last check, with real users and a small blast radius.',
          },
        },
        {
          point:
            'Measure quality with outcomes: SLO attainment, change failure rate, time to restore, escaped defects and open security findings.',
          check: {
            type: 'choice',
            prompt:
              'Leadership wants one number that shows whether releases are getting safer. Which is best?',
            options: [
              'Change failure rate',
              'Number of commits per week',
              'Lines of code changed',
              'Number of tests',
            ],
            answers: [0],
            why: 'Change failure rate is the share of releases that cause a failure: the direct measure of release safety. The others count activity, not outcomes.',
          },
        },
        {
          point:
            'Prevent with organisation policies and custom constraints, check plans in the pipeline, and detect drift continuously. The findings are the audit evidence.',
          check: {
            type: 'order',
            prompt:
              'Put the steps of rolling out a new custom organisation policy constraint in order.',
            steps: [
              'Write the constraint condition on the resource fields',
              'Set it on one folder in dry-run mode',
              'Review the logged violations with the owning teams',
              'Enforce it, and add the same check to the pipeline',
            ],
            why: 'Dry-run shows what would break without breaking it. Enforce only after the teams have fixed or accepted the findings, and check plans in the pipeline so failures show early.',
          },
        },
      ],
    },
    {
      slug: 'production-reliability',
      code: '6.6',
      title: 'Ensuring reliability in production',
      mission:
        'Cymbal Retail says the new platform is resilient. Before Black Friday, prove it: break things on purpose, attack it the way an attacker would, and push it past the expected peak.',
      concepts: [
        {
          title: 'Chaos engineering and failure testing',
          body: "### Break it on purpose, safely\n\n1. **Steady state**: pick the SLIs that show the system is healthy.\n2. **Hypothesis**: \"if one zone is lost, checkout stays within its SLO\".\n3. **Inject the fault**: stop instances in one zone of a regional MIG, delete GKE pods or nodes, add latency or errors with **Cloud Service Mesh fault injection**, fail over Cloud SQL, or block a dependency.\n4. **Watch** the SLIs and **stop** at once if users are hurt (a clear abort button).\n5. **Learn**: fix what broke, and run the test again.\n\n- Start in staging with a small **blast radius**, then move to production in quiet hours.\n- Open-source tools (for example Chaos Mesh or Litmus on GKE) automate the faults.\n- Run **DR tests** (game days) for whole-region failover too.\n\n> [!trap] Exam traps\n> Believing a multi-zone design is resilient without testing it. Untested failover often fails.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'prove the app survives losing a zone' | A chaos test that removes a zone's instances |\n| 'test what happens when the payment API is slow' | Fault injection: add delay on that call |",
        },
        {
          title: 'Penetration testing and load testing',
          body: "### Penetration testing\n\n- You **do not need to ask Google** before you pen test your own projects. Follow the Acceptable Use Policy and Terms of Service, and test only your own resources.\n- Test the app, the APIs and your configuration: IAM, firewall rules, public buckets, exposed services.\n- **Web Security Scanner** (in Security Command Center) finds common web flaws in App Engine, Compute Engine and GKE apps.\n- Fix findings by severity and test again. Many rules (PCI DSS, for example) ask for a yearly pen test.\n\n### Load testing\n\n- Model **real traffic**: the mix of pages and API calls, the ramp, the peak and above it (for example 2 to 3 times the forecast).\n- Run it from many regions with a distributed tool on GKE or Compute Engine.\n- Watch the SLIs, autoscaling speed, database limits, and **quotas** (they are often the first wall).\n- Pre-warm where needed: raise minimum instances, request quota in good time, and talk to Google for very large events (Premium support has event management).\n\n### A reliability test plan before a big event\n\n1. A **load test** at the expected peak and above, in a production-like environment.\n2. A **restore test** of the main databases, checked at the application level.\n3. A **chaos test**: lose a zone, slow a dependency, and watch the SLOs.\n4. A **runbook rehearsal** with the on-call team.\n\n> [!trap] Exam traps\n> Asking Google for permission to pen test. It is not required for your own projects.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'find out the breaking point before the sale' | A load test above the expected peak |\n| 'check our web app for XSS and outdated libraries' | Web Security Scanner, then a pen test |\n| 'prove readiness before the event' | Load test, restore test and chaos test, with SLOs |",
        },
      ],
      keyPoints: [
        {
          point:
            'Chaos engineering: define steady state, state a hypothesis, inject a fault with a small blast radius, watch the SLIs, stop if users are hurt, and fix.',
          check: {
            type: 'order',
            prompt: 'Put the chaos experiment in order.',
            steps: [
              'Choose the SLIs that show the service is healthy',
              'State the hypothesis: losing one zone keeps checkout within its SLO',
              'Stop the instances in one zone, with an abort plan ready',
              'Compare the SLIs to the hypothesis and fix what failed',
            ],
            why: 'The experiment is a test of a stated belief, with a measured result and a safe way to stop.',
          },
        },
        {
          point:
            'Pen test your own projects without asking Google, within the Acceptable Use Policy; Web Security Scanner finds common web flaws.',
          check: {
            type: 'choice',
            prompt:
              'Security wants a penetration test of the public web app on Compute Engine. What must they do about Google?',
            options: [
              'Nothing special: follow the Acceptable Use Policy and test only their own resources',
              'Get written approval from Google two weeks before',
              'Open a P1 support case during the test',
              'Move the app to another cloud for the test',
            ],
            answers: [0],
            why: 'Google does not need to be told about a pen test of your own projects, as long as it follows the policy and touches only your resources.',
          },
        },
        {
          point:
            'Load test with real traffic shapes above the forecast peak, from many regions, and watch SLIs, autoscaling, database limits and quotas.',
          check: {
            type: 'choice',
            prompt:
              'In a load test, the app stops scaling at 400 VMs although CPU is high and the autoscaler maximum is 1,000. What is the most likely cause?',
            options: [
              'A regional CPU or instance quota was reached',
              'The load balancer cannot send traffic to more than 400 VMs',
              'The autoscaler only works in business hours',
              'The load test tool is too fast',
            ],
            answers: [0],
            why: 'Quotas cap resources per project and region. Check them in the load test and request more before the real peak.',
          },
        },
      ],
    },
  ],
};
