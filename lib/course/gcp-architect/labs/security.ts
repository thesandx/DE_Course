/**
 * Hands-on labs for line 3, "Designing for security and compliance". One lab
 * per station. The shape and the rules are in lib/course/gcp/README.md >
 * Hands-on labs.
 */

import type { GcpLab } from '@/types/gcp';

export const LABS: readonly GcpLab[] = [
  {
    station: 'security-design',
    title: 'Least privilege, your own keys, IAP and a trusted image',
    scenario:
      'A payments firm hardens a new project. A reporting job may read one bucket and nothing else, the data is encrypted with a key the firm controls, engineers reach VMs with no public IP, and images are scanned before they run.',
    minutes: 50,
    apis: [
      'iam.googleapis.com',
      'cloudkms.googleapis.com',
      'secretmanager.googleapis.com',
      'storage.googleapis.com',
      'compute.googleapis.com',
      'iap.googleapis.com',
      'artifactregistry.googleapis.com',
      'containerscanning.googleapis.com',
    ],
    vars: {
      BUCKET: 'pca31-$PROJECT_ID',
      SA: 'pca31-reader@$PROJECT_ID.iam.gserviceaccount.com',
      KEY: 'projects/$PROJECT_ID/locations/us-central1/keyRings/pca31-ring/cryptoKeys/pca31-key',
      IMAGE: 'us-central1-docker.pkg.dev/$PROJECT_ID/pca31-repo/hello:v1',
    },
    creates: [
      'Service account «pca31-reader» and custom role «pca31_auditor»',
      'A project role for «pca31-reader» with the condition «pca31-two-hours»',
      'Bucket «pca31-<project id>» encrypted with key «pca31-key» in key ring «pca31-ring»',
      'Secret «pca31-db-password»',
      'VM «pca31-vm» with no external IP, and firewall rule «pca31-allow-iap»',
      'Artifact Registry repository «pca31-repo» with one image',
    ],
    cost: 'About $0.40: one image scan, a short-lived e2-micro VM, and a key version for part of a month. Key rings cannot be deleted, but an empty one costs nothing.',
    freeTier: [
      'Secret Manager includes 6 active secret versions free each month.',
      'Automatic vulnerability scanning bills per image pushed while the API is on; the cleanup turns it off.',
    ],
    files: [],
    steps: [
      {
        title: 'Grant one job access to one bucket',
        body: 'A service account for the reporting job gets a read role on one bucket, not on the project. A custom role gives auditors exactly two permissions. Grant to groups in real life; here a service account stands in.',
        concepts: [1],
        console:
          '1. **IAM & Admin** > **Service accounts** > **Create**: «pca31-reader». Skip the project roles. Done.\n2. **Cloud Storage** > **Create bucket**: «pca31-» plus your project ID, «us-central1», uniform access. Open it > **Permissions** > **Grant access**: the service account, role **Storage Object Viewer**.\n3. **IAM & Admin** > **Roles** > **Create role**: title «PCA31 auditor», ID «pca31_auditor», add «resourcemanager.projects.get» and «storage.buckets.list». Create.',
        shell: `gcloud iam service-accounts create pca31-reader --display-name="Report reader"
gcloud storage buckets create gs://$BUCKET --location=us-central1 --uniform-bucket-level-access
gcloud storage buckets add-iam-policy-binding gs://$BUCKET \\
  --member=serviceAccount:$SA --role=roles/storage.objectViewer
gcloud iam roles create pca31_auditor --project=$PROJECT_ID --title="PCA31 auditor" \\
  --permissions=resourcemanager.projects.get,storage.buckets.list --stage=GA
gcloud projects get-iam-policy $PROJECT_ID --flatten=bindings \\
  --filter="bindings.members:pca31-reader" --format="value(bindings.role)"`,
        check:
          'The last command prints nothing: the service account has no role on the project, only Storage Object Viewer on the one bucket.',
        see: '**Cloud Storage** > «pca31-…» > **Permissions** lists the service account. **IAM & Admin** > **Roles** lists «PCA31 auditor» with two permissions.',
      },
      {
        title: 'Encrypt with your own key, and keep a secret',
        body: 'With a customer-managed key, you can rotate it and cut off all access by disabling it. Cloud Storage uses the key through its service agent, which needs the encrypter role. Passwords go to Secret Manager, never into code.',
        concepts: [2],
        console:
          '1. **Security** > **Key Management** > **Create key ring**: «pca31-ring», region «us-central1». Then **Create key**: «pca31-key», symmetric encrypt/decrypt, rotation 90 days.\n2. In the bucket > **Configuration** > **Encryption** > **Edit**: **Cloud KMS key** «pca31-key». Accept the prompt to grant the service agent. Save. Upload any file.\n3. **Security** > **Secret Manager** > **Create secret**: «pca31-db-password», any value. Create.',
        shell: `gcloud kms keyrings create pca31-ring --location=us-central1
gcloud kms keys create pca31-key --keyring=pca31-ring --location=us-central1 --purpose=encryption
gcloud storage service-agent --authorize-cmek=$KEY
gcloud storage buckets update gs://$BUCKET --default-encryption-key=$KEY
echo "quarterly report" > report.txt && gcloud storage cp report.txt gs://$BUCKET/
gcloud storage objects describe gs://$BUCKET/report.txt --format="value(kms_key)"
printf "change-me-now" | gcloud secrets create pca31-db-password --data-file=- --replication-policy=automatic
gcloud secrets versions access latest --secret=pca31-db-password`,
        check:
          'The object shows «pca31-key» as its key. The secret returns its value only to callers with the Secret Accessor role.',
        see: '**Key Management** > «pca31-ring» > «pca31-key» shows version 1 as **Enabled**. The object’s details in **Cloud Storage** show **Encryption: Customer-managed key**.',
      },
      {
        title: 'Reach a private VM through IAP',
        body: 'The VM has no external IP. IAP checks who you are, then carries SSH from its own range. The firewall admits only that range.',
        concepts: [3],
        console:
          '1. **Compute Engine** > **Create instance**: «pca31-vm», «us-central1-a», «e2-micro». Under **Networking**, set the network interface **External IPv4 address** to **None**. Create.\n2. **VPC network** > **Firewall** > **Create**: «pca31-allow-iap», source «35.235.240.0/20», TCP 22.\n3. In **VM instances**, click **SSH** next to «pca31-vm». The browser window connects through IAP.',
        shell: `gcloud compute instances create pca31-vm --zone=us-central1-a --machine-type=e2-micro \\
  --no-address --image-family=debian-12 --image-project=debian-cloud --shielded-secure-boot
gcloud compute firewall-rules create pca31-allow-iap --network=default \\
  --allow=tcp:22 --source-ranges=35.235.240.0/20
sleep 30
gcloud compute ssh pca31-vm --zone=us-central1-a --tunnel-through-iap \\
  --command="hostname; curl -s -m 5 https://www.google.com > /dev/null && echo internet || echo no internet"`,
        check:
          'SSH works with no public IP. The VM prints «no internet»: with no external IP and no Cloud NAT, it cannot reach the internet, which is what you want for a locked-down host.',
        see: '**Compute Engine** > **VM instances** shows «pca31-vm» with no **External IP**. **Security** > **Identity-Aware Proxy** > **SSH and TCP resources** lists the VM.',
      },
      {
        title: 'Scan an image before it can run',
        body: 'Artifact Registry scans each pushed image for known vulnerabilities. Binary Authorization would then admit only images that passed and were signed.',
        concepts: [4],
        console:
          '1. **Artifact Registry** > **Create repository**: «pca31-repo», Docker, «us-central1». Create.\n2. Push the image from Cloud Shell (the console has no push button).\n3. Open the image > **Vulnerabilities** tab. The scan takes a few minutes.',
        shell: `gcloud artifacts repositories create pca31-repo --repository-format=docker --location=us-central1
gcloud auth configure-docker us-central1-docker.pkg.dev --quiet
docker pull us-docker.pkg.dev/cloudrun/container/hello
docker tag us-docker.pkg.dev/cloudrun/container/hello $IMAGE
docker push $IMAGE
sleep 120
gcloud artifacts docker images describe $IMAGE --show-package-vulnerability | head -30`,
        check:
          'The output lists vulnerabilities by severity, or none. In a pipeline, a critical finding fails the build, and Binary Authorization blocks any image without the right attestation. For AI apps, Model Armor screens prompts and responses in the same spirit.',
        see: '**Artifact Registry** > «pca31-repo» > «hello» > the image digest > **Vulnerabilities** lists the findings.',
      },
      {
        title: 'Give access that ends by itself',
        body: 'In a real organisation the member would be an Active Directory group, synced by GCDS, and people would sign in through SSO. Here the service account stands in. Production write access should expire: an IAM Condition with an end time does that with no clean-up job, and Privileged Access Manager adds a request and an approval on top.',
        concepts: [5],
        console:
          '1. **IAM & Admin** > **IAM** > **Grant access**: the «pca31-reader» service account, role **Storage Object Viewer**.\n2. Click **Add IAM condition**: title «pca31-two-hours». In the condition builder, choose an expiry date and time two hours from now. Save.\n3. Open **IAM & Admin** > **Privileged Access Manager** to see where approved, time-bound requests are set up for people.',
        shell:
          'EXPIRY=$(date -u -d "+2 hours" +%Y-%m-%dT%H:%M:%SZ)\ngcloud projects add-iam-policy-binding $PROJECT_ID \\\n  --member=serviceAccount:$SA --role=roles/storage.objectViewer \\\n  --condition="expression=request.time < timestamp(\'$EXPIRY\'),title=pca31-two-hours"\ngcloud projects get-iam-policy $PROJECT_ID --flatten=bindings \\\n  --filter="bindings.condition.title:pca31-two-hours" \\\n  --format="table(bindings.role,bindings.condition.expression)"',
        check:
          'The binding shows the role with its end time. After two hours the grant stops working, and nobody has to remember to remove it.',
        see: '**IAM & Admin** > **IAM** shows the role for «pca31-reader» with a condition icon; the condition shows the expiry.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the VM, the repository and the secret',
        body: 'Turn off automatic scanning too, so later pushes in this project are not billed.',
        concepts: [],
        console:
          '1. **VM instances**: delete «pca31-vm». **Firewall**: delete «pca31-allow-iap».\n2. **Artifact Registry**: delete «pca31-repo».\n3. **Secret Manager**: delete «pca31-db-password».\n4. **APIs & Services**: disable **Container Scanning API**.',
        shell: `gcloud compute instances delete pca31-vm --zone=us-central1-a --quiet
gcloud compute firewall-rules delete pca31-allow-iap --quiet
gcloud artifacts repositories delete pca31-repo --location=us-central1 --quiet
gcloud secrets delete pca31-db-password --quiet
gcloud services disable containerscanning.googleapis.com`,
        see: '**Compute Engine**, **Artifact Registry** and **Secret Manager** list nothing named «pca31».',
      },
      {
        title: 'Delete the bucket, then destroy the key',
        body: 'Delete the data first: once the key is destroyed, data encrypted with it can never be read again. Key rings cannot be deleted, so destroy the key version.',
        concepts: [],
        console:
          '1. **Cloud Storage**: delete «pca31-…».\n2. **Key Management** > «pca31-ring» > «pca31-key»: on version 1, **Destroy**.\n3. **IAM & Admin** > **Service accounts**: delete «pca31-reader». **Roles**: delete «PCA31 auditor».',
        shell: `gcloud storage rm --recursive gs://$BUCKET
gcloud kms keys versions destroy 1 --key=pca31-key --keyring=pca31-ring --location=us-central1
gcloud projects remove-iam-policy-binding $PROJECT_ID \\
  --member=serviceAccount:$SA --role=roles/storage.objectViewer --all
gcloud iam service-accounts delete $SA --quiet
gcloud iam roles delete pca31_auditor --project=$PROJECT_ID --quiet`,
        see: '**Key Management** > «pca31-key» shows version 1 as **Scheduled for destruction**.',
      },
    ],
    verify: `gcloud compute instances list --format="value(name)" | grep pca31 || echo "No pca31 VM left"
gcloud storage ls | grep pca31 || echo "No pca31 bucket left"
gcloud kms keys versions list --key=pca31-key --keyring=pca31-ring --location=us-central1 --filter="state=ENABLED" --format="value(name)" | grep pca31 || echo "No enabled pca31 key version left"
gcloud iam service-accounts list --format="value(email)" | grep pca31 || echo "No pca31 service account left"`,
    verifyConsole:
      '1. **Compute Engine** and **Artifact Registry**: nothing named «pca31».\n2. **Cloud Storage** and **Secret Manager**: nothing named «pca31».\n3. **Key Management** > «pca31-key»: no version **Enabled**.\n4. **IAM & Admin** > **Service accounts** and **Roles**: no «pca31» entry left.',
  },
  {
    station: 'compliance',
    title: 'Find card data and keep audit logs you can prove',
    scenario:
      'An online shop must pass a PCI DSS audit. Card numbers have leaked into support tickets, and the auditor wants a year of tamper-proof logs. You find and mask the card data, turn on data access logs and export audit logs to a bucket.',
    minutes: 30,
    apis: ['dlp.googleapis.com', 'logging.googleapis.com', 'storage.googleapis.com'],
    vars: { BUCKET: 'pca32-audit-$PROJECT_ID' },
    creates: ['Bucket «pca32-audit-<project id>» for audit logs', 'Log sink «pca32-audit-sink»'],
    cost: 'Free in practice: content inspection of a few lines is inside the free tier, and the exported logs are tiny.',
    freeTier: [
      'Sensitive Data Protection inspects up to 1 GB of content a month at no charge with the content methods.',
      'Admin Activity audit logs are always on and free; Data Access logs count as normal log volume.',
    ],
    files: [
      {
        name: 'inspect.json',
        about: 'A support ticket with a card number, an email and a phone number',
        content: `{
  "item": {
    "value": "Ticket 4471: customer Jane Doe paid with card 4111 1111 1111 1111. Reach her at jane.doe@mailbox.test or +1 650 555 0134."
  },
  "inspectConfig": {
    "infoTypes": [
      { "name": "CREDIT_CARD_NUMBER" },
      { "name": "EMAIL_ADDRESS" },
      { "name": "PHONE_NUMBER" }
    ],
    "includeQuote": true
  }
}`,
      },
      {
        name: 'deidentify.json',
        about: 'Mask all but the last four digits of any card number',
        content: `{
  "item": {
    "value": "Ticket 4471: customer Jane Doe paid with card 4111 1111 1111 1111."
  },
  "inspectConfig": {
    "infoTypes": [{ "name": "CREDIT_CARD_NUMBER" }]
  },
  "deidentifyConfig": {
    "infoTypeTransformations": {
      "transformations": [
        {
          "infoTypes": [{ "name": "CREDIT_CARD_NUMBER" }],
          "primitiveTransformation": {
            "characterMaskConfig": { "maskingCharacter": "#", "numberToMask": 15 }
          }
        }
      ]
    }
  }
}`,
      },
    ],
    steps: [
      {
        title: 'Match each rule to its duty',
        body: 'Answer first. (a) A US clinic stores patient records. (b) A game for nine-year-olds in the US. (c) EU customers ask to be forgotten. (d) A government says its data must stay in the country.',
        concepts: [1],
        check:
          '(a) HIPAA: sign a Business Associate Agreement with Google and use covered products. (b) COPPA: verifiable parental consent and minimal data. (c) GDPR: erase on request, and know where every copy is. (d) Sovereignty: Assured Workloads or a resource location policy, and keys held under your control.',
      },
      {
        title: 'Find card data where it should not be',
        body: 'Card numbers in tickets pull the ticket system into PCI scope. Sensitive Data Protection finds them by type, with a likelihood for each finding.',
        concepts: [2],
        console:
          '1. **Security** > **Sensitive Data Protection** > **Inspection** shows the jobs and templates for stored data; for a quick test, use the API from Cloud Shell.\n2. Run the commands from the Cloud Shell tab.',
        shell: `curl -s -X POST \\
  -H "Authorization: Bearer $(gcloud auth print-access-token)" \\
  -H "Content-Type: application/json" \\
  "https://dlp.googleapis.com/v2/projects/$PROJECT_ID/locations/global/content:inspect" \\
  -d @inspect.json | grep -E '"name"|"quote"|"likelihood"'`,
        check:
          'It finds a CREDIT_CARD_NUMBER, an EMAIL_ADDRESS and a PHONE_NUMBER, each with the quote and a likelihood such as VERY_LIKELY.',
        see: '**APIs & Services** > **Sensitive Data Protection (DLP)** > **Metrics** shows the request.',
      },
      {
        title: 'Mask the card number',
        body: 'De-identifying the text keeps the ticket useful and takes it out of PCI scope. Real systems would tokenise card data before it reaches any app outside the payment service.',
        concepts: [2],
        console: '1. Run the command from the Cloud Shell tab.',
        shell: `curl -s -X POST \\
  -H "Authorization: Bearer $(gcloud auth print-access-token)" \\
  -H "Content-Type: application/json" \\
  "https://dlp.googleapis.com/v2/projects/$PROJECT_ID/locations/global/content:deidentify" \\
  -d @deidentify.json | grep '"value"'`,
        check:
          'The ticket now reads «… paid with card ###############1111»: the first 15 characters, spaces included, are masked.',
        see: '**APIs & Services** > **Sensitive Data Protection (DLP)** > **Metrics** shows a second request.',
      },
      {
        title: 'Turn on data access logs',
        body: 'Admin Activity logs are always on. Logs of who read data are off by default for most services; an auditor of card or health data will ask for them.',
        concepts: [3],
        console:
          '1. **IAM & Admin** > **Audit Logs**. Filter for **Google Cloud Storage**, tick it.\n2. In the panel, tick **Data Read** and **Data Write**. Save.',
        check:
          'Cloud Storage shows Data Read and Data Write as enabled. Reads of objects are now logged.',
        see: '**IAM & Admin** > **Audit Logs** shows ticks under **Data Read** and **Data Write** for Google Cloud Storage.',
      },
      {
        title: 'Export audit logs to locked-down storage',
        body: 'A sink copies matching logs to a destination. In a real organisation you create it at the organisation level with child projects included; here a project sink shows the same steps.',
        concepts: [3],
        console:
          '1. **Cloud Storage**: create bucket «pca32-audit-» plus your project ID in «us-central1».\n2. **Logging** > **Log Router** > **Create sink**: name «pca32-audit-sink», destination **Cloud Storage bucket** «pca32-audit-…», inclusion filter from the Cloud Shell tab. Create.\n3. Open **Logs Explorer** and run the query «logName:"cloudaudit.googleapis.com"».',
        shell: `gcloud storage buckets create gs://$BUCKET --location=us-central1 --uniform-bucket-level-access
gcloud logging sinks create pca32-audit-sink storage.googleapis.com/$BUCKET \\
  --log-filter='logName:"cloudaudit.googleapis.com"'
WRITER=$(gcloud logging sinks describe pca32-audit-sink --format="value(writerIdentity)")
gcloud storage buckets add-iam-policy-binding gs://$BUCKET --member=$WRITER --role=roles/storage.objectCreator
gcloud logging read 'logName:"cloudaudit.googleapis.com%2Factivity"' --limit=5 \\
  --format="table(timestamp,protoPayload.methodName)"`,
        check:
          'The sink exists and its writer identity can write to the bucket. Logs reach Cloud Storage in hourly batches. For the audit year you would add a retention policy and lock it.',
        see: '**Logging** > **Log Router** lists «pca32-audit-sink» with its destination; **Logs Explorer** shows the latest audit entries.',
      },
    ],
    cleanup: [
      {
        title: 'Delete the sink and the bucket',
        body: 'Delete the sink first, so it stops writing.',
        concepts: [],
        console:
          '1. **Logging** > **Log Router**: delete «pca32-audit-sink».\n2. **Cloud Storage**: delete «pca32-audit-…».',
        shell: `gcloud logging sinks delete pca32-audit-sink --quiet
gcloud storage rm --recursive gs://$BUCKET`,
        see: '**Log Router** and **Cloud Storage** list nothing named «pca32».',
      },
      {
        title: 'Decide on data access logs',
        body: 'Data Access logs add log volume. Turn them off in a learning project unless you want to keep them.',
        concepts: [],
        console:
          '1. **IAM & Admin** > **Audit Logs**: untick Data Read and Data Write for Google Cloud Storage. Save.',
        see: '**IAM & Admin** > **Audit Logs** shows no ticks for Google Cloud Storage.',
      },
    ],
    verify: `gcloud logging sinks list --format="value(name)" | grep pca32 || echo "No pca32 sink left"
gcloud storage ls | grep pca32 || echo "No pca32 bucket left"`,
    verifyConsole:
      '1. **Logging** > **Log Router**: no «pca32-audit-sink».\n2. **Cloud Storage** > **Buckets**: no «pca32» bucket.',
  },
];
