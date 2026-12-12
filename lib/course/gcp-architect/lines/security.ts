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
          body: "### The hierarchy\n\n**Organization → folders → projects → resources.** IAM policies and organisation policies set high are **inherited** below. Allow policies add up: a role granted on a folder cannot be taken away on a project by an allow policy. Use **IAM deny policies** to block a permission below.\n\n### Least privilege\n\n- Grant **predefined roles** that fit the job. Use **custom roles** when no predefined role is narrow enough. Avoid basic roles (Owner, Editor, Viewer) in production.\n- Grant to **groups**, not to people one by one.\n- Grant at the lowest level that works: a bucket, a dataset, a project, not the organisation.\n- **IAM Conditions** limit a grant by time, resource name or tag.\n- **IAM Recommender** finds unused permissions to remove.\n\n### Service accounts\n\n- One service account per workload, with only the roles it needs.\n- **Avoid keys**. Attach the account to the VM, Cloud Run service or pod. Block key creation with the organisation policy «iam.disableServiceAccountKeyCreation».\n- People who need the account's power use **service account impersonation** («--impersonate-service-account»): short-lived tokens, logged, no key.\n\n### Separation of duties\n\n- Different people approve, deploy and audit. Split **folders and projects** by team and environment.\n- Keep key admins (Cloud KMS) apart from data users. Keep billing admins apart from project owners.\n\n### Fix inherited, too-broad access\n\nA common audit finding: every engineer has Editor on a folder, so on production too. The fix:\n\n1. **Remove the basic role** where it is granted (the folder). A deny policy on top of Editor is a patch, not a design.\n2. Grant **predefined roles to groups** at the project, dataset or bucket that each group needs. Developers keep read roles in production for debugging.\n3. Give production **write** access only for a time: an **IAM Condition** with an expiry («request.time» before a date), or **Privileged Access Manager** (PAM), where an engineer requests a role for a few hours and an approver grants it.\n4. Changes in production run as a **dedicated service account** that people impersonate, so every change is logged under one identity and a named person.\n\n### Tools that explain and test IAM\n\n- **Policy Troubleshooter**: why does this person have, or not have, this permission?\n- **Policy Analyzer**: who can do what on which resources, across the organisation.\n- **Policy Simulator**: what would break if I removed this role or changed this policy? Run it before you remove access.\n\n> [!trap] Exam traps\n> Granting Owner to a developer \"to unblock them\".\n>\n> Trying to remove an inherited role with an allow policy on the project.\n>\n> Distributing a service account key to on-call engineers for emergency access. Use PAM or a time-bound IAM Condition, and impersonation.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'developers need to run a job as the pipeline account, no keys' | Service account impersonation |\n| 'no one in the dev folder may delete buckets, whatever their role' | IAM deny policy |\n| 'write access only for on-call, time-boxed, Google-native' | IAM Conditions with an expiry, or Privileged Access Manager |\n| 'what breaks if we remove this role?' | Policy Simulator |",
        },
        {
          title: 'Data security: keys, encryption and secrets',
          body: "### Encryption options\n\n| Option | Who holds the key | Use when |\n|---|---|---|\n| Default encryption | Google | No rule says otherwise. Always on. |\n| CMEK in Cloud KMS | You, in Google's KMS | You must control rotation, access and revocation |\n| Cloud HSM | You, in FIPS 140-2 Level 3 hardware | A rule asks for hardware-held keys |\n| Cloud EKM | You, in an external key manager outside Google | The key must never be stored by Google |\n| CSEK | You supply it with each call | Compute Engine disks and Cloud Storage only; you must not lose it |\n\n### Managing CMEK with Cloud KMS\n\n- A **key ring** in a location holds **keys**; each key has **versions**.\n- Set **automatic rotation** (for example every 90 days). Old versions still decrypt old data.\n- Grant the service's own service agent «roles/cloudkms.cryptoKeyEncrypterDecrypter» on the key.\n- **Disabling or destroying** a key version makes the data it protects unreadable: crypto-shredding.\n- **Cloud KMS Autokey** creates keys and key rings for you when a resource is created with CMEK.\n- The key must be in the same location as the data it protects.\n\n### Secrets\n\n- **Secret Manager** holds API keys, passwords and certificates, with versions, IAM per secret, rotation reminders and audit logs.\n- Never put secrets in code, images, environment files in Git, or VM metadata.\n\n### When even Cloud EKM is not enough\n\n- **Cloud EKM**: the key stays in your external key manager, and Google asks it to unwrap data keys for each use. Google never stores the key, but Google services do decrypt the data while they process it. **Key Access Justifications** show the reason for each request, and you can deny it.\n- **Client-side encryption**: you encrypt before upload (for example with the Tink library and a key from your own HSM). Google stores only ciphertext and **cannot** decrypt it. The cost: Google services cannot read or query that data. Decrypt in a controlled pipeline and publish only what analysts need, such as aggregates.\n- **CSEK** is also not enough for \"never given to Google\": you send the key with each request, and Google uses it in memory.\n\nPick by the rule's wording: \"control and revoke\" → CMEK; \"hardware\" → Cloud HSM; \"key outside Google\" → Cloud EKM; \"Google must be technically unable to decrypt\" → client-side encryption.\n\n### Secrets in practice\n\n- Rotate with **rotation schedules**: Secret Manager publishes a Pub/Sub message and a function creates the new version.\n- On GKE, the **Secret Manager add-on** (CSI driver) mounts secrets as files in pods, with Workload Identity Federation for GKE for access. No secret is copied into a Kubernetes Secret.\n- Pin apps to a version alias, or read «latest» and reload on change.\n\n> [!trap] Exam traps\n> CSEK for BigQuery. CSEK covers only Compute Engine and Cloud Storage.\n>\n> CMEK in Cloud HSM when the rule says the key may never leave the firm’s own HSM. Cloud HSM is Google hardware; use Cloud EKM, or client-side encryption if Google must never decrypt.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'we must be able to revoke Google's access to the data' | CMEK, or Cloud EKM |\n| 'database password for the app' | Secret Manager |\n| 'Google must be technically unable to decrypt' | Client-side encryption, keys in your HSM |\n| 'mount secrets into pods without Kubernetes Secrets' | Secret Manager add-on for GKE with Workload Identity |",
        },
        {
          title: 'Security controls and secure remote access',
          body: "### Organisation-wide controls\n\n- **Organization Policy Service**: constraints such as allowed regions («gcp.resourceLocations»), no external IPs on VMs («compute.vmExternalIpAccess»), only your domain in IAM («iam.allowedPolicyMemberDomains»), uniform bucket-level access, no service account keys.\n- **Hierarchical firewall policies**: network rules at the organisation or folder.\n- **VPC Service Controls**: a **perimeter** around projects so data in Google APIs (BigQuery, Cloud Storage and more) cannot be copied out, even with valid credentials. Use **dry-run mode** first, **access levels** for trusted networks, and **bridges** or ingress/egress rules between perimeters.\n- **Cloud Audit Logs** record who did what (see 3.2).\n\n### Context-aware access\n\n- **Access Context Manager** defines access levels: IP ranges, device state, region.\n- **Chrome Enterprise Premium** (formerly BeyondCorp Enterprise) applies those checks to apps: a zero-trust model with no VPN.\n- **Identity-Aware Proxy**: puts a Google sign-in and access check in front of web apps on the load balancer and gives TCP forwarding for SSH and RDP.\n\n### Keyless access from outside\n\n- **Workload Identity Federation**: workloads on AWS, Azure, GitHub Actions or any OIDC or SAML provider swap their own token for a short-lived Google token. No key files.\n- **OS Login** ties SSH access to IAM and to 2-step verification.\n\n### VPC Service Controls, with partners\n\n- Put every project that holds the data in one **perimeter**, with the APIs (BigQuery, Cloud Storage) as **restricted services**. Inside the perimeter, data moves freely. Copying to a project outside fails, even for a BigQuery Admin.\n- **Ingress rules** let a named identity from outside (a partner's service account, or a federated user) call named methods on named projects. **Egress rules** let calls go out to named outside projects.\n- **Access levels** admit requests from trusted IP ranges or devices.\n- Start in **dry-run mode**: it logs what would be blocked, without blocking.\n\n### Workload Identity Federation, done safely\n\n- Create a **workload identity pool** and a **provider** for each external issuer (GitHub, GitLab, AWS, Azure, an on-premises OIDC or SAML issuer).\n- Add an **attribute condition** that admits only trusted tokens, such as one repository and the «main» branch. Without it, any repository on that issuer could use the pool.\n- Grant **roles/iam.workloadIdentityUser** on a per-environment service account to the mapped principal, or grant roles to the federated principal directly.\n- Tokens live for about an hour. Audit logs show the external subject (repository, workflow) behind each call.\n\n### Detect and respond\n\n- **Security Command Center** finds misconfigurations, vulnerabilities and threats across the organisation (Event Threat Detection, Container Threat Detection).\n- **Google Security Operations** (Google SecOps, formerly Chronicle) is the SIEM and SOAR: it keeps security logs for a long time, finds threats across them, and runs response playbooks.\n- Write an **incident response plan**: roles, contacts, playbooks per threat, evidence handling, and practice drills.\n\n> [!trap] Exam traps\n> Using IAM alone to stop data being copied to a personal project. IAM checks who; VPC Service Controls checks where the data goes.\n>\n> A provider for GitHub with no attribute condition. Any GitHub repository could then get a token from your pool.\n>\n> Copying a shared view into the partner’s project every night to work around the perimeter. Use an ingress rule.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'stop data leaving our projects even with stolen credentials' | VPC Service Controls perimeter |\n| 'CI on GitHub deploys to Google Cloud with no stored key' | Workload Identity Federation |\n| 'only this repository and branch may deploy' | WIF provider with an attribute condition |\n| 'partner project must query one view inside the perimeter' | VPC-SC ingress rule for that identity and resource |\n| 'one place to hunt threats across years of logs, with playbooks' | Google Security Operations (SIEM and SOAR) |",
        },
        {
          title: 'Securing the software supply chain and AI',
          body: "### The supply chain\n\n1. **Source**: protected branches, reviews.\n2. **Build**: **Cloud Build** in private pools; it records **provenance** (SLSA level 3) for what it built.\n3. **Store**: **Artifact Registry**; **Artifact Analysis** scans images for known vulnerabilities.\n4. **Deploy**: **Binary Authorization** lets only images with the right **attestations** (built by your pipeline, scanned, approved) run on GKE or Cloud Run.\n5. **Run**: GKE security posture and Security Command Center watch running workloads.\n\nUse **Assured Open Source Software** for open-source packages that Google has built and tested.\n\n### Securing AI\n\n- **Model Armor** screens prompts and responses: prompt injection and jailbreak attempts, harmful content, sensitive data, and malicious URLs.\n- **Sensitive Data Protection** (formerly Cloud DLP) finds and de-identifies personal data before it reaches training sets or prompts.\n- **Secure deployment**: models and agents in a VPC Service Controls perimeter, CMEK on data and endpoints, least-privilege service accounts for agent tools, and logging of prompts and answers where policy allows.\n- **Security Command Center** (AI Protection) finds AI assets and risky settings.\n\n### Control what comes in from outside\n\n- An **Artifact Registry remote repository** is a caching proxy for Docker Hub, Maven Central, npm or PyPI. Builds pull through it, so you scan what arrives, keep a copy in your region, and survive an upstream outage.\n- A **virtual repository** gives one address in front of remote and standard repositories, in priority order.\n- **Deploy by digest** («image@sha256:…»), never by a tag. A tag can be moved to a different image; a digest cannot.\n- **SLSA** levels describe how trustworthy a build is. Cloud Build records signed provenance, and Binary Authorization can require it.\n\n> [!trap] Exam traps\n> Trusting any image in the registry. Binary Authorization is what enforces \"only images our pipeline built\".\n>\n> Pulling public base images straight from Docker Hub in every build. Use a remote repository with scanning, and pin the digest.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'only signed images may run in production' | Binary Authorization with attestations |\n| 'block prompt injection and data leaks in the chatbot' | Model Armor |\n| 'upstream tag changed silently' | Deploy by digest |\n| 'cache and scan public images in our region' | Artifact Registry remote repository |",
        },
        {
          title: 'Identity for people: federation, single sign-on and privileged access',
          body: "### Keep your directory as the source of truth\n\n- **Cloud Identity** (or Google Workspace) holds the Google accounts and groups that IAM grants roles to.\n- **Google Cloud Directory Sync (GCDS)** runs on-premises, reads Active Directory or LDAP, and copies users and groups to Cloud Identity on a schedule. It never writes to AD. Microsoft Entra ID can provision users automatically instead.\n- **Single sign-on (SSO)**: Cloud Identity sends each sign-in to your identity provider (AD FS, Entra ID, Okta) with SAML or OIDC. Passwords stay in your directory.\n- Disable a person in AD, and their next sign-in fails at once. The next sync suspends the Google account too. No change window is needed.\n\n### Workforce Identity Federation\n\n- Users of an external identity provider use the console, gcloud and APIs **with no Cloud Identity account** and no sync.\n- Map the provider's attributes and groups to principals, then grant IAM roles to a group of federated users.\n- Check that every product you need supports it. Otherwise use Cloud Identity with SSO.\n\n### Groups drive access\n\n- IAM bindings name **groups**, not people. Joining or leaving the AD group changes access with no IAM change.\n- Separate groups for separate jobs: contractors get roles only on the patient-facing app projects; platform engineers get broader roles.\n\n### Privileged and emergency access\n\n- **Privileged Access Manager (PAM)**: a person requests an elevated role for a set time with a reason. An approver grants it, it expires by itself, and every step is logged.\n- **Break-glass accounts**: two or three emergency admin accounts with hardware security keys, credentials kept in a safe, an alert on every sign-in, and a test each quarter.\n- Protect all admins with **2-step verification** (security keys) and context-aware access.\n\n> [!trap] Exam traps\n> Creating local Cloud Identity users for people who are in AD, and reconciling by hand. Access then outlives the AD account.\n>\n> Handing out service account keys to people. People sign in as themselves; workloads use attached or federated identities.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'AD stays authoritative, access ends when the AD account is disabled' | GCDS plus SAML SSO, or Workforce Identity Federation |\n| 'request an admin role for two hours with approval' | Privileged Access Manager |\n| 'emergency access if SSO is down' | Break-glass accounts with security keys and sign-in alerts |",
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
        {
          point:
            'Keep AD or your IdP authoritative: sync with GCDS and sign in by SSO, or use Workforce Identity Federation. Grant to groups; elevate with Privileged Access Manager.',
          check: {
            type: 'choice',
            prompt:
              'A hospital keeps Active Directory as its only identity store. Contract clinicians come and go each week, and their access must end the moment their AD account is disabled. What should you set up?',
            options: [
              'Sync AD users and groups to Cloud Identity with GCDS, sign in through SAML SSO to AD, and grant IAM roles to the synced groups',
              'Create Cloud Identity users for the contractors and remove them in a monthly clean-up',
              'Give each contractor a service account key for the apps they need',
              'Grant the contractors Viewer at the organisation and review access each quarter',
            ],
            answers: [0],
            why: 'With SSO, a disabled AD account cannot sign in at once, and group membership in AD drives IAM. Hand-made users, keys and broad grants leave access behind.',
          },
        },
        {
          point:
            'Pick encryption by the rule’s words: control and revoke (CMEK), hardware (Cloud HSM), key outside Google (Cloud EKM), Google unable to decrypt (client-side).',
          check: {
            type: 'match',
            prompt: 'Match each rule to the encryption choice.',
            pairs: [
              ['We must rotate and revoke the key ourselves', 'CMEK in Cloud KMS'],
              ['Keys must be in FIPS 140-2 Level 3 hardware', 'Cloud HSM'],
              ['The key must stay in our own external key manager', 'Cloud EKM'],
              [
                'Google must be technically unable to decrypt the data',
                'Client-side encryption before upload',
              ],
            ],
            why: 'Each step moves more control to you. Only client-side encryption keeps plaintext away from Google, and Google services then cannot process that data.',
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
          body: "### Health records\n\n- **HIPAA** (United States): sign a **Business Associate Agreement (BAA)** with Google, and use only services that the BAA covers. Security is still shared: you configure IAM, logs and encryption.\n- The **Cloud Healthcare API** stores FHIR, HL7v2 and DICOM data with the right controls.\n\n### Privacy and children\n\n- **GDPR** (EU): lawful basis, data minimisation, the right to be forgotten, and rules on transfers out of the EU.\n- **COPPA** (United States): parental consent and limits on data about children under 13.\n- Design for **delete on request**: know where each person's data lives.\n\n### Location and sovereignty\n\n- Organisation policy «gcp.resourceLocations» keeps new resources in allowed regions.\n- **Assured Workloads** sets up folders with controls for a regime (FedRAMP, CJIS, IL4, EU data boundary and sovereign controls): location, personnel access and key rules.\n- **Access Transparency** logs when Google staff access your content; **Access Approval** makes them ask you first.\n- For the strictest sovereignty, Google Cloud offers sovereign cloud options run with local partners, and Google Distributed Cloud air-gapped.\n\n### Different rules for different data\n\n- Put EU data in an EU folder and US data in a US folder. Set «gcp.resourceLocations» on each **folder**, so each team can only create resources in its allowed locations.\n- **Assured Workloads** folders add the controls of a regime (for example EU Data Boundary, FedRAMP High, IL5): allowed services, locations, and support by people in the right country.\n- **Access Transparency** gives near-real-time logs of Google staff actions on your content, with the reason. **Access Approval** makes staff wait for your approval first. **Key Access Justifications** do the same for key use in Cloud EKM.\n\n> [!trap] Exam traps\n> Assuming every Google Cloud product is covered by the BAA. Check the list of covered products.\n>\n> One organisation-wide location policy for a company with EU and US rules. Set location policies per folder.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'US health records' | HIPAA: BAA plus covered products |\n| 'data must stay in the EU' | Resource location policy, EU regions, Assured Workloads |\n| 'Google staff may access data only with our approval' | Access Approval |\n| 'see when Google staff touched our data' | Access Transparency logs |",
        },
        {
          title: 'Commercial rules: card data and personal data',
          body: "### Card data (PCI DSS)\n\n- **Shrink the scope**: put the cardholder data environment in its own project or folder and its own VPC, with tight firewalls and VPC Service Controls.\n- Better still, **tokenise**: let a payment provider hold the card numbers so your systems never see them.\n- Encrypt card data with CMEK, log every access, and scan for stray card numbers.\n\n### Personal data (PII)\n\n- **Sensitive Data Protection** finds PII in Cloud Storage, BigQuery and more, and **de-identifies** it: masking, tokenisation (format-preserving encryption), bucketing, date shifting.\n- Let analysts work on de-identified copies. Keep the raw data in a restricted project.\n- In BigQuery, use **policy tags** for column-level security and **row-level security** for rows.\n\n### Data ownership\n\n- Customers own their data. Google processes it under the data processing terms.\n- Contracts may say who owns derived data, and where it may be processed.\n\n### De-identification methods, compared\n\n| Method | Reversible? | Same input gives same output? | Use for |\n|---|---|---|---|\n| Masking or redaction | No | Not applicable | Show the last 4 digits; remove fields |\n| Crypto hash (keyed) | No | Yes | Join on a value nobody may recover |\n| **Deterministic encryption** (tokenisation) | Yes, with the key | Yes | Follow one patient across records; re-identify on request |\n| Format-preserving encryption | Yes, with the key | Yes | Keep the format, such as 16 digits |\n| Bucketing, date shifting | No | Varies | Analytics with less detail |\n\n### A re-identification design that regulators accept\n\n1. Sensitive Data Protection de-identifies identifiers with **deterministic encryption**, using a data key wrapped by a **Cloud KMS** key.\n2. Analysts see only tokens. The same patient has the same token, so trends and joins work.\n3. Only a small **privacy office** may use the KMS key and run re-identification, and each use is logged.\n4. Never keep a salt, a key or a mapping table in the same dataset as the tokens.\n\n> [!trap] Exam traps\n> Putting card data in the same project as the analytics platform, so the whole platform falls into PCI scope.\n>\n> An unsalted or plain SHA-256 hash of an identifier. It can be reversed by hashing all known values. Use a keyed method with the key held apart.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'reduce PCI scope' | Separate project and VPC for card data, or tokenise with a provider |\n| 'analysts must not see raw emails or phone numbers' | Sensitive Data Protection de-identification, policy tags |\n| 'follow the same patient, re-identify only on regulator request' | Deterministic encryption with a KMS-wrapped key |\n| 'keep the card-number format' | Format-preserving encryption |",
        },
        {
          title: 'Certifications and audits, including logs',
          body: "### Certifications\n\n- Google Cloud is certified for standards such as **SOC 1, SOC 2, SOC 3**, **ISO/IEC 27001, 27017, 27018**, PCI DSS and more.\n- Download the reports from **Compliance Reports Manager**. Your own app still needs its own controls and audit.\n\n### Cloud Audit Logs\n\n| Log | On by default? | What it records |\n|---|---|---|\n| Admin Activity | Always on, free | Changes to config and IAM |\n| Data Access | Off for most services (on for BigQuery) | Reads and writes of data |\n| System Event | Always on | Google-made changes |\n| Policy Denied | On | Calls refused by a security policy |\n\n- Admin Activity logs are kept 400 days in the «_Required» bucket. Others go to «_Default», kept 30 days unless you change it.\n- Turn on **Data Access logs** for sensitive data; they can be large, so pick the services.\n\n### Keep logs for auditors\n\n- An **aggregated sink** at the organisation sends every project's logs to one central place.\n- Keep long-term copies in a **log bucket with locked retention**, or in Cloud Storage with **Bucket Lock**, or in BigQuery for queries.\n- Give auditors **read-only** access to the logs, not to the systems.\n\n### Evidence, not screenshots\n\n- **Security Command Center** checks the estate against benchmarks (such as CIS) and shows misconfigurations: public buckets, open firewall rules, keys never rotated.\n- **Audit Manager** maps controls of a framework to your resources and collects evidence for an audit.\n- **Cloud Asset Inventory** keeps the history of every resource and policy. Feed changes to Pub/Sub to react in minutes.\n- Route logs with **log scopes** and **Log Analytics** so auditors can query across projects with SQL. Give log buckets CMEK when the rules ask.\n\n> [!trap] Exam traps\n> Expecting Data Access logs to exist for Cloud Storage reads without turning them on.\n>\n> Sampling resources by hand once a quarter. Use continuous checks (SCC, policies, asset feeds) that produce evidence all the time.\n\n### Keyword signals\n\n| When the question says | Think |\n|---|---|\n| 'keep all audit logs for 7 years, tamper-proof' | Org-level sink to a locked bucket |\n| 'who read this patient file?' | Data Access audit logs |\n| 'continuous evidence for auditors' | Security Command Center findings and Audit Manager |\n| 'react within minutes to a new public bucket' | Cloud Asset Inventory feed to Pub/Sub, plus an org policy to prevent it |",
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
        {
          point:
            'De-identify with Sensitive Data Protection: deterministic encryption with a KMS-wrapped key keeps joins and allows controlled re-identification; masking and hashing do not reverse.',
          check: {
            type: 'choice',
            prompt:
              'Analysts must follow the same patient across visits, must never see identifiers, and a privacy office must re-identify a record on a regulator’s request. What should you use?',
            options: [
              'Deterministic encryption in Sensitive Data Protection with a KMS-wrapped key that only the privacy office can use',
              'SHA-256 of the identifier, with the salt stored in the same dataset',
              'A new random ID on each load, with the mapping table in the analytics dataset',
              'Row-level security on the raw table',
            ],
            answers: [0],
            why: 'Deterministic encryption gives the same token for the same patient and reverses only with the key, which a small group holds. A salt or mapping table next to the data lets analysts reverse it.',
          },
        },
      ],
    },
  ],
};
