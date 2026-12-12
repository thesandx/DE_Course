/**
 * Diagrams for line 4: Analyzing and optimizing technical and business
 * processes. Keyed by station slug; each diagram names the concept it
 * explains. See lib/course/gcp/README.md > Diagrams.
 */

import type { GcpDiagram } from '@/types/gcp';

export const DIAGRAMS: Readonly<Record<string, readonly GcpDiagram[]>> = {
  'technical-processes': [
    {
      concept: 1,
      kind: 'flow',
      title: 'A CI/CD path with tests at every step',
      scenario:
        'A retail team releases once a month, and each release breaks something. The goal is small, safe releases every day. Each stage adds a test that stops a bad change early.',
      steps: [
        {
          n: 1,
          icon: 'code',
          label: 'Commit',
          note: 'A small change in a pull request, reviewed by a peer.',
          tone: 'plain',
        },
        {
          n: 2,
          icon: 'cloud-build',
          label: 'Build and unit test',
          note: 'Cloud Build runs fast tests on every commit.',
          tone: 'gold',
        },
        {
          n: 3,
          icon: 'artifact-registry',
          label: 'Store the artifact',
          note: 'One image, built once, used in every environment.',
          tone: 'brand',
        },
        {
          n: 4,
          icon: 'project',
          label: 'Staging tests',
          note: 'Integration and load tests against real services.',
          tone: 'iris',
        },
        {
          n: 5,
          icon: 'cloud-run',
          label: 'Production',
          note: 'Cloud Deploy promotes it with a canary.',
          tone: 'easy',
        },
      ],
      edges: ['push', 'image', 'deploy', 'promote'],
      walk: [
        'Small changes are easy to review and easy to undo.',
        'Unit tests run in minutes and fail the build at once.',
        'The same image moves through every stage, so what you tested is what you ship.',
        'Integration tests in staging catch problems between services.',
        'Production gets the change gradually, with a rollback ready.',
      ],
      caption:
        'Build once, promote the same artifact. Rebuilding the image for each environment means production runs something that was never tested.',
    },
    {
      concept: 2,
      kind: 'flow',
      title: 'From an alert to a fix that lasts',
      scenario:
        'Checkout errors jump at 9 pm on a Friday. The on-call engineer must first stop the harm, then find the cause, then make sure it does not happen again.',
      steps: [
        {
          n: 1,
          icon: 'monitoring',
          label: 'Alert',
          note: 'An SLO burn alert pages on-call.',
          tone: 'hard',
        },
        {
          n: 2,
          icon: 'chart',
          label: 'Triage',
          note: 'Dashboards, recent changes, Gemini Cloud Assist investigations.',
          tone: 'gold',
        },
        {
          n: 3,
          icon: 'refresh',
          label: 'Mitigate',
          note: 'Roll back or shift traffic first. Debug later.',
          tone: 'brand',
        },
        {
          n: 4,
          icon: 'search',
          label: 'Root cause',
          note: 'Logs, traces and the timeline show why.',
          tone: 'iris',
        },
        {
          n: 5,
          icon: 'file',
          label: 'Postmortem',
          note: 'Blameless, with owners and dates for each action.',
          tone: 'easy',
        },
      ],
      edges: ['page', 'decide', 'stable', 'learn'],
      walk: [
        'The alert fires on user pain, not on a busy CPU.',
        'Triage asks what changed and how many users are hurt.',
        'Restore service first: a rollback is faster than a fix.',
        'With users safe, find the real cause in logs and traces.',
        'Write a blameless postmortem and track its actions to the end.',
      ],
      caption:
        'A service catalogue lists each service, its owner, its SLOs and its runbook, so the on-call engineer knows whom to call at 9 pm.',
    },
    {
      concept: 3,
      kind: 'spectrum',
      title: 'Disaster recovery patterns: cold to hot',
      scenario:
        'A company has three systems: monthly reports, an internal HR app and the customer storefront. Each has its own recovery time and data-loss limit, so each gets a different pattern.',
      from: 'Cheap, slow to recover',
      to: 'Costly, near instant',
      stops: [
        {
          n: 1,
          icon: 'cloud-storage',
          label: 'Backup and restore',
          note: 'Backups in another region. Hours to days.',
          tone: 'plain',
        },
        {
          n: 2,
          icon: 'layers',
          label: 'Cold standby',
          note: 'IaC and images ready; build when needed.',
          tone: 'sky',
        },
        {
          n: 3,
          icon: 'compute-engine',
          label: 'Warm standby',
          note: 'A small copy runs; scale it up on failover.',
          tone: 'gold',
        },
        {
          n: 4,
          icon: 'globe',
          label: 'Hot, active-active',
          note: 'Two regions serve all the time.',
          tone: 'easy',
        },
      ],
      walk: [
        'Backups alone are cheapest, and recovery takes the longest.',
        'A cold standby has everything defined as code, ready to build in the second region.',
        'A warm standby runs at small size and replicates data, so failover takes minutes.',
        'Hot sites serve users from both regions, with near-zero RTO and RPO.',
      ],
      caption:
        'Pick the pattern from the RTO and RPO of each system, then test it. A recovery plan that has never been run is a guess.',
    },
  ],

  'business-processes': [
    {
      concept: 1,
      kind: 'hub',
      title: 'Who the architect brings along',
      scenario:
        'A retailer starts its move to the cloud. The tech is not the hard part: finance fears the bill, security fears the data, and staff fear for their skills. A cloud centre of excellence brings them together.',
      center: {
        icon: 'users',
        label: 'Cloud centre of excellence',
        note: 'A small team that sets standards and helps others adopt them.',
        tone: 'brand',
      },
      spokes: [
        {
          n: 1,
          icon: 'org',
          label: 'Executives',
          note: 'Sponsor the change and own the business goals.',
          tone: 'iris',
        },
        {
          n: 2,
          icon: 'dollar',
          label: 'Finance',
          note: 'Budgets, cost reports, FinOps habits.',
          tone: 'gold',
        },
        {
          n: 2,
          icon: 'shield',
          label: 'Security and compliance',
          note: 'Policies built into the landing zone.',
          tone: 'hard',
        },
        {
          n: 3,
          icon: 'code',
          label: 'App teams',
          note: 'Templates and guardrails, not tickets.',
          tone: 'easy',
        },
        {
          n: 3,
          icon: 'brain',
          label: 'Skills',
          note: 'Training plans and certifications for each role.',
          tone: 'sky',
        },
      ],
      walk: [
        'An executive sponsor keeps the goal and the budget in place when things get hard.',
        'Finance and security take part from the start, so their rules become part of the platform.',
        'App teams get templates and training, so they can move on their own.',
      ],
      caption:
        'Change management is about people: explain why, train early and show quick wins. A technically perfect plan fails when staff resist it.',
    },
    {
      concept: 2,
      kind: 'flow',
      title: 'Making a decision you can defend later',
      scenario:
        'Two teams argue for six weeks about GKE or Cloud Run. The architect ends it with a short, written process, so the decision is fair, fast and easy to explain to the customer.',
      steps: [
        {
          n: 1,
          icon: 'workflows',
          label: 'Options',
          note: 'Two or three real choices, including doing nothing.',
          tone: 'plain',
        },
        {
          n: 2,
          icon: 'layers',
          label: 'Criteria',
          note: 'The requirements and the framework pillars, with weights.',
          tone: 'iris',
        },
        {
          n: 3,
          icon: 'file',
          label: 'Decision record',
          note: 'The choice, the reasons and the trade-offs, in one page.',
          tone: 'gold',
        },
        {
          n: 4,
          icon: 'chart',
          label: 'Review results',
          note: 'Check against the success measures with the customer.',
          tone: 'easy',
        },
      ],
      edges: ['scored by', 'written in', 'checked by'],
      walk: [
        'List the options, and include "keep what we have" as one of them.',
        'Score each option against the stated requirements, not against taste.',
        'Write a short decision record that a new team member can read in five minutes.',
        'Measure the outcome against the agreed KPIs to show the customer value.',
      ],
      caption:
        'Customer success means the business goal was met, not that the system was deployed. Agree on the success measures before you build.',
    },
    {
      concept: 3,
      kind: 'flow',
      title: 'A cost loop: see, cut, commit, guard',
      scenario:
        'A media company’s cloud bill grew 40% in a quarter, and nobody can say which team spent it. The finance and platform teams set up a loop that runs every month.',
      steps: [
        {
          n: 1,
          icon: 'billing',
          label: 'See',
          note: 'Billing export to BigQuery; labels per team and app.',
          tone: 'sky',
        },
        {
          n: 2,
          icon: 'refresh',
          label: 'Cut waste',
          note: 'Recommender: idle VMs, right-size, unused disks.',
          tone: 'easy',
        },
        {
          n: 3,
          icon: 'dollar',
          label: 'Commit',
          note: 'Committed use discounts for the steady base.',
          tone: 'gold',
        },
        {
          n: 4,
          icon: 'quotas',
          label: 'Guard',
          note: 'Budgets with alerts, quotas, org policies.',
          tone: 'iris',
        },
      ],
      edges: ['who spends', 'smaller base', 'stay in budget'],
      walk: [
        'Export billing data and label resources, so every cost has an owner.',
        'Remove idle resources and shrink oversized ones first.',
        'Buy commitments only for the steady use that is left.',
        'Set budgets and alerts so the next surprise is caught in days, not at quarter end.',
      ],
      caption:
        'A budget alert does not stop spending; it only warns. To cap spend, automate a response to the alert or set quotas.',
    },
  ],
};
