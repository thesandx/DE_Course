/**
 * Bank questions for line 5: Managing implementation. Original questions,
 * written for this course in the style of the exam. The right option is
 * listed first; every screen shuffles them.
 */

import type { BankQuestion } from '@/types/gcp';

export const QUESTIONS: readonly BankQuestion[] = [
  // 5.1 Advising teams
  {
    station: 'advising-teams',
    prompt:
      'A team wants to release a new version of a Cloud Run service to 10% of users, watch the errors, and move all traffic back at once if needed. What should they use?',
    options: [
      'Deploy a new revision with no traffic, then split traffic 90/10 between revisions',
      'Delete the old service and deploy the new one',
      'Create a second project for the new version',
      'Change the DNS record by hand',
    ],
    answers: [0],
    why: 'Cloud Run keeps revisions and splits traffic by percent, so a canary and a rollback are just traffic changes.',
  },
  {
    station: 'advising-teams',
    prompt:
      'A company will publish its product API to hundreds of partners, with self-service sign-up, usage plans, quotas per partner and analytics. What should you recommend?',
    options: [
      'Apigee',
      'API Gateway',
      'Cloud Endpoints with ESPv2',
      'A Cloud Run service with a hand-written key table',
    ],
    answers: [0],
    why: 'Apigee is full API management: developer portal, products and plans, quotas, analytics and monetisation.',
  },
  {
    station: 'advising-teams',
    prompt:
      'A small team needs to put API key checks in front of three Cloud Run functions, with no partner portal and the least to run. What fits best?',
    options: [
      'API Gateway',
      'Apigee hybrid',
      'A self-managed proxy on Compute Engine',
      'Cloud Armor alone',
    ],
    answers: [0],
    why: 'API Gateway is a light, fully managed gateway for serverless backends. Apigee is more than this team needs.',
  },
  {
    station: 'advising-teams',
    prompt:
      'Before a big sale, the team wants to know if the checkout service will keep its latency target at five times normal traffic. What should they do?',
    options: [
      'Run a load test at and above five times normal traffic in a production-like environment, and watch latency, errors, scaling and quotas',
      'Run the unit tests again',
      'Wait and watch during the sale',
      'Double every VM’s memory',
    ],
    answers: [0],
    why: 'Only a load test shows real limits, such as quotas and database bottlenecks, while there is still time to fix them.',
  },
  {
    station: 'advising-teams',
    prompt:
      'An API must change a field in a way that breaks old clients. Many partners still use the current version. What is the best practice?',
    options: [
      'Publish the change as a new version (v2), run v1 and v2 side by side, and announce a retirement date for v1',
      'Change v1 in place and tell partners afterwards',
      'Return both formats at random',
      'Block all old clients at once',
    ],
    answers: [0],
    why: 'Versioning protects existing clients and gives them time to move.',
  },
  {
    station: 'advising-teams',
    prompt:
      'A team moves an Oracle data warehouse to BigQuery and must translate thousands of SQL scripts. What helps most?',
    options: [
      'BigQuery Migration Service with batch SQL translation',
      'Storage Transfer Service',
      'Migrate to Virtual Machines',
      'Datastream to Bigtable',
    ],
    answers: [0],
    why: 'BigQuery Migration Service includes translation of other SQL dialects into GoogleSQL, at scale.',
  },
  {
    station: 'advising-teams',
    prompt:
      'An on-call engineer asks for help finding the likely cause of a spike in errors, using the project’s logs and metrics, from inside the console. What can help?',
    options: [
      'Gemini Cloud Assist investigations',
      'Cloud Translation',
      'The Pricing Calculator',
      'Transfer Appliance',
    ],
    answers: [0],
    why: 'Gemini Cloud Assist can look at logs, metrics and recent changes in your project and suggest likely causes.',
  },

  // 5.2 Programmatic access
  {
    station: 'programmatic-access',
    prompt:
      'A contractor must run gcloud commands from a locked-down laptop where nothing can be installed. What should they use?',
    options: [
      'Cloud Shell in the browser',
      'A service account key on a USB drive',
      'The Cloud Console mobile app only',
      'A Compute Engine VM with a public SSH port',
    ],
    answers: [0],
    why: 'Cloud Shell gives a browser terminal with the Google Cloud CLI installed and signed in as the user.',
  },
  {
    station: 'programmatic-access',
    prompt:
      'Developers want to test code that publishes to Pub/Sub in CI, with no cloud costs and no shared project. What should they use?',
    options: [
      'The Pub/Sub emulator, with PUBSUB_EMULATOR_HOST set in the CI job',
      'A production topic with a test prefix',
      'A mock that always returns success',
      'Cloud Tasks',
    ],
    answers: [0],
    why: 'The emulator runs locally and the client library talks to it when the host variable is set.',
  },
  {
    station: 'programmatic-access',
    prompt:
      'Three engineers run Terraform from their laptops, each with a local state file, and changes keep overwriting each other. What should you change?',
    options: [
      'Store the state in a versioned Cloud Storage backend and run Terraform from a pipeline or Infrastructure Manager',
      'Email the state file after each change',
      'Let only one engineer use Terraform',
      'Stop using Terraform and use the console',
    ],
    answers: [0],
    why: 'One shared, locked and versioned state, applied through a pipeline, stops conflicting changes.',
  },
  {
    station: 'programmatic-access',
    prompt:
      'A Python app runs on a laptop during development and on Cloud Run in production. How should it get Google credentials with no code change?',
    options: [
      'Use the client library with Application Default Credentials',
      'Put a key file path in the code',
      'Ask the user for their password',
      'Use an API key for all calls',
    ],
    answers: [0],
    why: 'ADC uses gcloud application-default credentials on the laptop and the attached service account on Cloud Run.',
  },
  {
    station: 'programmatic-access',
    prompt:
      'A script that calls a Google API gets HTTP 429 errors at peak times. What should the script do?',
    options: [
      'Retry with exponential backoff and jitter, and request a quota increase if needed',
      'Retry at once in a tight loop',
      'Ignore the errors',
      'Switch to a different region at random',
    ],
    answers: [0],
    why: '429 means too many requests. Backing off spreads the load; a tight loop makes it worse.',
  },
  {
    station: 'programmatic-access',
    prompt:
      'Which tool should you use to copy a local folder of images into a Cloud Storage bucket?',
    options: ['gcloud storage cp -r', 'bq load', 'kubectl cp', 'gcloud compute scp'],
    answers: [0],
    why: 'gcloud storage handles Cloud Storage objects. bq is for BigQuery, and kubectl is for Kubernetes.',
  },
  {
    station: 'programmatic-access',
    prompt:
      'A platform team runs everything on GKE and wants to manage Cloud SQL instances and buckets with the same Kubernetes YAML and GitOps flow. What fits?',
    options: [
      'Config Connector',
      'Cloud Shell Editor',
      'Deployment Manager templates',
      'Cloud Scheduler',
    ],
    answers: [0],
    why: 'Config Connector lets you manage Google Cloud resources as Kubernetes objects, so the GitOps flow covers them too.',
  },
];
