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
  // Deeper scenario questions, added after the 100-question review
  {
    station: 'programmatic-access',
    prompt:
      'A nightly job mirrors a 6 TB landing bucket with millions of objects into a curated bucket. Only changed objects should be copied, objects deleted at the source must disappear at the destination, and a failed run must resume without copying everything again. Which command fits?',
    options: [
      'gcloud storage rsync --recursive --delete-unmatched-destination-objects from the source to the destination',
      'gcloud storage cp --recursive of the whole bucket every night',
      'gcloud compute scp of each file through a VM',
      'bq extract into BigQuery and back out',
    ],
    answers: [0],
    why: 'rsync compares the two sides and copies only differences, in parallel, and the flag removes objects deleted at the source. A full copy each night wastes time and leaves stale files.',
  },
  {
    station: 'programmatic-access',
    prompt:
      'A Java backend calls Cloud Storage, Pub/Sub and AI APIs at high volume. Under load it sees 429 and 503 errors, it retries at once and sometimes creates duplicate records, and a key file is baked into its image. What should you advise? Choose three.',
    options: [
      'Make writes idempotent with client-made keys or deduplication',
      'Use the client libraries’ retries with exponential backoff and jitter for retryable codes',
      'Use Application Default Credentials with an attached or federated identity, and remove the key file',
      'Raise every quota to the maximum so throttling stops',
      'Retry in another region to use a different quota',
    ],
    answers: [0, 1, 2],
    why: 'Idempotency makes retries safe, backoff with jitter eases the pressure that causes 429s, and ADC removes the long-lived key. Bigger quotas only move the wall, and region hopping breaks data rules.',
  },
  {
    station: 'programmatic-access',
    prompt:
      'A SaaS platform sends all calls to Vision, Translation and Gemini through one service account in one project. When two large tenants spike, every other tenant gets 429 errors, even with retries. What change isolates tenants?',
    options: [
      'Split tenants into projects by tier, each with its own service account and quota, and enforce per-tenant rate limits',
      'Add longer retries with backoff',
      'Ask for the largest quota on the shared project',
      'Put Apigee quotas in front but keep one backend project',
    ],
    answers: [0],
    why: 'Quotas are per project, so separate projects give the big tenants their own limits, and per-tenant limits stop one tenant using another’s share. Retries and a larger shared quota still let the spike starve others.',
  },
  {
    station: 'programmatic-access',
    prompt:
      'Developers want to test Pub/Sub and Firestore code in CI with no cloud cost and no network access. What should they use?',
    options: [
      'The Pub/Sub and Firestore emulators, with the emulator host variables set in the test job',
      'A shared test project used by every pipeline run',
      'Mock objects for every API call written by hand',
      'The production project with a test prefix',
    ],
    answers: [0],
    why: 'The emulators run locally and the client libraries talk to them through the host variables. Shared or production projects cost money and risk side effects.',
  },
  {
    station: 'programmatic-access',
    prompt:
      'A team keeps Terraform state on one engineer’s laptop, and two people applied conflicting changes last week. What should change?',
    options: [
      'Store the state in a versioned Cloud Storage backend with locking, and apply only from a pipeline',
      'Email the state file after each change',
      'Keep a copy of the state on every laptop',
      'Stop using Terraform and use the console',
    ],
    answers: [0],
    why: 'A shared, versioned remote backend with locking gives one source of truth and stops two applies at once. Applying from a pipeline adds review and a record.',
  },
  {
    station: 'programmatic-access',
    prompt:
      'An app runs on Compute Engine, Cloud Run and a developer laptop, and must get credentials without code changes in each place. Which mechanism fits?',
    options: [
      'Application Default Credentials',
      'A key file path set in each environment',
      'A username and password in the code',
      'An API key for every call',
    ],
    answers: [0],
    why: 'ADC finds the attached service account on Google Cloud and the developer’s own login on a laptop, with no change to the code. Keys and passwords in code are the risk to remove.',
  },
  {
    station: 'advising-teams',
    prompt:
      'A company exposes APIs to 300 partners with free and paid tiers, needs a developer portal with self-service keys, and wants analytics per partner. Some back ends stay on-premises and the API traffic must be processed there. What should it use? Choose two.',
    options: [
      'Apigee with API products for each tier, developer apps and a portal',
      'Apigee hybrid, so the runtime runs on-premises near those back ends',
      'API Gateway with one key for all partners',
      'Rate limits written into each microservice',
      'A public load balancer with no API layer',
    ],
    answers: [0, 1],
    why: 'Apigee provides products, keys, quotas, a portal and analytics, and Apigee hybrid runs the runtime where the back ends are. API Gateway lacks tiers, portals and monetisation.',
  },
  {
    station: 'advising-teams',
    prompt:
      'A team wants to test a new Cloud Run revision with smoke tests on its own URL before any user traffic reaches it, then shift traffic gradually. What should it do? Choose two.',
    options: [
      'Deploy the revision with no traffic and a tag, and run smoke tests on the tag URL',
      'Move traffic in steps, such as 5%, 25% and 100%, watching errors and latency',
      'Delete the previous revision as soon as the new one deploys',
      'Deploy to a new service name and change DNS at once',
      'Send all traffic to the new revision and roll back if users complain',
    ],
    answers: [0, 1],
    why: 'Tags give a private URL for checks, and a gradual traffic split limits the blast radius. Keeping the old revision makes rollback a traffic change.',
  },
  {
    station: 'advising-teams',
    prompt:
      'A company expects ten times normal traffic at a product launch. Which load test plan is best?',
    options: [
      'A distributed test from several regions against a staging environment like production, ramping above the peak, after telling owners of shared dependencies and raising quotas',
      'A single laptop running a script against production on launch day',
      'Unit tests with more cases',
      'Wait and watch the real launch',
    ],
    answers: [0],
    why: 'A realistic, distributed test above the peak finds the first limit safely. One laptop cannot create the load, and testing in production on the day risks users.',
  },
  {
    station: 'advising-teams',
    prompt:
      'Developers want an AI helper in the Google Cloud console that explains errors on their resources, writes gcloud commands and suggests likely causes from logs and metrics. What should they use?',
    options: [
      'Gemini Cloud Assist',
      'Cloud Shell alone',
      'The Cloud Vision API',
      'A partner model from Model Garden with no access to the project',
    ],
    answers: [0],
    why: 'Gemini Cloud Assist works inside the console with context about your resources, and runs investigations from logs and metrics. Its output is reviewed before anyone applies it.',
  },
  {
    station: 'advising-teams',
    prompt:
      'A team needs an instant, complete rollback, with both versions ready at the same time. Which deployment strategy fits?',
    options: ['Blue-green', 'Rolling update', 'Recreate', 'A/B test'],
    answers: [0],
    why: 'Blue-green keeps the old version running beside the new one, so rollback is a single traffic switch. A rolling update would need to roll every instance back.',
  },
  {
    station: 'advising-teams',
    prompt:
      'A team is migrating a data warehouse from another vendor to BigQuery and has thousands of SQL scripts. What helps most with the scripts?',
    options: [
      'BigQuery Migration Service with batch SQL translation',
      'Rewriting every script by hand',
      'Running the old warehouse in a VM next to BigQuery',
      'Database Migration Service',
    ],
    answers: [0],
    why: 'The BigQuery Migration Service translates SQL dialects in batch and interactively. Database Migration Service moves operational databases, not warehouse SQL.',
  },
];
