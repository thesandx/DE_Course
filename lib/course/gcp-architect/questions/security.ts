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
];
