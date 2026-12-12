/**
 * Diagrams for line 5: Managing implementation. Keyed by station slug; each
 * diagram names the concept it explains. See lib/course/gcp/README.md >
 * Diagrams.
 */

import type { GcpDiagram } from '@/types/gcp';

export const DIAGRAMS: Readonly<Record<string, readonly GcpDiagram[]>> = {
  'advising-teams': [
    {
      concept: 1,
      kind: 'pairs',
      title: 'What the team deploys, and the tool for it',
      scenario:
        'An architect advises a new platform team. They deploy apps, container images, cloud resources and settings for forty Kubernetes clusters. Each kind of thing has a tool made for it.',
      left: 'What you deploy',
      right: 'The tool',
      pairs: [
        ['App releases to GKE or Cloud Run', 'Cloud Deploy', 'cloud-build'],
        ['Container images and packages', 'Artifact Registry', 'artifact-registry'],
        ['Cloud resources as code', 'Terraform or Infrastructure Manager', 'layers'],
        ['Settings for many clusters', 'Config Sync from Git', 'gke-enterprise'],
        ['Cloud resources as Kubernetes objects', 'Config Connector', 'gke'],
        ['A new VM image to a fleet', 'MIG rolling update', 'compute-engine'],
      ],
      walk: [
        'Match the thing you deploy to the tool built for it; the exam lists close but wrong tools.',
        'Everything starts from Git, so each change is reviewed, repeatable and easy to roll back.',
      ],
      caption:
        'Infrastructure Manager is Google’s managed service that runs Terraform. Deployment Manager is the old tool; new designs use Terraform.',
    },
    {
      concept: 2,
      kind: 'flow',
      title: 'One API front door for partners',
      scenario:
        'A bank opens its account API to fintech partners. It must check each partner’s key, limit their calls, keep version 1 working while it ships version 2, and report on use.',
      steps: [
        {
          n: 1,
          icon: 'device',
          zone: 'Partner',
          label: 'Partner app',
          note: 'Signs up in the developer portal and gets a key.',
          tone: 'plain',
        },
        {
          n: 2,
          icon: 'apigee',
          label: 'Apigee API proxy',
          note: 'Checks the key or OAuth token, applies quotas and spike arrest.',
          tone: 'brand',
        },
      ],
      edges: ['calls /v1 or /v2'],
      fork: {
        label: 'step 3: backends behind the proxy',
        boxes: [
          {
            n: 3,
            icon: 'cloud-run',
            label: 'New service',
            note: 'Version 2 on Cloud Run.',
            tone: 'easy',
          },
          {
            n: 3,
            icon: 'server',
            label: 'Core system',
            note: 'Version 1, still on premises.',
            tone: 'gold',
          },
        ],
      },
      walk: [
        'Partners find the API, read the docs and get keys in the developer portal.',
        'The proxy checks every call, limits traffic, and records analytics.',
        'The base path chooses the backend, so both versions run side by side.',
      ],
      caption:
        'Choose Apigee for partner programmes, monetisation, analytics and hybrid backends. API Gateway fits a simple API in front of serverless backends.',
    },
    {
      concept: 3,
      kind: 'layers',
      title: 'The test pyramid',
      scenario:
        'A team’s test suite takes three hours, so developers skip it. The architect reshapes it: many fast tests at the bottom, few slow ones at the top.',
      rail: 'Fewer, slower, costlier tests going up',
      layers: [
        {
          n: 3,
          icon: 'users',
          label: 'End-to-end tests',
          note: 'A few user journeys through the whole system.',
          tone: 'hard',
        },
        {
          n: 2,
          icon: 'apis',
          label: 'Integration tests',
          note: 'Services with real or emulated dependencies.',
          tone: 'gold',
        },
        {
          n: 1,
          icon: 'code',
          label: 'Unit tests',
          note: 'Hundreds, in seconds, on every commit.',
          tone: 'easy',
        },
      ],
      walk: [
        'Unit tests check one function each and run on every commit.',
        'Integration tests check that services work together, often with emulators.',
        'End-to-end tests check the key user journeys before a release.',
      ],
      caption:
        'Load tests and security scans sit beside the pyramid before a launch. Gemini Cloud Assist and Gemini Code Assist can help write tests and explain failures.',
    },
  ],

  'programmatic-access': [
    {
      concept: 1,
      kind: 'compare',
      title: 'Three ways to work with Google Cloud from code',
      scenario:
        'A new developer joins on a locked-down laptop. She needs to run gcloud commands today, write Cloud Run code in her editor tomorrow, and script deployments next week.',
      columns: [
        {
          n: 1,
          icon: 'code',
          label: 'Cloud Shell',
          tone: 'brand',
          points: [
            'A small VM in the browser',
            'gcloud, kubectl, Terraform ready',
            '5 GB home directory kept',
            'Nothing to install',
          ],
        },
        {
          n: 2,
          icon: 'cloud-run',
          label: 'Cloud Code',
          tone: 'iris',
          points: [
            'Plugins for VS Code and JetBrains',
            'Run Cloud Run and GKE apps locally',
            'Gemini Code Assist inside',
          ],
        },
        {
          n: 3,
          icon: 'apis',
          label: 'Google Cloud CLI',
          tone: 'gold',
          points: [
            'gcloud, bq and gcloud storage',
            'Installed on your own machine',
            'Best for scripts and CI',
          ],
        },
      ],
      walk: [
        'Cloud Shell works from any browser and is already signed in.',
        'Cloud Code brings Google Cloud into the editor.',
        'The CLI on your machine runs the same commands in scripts and pipelines.',
      ],
      caption:
        'When a laptop cannot install software, Cloud Shell is the answer. Use gcloud storage for buckets; gsutil is the older tool.',
    },
    {
      concept: 2,
      kind: 'flow',
      title: 'Develop locally, then create real resources from code',
      scenario:
        'Developers test a Pub/Sub and Firestore app 50 times a day. Using the real services for each run would cost money and pollute shared data, so they test on emulators first.',
      steps: [
        {
          n: 1,
          icon: 'code',
          label: 'Code on a laptop',
          note: 'Client libraries, pointed at local hosts.',
          tone: 'plain',
        },
        {
          n: 2,
          icon: 'device',
          label: 'Local emulators',
          note: 'Pub/Sub, Firestore, Bigtable, Spanner, Datastore.',
          tone: 'easy',
        },
        {
          n: 3,
          icon: 'layers',
          label: 'Terraform',
          note: 'Creates the real topic and database in a dev project.',
          tone: 'iris',
        },
        {
          n: 4,
          icon: 'pubsub',
          label: 'Real services',
          note: 'Integration tests, then promotion.',
          tone: 'brand',
        },
      ],
      edges: ['fast tests', 'pass', 'apply'],
      walk: [
        'The same client code runs against emulators by setting an emulator host variable.',
        'Emulators give fast, free, private tests with no cloud project.',
        'Infrastructure as code creates identical real resources in each environment.',
        'Integration tests on real services catch what emulators do not copy, such as IAM.',
      ],
      caption:
        'Emulators do not check IAM or quotas. Always run a last test against real services before production.',
    },
    {
      concept: 3,
      kind: 'decision',
      title: 'How does the code get its credentials?',
      scenario:
        'The same reporting code runs on Cloud Run, on a server in another cloud, and on a developer laptop. Application Default Credentials finds a credential in each place, with no key in the code.',
      questions: [
        {
          ask: 'Does the code run on Google Cloud?',
          yes: {
            n: 1,
            icon: 'iam',
            label: 'Attached service account',
            note: 'ADC reads it from the metadata server.',
            tone: 'easy',
          },
        },
        {
          ask: 'Does it run on another cloud, on premises or in CI?',
          yes: {
            n: 2,
            icon: 'key',
            label: 'Workload Identity Federation',
            note: 'Trade the outside identity for a short-lived token.',
            tone: 'brand',
          },
        },
        {
          ask: 'Is a developer running it on a laptop?',
          yes: {
            n: 3,
            icon: 'user',
            label: 'gcloud auth application-default login',
            note: 'Uses the developer’s own account.',
            tone: 'gold',
          },
        },
      ],
      otherwise: {
        n: 4,
        icon: 'warning',
        label: 'Service account key',
        note: 'A last resort. Store it safely and rotate it.',
        tone: 'hard',
      },
      walk: [
        'On Google Cloud, attach a service account with the least roles; nothing to download.',
        'Outside Google Cloud, federate the existing identity instead of creating a key.',
        'On a laptop, ADC uses the developer’s login.',
        'A downloaded key is a long-lived secret; use one only when nothing else works.',
      ],
      caption:
        'Client libraries handle retries with exponential backoff and use ADC by default. Code that calls the REST API by hand must add both.',
    },
  ],
};
