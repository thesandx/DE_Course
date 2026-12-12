/**
 * Diagrams for line 6: Ensuring solution and operations excellence. Keyed by
 * station slug; each diagram names the concept it explains. See
 * lib/course/gcp/README.md > Diagrams.
 */

import type { GcpDiagram } from '@/types/gcp';

export const DIAGRAMS: Readonly<Record<string, readonly GcpDiagram[]>> = {
  'operational-excellence': [
    {
      concept: 1,
      kind: 'hub',
      title: 'The five principles of operational excellence',
      scenario:
        'A travel company runs a hundred services, and every release is a long, stressful night. The operational excellence pillar of the framework gives five principles to make running them calm.',
      center: {
        icon: 'refresh',
        label: 'Operational excellence',
        note: 'One pillar of the Well-Architected Framework.',
        tone: 'brand',
      },
      spokes: [
        {
          n: 1,
          icon: 'monitoring',
          label: 'Operational readiness',
          note: 'SLOs, monitoring and capacity in place before launch.',
          tone: 'easy',
        },
        {
          n: 2,
          icon: 'warning',
          label: 'Incidents and problems',
          note: 'Clear roles, quick mitigation, blameless reviews.',
          tone: 'hard',
        },
        {
          n: 3,
          icon: 'dollar',
          label: 'Manage resources',
          note: 'Right-size, label and plan capacity.',
          tone: 'gold',
        },
        {
          n: 4,
          icon: 'cloud-build',
          label: 'Automate change',
          note: 'IaC, CI/CD and progressive rollouts.',
          tone: 'iris',
        },
        {
          n: 5,
          icon: 'spark',
          label: 'Improve and innovate',
          note: 'Learn from each incident and keep improving.',
          tone: 'sky',
        },
      ],
      walk: [
        'Be ready before launch: define SLOs, dashboards, alerts and capacity.',
        'Handle incidents with clear roles, and fix the underlying problem afterwards.',
        'Manage and optimise resources so the service stays fast and affordable.',
        'Make every change through automation, in small and reversible steps.',
        'Review results often and turn lessons into improvements.',
      ],
      caption:
        'The exam rewards automation and measurement over heroics: a pipeline, an SLO and a runbook beat an expert who fixes things by hand.',
    },
    {
      concept: 2,
      kind: 'flow',
      title: 'Getting a service ready for on-call',
      scenario:
        'A new payments service launches next month. Before the on-call team accepts it, the service must pass a readiness review and come with what an engineer needs at 3 am.',
      steps: [
        {
          n: 1,
          icon: 'file',
          label: 'Readiness review',
          note: 'SLOs, dependencies, capacity and rollback plan checked.',
          tone: 'iris',
        },
        {
          n: 2,
          icon: 'workflows',
          label: 'Runbooks',
          note: 'Step-by-step fixes, linked from each alert.',
          tone: 'gold',
        },
        {
          n: 3,
          icon: 'users',
          label: 'On-call rota',
          note: 'Primary and secondary, fair hours, clear escalation.',
          tone: 'brand',
        },
        {
          n: 4,
          icon: 'scheduler',
          label: 'Cut toil',
          note: 'Automate the manual, repeated work the runbooks reveal.',
          tone: 'easy',
        },
      ],
      edges: ['approved', 'linked', 'learn'],
      walk: [
        'A readiness review checks the service before launch, not after the first outage.',
        'Each alert links to a runbook, so the fix does not depend on one expert.',
        'A rota with a backup and an escalation path keeps on-call fair and safe.',
        'Repeated manual steps are toil; automate them so the team spends time on improvements.',
      ],
      caption:
        'Toil is manual, repetitive work that grows with the service. Keep it to a small share of each engineer’s time and automate the rest.',
    },
  ],

  observability: [
    {
      concept: 1,
      kind: 'flow',
      title: 'Where logs go after they are written',
      scenario:
        'A retailer must keep audit logs for a year, send security events to its SIEM, and let analysts query errors with SQL. One log router sends each log to the right place.',
      steps: [
        {
          n: 1,
          icon: 'compute-engine',
          label: 'Workloads',
          note: 'VMs with the Ops Agent; GKE and Cloud Run send logs on their own.',
          tone: 'plain',
        },
        {
          n: 2,
          icon: 'logging',
          label: 'Log Router',
          note: 'Sinks with filters choose each destination; exclusions drop noise.',
          tone: 'brand',
        },
      ],
      edges: ['logs and metrics'],
      fork: {
        label: 'step 3: destinations',
        boxes: [
          {
            n: 3,
            icon: 'logging',
            label: 'Log buckets',
            note: 'Search in Logs Explorer; set retention per bucket.',
            tone: 'sky',
          },
          {
            n: 3,
            icon: 'bigquery',
            label: 'BigQuery',
            note: 'SQL analysis of logs.',
            tone: 'gold',
          },
          {
            n: 3,
            icon: 'pubsub',
            label: 'Pub/Sub',
            note: 'Stream to a SIEM or another tool.',
            tone: 'iris',
          },
          {
            n: 3,
            icon: 'cloud-storage',
            label: 'Cloud Storage',
            note: 'Cheap archive for years.',
            tone: 'easy',
          },
        ],
      },
      walk: [
        'Install the Ops Agent on VMs for system logs and metrics; managed services send theirs automatically.',
        'The Log Router applies each sink’s filter and sends a copy to its destination.',
        'Pick the destination by use: search, SQL analysis, streaming or long archive.',
      ],
      caption:
        'To send logs to a third-party SIEM, the answer is a sink to Pub/Sub. Metrics go to Cloud Monitoring, where dashboards, uptime checks and alerts live.',
    },
    {
      concept: 2,
      kind: 'compare',
      title: 'Find where the time goes',
      scenario:
        'A checkout API got 400 ms slower after a release, and nobody knows which of its six downstream calls or which function is to blame. Three tools answer three different questions.',
      columns: [
        {
          n: 1,
          icon: 'stream',
          label: 'Cloud Trace',
          tone: 'brand',
          points: [
            'Follows one request across services',
            'Shows which call is slow',
            'Uses OpenTelemetry',
          ],
        },
        {
          n: 2,
          icon: 'chart',
          label: 'Cloud Profiler',
          tone: 'iris',
          points: [
            'CPU and memory per function',
            'Runs in production, low overhead',
            'Compares versions',
          ],
        },
        {
          n: 3,
          icon: 'clock',
          label: 'Benchmarks',
          tone: 'gold',
          points: [
            'Same load before and after a change',
            'A baseline to compare with',
            'Run in a test environment',
          ],
        },
      ],
      walk: [
        'A trace shows the time each service call took inside one request.',
        'A profile shows which functions in the code use the CPU and memory.',
        'A benchmark proves whether a change made things faster or slower.',
      ],
      caption:
        'Latency across microservices means Cloud Trace. Code that burns CPU in production means Cloud Profiler.',
    },
    {
      concept: 3,
      kind: 'decision',
      title: 'Should this alert wake someone up?',
      scenario:
        'The on-call engineer at a game studio gets 200 alerts a week and ignores most of them. The team rebuilds alerting around user pain and the SLO error budget.',
      questions: [
        {
          ask: 'Are users hurt now, with the error budget burning fast?',
          yes: {
            n: 1,
            icon: 'warning',
            label: 'Page on-call',
            note: 'A fast-burn SLO alert, with a runbook link.',
            tone: 'hard',
          },
        },
        {
          ask: 'Is the budget burning slowly, or will a limit be hit in days?',
          yes: {
            n: 2,
            icon: 'file',
            label: 'Open a ticket',
            note: 'Fix it in working hours.',
            tone: 'gold',
          },
        },
      ],
      otherwise: {
        n: 3,
        icon: 'chart',
        label: 'Dashboard only',
        note: 'Useful to look at, not worth an alert.',
        tone: 'plain',
      },
      walk: [
        'Page a person only when users feel it and action is needed now.',
        'Slow problems become tickets, so they are fixed without a night call.',
        'Everything else stays on a dashboard for when someone looks.',
      ],
      caption:
        'Alert on symptoms such as errors and latency against the SLO, not on causes such as high CPU. Too many alerts teach people to ignore all of them.',
    },
  ],

  'release-management': [
    {
      concept: 1,
      kind: 'flow',
      title: 'A delivery pipeline in Cloud Deploy',
      scenario:
        'A bank ships its mobile backend to dev, staging and production. Production needs a manager’s approval and a canary, and every promotion must be recorded.',
      steps: [
        {
          n: 1,
          icon: 'cloud-build',
          label: 'Release',
          note: 'Cloud Build creates a release from one image.',
          tone: 'plain',
        },
        {
          n: 2,
          icon: 'project',
          label: 'Dev',
          note: 'Deployed at once.',
          tone: 'sky',
        },
        {
          n: 3,
          icon: 'project',
          label: 'Staging',
          note: 'Tests run here before promotion.',
          tone: 'gold',
        },
        {
          n: 4,
          icon: 'cloud-run',
          label: 'Production',
          note: 'Needs approval; rolls out as a canary.',
          tone: 'easy',
        },
      ],
      edges: ['deploy', 'promote', 'approve and promote'],
      walk: [
        'A release ties one built image to the delivery pipeline.',
        'Dev gets every release first.',
        'Promotion to staging is a click or an automation rule after tests pass.',
        'Production waits for an approver, then shifts traffic in stages, and can roll back.',
      ],
      caption:
        'Cloud Deploy promotes the same release through targets on GKE, Cloud Run or GKE Enterprise. It records who promoted what and when.',
    },
    {
      concept: 2,
      kind: 'timeline',
      title: 'Deploy is not release',
      scenario:
        'A shop wants a new checkout live for Black Friday, but not before it is proven. The code goes to production early and hidden; users meet it step by step.',
      axis: { start: 'Monday', end: 'Black Friday' },
      lanes: [
        {
          label: 'Code deployed, hidden',
          spans: [{ start: 5, end: 100, label: 'Behind a feature flag', tone: 'plain' }],
        },
        {
          label: 'Staff only',
          spans: [{ start: 30, end: 55, label: 'Flag on for staff', tone: 'gold' }],
        },
        {
          label: 'Canary',
          spans: [{ start: 55, end: 75, label: '5% of users', tone: 'brand' }],
        },
        {
          label: 'Everyone',
          spans: [{ start: 75, end: 100, label: 'Released', tone: 'easy' }],
        },
      ],
      marks: [{ at: 5, label: 'Deploy' }],
      walk: [
        'Deploy puts new code on production servers with the feature switched off.',
        'Turning the flag on for staff tests it with real data and no customer risk.',
        'A canary shows it to a small share of users while you watch the SLOs.',
        'Release to everyone only when the canary is healthy; switching the flag off is the rollback.',
      ],
      caption:
        'Blue/green swaps all traffic at once and needs double capacity; a canary moves traffic gradually. Feature flags separate the deploy from the release.',
    },
  ],

  'supporting-solutions': [
    {
      concept: 1,
      kind: 'spectrum',
      title: 'Customer Care levels and response times',
      scenario:
        'A retailer’s checkout runs on Google Cloud. When a Google-side problem takes it down, how fast someone answers depends on the support level the company bought.',
      from: 'Least help',
      to: 'Most help',
      stops: [
        {
          n: 1,
          icon: 'billing',
          label: 'Basic',
          note: 'Billing questions and docs only.',
          tone: 'plain',
        },
        {
          n: 2,
          icon: 'clock',
          label: 'Standard',
          note: 'Technical support; P2 answer in 4 hours.',
          tone: 'sky',
        },
        {
          n: 3,
          icon: 'warning',
          label: 'Enhanced',
          note: 'P1 answer in 1 hour, around the clock.',
          tone: 'gold',
        },
        {
          n: 4,
          icon: 'users',
          label: 'Premium',
          note: 'P1 answer in 15 minutes and a technical account manager.',
          tone: 'easy',
        },
      ],
      walk: [
        'Basic covers billing; there is no technical support.',
        'Standard suits development and low-risk workloads.',
        'Enhanced gives fast answers for business-critical production.',
        'Premium adds the fastest answers and a named account manager who knows your setup.',
      ],
      caption:
        'Set the priority by business impact: P1 means production is down. Escalate a case when its impact grows, and attach logs and timestamps to every case.',
    },
    {
      concept: 2,
      kind: 'hub',
      title: 'Tools that help the support engineer',
      scenario:
        'A customer reports errors at 2 am. The support engineer must tell quickly whether the problem is in the company’s code, in its setup, or on Google’s side.',
      center: {
        icon: 'user',
        label: 'Support engineer',
        note: 'Needs the cause fast, with evidence.',
        tone: 'plain',
      },
      spokes: [
        {
          n: 1,
          icon: 'monitoring',
          label: 'Personalized Service Health',
          note: 'Google incidents that affect your projects.',
          tone: 'sky',
        },
        {
          n: 2,
          icon: 'error-reporting',
          label: 'Error Reporting',
          note: 'Groups app crashes and shows new ones.',
          tone: 'hard',
        },
        {
          n: 3,
          icon: 'spark',
          label: 'Gemini Cloud Assist',
          note: 'Investigations suggest likely causes from logs and changes.',
          tone: 'brand',
        },
        {
          n: 4,
          icon: 'refresh',
          label: 'Active Assist',
          note: 'Recommendations for cost, security and performance.',
          tone: 'easy',
        },
      ],
      walk: [
        'First check Service Health: if Google has an incident, follow it there.',
        'Error Reporting shows whether a new crash started with the last release.',
        'Gemini Cloud Assist investigations collect logs and recent changes into likely causes.',
        'Recommendations fix the slow problems before they become incidents.',
      ],
      caption:
        'Personalized Service Health can send alerts and feed them to your own tools, so on-call hears about a Google incident before customers call.',
    },
  ],

  'quality-control': [
    {
      concept: 1,
      kind: 'flow',
      title: 'Quality gates from commit to production',
      scenario:
        'A health app must never ship a known vulnerability or an untested image. Each gate in the pipeline can stop a change automatically, with no meeting needed.',
      steps: [
        {
          n: 1,
          icon: 'code',
          label: 'Tests and lint',
          note: 'Unit tests, coverage floor, code style.',
          tone: 'easy',
        },
        {
          n: 2,
          icon: 'security',
          label: 'Security scan',
          note: 'Artifact Analysis checks the image for known flaws.',
          tone: 'hard',
        },
        {
          n: 3,
          icon: 'key',
          label: 'Attestation',
          note: 'Signed proof that the gates passed.',
          tone: 'iris',
        },
        {
          n: 4,
          icon: 'chart',
          label: 'Canary analysis',
          note: 'Compare error rate and latency with the old version.',
          tone: 'gold',
        },
        {
          n: 5,
          icon: 'cloud-run',
          label: 'Full rollout',
          note: 'Binary Authorization admits only attested images.',
          tone: 'brand',
        },
      ],
      edges: ['pass', 'no critical flaws', 'signed', 'healthy'],
      walk: [
        'Fast checks fail a bad commit in minutes.',
        'The image is scanned before it can move on.',
        'Passing gates leave a signed attestation on the image.',
        'A canary compares live behaviour with the current version.',
        'Only attested, healthy releases reach all users.',
      ],
      caption:
        'A gate that a person can skip is advice, not a gate. Enforce the rules in the pipeline and in Binary Authorization.',
    },
    {
      concept: 2,
      kind: 'compare',
      title: 'Measure delivery: speed and stability',
      scenario:
        'Leaders ask whether the new pipeline made things better. The four DORA measures answer with numbers: two for speed and two for stability, which good teams improve together.',
      columns: [
        {
          n: 1,
          icon: 'clock',
          label: 'Speed',
          tone: 'brand',
          points: ['Deployment frequency', 'Lead time from commit to production'],
        },
        {
          n: 2,
          icon: 'shield',
          label: 'Stability',
          tone: 'easy',
          points: ['Change failure rate', 'Time to recover from a failed change'],
        },
      ],
      walk: [
        'Speed: how often you ship, and how long a change takes to reach users.',
        'Stability: how often a change breaks something, and how fast you recover.',
      ],
      caption:
        'Small, frequent releases improve both sides. Add the SLO of each service to show quality as users see it.',
    },
    {
      concept: 3,
      kind: 'layers',
      title: 'Policy as code: prevent, check, detect, correct',
      scenario:
        'A bank with 300 projects keeps finding public buckets, VMs with external IPs and debug firewall rules in its quarterly spot checks. It wants every project to match policy all the time, with evidence.',
      rail: 'Each layer catches what the one above missed',
      layers: [
        {
          n: 1,
          icon: 'org',
          label: 'Organization Policy',
          note: 'Built-in and custom constraints refuse bad settings at the API.',
          tone: 'iris',
        },
        {
          n: 2,
          icon: 'cloud-build',
          label: 'Pipeline policy gate',
          note: 'The Terraform plan is checked before any apply.',
          tone: 'brand',
        },
        {
          n: 3,
          icon: 'scc',
          label: 'Continuous detection',
          note: 'SCC findings, asset feeds and scheduled drift checks.',
          tone: 'gold',
        },
        {
          n: 4,
          icon: 'refresh',
          label: 'Correct and record',
          note: 'Automatic fixes, owned tickets, and the logs as evidence.',
          tone: 'easy',
        },
      ],
      walk: [
        'Organisation policies, set on folders, stop a public bucket or an external IP whatever tool makes the call.',
        'The pipeline checks each plan against the same rules, so authors learn early.',
        'Security Command Center and Cloud Asset Inventory feeds report changes and misconfigurations within minutes.',
        'A function or a ticket fixes each finding; denials, findings and pipeline logs are the audit evidence.',
      ],
      caption:
        'Sampling twenty resources a quarter finds problems late. Policies at the API, gates in the pipeline and continuous detection cover every project, every day.',
    },
  ],

  'production-reliability': [
    {
      concept: 1,
      kind: 'flow',
      title: 'A safe chaos experiment',
      scenario:
        'A ride-sharing company believes its service survives the loss of a zone, but has never tried. It tests the belief on purpose, in small steps, during working hours.',
      steps: [
        {
          n: 1,
          icon: 'file',
          label: 'Hypothesis',
          note: 'If a zone fails, error rate stays under the SLO.',
          tone: 'iris',
        },
        {
          n: 2,
          icon: 'warning',
          label: 'Inject a fault',
          note: 'Stop one zone’s pods; small blast radius first.',
          tone: 'hard',
        },
        {
          n: 3,
          icon: 'monitoring',
          label: 'Observe',
          note: 'Watch SLOs; stop at once if users are hurt.',
          tone: 'gold',
        },
        {
          n: 4,
          icon: 'refresh',
          label: 'Fix and repeat',
          note: 'Fix the weakness, then test again, wider.',
          tone: 'easy',
        },
      ],
      edges: ['plan', 'run', 'learn'],
      walk: [
        'Write what should happen, as a measurable statement.',
        'Start with a small fault in a limited scope, with a stop button ready.',
        'Compare what happens with the hypothesis, on the SLO dashboards.',
        'Fix what broke and grow the experiment step by step.',
      ],
      caption:
        'Chaos engineering finds weak points before a real outage does. Start in staging, then move to production with a small blast radius.',
    },
    {
      concept: 2,
      kind: 'compare',
      title: 'Penetration tests and load tests',
      scenario:
        'Before a national launch, a bank wants to know two things: can an attacker get in, and will the app stay fast at ten times today’s traffic? Each question needs its own test.',
      columns: [
        {
          n: 1,
          icon: 'shield',
          label: 'Penetration test',
          tone: 'hard',
          points: [
            'Only your own projects',
            'No need to tell Google first',
            'Follow the Acceptable Use Policy',
            'Web Security Scanner for common flaws',
          ],
        },
        {
          n: 2,
          icon: 'chart',
          label: 'Load test',
          tone: 'brand',
          points: [
            'Realistic traffic, ramped up',
            'Check quotas before you start',
            'Prove autoscaling works',
            'Find the first bottleneck',
          ],
        },
      ],
      walk: [
        'A penetration test attacks your own system to find holes, within Google’s rules.',
        'A load test pushes realistic traffic to find where performance breaks.',
      ],
      caption:
        'You do not need Google’s permission to pen test your own projects. Raise quotas before a load test, or the test measures the quota, not the app.',
    },
  ],
};
