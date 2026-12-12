/**
 * Cloud Architect course, line 4: Analyzing and optimizing technical and
 * business processes. Section 4 of the exam guide, about 15% of the exam.
 *
 * Original text, written for this course. Edit it here; the rules are in
 * lib/course/gcp-architect/README.md.
 */

import type { GcpLine } from '@/types/gcp';

export const line: GcpLine = {
  slug: 'processes',
  number: 4,
  title: 'Analyzing and optimizing technical and business processes',
  short: 'Processes',
  weight: 15,
  hue: 4,
  intro:
    'How the work gets done: the delivery lifecycle and CI/CD, testing, root cause analysis, a service catalogue, disaster recovery, and the people side: stakeholders, change, skills, decisions, cost and continuity.',
  boss: {
    title: 'The Post-Mortem',
    story:
      'Last night’s outage cost a day of sales. The CTO wants the cause, the fix, and the process change that stops it happening again.',
  },
  stations: [
    {
      slug: 'technical-processes',
      code: '4.1',
      title: 'Analyzing and defining technical processes',
      mission:
        'EHR Healthcare wants to release every day without the outages that misconfiguration caused. Define the delivery pipeline, the tests, the incident review, the catalogue of approved setups and the disaster recovery plan.',
      concepts: [
        {
          title: 'The SDLC, CI/CD and testing',
          body: "### A pipeline on Google Cloud\n\n1. **Source**: code and infrastructure in Git. Every change is a pull request with review.\n2. **CI**: **Cloud Build** runs on each change: unit tests, linters, a container build, a vulnerability scan.\n3. **Artifact**: the image goes to **Artifact Registry**, tagged by commit, never rebuilt for later stages.\n4. **CD**: **Cloud Deploy** promotes the same artifact through targets (dev → staging → prod), with approvals, canary steps and one-click rollback.\n5. **Verify**: automated checks after each deploy; stop the rollout when they fail.\n\n### Testing and validation\n\n| Test | Checks | Where |\n|---|---|---|\n| Unit | One function | Every commit |\n| Integration | Parts together, with emulators or a test project | Every merge |\n| Load and performance | Speed and scale at expected peak and beyond | Before big launches |\n| Infrastructure | Terraform plan, policy checks, drift | Every infrastructure change |\n\n- Test infrastructure like code: «terraform validate», a plan review, policy as code (Policy Controller, organisation policies).\n- Environments made from the same code differ only in variables, so a test in staging means something.\n\n### Catch infrastructure mistakes before production\n\n- **Ephemeral environments**: for each pull request, create a short-lived project from the same Terraform modules, apply, run integration and load tests, then destroy it. You test the real change without a permanent copy of production.\n- **Policy checks before apply**: run the Terraform plan through policy validation (organisation policy constraints, custom constraints, Policy Controller). Turn on **dry-run** for new organisation policies to see what they would block.\n- **Policy Simulator** shows which access an IAM change would remove. Check quotas in the target project before the apply.\n- **Contract tests** check each service against the API its callers expect, so one team can release alone.\n\n### Trust what you build on\n\n- Pull dependencies through an **Artifact Registry remote repository** in your region, scanned automatically.\n- Promote images **by digest**, so the image you tested is the image that runs.\n\n> [!trap] Exam traps\n> Rebuilding the image for production. Promote the tested artifact.\n>\n> A permanent, always-in-sync copy of production for testing. Ephemeral per-change environments cost less and drift less.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'misconfiguration caused outages' | Infrastructure as code with review and policy checks |\n| 'promote the same release through environments with approval' | Cloud Deploy |\n| 'test infrastructure changes without a permanent copy' | Ephemeral project per pull request |\n| 'catch policy and permission problems before apply' | Org policy dry-run and Policy Simulator in the pipeline |",
        },
        {
          title: 'Troubleshooting, root cause analysis and the service catalogue',
          body: "### Troubleshoot calmly\n\n1. **Mitigate first**: roll back, fail over or add capacity, so users recover.\n2. **Gather evidence**: metrics, logs, traces, recent changes (deploys and config). Gemini Cloud Assist investigations can suggest likely causes.\n3. **Find the root cause**: ask \"why?\" until you reach a process gap, not a person (the five whys).\n4. **Fix and prevent**: an action item with an owner and a date.\n\n### Blameless postmortems\n\n- Write the timeline, the impact, the causes and what went well.\n- Blame the system, not people; people then report problems early.\n- Track the action items to done.\n\n### Service catalogue and provisioning\n\n- Give teams **approved, ready-made setups**: a project with networking, logging and IAM, a GKE cluster, a Cloud Run service template.\n- Build them as Terraform modules, run them through **Infrastructure Manager** or a pipeline, and publish them in an internal catalogue (for example Service Catalog or a developer portal).\n- Teams move fast, and every setup meets the security baseline.\n\n> [!trap] Exam traps\n> Spending the first hour of an outage on the root cause while users wait. Mitigate first.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'stop the same outage happening again' | Blameless postmortem with tracked action items |\n| 'teams create projects in many inconsistent ways' | A catalogue of approved Terraform modules |",
        },
        {
          title: 'Disaster recovery patterns',
          body: "### Four patterns, cheapest first\n\n| Pattern | What runs in the second region | RTO | RPO |\n|---|---|---|---|\n| Backup and restore (cold) | Nothing; backups only | Hours to days | Hours |\n| Pilot light | Data replicated; app off or tiny | Tens of minutes to hours | Minutes |\n| Warm standby | A scaled-down full copy | Minutes | Seconds to minutes |\n| Multi-site active-active (hot) | A full copy serving traffic | Near zero | Near zero |\n\n### Build blocks on Google Cloud\n\n- Data: Cloud Storage dual-region or multi-region, Cloud SQL cross-region replicas, Spanner multi-region, Bigtable replication, Backup and DR Service.\n- Compute: instance templates and Terraform, so you can create the app in another region fast.\n- Traffic: global external Application LB or Cloud DNS routing policies to fail over.\n\n### Run the plan\n\n- Write the **runbook**: who decides, which steps, how to fail back.\n- **Test it** on a schedule. A DR plan that was never run will fail on the day.\n\n### Evidence that the plan works\n\nAuditors want proof, not a document:\n\n- **Restore tests**: restore databases and file stores into an isolated project, then check the data at the application level (row counts, checksums, a test transaction), not only that the backup job said success.\n- **Failover exercises**: fail over to the recovery region with synthetic or replayed traffic. Record the measured time to recover against the RTO, and the data lost against the RPO.\n- **Watch the indicators**: replication lag and backup age are SLIs with alerts, so drift is found before the real event.\n- Run the team that will run recovery: they must be able to operate the service from the second region.\n\nTabletop walkthroughs help people learn the roles, but they prove nothing about the systems.\n\n> [!trap] Exam traps\n> Active-active for a system whose RTO is 24 hours. Match the pattern to the RTO and RPO.\n>\n> Citing the provider’s SLA or green backup jobs as proof of recovery. Only a measured restore and failover prove RTO and RPO.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'RTO 4 hours, lowest cost' | Backup and restore, or pilot light |\n| 'no downtime even if a region fails' | Multi-region active-active |\n| 'prove RTO and RPO to auditors' | Measured failover and restore tests, with lag SLIs |",
        },
      ],
      keyPoints: [
        {
          point:
            'Build once in CI (Cloud Build), store in Artifact Registry, and promote the same artifact with Cloud Deploy, with tests at each stage.',
          check: {
            type: 'order',
            prompt: 'Put the delivery pipeline in order.',
            steps: [
              'A reviewed pull request merges to the main branch',
              'Cloud Build runs the tests and builds the image',
              'The image is stored in Artifact Registry',
              'Cloud Deploy promotes it from staging to production after approval',
            ],
            why: 'The image is built and tested once, stored, and the same image moves through the environments.',
          },
        },
        {
          point:
            'In an incident, mitigate first, then find the root cause, then fix the process. Postmortems are blameless.',
          check: {
            type: 'choice',
            prompt:
              'A deploy at 14:00 broke checkout. It is 14:10. What should the on-call engineer do first?',
            options: [
              'Roll back to the last good release, then investigate',
              'Read the new code line by line to find the bug',
              'Write the postmortem',
              'Find who made the change',
            ],
            answers: [0],
            why: 'Users come first: roll back to mitigate, then investigate with the evidence. A blameless review follows.',
          },
        },
        {
          point:
            'Match the DR pattern to the RTO and RPO: backup and restore, pilot light, warm standby, active-active.',
          check: {
            type: 'match',
            prompt: 'Match each target to the DR pattern.',
            pairs: [
              ['RTO 2 days, lowest cost', 'Backup and restore'],
              ['RTO 1 hour, data must be current', 'Pilot light'],
              ['RTO a few minutes', 'Warm standby'],
              ['No downtime on a region loss', 'Active-active multi-region'],
            ],
            why: 'Each step up runs more in the second region, costs more and recovers faster.',
          },
        },
        {
          point:
            'Prove DR with measured restores and failovers, not with SLAs or green backup jobs. Test infrastructure changes in short-lived projects with policy checks before apply.',
          check: {
            type: 'choice',
            prompt:
              'Auditors want proof that the stated RTO and RPO can be met, without disrupting production. Which practices give that proof? Choose two.',
            options: [
              'Restore into an isolated project and check data integrity at the application level',
              'Fail over to the recovery region with synthetic traffic, and record the measured recovery time and data loss',
              'Cite the provider’s regional SLA',
              'Show that the backup jobs report success in the console',
            ],
            answers: [0, 1],
            why: 'Only a measured restore and a measured failover show the real RTO and RPO. An SLA and a green job status say nothing about your recovery.',
          },
        },
      ],
    },
    {
      slug: 'business-processes',
      code: '4.2',
      title: 'Analyzing and defining business processes',
      mission:
        'KnightMotives’ business and tech teams barely talk, staff fear the cloud, and finance wants to know why the bill moved. Lead the people and money side of the change.',
      concepts: [
        {
          title: 'Stakeholders, change management and skills',
          body: "### Stakeholder management\n\n- **Map** who is affected and who decides: executives, finance, security, app teams, operations, customers.\n- **Influence** with their goals: cost for finance, risk for security, speed for product.\n- **Facilitate**: run design reviews where people can disagree early, not after launch.\n\n### Change management\n\n- Explain **why** before **how**. Show the problem the change solves.\n- Start with a **pilot** team and share its wins.\n- Plan training, support and a way back for each change.\n- A **cloud centre of excellence** (CCoE) sets standards and helps teams adopt them.\n\n### Team assessment and skills\n\n- Assess the skills the target design needs against what the team has.\n- Close gaps with training (Google Cloud Skills Boost, certifications), pairing, hiring or a partner.\n- Prefer managed services when the team is small or new: less to learn and to run.\n\n### Bring resistant teams with you\n\n- **Co-design**: invite the teams who will run the system into the design. They find real problems early, and they own the result.\n- **Pilot** with one willing team, measure the result, then let that team tell others.\n- **Skills matrix**: list the skills the design needs and who has them. Close gaps with training, **pairing** (an expert with a learner), and **shadow on-call** before people take pages alone.\n- A **RACI** chart makes clear who is responsible and who is accountable for each part of the new platform.\n- A **cloud centre of excellence** (CCoE): a small cross-functional team that writes standards, builds the landing zone and templates, and coaches teams. It enables; it does not approve every change.\n\n> [!trap] Exam traps\n> A design that needs Kubernetes experts when the case says the team has none and cannot hire.\n>\n> Mandating a new platform from the top with no pilot or training. Adoption stalls and teams build workarounds.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'staff resist the move' | Change management: why, pilot, training |\n| 'team has no cloud experience' | Managed services plus training |\n| 'operations team fears the new platform' | Co-design, pilot, pairing and shadow on-call |\n| 'standards and coaching across many teams' | Cloud centre of excellence |",
        },
        {
          title: 'Decisions and customer success',
          body: "### Decision-making\n\n- Write down **options, criteria and the choice** for big decisions (an ADR or a design doc).\n- Make clear **who decides** (for example with a RACI: responsible, accountable, consulted, informed).\n- Decide reversible things fast; take care with the costly-to-reverse ones (a database, a region, a vendor).\n- Use proofs of concept with success criteria agreed in advance.\n\n### Customer success management\n\n- Define what success means for the customer: their KPIs, not your feature list.\n- Track adoption and satisfaction after launch, and review them on a schedule.\n- Use **Google Cloud account teams, partners and support** (Technical Account Managers in Premium Support) for help with launches and reviews.\n\n> [!trap] Exam traps\n> Running a proof of concept with no agreed success criteria. Nobody can then say if it worked.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'business and technical teams disagree on priorities' | A shared decision process with clear owners |\n| 'prove the platform before the full rollout' | A POC with agreed success criteria |",
        },
        {
          title: 'Cost and resource optimisation, and business continuity',
          body: "### CapEx and OpEx\n\n- **CapEx**: buy assets up front (servers, data centres) and depreciate them.\n- **OpEx**: pay as you use (cloud services). Easier to start and stop, but needs control.\n\n### FinOps on Google Cloud\n\n- **See**: billing export to BigQuery, labels by team and app, cost reports, Looker Studio dashboards.\n- **Control**: budgets with alerts (they alert, they do not stop spend), quotas, organisation policies on machine types.\n- **Optimise**: rightsizing and idle-resource recommendations (Recommender, Active Assist), committed use discounts for steady load, Spot for batch, autoscaling, storage lifecycle rules.\n- Give teams **showback or chargeback** so the people who spend see the bill.\n\n### Business continuity\n\n- Continuity is more than IT recovery: people, suppliers, communication.\n- List the critical business processes, their owners, and the systems each one needs. The DR plan (4.1) follows from it.\n- Practise with tabletop exercises.\n\n### From showback to chargeback\n\n1. **Label** every resource with team, app and environment, and enforce labels in the pipeline.\n2. Export billing to **BigQuery** with the detailed (resource-level) export.\n3. **Showback**: dashboards show each team its spend and unit cost, with no money moving. Teams learn.\n4. **Chargeback**: the costs move to each team's budget once the data is trusted.\n5. Shared costs (network, logging, support) are split by an agreed rule.\n\n### Analytics spend\n\n- **BigQuery on-demand** bills per TB scanned: good for light or spiky use. **Editions** (Standard, Enterprise, Enterprise Plus) bill per slot-hour with **autoscaling** and optional commitments: good for steady, heavy use.\n- Cut scans with **partitioning** (by date) and **clustering**, and query only the columns you need. Set maximum bytes billed on ad-hoc queries.\n\n### Pick the discount per workload\n\nSteady VMs: CUDs. VMs that may change family: flexible CUDs. Batch: Spot. Old VM families that run all month: sustained use discounts apply automatically.\n\n> [!trap] Exam traps\n> Believing a budget alert caps spending.\n>\n> Starting with chargeback before costs are labelled and trusted. Start with showback.\n>\n> Paying on-demand BigQuery prices for a warehouse that runs heavy queries all day. Editions with autoscaling and commitments cost less.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'which team spent this?' | Labels plus billing export to BigQuery |\n| 'stop a runaway cost automatically' | Budget alert to Pub/Sub plus automation, or quotas |\n| 'teams must see their own cloud costs' | Labels plus detailed billing export, showback first |\n| 'heavy steady BigQuery use' | Editions with slot autoscaling and a commitment |",
        },
      ],
      keyPoints: [
        {
          point:
            'Lead change with the why, a pilot, training and a centre of excellence; match the design to the team’s skills.',
          check: {
            type: 'choice',
            prompt:
              'Operations staff fear the cloud will replace them and resist the migration. What is the best first step?',
            options: [
              'Explain the goals, train them, and start with a pilot that they help run',
              'Move every system at once to show it works',
              'Replace the operations team with a partner',
              'Keep the plan secret until launch',
            ],
            answers: [0],
            why: 'People support a change they understand and can succeed in. A pilot with training builds skills and trust.',
          },
        },
        {
          point:
            'Write decisions down with clear owners; agree success criteria before a proof of concept.',
          check: {
            type: 'choice',
            prompt: 'What should be agreed before a proof of concept starts?',
            options: [
              'The success criteria and who decides on the result',
              'The final production budget',
              'The names of the services, but not the goals',
              'Nothing: the results will speak for themselves',
            ],
            answers: [0],
            why: 'Agreed criteria make the result clear, and a named decider turns the result into a decision.',
          },
        },
        {
          point:
            'See cost with labels and billing export, control it with budgets and quotas, and optimise with recommendations, CUDs and Spot.',
          check: {
            type: 'choice',
            prompt:
              'Finance asks each month how much each product team spent, by service. What is the simplest reliable setup?',
            options: [
              'Labels on resources by team, billing export to BigQuery, and a dashboard on top',
              'A separate billing account for every VM',
              'Each team emails a spreadsheet',
              'Budget alerts only',
            ],
            answers: [0],
            why: 'Labels mark ownership, the billing export holds every cost line, and a dashboard groups them. Budgets alert but do not report.',
          },
        },
        {
          point:
            'Start with showback on labelled, exported costs; move to chargeback when teams trust the numbers.',
          check: {
            type: 'order',
            prompt: 'Put the steps to make teams own their cloud spend in order.',
            steps: [
              'Enforce labels for team, app and environment',
              'Export detailed billing data to BigQuery',
              'Show each team its costs and unit costs (showback)',
              'Charge the costs to each team’s budget (chargeback)',
            ],
            why: 'Without labels and an export there is nothing to show. Showback builds trust in the numbers before money moves.',
          },
        },
      ],
    },
  ],
};
