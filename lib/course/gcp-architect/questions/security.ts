/**
 * Bank questions for line 3: Designing for security and compliance. Original
 * questions, written for this course in the style of the exam. The right
 * option is listed first; every screen shuffles them.
 */

import type { BankQuestion } from '@/types/gcp';

export const QUESTIONS: readonly BankQuestion[] = [
  // 3.1 Security design
  {
    station: 'security-design',
    prompt:
      'Developers in the dev folder need to create and manage Compute Engine VMs in their projects, but not change IAM or networking. What should you grant, and to whom?',
    options: [
      'Compute Instance Admin (v1) to the developers’ Google group, on the dev folder',
      'Editor to each developer, on the organisation',
      'Owner to the developers’ group, on each project',
      'Compute Admin to each developer, on the organisation',
    ],
    answers: [0],
    why: 'A predefined role that fits the job, granted to a group at the folder, is least privilege and easy to manage. Basic roles and organisation-wide grants are far too broad.',
  },
  {
    station: 'security-design',
    prompt:
      'A CI system on GitHub Actions must deploy to Cloud Run. The security team forbids stored service account keys. What should you use?',
    options: [
      'Workload Identity Federation with a provider for GitHub’s OIDC tokens, allowed to impersonate a deploy service account',
      'A service account key stored as a GitHub secret',
      'A personal user account’s refresh token',
      'An API key with Cloud Run permissions',
    ],
    answers: [0],
    why: 'Workload Identity Federation swaps GitHub’s short-lived token for a short-lived Google token. There is no key to leak, and API keys cannot deploy.',
  },
  {
    station: 'security-design',
    prompt:
      'Analysts with valid BigQuery access must not be able to copy data from the company’s projects to any project outside the organisation. What control enforces this?',
    options: [
      'A VPC Service Controls perimeter around the data projects',
      'IAM Conditions on the analysts’ roles',
      'A VPC firewall egress rule',
      'Cloud Armor',
    ],
    answers: [0],
    why: 'VPC Service Controls stop data moving across the perimeter through Google APIs, even for users with valid IAM access. Firewalls do not see API calls.',
  },
  {
    station: 'security-design',
    prompt:
      'A bank requires that the encryption keys for its Cloud Storage data are held outside Google, in its own key manager, and that it can cut Google’s access at any time. What should you use?',
    options: [
      'Cloud External Key Manager (Cloud EKM)',
      'Default Google encryption',
      'CMEK with software keys in Cloud KMS',
      'Customer-supplied encryption keys sent by each user',
    ],
    answers: [0],
    why: 'Cloud EKM uses keys kept in an external key manager. Cloud KMS keys, even in Cloud HSM, are stored in Google’s infrastructure.',
  },
  {
    station: 'security-design',
    prompt: 'An app needs a database password at runtime. Where should the password live?',
    options: [
      'In Secret Manager, read at runtime by the app’s service account',
      'In the container image as an environment file',
      'In the source code repository, encrypted with a shared key',
      'In the VM’s metadata as plain text',
    ],
    answers: [0],
    why: 'Secret Manager stores secrets with IAM per secret, versions and audit logs. Images, code and metadata spread the secret to too many readers.',
  },
  {
    station: 'security-design',
    prompt:
      'The company wants no VM in any project to have an external IP address, except in one approved project. What should you use?',
    options: [
      'The compute.vmExternalIpAccess organisation policy, with an exception for the approved project',
      'A firewall rule in each project',
      'A note in the security handbook',
      'Cloud NAT in every region',
    ],
    answers: [0],
    why: 'An organisation policy is a guardrail that projects inherit, and an exception can be set lower in the hierarchy. Firewall rules do not stop IPs from being assigned.',
  },
  {
    station: 'security-design',
    prompt:
      'Only container images built by the company’s pipeline and scanned for vulnerabilities may run on production GKE clusters. What enforces this at deploy time?',
    options: [
      'Binary Authorization with attestations from the pipeline',
      'Artifact Registry cleanup policies',
      'GKE node auto-upgrade',
      'Cloud Armor',
    ],
    answers: [0],
    why: 'Binary Authorization admits only images with the required attestations. The registry and node settings do not block an unapproved image.',
  },
  {
    station: 'security-design',
    prompt:
      'Staff must reach an internal web app from home with no VPN, and only from company-managed devices. What should you use?',
    options: [
      'Identity-Aware Proxy with access levels from Access Context Manager (Chrome Enterprise Premium for device checks)',
      'A public IP with a firewall rule for each employee’s home IP',
      'A Classic VPN for every employee',
      'Basic authentication in the app',
    ],
    answers: [0],
    why: 'IAP checks identity and context, such as device state, before each request: a zero-trust model with no VPN.',
  },
  {
    station: 'security-design',
    prompt:
      'A customer chatbot must block prompt injection attempts and stop answers that leak credit card numbers. What should you add?',
    options: [
      'Model Armor to screen prompts and responses, with Sensitive Data Protection filters',
      'A larger model',
      'Cloud CDN in front of the chatbot',
      'A VPC firewall rule',
    ],
    answers: [0],
    why: 'Model Armor screens what goes into and comes out of the model, including injection attempts and sensitive data. Network controls cannot read prompts.',
  },

  // 3.2 Compliance
  {
    station: 'compliance',
    prompt:
      'A US healthcare provider will store protected health information on Google Cloud. What must be in place first?',
    options: [
      'A signed Business Associate Agreement with Google, and use of only the services the BAA covers',
      'A Premium support contract',
      'Archive class storage for all records',
      'Nothing: every Google Cloud service is HIPAA compliant for every customer',
    ],
    answers: [0],
    why: 'HIPAA needs a BAA, and the customer must keep PHI in covered services and configure them correctly. Compliance is a shared responsibility.',
  },
  {
    station: 'compliance',
    prompt:
      'A company must keep EU customers’ data in the EU and restrict which Google personnel can access it. What helps most?',
    options: [
      'Assured Workloads for the EU regime, with resource location policies',
      'A US multi-region bucket with CMEK',
      'Cloud CDN',
      'A bigger support plan',
    ],
    answers: [0],
    why: 'Assured Workloads applies data location and personnel access controls for a regime. CMEK alone does not control location.',
  },
  {
    station: 'compliance',
    prompt:
      'An online shop wants its analytics systems kept out of PCI DSS scope while it still takes card payments. What is the best design?',
    options: [
      'Use a payment provider’s tokenisation so card numbers never reach your systems, and isolate any cardholder systems in their own project and VPC',
      'Store card numbers in BigQuery with column-level security',
      'Encrypt card numbers with a key hard-coded in the app',
      'Put all systems in one project with strict IAM',
    ],
    answers: [0],
    why: 'Tokens are not card data, so systems that hold only tokens fall out of scope. Isolation keeps the remaining scope small.',
  },
  {
    station: 'compliance',
    prompt:
      'Data scientists need a customer dataset, but names, phone numbers and national IDs must be removed or masked first. What should you use?',
    options: [
      'Sensitive Data Protection de-identification',
      'Cloud Armor',
      'Cloud KMS key rotation',
      'VPC Service Controls',
    ],
    answers: [0],
    why: 'Sensitive Data Protection finds and de-identifies personal data with masking, tokenisation or redaction. Encryption and perimeters do not hide fields from users who can read them.',
  },
  {
    station: 'compliance',
    prompt:
      'Auditors ask for a record of who read patient records in Cloud Storage. Which logs must you make sure are turned on?',
    options: [
      'Data Access audit logs for Cloud Storage',
      'Admin Activity audit logs',
      'VPC Flow Logs',
      'Load balancer request logs',
    ],
    answers: [0],
    why: 'Reads of data are recorded only in Data Access audit logs, which are off by default for most services. Admin Activity logs record configuration changes.',
  },
  {
    station: 'compliance',
    prompt:
      'Every project’s audit logs must be kept for 6 years, no one may delete them early, and new projects must be included automatically. What should you set up?',
    options: [
      'An aggregated log sink at the organisation to a Cloud Storage bucket with a locked retention policy',
      'A log sink in each project to BigQuery',
      'Raise the _Default bucket retention in each project',
      'A monthly manual export',
    ],
    answers: [0],
    why: 'An organisation-level sink includes every current and future project, and a locked retention policy stops early deletion.',
  },
  {
    station: 'compliance',
    prompt:
      'An auditor asks for proof of Google’s own ISO 27001 and SOC 2 controls. Where do you get it?',
    options: [
      'The Compliance Reports Manager',
      'Cloud Logging',
      'The billing console',
      'Security Command Center findings',
    ],
    answers: [0],
    why: 'Google publishes its certifications and audit reports in the Compliance Reports Manager. Your logs and findings cover your part, not Google’s.',
  },
  {
    station: 'compliance',
    prompt:
      'A children’s learning app collects data from users under 13 in the US. Which rule must the design respect?',
    options: ['COPPA', 'PCI DSS', 'SOX', 'FedRAMP'],
    answers: [0],
    why: 'COPPA covers personal data from children under 13 in the US: parental consent and limits on what is collected.',
  },
  {
    station: 'compliance',
    prompt:
      'Under GDPR, a user asks for all their data to be erased. Data sits in Cloud SQL, BigQuery and backups. What makes this request easier to meet?',
    options: [
      'A data inventory that maps where personal data lives, and keys or IDs that let you find one person’s data',
      'Keeping all data forever in one bucket',
      'Turning off audit logs',
      'Copying data to more regions',
    ],
    answers: [0],
    why: 'You can only erase what you can find. A data map and consistent IDs make deletion and other rights requests practical.',
  },
  // Deeper scenario questions, added after the 100-question review
  {
    station: 'security-design',
    prompt:
      'Every engineer at a 400-person company inherits Editor on production from a department folder. Auditors want production write access limited to the on-call group and time-boxed, while developers keep read access. The company wants Google Cloud native controls only. What should change? Choose three.',
    options: [
      'Remove the basic role from the folder and grant predefined read roles to developer groups',
      'Give the on-call group its write role with an IAM Condition that expires, or through Privileged Access Manager',
      'Make production changes by impersonating a dedicated production service account, so each change is logged',
      'Keep Editor and add an IAM deny policy for everyone outside on-call',
      'Share one service account key with the on-call engineers through Secret Manager',
    ],
    answers: [0, 1, 2],
    why: 'Removing the broad grant fixes the cause, time-bound grants limit standing access, and impersonation logs who changed what. A deny on top of Editor is a patch, and shared keys are long-lived credentials.',
  },
  {
    station: 'security-design',
    prompt:
      'A regulator requires that keys for trade records are created and kept only in the firm’s own on-premises HSM, are never given to a cloud provider, and that Google cannot decrypt the records at rest. Which design meets this?',
    options: [
      'Encrypt the records on the client with keys from the on-premises HSM, store only ciphertext in Cloud Storage, and publish only the needed aggregates from a controlled pipeline',
      'CMEK in Cloud HSM with the firm controlling rotation',
      'Customer-supplied keys sent with each request',
      'Default encryption with IAM limits on key admins',
    ],
    answers: [0],
    why: 'Only client-side encryption keeps plaintext and keys away from Google. Cloud HSM is Google hardware, and with CSEK Google still receives the key with each request.',
  },
  {
    station: 'security-design',
    prompt:
      'A company must be able to block Google’s access to its BigQuery data at any moment, with keys held in a third-party key manager outside Google, and wants to see the reason for each key request. What should it use? Choose two.',
    options: [
      'Cloud EKM, so keys stay in the external key manager',
      'Key Access Justifications, to see and approve or deny the reason for each request',
      'Customer-supplied encryption keys for BigQuery',
      'Default Google encryption',
      'A larger set of IAM deny policies',
    ],
    answers: [0, 1],
    why: 'Cloud EKM keeps the key outside Google, and Key Access Justifications show why each unwrap is asked for, with the option to refuse. CSEK does not work with BigQuery.',
  },
  {
    station: 'security-design',
    prompt:
      'A CISO wants a guarantee that no analyst, even with BigQuery Admin, can copy transaction data to a project outside the analytics portfolio. A contracted agency in its own project must still query one shared authorised view. Which two controls fit? Choose two.',
    options: [
      'A VPC Service Controls perimeter around the analytics projects, with BigQuery as a restricted service',
      'An ingress rule that admits only the agency’s identity and only the resources behind the shared view',
      'BigQuery Data Viewer for the agency on the raw datasets',
      'A nightly copy of the view into the agency’s project',
      'Data Access logs with an alert when a copy happens',
    ],
    answers: [0, 1],
    why: 'The perimeter blocks copies out whatever the IAM role, and a narrow ingress rule lets the agency query only the view. Copies to the agency break the boundary, and alerts only report after the data has left.',
  },
  {
    station: 'security-design',
    prompt:
      'A platform team deploys from GitHub Actions to three projects with a JSON key per environment stored in GitHub. Security wants no keys, credentials that work only for one repository and the main branch, short lifetimes, and an audit trail. What should it set up?',
    options: [
      'A workload identity pool with a GitHub OIDC provider, an attribute condition on the repository and branch, and impersonation of a per-environment service account',
      'A key per repository, rotated every month',
      'An OAuth client secret in the workflow',
      'A service account per developer who runs gcloud auth login before each run',
    ],
    answers: [0],
    why: 'Workload Identity Federation swaps GitHub’s token for a short-lived Google token, and the attribute condition rejects tokens from other repositories or branches. Every other option keeps a long-lived secret.',
  },
  {
    station: 'security-design',
    prompt:
      'A security review finds that a workload identity pool trusts a GitHub provider but has no attribute condition. Why is this a risk?',
    options: [
      'Any GitHub repository could present a token to the pool and might gain access',
      'The tokens last too long',
      'Federation does not work without a key file',
      'Audit logs stop recording calls',
    ],
    answers: [0],
    why: 'The provider trusts all tokens that GitHub issues. Without a condition on the repository (and often the branch), a workflow in someone else’s repository could match the mapping.',
  },
  {
    station: 'security-design',
    prompt:
      'A hospital group keeps Microsoft Active Directory as its only identity store. Staff and changing contractors sign in with AD. Contractors may reach only the patient-facing apps, and access must end when AD disables them, with no change window. What should you design? Choose two.',
    options: [
      'Sync users and groups with Google Cloud Directory Sync and sign in through SAML SSO to AD (or use Workforce Identity Federation)',
      'Map AD groups to Google groups and grant IAM roles only to those groups',
      'Create Cloud Identity users for contractors and reconcile them each month',
      'Give each contractor a service account key',
      'Grant all contractors Viewer at the organisation',
    ],
    answers: [0, 1],
    why: 'Federation keeps AD authoritative, so a disabled account cannot sign in. Group-based grants give contractors only the app projects. Hand-made users and keys outlive the AD account.',
  },
  {
    station: 'security-design',
    prompt:
      'An admin needs Organization Administrator for two hours to fix a misconfiguration, with a manager’s approval and a record of why. What should the company use?',
    options: [
      'Privileged Access Manager, with an entitlement that requires approval and a justification',
      'Make the admin a permanent Organization Administrator',
      'Share the super admin password',
      'Create a new service account key for the task',
    ],
    answers: [0],
    why: 'Privileged Access Manager grants the role for a set time after approval and logs the request, the reason and the grant. Standing admin rights and shared credentials are what auditors flag.',
  },
  {
    station: 'security-design',
    prompt:
      'A company relies on SAML SSO for all Google Cloud sign-ins. What should it prepare in case the identity provider is down during an outage?',
    options: [
      'Two break-glass admin accounts that sign in without SSO, protected by hardware security keys, with alerts on every use and a regular test',
      'A shared admin password on the team wiki',
      'Turn off SSO for all users',
      'Service account keys for every engineer',
    ],
    answers: [0],
    why: 'Break-glass accounts keep emergency access when SSO fails, and strong keys, alerts and tests stop them becoming a back door. Shared passwords and keys are the risk they are meant to avoid.',
  },
  {
    station: 'security-design',
    prompt:
      'A GKE app reads a database password that must rotate every 30 days, and the security team does not want secrets copied into Kubernetes Secrets. What should you set up? Choose two.',
    options: [
      'Secret Manager with a rotation schedule that notifies a function to add a new version',
      'The Secret Manager add-on for GKE, mounting the secret as a file, with Workload Identity Federation for GKE',
      'The password in a ConfigMap',
      'The password in the container image',
      'A service account key in a Kubernetes Secret',
    ],
    answers: [0, 1],
    why: 'Secret Manager rotates and versions the secret, and the add-on mounts it into the pod using the pod’s federated identity. Images, ConfigMaps and keys in Secrets all leak too easily.',
  },
  {
    station: 'security-design',
    prompt:
      'A payments company pulls public base images straight from Docker Hub in every build. Images are not scanned before production, an upstream tag changed silently, and auditors require artifacts to stay in the EU. Which change fixes this with the least effort?',
    options: [
      'An Artifact Registry remote repository in an EU region with vulnerability scanning, and deployments by image digest',
      'Container Registry in a multi-region with its scanner',
      'Keep pulling from Docker Hub and scan nightly',
      'Copy base images nightly with a script and scan each quarter',
    ],
    answers: [0],
    why: 'A remote repository caches and scans what arrives, in the chosen region, and digests cannot be moved like tags. Container Registry is retired, and nightly or quarterly scripts leave gaps.',
  },
  {
    station: 'security-design',
    prompt:
      'Only images built by the company’s pipeline and free of critical vulnerabilities may run on its production GKE clusters and Cloud Run services. What enforces this at deploy time?',
    options: [
      'Binary Authorization with attestations from the build and the vulnerability check',
      'A naming rule for image tags',
      'Firewall rules on the cluster nodes',
      'A weekly review of running images',
    ],
    answers: [0],
    why: 'Binary Authorization admits only images that carry the required signed attestations. Names, firewalls and reviews do not stop an unapproved image from starting.',
  },
  {
    station: 'security-design',
    prompt:
      'A customer chatbot built on Gemini must block prompt injection, avoid leaking customer data in answers, and keep each tool’s access small. Which measures fit? Choose three.',
    options: [
      'Model Armor on prompts and responses',
      'Sensitive Data Protection on the RAG documents before they are indexed',
      'A separate least-privilege service account for each agent tool',
      'BigQuery Admin for the agent so it never hits a permission error',
      'Turning off all logging of prompts',
    ],
    answers: [0, 1, 2],
    why: 'Model Armor screens inputs and outputs, de-identifying the corpus stops data leaking through retrieval, and least privilege limits what a tricked agent can do. Broad roles make an injection far more dangerous.',
  },
  {
    station: 'compliance',
    prompt:
      'A health analytics team must follow each patient across visits, may never see direct identifiers, and a small privacy office must re-identify a record on a regulator’s request. Data scientists must not be able to reverse the tokens. What should you design?',
    options: [
      'De-identify with Sensitive Data Protection using deterministic encryption with a KMS-wrapped key, show only the tokens in a policy-tagged view, and let only the privacy office use the key',
      'SHA-256 hash the identifiers and store the salt in the same dataset',
      'A new random UUID on each load, with the mapping table beside the data',
      'BigQuery Data Viewer on the raw table, with row-level security',
    ],
    answers: [0],
    why: 'Deterministic encryption keeps the same token per patient and reverses only with the key, which the privacy office alone may use. A salt or mapping table next to the data lets analysts reverse it.',
  },
  {
    station: 'compliance',
    prompt:
      'A bank wants its analysts to work with card numbers in reports, keeping the 16-digit format so existing tools still validate them, while the real numbers stay hidden. Which de-identification method fits?',
    options: [
      'Format-preserving encryption in Sensitive Data Protection',
      'Redact the card numbers entirely',
      'Replace them with the word CARD',
      'Store them in plain text with IAM limits',
    ],
    answers: [0],
    why: 'Format-preserving encryption keeps the length and character set, so tools still accept the values, and it reverses only with the key. Redaction breaks tools that expect a number.',
  },
  {
    station: 'compliance',
    prompt:
      'A company has an EU business unit and a US business unit with different data-location rules. How should it enforce resource locations?',
    options: [
      'Put each unit in its own folder and set the resource locations organisation policy on each folder',
      'Set one organisation-wide policy that allows both EU and US regions',
      'Ask each team to remember the rules',
      'Use labels to mark where data should be',
    ],
    answers: [0],
    why: 'Folder-level policies give each unit only its allowed locations. One org-wide policy that allows both lets EU data be created in the US.',
  },
  {
    station: 'compliance',
    prompt:
      'A regulator asks the company to show when Google staff accessed its data and to make sure such access happens only with the company’s consent. What should it turn on? Choose two.',
    options: [
      'Access Transparency, to log Google staff actions with the reason',
      'Access Approval, so staff must get the company’s approval first',
      'VPC Service Controls dry-run mode',
      'Data Access audit logs only',
      'Uniform bucket-level access',
    ],
    answers: [0, 1],
    why: 'Access Transparency records provider access, and Access Approval makes it wait for your consent. Audit logs record your own users, not Google staff.',
  },
  {
    station: 'compliance',
    prompt:
      'A US healthcare SaaS provider will store patient records on Google Cloud. What must be in place before any protected health information is stored?',
    options: [
      'A Business Associate Agreement with Google, and use of only the services it covers, configured securely',
      'A SOC 2 report downloaded from the compliance portal',
      'Default encryption, which makes any service compliant',
      'A Google Cloud partner certificate',
    ],
    answers: [0],
    why: 'HIPAA needs a BAA, and only covered services may hold the data. Security remains shared: you still configure access, logs and encryption.',
  },
  {
    station: 'compliance',
    prompt:
      'An auditor asks who read a specific patient file in a Cloud Storage bucket last month, and nothing shows in the logs. What was missing, and what should be set for the future? Choose two.',
    options: [
      'Data Access audit logs were off for Cloud Storage; turn them on for the sensitive buckets’ project',
      'Route the audit logs with an aggregated sink to a locked log bucket with the required retention',
      'Admin Activity logs were off; turn them on',
      'Object versioning was off; turn it on',
      'Enable uniform bucket-level access',
    ],
    answers: [0, 1],
    why: 'Data Access logs record reads and are off by default for Cloud Storage. A sink to a locked bucket keeps them for as long as the rules require. Admin Activity logs are always on and record changes, not reads.',
  },
  {
    station: 'compliance',
    prompt:
      'A bank’s security team samples 20 resources each quarter and keeps finding public buckets and open firewall rules. Leadership wants continuous evidence that all 300 projects follow policy. What should replace the sampling?',
    options: [
      'Organisation policies and custom constraints on folders, a policy gate in the pipeline, and continuous detection with Security Command Center and asset feeds',
      'A larger sample of 100 resources',
      'Monthly self-certification spreadsheets from project owners',
      'A monthly asset export emailed as a CSV',
    ],
    answers: [0],
    why: 'Policies stop violations at the API, the pipeline catches them early, and continuous detection finds the rest within minutes, producing evidence all the time. Samples and attestations find problems late.',
  },
  {
    station: 'compliance',
    prompt:
      'A retailer must reduce the scope of its PCI DSS audit for the card-payment flow. What should the architect do? Choose two.',
    options: [
      'Isolate the cardholder data environment in its own projects and VPC, inside a VPC Service Controls perimeter',
      'Tokenise card numbers with the payment provider, so most systems never see them',
      'Run the card flow in the same project as analytics, to simplify networking',
      'Store full card numbers in BigQuery for fraud reports',
      'Give developers Editor on the card projects',
    ],
    answers: [0, 1],
    why: 'Isolation and tokenisation keep the audited environment small. Sharing a project with analytics, or copying card numbers around, pulls more systems into scope.',
  },
  {
    station: 'compliance',
    prompt:
      'A European car maker processes driver data under EU data-protection law and wants controls packaged for that regime, including where data lives and who at Google may support it. What should it use?',
    options: [
      'Assured Workloads with the EU data boundary control package on a dedicated folder',
      'A label on each project that says EU',
      'A single EU region with no other controls',
      'A contract clause alone',
    ],
    answers: [0],
    why: 'Assured Workloads applies a control package to a folder: allowed locations, allowed services and support by personnel in the region. A label or a region alone does not enforce these.',
  },
  // Detection and response
  {
    station: 'security-design',
    prompt:
      'After several breaches, a company wants to keep security logs from all its systems for years, hunt threats across them, and run response playbooks automatically. What should it add to Security Command Center?',
    options: [
      'Google Security Operations as the SIEM and SOAR',
      'More Cloud Logging buckets with 30-day retention',
      'A weekly manual log review',
      'Cloud Trace on every service',
    ],
    answers: [0],
    why: 'Google SecOps keeps security telemetry long term, finds threats across it and automates response. Short log retention and manual reviews miss slow attacks.',
  },
];
