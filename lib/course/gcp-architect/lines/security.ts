/**
 * Cloud Architect course, line 3: Designing for security and compliance.
 * Section 3 of the exam guide, about 17.5% of the exam.
 *
 * Original text, written for this course. Edit it here; the rules are in
 * lib/course/gcp-architect/README.md.
 */

import type { GcpLine } from '@/types/gcp';

export const line: GcpLine = {
  slug: 'security',
  number: 3,
  title: 'Designing for security and compliance',
  short: 'Security',
  weight: 17.5,
  hue: 3,
  intro:
    'Least-privilege IAM on a clean resource hierarchy, keys and secrets you control, perimeters and policies that hold across the organisation, keyless access, a secure supply chain, safe AI, and the laws and audits the design must pass.',
  boss: {
    title: 'The Breach Drill',
    story:
      'Red team day. They try stolen keys, data theft, a poisoned image and a prompt injection. Every gap you left is a point for them.',
  },
  stations: [
    {
      slug: 'security-design',
      code: '3.1',
      title: 'Designing for security',
      mission:
        'KnightMotives suffered data breaches before. Design identity, the resource hierarchy, encryption, perimeters, remote access, the software supply chain and AI safety so it cannot happen the same way again.',
      concepts: [
        {
          title: 'IAM, the resource hierarchy and separation of duties',
          body: "### The hierarchy\n\n**Organization → folders → projects → resources.** IAM policies and organisation policies set high are **inherited** below. Allow policies add up: a role granted on a folder cannot be taken away on a project by an allow policy. Use **IAM deny policies** to block a permission below.\n\n### Least privilege\n\n- Grant **predefined roles** that fit the job. Use **custom roles** when no predefined role is narrow enough. Avoid basic roles (Owner, Editor, Viewer) in production.\n- Grant to **groups**, not to people one by one.\n- Grant at the lowest level that works: a bucket, a dataset, a project, not the organisation.\n- **IAM Conditions** limit a grant by time, resource name or tag.\n- **IAM Recommender** finds unused permissions to remove.\n\n### Service accounts\n\n- One service account per workload, with only the roles it needs.\n- **Avoid keys**. Attach the account to the VM, Cloud Run service or pod. Block key creation with the organisation policy «iam.disableServiceAccountKeyCreation».\n- People who need the account's power use **service account impersonation** («--impersonate-service-account»): short-lived tokens, logged, no key.\n\n### Separation of duties\n\n- Different people approve, deploy and audit. Split **folders and projects** by team and environment.\n- Keep key admins (Cloud KMS) apart from data users. Keep billing admins apart from project owners.\n\n> [!trap] Exam traps\n> Granting Owner to a developer \"to unblock them\".\n>\n> Trying to remove an inherited role with an allow policy on the project.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'developers need to run a job as the pipeline account, no keys' | Service account impersonation |\n| 'no one in the dev folder may delete buckets, whatever their role' | IAM deny policy |",
        },
        {
          title: 'Data security: keys, encryption and secrets',
          body: "### Encryption options\n\n| Option | Who holds the key | Use when |\n|---|---|---|\n| Default encryption | Google | No rule says otherwise. Always on. |\n| CMEK in Cloud KMS | You, in Google's KMS | You must control rotation, access and revocation |\n| Cloud HSM | You, in FIPS 140-2 Level 3 hardware | A rule asks for hardware-held keys |\n| Cloud EKM | You, in an external key manager outside Google | The key must never be stored by Google |\n| CSEK | You supply it with each call | Compute Engine disks and Cloud Storage only; you must not lose it |\n\n### Managing CMEK with Cloud KMS\n\n- A **key ring** in a location holds **keys**; each key has **versions**.\n- Set **automatic rotation** (for example every 90 days). Old versions still decrypt old data.\n- Grant the service's own service agent «roles/cloudkms.cryptoKeyEncrypterDecrypter» on the key.\n- **Disabling or destroying** a key version makes the data it protects unreadable: crypto-shredding.\n- **Cloud KMS Autokey** creates keys and key rings for you when a resource is created with CMEK.\n- The key must be in the same location as the data it protects.\n\n### Secrets\n\n- **Secret Manager** holds API keys, passwords and certificates, with versions, IAM per secret, rotation reminders and audit logs.\n- Never put secrets in code, images, environment files in Git, or VM metadata.\n\n> [!trap] Exam traps\n> CSEK for BigQuery. CSEK covers only Compute Engine and Cloud Storage.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'we must be able to revoke Google's access to the data' | CMEK, or Cloud EKM |\n| 'database password for the app' | Secret Manager |",
        },
        {
          title: 'Security controls and secure remote access',
          body: "### Organisation-wide controls\n\n- **Organization Policy Service**: constraints such as allowed regions («gcp.resourceLocations»), no external IPs on VMs («compute.vmExternalIpAccess»), only your domain in IAM («iam.allowedPolicyMemberDomains»), uniform bucket-level access, no service account keys.\n- **Hierarchical firewall policies**: network rules at the organisation or folder.\n- **VPC Service Controls**: a **perimeter** around projects so data in Google APIs (BigQuery, Cloud Storage and more) cannot be copied out, even with valid credentials. Use **dry-run mode** first, **access levels** for trusted networks, and **bridges** or ingress/egress rules between perimeters.\n- **Cloud Audit Logs** record who did what (see 3.2).\n\n### Context-aware access\n\n- **Access Context Manager** defines access levels: IP ranges, device state, region.\n- **Chrome Enterprise Premium** (formerly BeyondCorp Enterprise) applies those checks to apps: a zero-trust model with no VPN.\n- **Identity-Aware Proxy**: puts a Google sign-in and access check in front of web apps on the load balancer and gives TCP forwarding for SSH and RDP.\n\n### Keyless access from outside\n\n- **Workload Identity Federation**: workloads on AWS, Azure, GitHub Actions or any OIDC or SAML provider swap their own token for a short-lived Google token. No key files.\n- **OS Login** ties SSH access to IAM and to 2-step verification.\n\n> [!trap] Exam traps\n> Using IAM alone to stop data being copied to a personal project. IAM checks who; VPC Service Controls checks where the data goes.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'stop data leaving our projects even with stolen credentials' | VPC Service Controls perimeter |\n| 'CI on GitHub deploys to Google Cloud with no stored key' | Workload Identity Federation |",
        },
        {
          title: 'Securing the software supply chain and AI',
          body: "### The supply chain\n\n1. **Source**: protected branches, reviews.\n2. **Build**: **Cloud Build** in private pools; it records **provenance** (SLSA level 3) for what it built.\n3. **Store**: **Artifact Registry**; **Artifact Analysis** scans images for known vulnerabilities.\n4. **Deploy**: **Binary Authorization** lets only images with the right **attestations** (built by your pipeline, scanned, approved) run on GKE or Cloud Run.\n5. **Run**: GKE security posture and Security Command Center watch running workloads.\n\nUse **Assured Open Source Software** for open-source packages that Google has built and tested.\n\n### Securing AI\n\n- **Model Armor** screens prompts and responses: prompt injection and jailbreak attempts, harmful content, sensitive data, and malicious URLs.\n- **Sensitive Data Protection** (formerly Cloud DLP) finds and de-identifies personal data before it reaches training sets or prompts.\n- **Secure deployment**: models and agents in a VPC Service Controls perimeter, CMEK on data and endpoints, least-privilege service accounts for agent tools, and logging of prompts and answers where policy allows.\n- **Security Command Center** (AI Protection) finds AI assets and risky settings.\n\n> [!trap] Exam traps\n> Trusting any image in the registry. Binary Authorization is what enforces \"only images our pipeline built\".\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'only signed images may run in production' | Binary Authorization with attestations |\n| 'block prompt injection and data leaks in the chatbot' | Model Armor |",
        },
      ],
      keyPoints: [
        {
          point:
            'Grant predefined roles to groups at the lowest level; avoid basic roles and service account keys; use impersonation and deny policies.',
          check: {
            type: 'choice',
            prompt:
              'Auditors find 40 service account keys downloaded to laptops. What is the best way to stop new keys and keep the work running?',
            options: [
              'Enforce the iam.disableServiceAccountKeyCreation organisation policy and move users to service account impersonation',
              'Rotate the keys every 90 days',
              'Store the keys in a shared Cloud Storage bucket',
              'Grant every user the Service Account Admin role',
            ],
            answers: [0],
            why: 'The organisation policy blocks new keys everywhere. Impersonation gives short-lived, logged tokens with no file to leak. Rotation still leaves keys on laptops.',
          },
        },
        {
          point:
            'Default encryption is always on; CMEK gives you control, Cloud HSM hardware keys, Cloud EKM keys outside Google; Secret Manager holds secrets.',
          check: {
            type: 'match',
            prompt: 'Match each requirement to the key option.',
            pairs: [
              ['The key must never be stored by Google', 'Cloud EKM', 'ekm'],
              ['Keys must live in FIPS 140-2 Level 3 hardware', 'Cloud HSM', 'hsm'],
              ['We must rotate and revoke the key ourselves', 'CMEK in Cloud KMS', 'kms'],
              ['No special rule applies', 'Default encryption'],
            ],
            why: 'Each step gives you more control and more work. Pick the least control that meets the rule.',
          },
        },
        {
          point:
            'VPC Service Controls stop data leaving a perimeter; organisation policies set guardrails; IAP and Chrome Enterprise Premium give zero-trust access; Workload Identity Federation removes keys.',
          check: {
            type: 'choice',
            prompt:
              'A data scientist with valid BigQuery access copies a table to a personal project. Which control would have blocked the copy?',
            options: [
              'A VPC Service Controls perimeter around the data projects',
              'A firewall rule on the VPC',
              'Cloud Armor',
              'A longer password policy',
            ],
            answers: [0],
            why: 'The copy uses a valid identity through the API, so IAM allows it. A perimeter blocks API calls that move data to a project outside it.',
          },
        },
        {
          point:
            'Build with Cloud Build, scan in Artifact Registry, enforce with Binary Authorization; screen AI with Model Armor and Sensitive Data Protection.',
          check: {
            type: 'order',
            prompt: 'Put the secure supply chain in order.',
            steps: [
              'Code is reviewed on a protected branch',
              'Cloud Build builds the image and records provenance',
              'Artifact Analysis scans the image in Artifact Registry',
              'Binary Authorization admits only attested images at deploy',
            ],
            why: 'Each step adds evidence. Binary Authorization checks that evidence at the last moment, before the image runs.',
          },
        },
      ],
    },
    {
      slug: 'compliance',
      code: '3.2',
      title: 'Designing for compliance',
      mission:
        'EHR Healthcare holds patient records for clinics in several countries and takes card payments for one product. Make the design pass health, privacy, payment and audit rules.',
      concepts: [
        {
          title: 'Laws and regulations: health, children, privacy and sovereignty',
          body: "### Health records\n\n- **HIPAA** (United States): sign a **Business Associate Agreement (BAA)** with Google, and use only services that the BAA covers. Security is still shared: you configure IAM, logs and encryption.\n- The **Cloud Healthcare API** stores FHIR, HL7v2 and DICOM data with the right controls.\n\n### Privacy and children\n\n- **GDPR** (EU): lawful basis, data minimisation, the right to be forgotten, and rules on transfers out of the EU.\n- **COPPA** (United States): parental consent and limits on data about children under 13.\n- Design for **delete on request**: know where each person's data lives.\n\n### Location and sovereignty\n\n- Organisation policy «gcp.resourceLocations» keeps new resources in allowed regions.\n- **Assured Workloads** sets up folders with controls for a regime (FedRAMP, CJIS, IL4, EU data boundary and sovereign controls): location, personnel access and key rules.\n- **Access Transparency** logs when Google staff access your content; **Access Approval** makes them ask you first.\n- For the strictest sovereignty, Google Cloud offers sovereign cloud options run with local partners, and Google Distributed Cloud air-gapped.\n\n> [!trap] Exam traps\n> Assuming every Google Cloud product is covered by the BAA. Check the list of covered products.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'US health records' | HIPAA: BAA plus covered products |\n| 'data must stay in the EU' | Resource location policy, EU regions, Assured Workloads |",
        },
        {
          title: 'Commercial rules: card data and personal data',
          body: "### Card data (PCI DSS)\n\n- **Shrink the scope**: put the cardholder data environment in its own project or folder and its own VPC, with tight firewalls and VPC Service Controls.\n- Better still, **tokenise**: let a payment provider hold the card numbers so your systems never see them.\n- Encrypt card data with CMEK, log every access, and scan for stray card numbers.\n\n### Personal data (PII)\n\n- **Sensitive Data Protection** finds PII in Cloud Storage, BigQuery and more, and **de-identifies** it: masking, tokenisation (format-preserving encryption), bucketing, date shifting.\n- Let analysts work on de-identified copies. Keep the raw data in a restricted project.\n- In BigQuery, use **policy tags** for column-level security and **row-level security** for rows.\n\n### Data ownership\n\n- Customers own their data. Google processes it under the data processing terms.\n- Contracts may say who owns derived data, and where it may be processed.\n\n> [!trap] Exam traps\n> Putting card data in the same project as the analytics platform, so the whole platform falls into PCI scope.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'reduce PCI scope' | Separate project and VPC for card data, or tokenise with a provider |\n| 'analysts must not see raw emails or phone numbers' | Sensitive Data Protection de-identification, policy tags |",
        },
        {
          title: 'Certifications and audits, including logs',
          body: "### Certifications\n\n- Google Cloud is certified for standards such as **SOC 1, SOC 2, SOC 3**, **ISO/IEC 27001, 27017, 27018**, PCI DSS and more.\n- Download the reports from **Compliance Reports Manager**. Your own app still needs its own controls and audit.\n\n### Cloud Audit Logs\n\n| Log | On by default? | What it records |\n|---|---|---|\n| Admin Activity | Always on, free | Changes to config and IAM |\n| Data Access | Off for most services (on for BigQuery) | Reads and writes of data |\n| System Event | Always on | Google-made changes |\n| Policy Denied | On | Calls refused by a security policy |\n\n- Admin Activity logs are kept 400 days in the «_Required» bucket. Others go to «_Default», kept 30 days unless you change it.\n- Turn on **Data Access logs** for sensitive data; they can be large, so pick the services.\n\n### Keep logs for auditors\n\n- An **aggregated sink** at the organisation sends every project's logs to one central place.\n- Keep long-term copies in a **log bucket with locked retention**, or in Cloud Storage with **Bucket Lock**, or in BigQuery for queries.\n- Give auditors **read-only** access to the logs, not to the systems.\n\n> [!trap] Exam traps\n> Expecting Data Access logs to exist for Cloud Storage reads without turning them on.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'keep all audit logs for 7 years, tamper-proof' | Org-level sink to a locked bucket |\n| 'who read this patient file?' | Data Access audit logs |",
        },
      ],
      keyPoints: [
        {
          point:
            'HIPAA needs a BAA and covered products; GDPR and sovereignty need location controls; Assured Workloads packages controls for a regime.',
          check: {
            type: 'choice',
            prompt:
              'A US clinic network will store patient records on Google Cloud. What must happen first?',
            options: [
              'Sign a BAA with Google and use only products the BAA covers',
              'Turn on Cloud Armor',
              'Move all data to the Archive class',
              'Nothing: Google Cloud is HIPAA-compliant for every customer automatically',
            ],
            answers: [0],
            why: 'HIPAA compliance is shared. The BAA is the legal step, and only covered products may hold the records.',
          },
        },
        {
          point:
            'Shrink PCI scope with a separate environment or tokenisation; de-identify PII with Sensitive Data Protection.',
          check: {
            type: 'choice',
            prompt:
              'A company wants its analytics platform to stay out of PCI DSS scope while it still takes card payments. What is the best design?',
            options: [
              'Tokenise card numbers with a payment provider, and keep any cardholder systems in a separate project and VPC',
              'Store card numbers in BigQuery with column-level security',
              'Put everything in one project with strict IAM',
              'Encrypt card numbers with a shared key in the code',
            ],
            answers: [0],
            why: 'If the analytics platform never holds card numbers, and the card systems are isolated, the platform stays out of scope.',
          },
        },
        {
          point:
            'Admin Activity logs are always on; Data Access logs are mostly off; sink them to a locked bucket for long, tamper-proof retention.',
          check: {
            type: 'choice',
            prompt:
              'Auditors need every project’s audit logs for 7 years, and no one may delete them early. What do you set up?',
            options: [
              'An aggregated sink at the organisation to a log bucket or Cloud Storage bucket with locked retention',
              'The default 30-day retention in each project',
              'A weekly manual export by each team',
              'A Cloud Monitoring dashboard',
            ],
            answers: [0],
            why: 'An organisation sink catches every project, including new ones, and locked retention stops early deletion.',
          },
        },
      ],
    },
  ],
};
