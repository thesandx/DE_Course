/**
 * Cloud Architect course, line 5: Managing implementation. Section 5 of the
 * exam guide, about 12.5% of the exam.
 *
 * Original text, written for this course. Edit it here; the rules are in
 * lib/course/gcp-architect/README.md.
 */

import type { GcpLine } from '@/types/gcp';

export const line: GcpLine = {
  slug: 'implementation',
  number: 5,
  title: 'Managing implementation',
  short: 'Implementation',
  weight: 12.5,
  hue: 5,
  intro:
    'Turning the design into running systems: how teams deploy apps and infrastructure, how APIs are managed, how code is tested, which tools move data and systems, and how you drive Google Cloud from code, the shell and Terraform.',
  boss: {
    title: 'The Launch Countdown',
    story:
      'Launch is in two weeks. The teams ask you how to ship, how to expose the API, how to test it and how to script the platform. Every wrong answer slips the date.',
  },
  stations: [
    {
      slug: 'advising-teams',
      code: '5.1',
      title: 'Advising development and operation teams',
      mission:
        'Cymbal Retail’s teams are ready to build. Advise them on how to deploy the apps and infrastructure, publish the product API to partners, test it at Black Friday scale, move the old data and use Gemini Cloud Assist day to day.',
      concepts: [
        {
          title: 'Deploying applications and infrastructure',
          body: "### Deployment strategies\n\n| Strategy | How it works | Good for |\n|---|---|---|\n| Recreate | Stop the old version, start the new one | Dev and test; downtime is fine |\n| Rolling | Replace instances a few at a time | Stateless apps, small risk |\n| Blue-green | Run the new version beside the old one, then switch all traffic | Instant rollback by switching back |\n| Canary | Send a small share of traffic to the new version, watch, then grow | Catch problems with few users affected |\n| A/B and traffic splitting | Split users by rule to compare versions | Product tests |\n\n### Where each one lives\n\n- **Managed instance groups**: rolling updates with «maxSurge» and «maxUnavailable», and canary updates with two instance templates.\n- **GKE**: Deployments roll by default; **Cloud Deploy** adds canary and blue-green steps for GKE and Cloud Run.\n- **Cloud Run**: every deploy makes a **revision**; split traffic by percent and use tags to test a revision before it takes traffic.\n- **App Engine**: versions with traffic splitting by IP or cookie.\n\n### Infrastructure deployment\n\n- Infrastructure is code (5.2): reviewed, planned and applied by a pipeline, never by hand in production.\n- Keep state remote and locked (a Cloud Storage backend), and run changes through the same review as app code.\n\n### Cloud Run releases, step by step\n\n1. Deploy the new revision with **no traffic** and a **tag**. The tag gives it its own URL for smoke tests.\n2. Move 5% of traffic to it, watch errors and latency, then 25%, 50%, 100%.\n3. Roll back by moving traffic to the previous revision. No rebuild, no redeploy.\n\n**Cloud Deploy** automates the same steps for Cloud Run and GKE: canary phases, a verification job after each phase, and an automatic rollback when verification fails.\n\n> [!trap] Exam traps\n> A rolling update when the question needs an instant, full rollback. Blue-green gives that: switch the traffic back.\n>\n> Deleting the old revision right after a release. Keep it, so rollback is a traffic change.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'test the new release on 5% of users first' | Canary, with Cloud Run traffic split or Cloud Deploy |\n| 'roll back in seconds, both versions ready' | Blue-green |\n| 'smoke test the new version on its own URL before users' | Cloud Run revision tag with no traffic |",
        },
        {
          title: 'API management with Apigee',
          body: "### Three ways to put an API in front of a backend\n\n| Product | What it is | Choose it when |\n|---|---|---|\n| **Apigee** | A full API management platform | APIs are a product: partners, developer portal, monetisation, analytics, complex policies, hybrid |\n| **API Gateway** | A light managed gateway | Simple, serverless APIs for Cloud Run or Cloud Functions with keys or JWT checks |\n| **Cloud Endpoints** | An older proxy based on ESPv2 | Existing setups; new designs prefer the two above |\n\n### API best practices\n\n- **Design first**: write the OpenAPI spec, review it, then build.\n- **Version** the API (v1, v2) and never break v1 users without notice. Run versions side by side behind the gateway or load balancer.\n- **Secure** it: OAuth 2.0 or JWT for users, API keys only to identify an app, mTLS for partners, and no secrets in URLs.\n- **Protect** the backend: quotas, spike arrest and rate limits per app, caching of common answers.\n- **Observe**: analytics on traffic, errors and latency per app and per partner.\n- **Publish**: a developer portal with docs and self-service keys.\n\n### Apigee words the exam uses\n\n- **API proxy**: the façade in front of a backend, with policies (security, quotas, transformation, caching).\n- **API product**: a bundle of proxies and limits that you offer to developers, such as \"Partner tier: 10,000 calls a day\".\n- **Developer app and key**: each partner app gets credentials tied to the products it subscribed to.\n- **Developer portal** (integrated or Drupal): documentation and self-service sign-up.\n- **Analytics** per app, product and partner; **monetisation** with rate plans.\n- **Apigee hybrid**: the runtime runs in your own Kubernetes clusters (on-premises or other clouds), managed from Google Cloud. Use it when the APIs must run near back ends that stay on-premises.\n- **Advanced API Security** finds risky proxies and abusive traffic.\n\n> [!trap] Exam traps\n> Building rate limits, keys and a partner portal into each microservice. That is what Apigee is for.\n>\n> API Gateway for a partner programme with tiers, a portal and monetisation. That is Apigee.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'partners, developer portal, monetise the API' | Apigee |\n| 'simple API in front of Cloud Run functions' | API Gateway |\n| 'API traffic must stay on-premises, managed from the cloud' | Apigee hybrid |\n| 'different limits for free and paid partners' | Apigee API products with quotas |",
        },
        {
          title: 'Testing frameworks, migration tooling and Gemini Cloud Assist',
          body: "### Testing at three levels\n\n- **Unit**: one function, fast, on each commit, in Cloud Build.\n- **Integration**: services together, against emulators (5.2) or a short-lived test project made by Terraform.\n- **Load**: real traffic shapes at and above the expected peak. Tools such as Locust, JMeter or k6 can run on GKE to make the load. Watch latency, errors and autoscaling, and quotas.\n\n### Migration and management tools\n\n| Moving | Tool |\n|---|---|\n| VMs from VMware, AWS or Azure | **Migrate to Virtual Machines** |\n| VMs into containers | **Migrate to Containers** |\n| Databases (MySQL, PostgreSQL, SQL Server, Oracle) | **Database Migration Service** |\n| Change data capture to BigQuery | **Datastream** |\n| Files from other clouds or on premises online | **Storage Transfer Service** |\n| Many TB with a slow link | **Transfer Appliance** |\n| Data warehouse | **BigQuery Migration Service** with SQL translation |\n| Discovery and planning | **Migration Center** |\n\n### Gemini Cloud Assist\n\n- An AI helper inside the console for the whole lifecycle: design (application design center), deploy, operate and optimise.\n- It answers questions about **your** resources, explains errors, writes gcloud and Terraform, runs **investigations** that look at logs and metrics to suggest a root cause, and suggests cost savings.\n- Treat its output like a colleague's: review it before you apply it.\n\n### Load tests that teach you something\n\n- Run the load from **many regions** with a distributed tool, against a **staging** environment sized like production, so you do not hurt real users.\n- Tell the teams who own shared dependencies before a large test, and raise quotas for it.\n- Record the **breaking point** and the first limit you hit: database connections, a quota, autoscaling speed, a third-party API.\n\n> [!trap] Exam traps\n> Testing only in production at launch. Load test before the peak, in an environment like production.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'will the site survive 10 times normal traffic?' | A load test before launch |\n| 'move 200 VMware VMs with little change' | Migrate to Virtual Machines |\n| 'find the first limit before the sale' | Distributed load test in a production-like staging environment |",
        },
      ],
      keyPoints: [
        {
          point:
            'Pick the deployment strategy by risk: rolling for small risk, canary to test on a few users, blue-green for instant rollback.',
          check: {
            type: 'match',
            prompt: 'Match each need to the deployment strategy.',
            pairs: [
              ['Switch everyone back in seconds if the release fails', 'Blue-green'],
              ['Try the release on 5% of users and watch the errors', 'Canary'],
              ['Replace a few instances at a time with no extra cost', 'Rolling update'],
              ['A test environment where downtime does not matter', 'Recreate'],
            ],
            why: 'Each strategy trades cost and complexity against risk and rollback speed.',
          },
        },
        {
          point:
            'Apigee is full API management (partners, portal, analytics, monetisation); API Gateway is a light gateway for serverless backends.',
          check: {
            type: 'choice',
            prompt:
              'Cymbal Retail will sell access to its product catalogue API to 300 partners, with usage plans, a developer portal and traffic analytics. What should it use?',
            options: [
              'Apigee',
              'API Gateway',
              'A Cloud Run service with its own key table',
              'Cloud Armor',
            ],
            answers: [0],
            why: 'Partners, a portal, usage plans and analytics are API management. Apigee does all of them; API Gateway does not have a portal or monetisation.',
          },
        },
        {
          point:
            'Test at every level: unit on each commit, integration with emulators, load before the peak. Use the migration tool built for each kind of thing you move.',
          check: {
            type: 'match',
            prompt: 'Match each migration to its tool.',
            pairs: [
              ['300 VMware VMs to Compute Engine', 'Migrate to Virtual Machines', 'compute-engine'],
              [
                'A PostgreSQL database to Cloud SQL with little downtime',
                'Database Migration Service',
                'dms',
              ],
              ['500 TB of files over a slow link', 'Transfer Appliance', 'transfer-appliance'],
              ['Files in an Amazon S3 bucket', 'Storage Transfer Service', 'storage-transfer'],
            ],
            why: 'Each tool is built for one kind of move. The right one is usually the managed tool named for that source.',
          },
        },
      ],
    },
    {
      slug: 'programmatic-access',
      code: '5.2',
      title: 'Interacting with Google Cloud programmatically',
      mission:
        'Altostrat Media’s engineers click through the console for everything, and no two environments match. Move them to the shell, the SDK, emulators, Terraform and the client libraries, with safe credentials.',
      concepts: [
        {
          title: 'Cloud Shell, Cloud Code and the SDK',
          body: "### Cloud Shell\n\n- A free Linux VM in the browser with **gcloud, bq, kubectl, Terraform, git** and more already installed, and signed in as you.\n- A **5 GB home folder** that stays between sessions; the rest of the VM resets.\n- **Cloud Shell Editor**: a code editor in the browser, on the same VM.\n- Good for admin work, labs and quick scripts. Not for long jobs or production workloads.\n\n### Cloud Code\n\n- Plugins for VS Code and JetBrains IDEs (and built into Cloud Shell Editor).\n- Helps write and run apps for Cloud Run and GKE, with Kubernetes YAML help, local runs and debugging.\n\n### The Google Cloud CLI\n\n| Tool | For |\n|---|---|\n| «gcloud» | Most services: Compute Engine, IAM, GKE, Cloud Run, networking and more |\n| «gcloud storage» | Cloud Storage buckets and objects (the newer, faster tool; «gsutil» is the older one) |\n| «bq» | BigQuery datasets, tables, loads and queries |\n| «kubectl» | Kubernetes objects inside a GKE cluster |\n\n- **Configurations** («gcloud config configurations») keep the project, region and account for each environment apart.\n- Add «--format» and «--filter» to get output that scripts can read.\n\n### Copy and sync data with gcloud storage\n\n- «gcloud storage cp» copies files and folders, in parallel, with resumable uploads.\n- «gcloud storage rsync» compares source and destination and copies **only what changed**. Add «--recursive», and «--delete-unmatched-destination-objects» to remove files that were deleted at the source. A rerun after a failure copies only what is still missing.\n- For very large or scheduled copies between clouds or from on-premises file systems, use **Storage Transfer Service** (managed, with agents for file systems) instead of a script on a VM.\n\n> [!trap] Exam traps\n> Running a 6-hour batch job in Cloud Shell. Sessions end when idle; use a VM, Cloud Run jobs or Batch.\n>\n> Copying a whole bucket again every night with cp. Use rsync, or Storage Transfer Service, to move only the changes.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'run gcloud with no install on a locked laptop' | Cloud Shell |\n| 'copy a folder of files to a bucket' | «gcloud storage cp -r» |\n| 'mirror a bucket nightly, only changes, deletes too' | gcloud storage rsync --recursive --delete-unmatched-destination-objects |",
        },
        {
          title: 'Emulators and Infrastructure as Code',
          body: "### Local emulators\n\n- The Google Cloud CLI ships emulators for **Pub/Sub, Bigtable, Spanner, Firestore and Datastore**: «gcloud beta emulators pubsub start» and so on.\n- Set the emulator's host variable (for example «PUBSUB_EMULATOR_HOST»), and the client library talks to the emulator, not the real service.\n- Fast, free, offline tests in CI. They do not copy every limit and feature, so test against the real service before release.\n\n### Infrastructure as Code\n\n- Describe projects, networks, IAM and services in files, review them in Git, and apply them by pipeline.\n- **Terraform** with the Google provider is the most common tool. The flow is «terraform init», «plan», «apply».\n- **State**: keep it in a Cloud Storage bucket with versioning, so a team shares one state and can lock it.\n- **Modules**: reuse a tested building block (for example a project factory or a secure network).\n- **Infrastructure Manager** runs Terraform for you on Google Cloud, with state, logs and IAM handled.\n- **Config Connector** manages Google Cloud resources as Kubernetes objects, for teams that live in GKE.\n- **Policy as code** checks plans before they apply.\n\n> [!trap] Exam traps\n> Keeping Terraform state on one engineer's laptop. Use a shared, versioned remote backend.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'test Pub/Sub code in CI with no cloud cost' | The Pub/Sub emulator |\n| 'every environment built the same way, reviewed in Git' | Terraform, run by a pipeline or Infrastructure Manager |",
        },
        {
          title: 'Accessing Google APIs and the client libraries',
          body: "### Use the client libraries\n\n- **Cloud Client Libraries** exist for Python, Java, Go, Node.js, C#, Ruby, PHP and C++. They handle retries, paging, auth and the wire format for you.\n- Prefer them to raw REST calls. Use the older Google API client libraries only where no Cloud Client Library exists.\n\n### Authenticate the safe way\n\n- **Application Default Credentials (ADC)**: the library finds credentials by itself. On Google Cloud it uses the attached service account; on a laptop it uses «gcloud auth application-default login».\n- No key files in code. Outside Google Cloud, use **Workload Identity Federation**.\n- **API keys** identify a project for a few public APIs; they do not prove who the user is. Restrict them to APIs and to referrers or IPs.\n\n### Call APIs well\n\n- **Retry** errors that can pass (429, 503) with **exponential backoff and jitter**. Do not retry a 400.\n- Stay inside **quotas**; ask for more ahead of a launch.\n- **Page** through long lists; **batch** small calls where the API allows it.\n- Reach Google APIs from VMs with no public IP through **Private Google Access** or **Private Service Connect**.\n\n### Retries need idempotency\n\n- A retried write can run twice. Make writes **idempotent**: send a client-made request id, use a deterministic object or row key, or deduplicate in the consumer.\n- The client libraries already retry the right codes with exponential backoff and jitter. Do not wrap them in a second, tighter loop.\n- Set a **deadline** on each call, and stop retrying when it passes.\n\n### Quotas and many tenants\n\n- Quotas apply per project (and per region for some services). One noisy customer on a shared project can use the quota of everyone.\n- **Isolate tenants**: put large or premium tenants in their own projects, each with its own service account and quota, and enforce **per-tenant rate limits** in the app or in Apigee.\n- The **quota project** (set with «--billing-project» or the client options) decides which project's quota and bill a call uses.\n- A bigger quota on one shared project only moves the wall.\n\n> [!trap] Exam traps\n> Retrying a failed call at once in a tight loop. That turns a short blip into an overload. Back off.\n>\n> Asking for the largest quota on one shared project to stop cross-tenant 429 errors. Isolate tenants by project and rate-limit each one.\n>\n> Retrying every error at once. It adds load and creates duplicates.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'the app should get credentials with no code change on each platform' | Application Default Credentials |\n| 'calls fail with 429 at peak' | Exponential backoff, and a quota increase |\n| 'retries create duplicate records' | Idempotent writes with client-made keys |\n| 'one tenant’s spike causes 429s for all' | Separate projects and quotas per tenant tier, plus per-tenant limits |",
        },
      ],
      keyPoints: [
        {
          point:
            'Cloud Shell gives a ready, signed-in shell with a 5 GB home; gcloud, gcloud storage, bq and kubectl each cover their own services.',
          check: {
            type: 'match',
            prompt: 'Match each task to the tool.',
            pairs: [
              ['Load a CSV file into a BigQuery table', 'bq', 'bigquery'],
              ['Copy files into a bucket', 'gcloud storage', 'cloud-storage'],
              ['Create a GKE cluster', 'gcloud', 'gke'],
              ['Scale a Deployment inside the cluster', 'kubectl'],
            ],
            why: 'gcloud manages the cluster as a resource; kubectl talks to Kubernetes inside it. bq is BigQuery’s own tool, and gcloud storage handles Cloud Storage.',
          },
        },
        {
          point:
            'Test with emulators locally and in CI; build every environment with Terraform from Git, with remote state.',
          check: {
            type: 'order',
            prompt: 'Put the Terraform change in order.',
            steps: [
              'Change the .tf files on a branch and open a pull request',
              'The pipeline runs terraform plan and a policy check',
              'A reviewer approves the plan',
              'The pipeline runs terraform apply with the shared remote state',
            ],
            why: 'The plan is reviewed before anything changes, and one shared state stops two people changing the same thing at once.',
          },
        },
        {
          point:
            'Use the Cloud Client Libraries with Application Default Credentials, retry with exponential backoff, and keep keys out of code.',
          check: {
            type: 'choice',
            prompt:
              'A Cloud Run service must write to Cloud Storage. How should the code get its credentials?',
            options: [
              'Use the client library with Application Default Credentials and attach a service account with only the needed role',
              'Download a service account key and put it in the container image',
              'Use an API key in the request URL',
              'Use the developer’s own gcloud login',
            ],
            answers: [0],
            why: 'ADC finds the attached service account with no code or key. A key in an image can leak, and API keys do not authorise writes to buckets.',
          },
        },
        {
          point:
            'Retries need idempotent writes. One noisy tenant on a shared project uses everyone’s quota: isolate big tenants in their own projects and rate-limit each tenant.',
          check: {
            type: 'choice',
            prompt:
              'Retries in a busy backend sometimes create duplicate orders, and a key file is baked into its image. What should the team do? Choose two.',
            options: [
              'Make writes idempotent with a client-made request id',
              'Use Application Default Credentials with an attached or federated identity, and remove the key file',
              'Retry every error at once in a tight loop',
              'Raise every quota to the maximum',
            ],
            answers: [0, 1],
            why: 'Idempotent writes make a retry safe, and ADC with an attached or federated identity removes the long-lived key. Tight retry loops add load, and bigger quotas do not fix duplicates.',
          },
        },
      ],
    },
  ],
};
