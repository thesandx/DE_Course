/**
 * Diagrams for line 3: Designing for security and compliance. Keyed by
 * station slug; each diagram names the concept it explains. See
 * lib/course/gcp/README.md > Diagrams.
 */

import type { GcpDiagram } from '@/types/gcp';

export const DIAGRAMS: Readonly<Record<string, readonly GcpDiagram[]>> = {
  'security-design': [
    {
      concept: 1,
      kind: 'layers',
      title: 'Where to grant access in the resource hierarchy',
      scenario:
        'A bank has a security team, a finance team and twenty app teams. It wants each team to see only its own projects, and the security team to audit everything, without granting roles one project at a time.',
      rail: 'Roles and policies inherit down',
      nested: true,
      layers: [
        {
          n: 1,
          icon: 'org',
          label: 'Organization',
          note: 'Org policies for all. Security reviewers get read roles here.',
          tone: 'iris',
        },
        {
          n: 2,
          icon: 'layers',
          label: 'Folders',
          note: 'One per department or environment, such as Prod and Dev.',
          tone: 'brand',
        },
        {
          n: 3,
          icon: 'project',
          label: 'Projects',
          note: 'One per app and environment. The billing and quota boundary.',
          tone: 'gold',
        },
        {
          n: 4,
          icon: 'cloud-storage',
          label: 'Resources',
          note: 'A bucket or dataset can take its own grant when needed.',
          tone: 'easy',
        },
      ],
      walk: [
        'Grant broad, read-only audit roles at the organisation, and set org policies there.',
        'Grant a team its roles on its folder; every project inside inherits them.',
        'Keep each app and environment in its own project, so access and cost stay apart.',
        'Grant on a single resource only for a narrow need.',
      ],
      caption:
        'Grant roles to groups, not people, and use predefined or custom roles, not Owner or Editor. Separation of duties: the people who approve a change are not the people who make it.',
    },
    {
      concept: 2,
      kind: 'spectrum',
      title: 'Who holds the encryption key?',
      scenario:
        'A health company stores records in Cloud Storage and BigQuery. Its regulators ask who can read the data and who controls the keys. Each option to the right gives the company more control and more work.',
      from: 'Google manages',
      to: 'You hold the key',
      stops: [
        {
          n: 1,
          icon: 'lock',
          label: 'Default encryption',
          note: 'Always on, at rest and in transit. Nothing to do.',
          tone: 'easy',
        },
        {
          n: 2,
          icon: 'kms',
          label: 'CMEK in Cloud KMS',
          note: 'You create, rotate and disable the key.',
          tone: 'brand',
        },
        {
          n: 3,
          icon: 'hsm',
          label: 'Cloud HSM',
          note: 'The key lives in a FIPS 140-2 Level 3 hardware module.',
          tone: 'iris',
        },
        {
          n: 4,
          icon: 'ekm',
          label: 'Cloud EKM',
          note: 'The key stays in a key manager outside Google.',
          tone: 'hard',
        },
      ],
      walk: [
        'Google encrypts all data by default, so encryption itself is never the gap.',
        'Customer-managed keys let you rotate keys and cut off access by disabling the key.',
        'Cloud HSM keeps keys in certified hardware for strict rules.',
        'External keys stay with a partner key manager, so Google cannot use them alone.',
      ],
      caption:
        'Keep secrets such as passwords and API keys in Secret Manager, never in code or images. Sensitive Data Protection finds and masks personal data in stored content.',
    },
    {
      concept: 3,
      kind: 'flow',
      title: 'Admin access with no public IP and no VPN',
      scenario:
        'Engineers must reach production VMs to fix problems. The security team wants no external IP addresses, no bastion host to patch, and a check of who and from which device.',
      steps: [
        {
          n: 1,
          icon: 'user',
          zone: 'Anywhere',
          label: 'Engineer',
          note: 'Signs in with the company identity.',
          tone: 'plain',
        },
        {
          n: 2,
          icon: 'shield',
          label: 'Identity-Aware Proxy',
          note: 'Checks identity, group and device before it lets traffic in.',
          tone: 'brand',
        },
        {
          n: 3,
          icon: 'firewall',
          label: 'Firewall rule',
          note: 'Allows only the IAP range 35.235.240.0/20 to port 22.',
          tone: 'gold',
        },
        {
          n: 4,
          icon: 'compute-engine',
          label: 'Private VM',
          note: 'No external IP. Every session is logged.',
          tone: 'easy',
        },
      ],
      edges: ['request', 'allowed', 'SSH'],
      walk: [
        'The engineer asks for an SSH session from a browser or gcloud.',
        'IAP checks the user and, with context-aware access, the device, against an IAM role.',
        'The VM accepts SSH only from the IAP range, so nothing else can try.',
        'The VM never needs a public address, and audit logs record each session.',
      ],
      caption:
        'IAP replaces both the bastion host and the VPN for admin access. Security Command Center then watches the whole organisation for open ports, public buckets and threats.',
    },
    {
      concept: 4,
      kind: 'flow',
      title: 'A software supply chain you can trust',
      scenario:
        'An attacker once pushed a changed image straight to a production cluster at a payments firm. Now only images built by the pipeline, scanned and signed, may run.',
      steps: [
        {
          n: 1,
          icon: 'code',
          label: 'Source',
          note: 'Reviewed pull requests only.',
          tone: 'plain',
        },
        {
          n: 2,
          icon: 'cloud-build',
          label: 'Cloud Build',
          note: 'Builds the image and records its provenance.',
          tone: 'gold',
        },
        {
          n: 3,
          icon: 'artifact-registry',
          label: 'Artifact Registry',
          note: 'Stores the image; Artifact Analysis scans it for flaws.',
          tone: 'brand',
        },
        {
          n: 4,
          icon: 'security',
          label: 'Binary Authorization',
          note: 'Admits only images with the right attestations.',
          tone: 'hard',
        },
        {
          n: 5,
          icon: 'gke',
          label: 'GKE or Cloud Run',
          note: 'Runs only what passed every check.',
          tone: 'easy',
        },
      ],
      edges: ['commit', 'image', 'scanned', 'admitted'],
      walk: [
        'Every change starts as reviewed code in the repository.',
        'The build service creates the image and a signed record of how it was built.',
        'The registry scans the image for known vulnerabilities.',
        'Binary Authorization blocks any image without the required signatures.',
        'The cluster or service runs only trusted images.',
      ],
      caption:
        'For AI apps, Model Armor screens prompts and responses for injection and data leaks. Give an agent only the tools and permissions its task needs.',
    },
    {
      concept: 5,
      kind: 'flow',
      title: 'People keep one identity: AD, synced and federated',
      scenario:
        'A hospital group keeps Active Directory as its only list of people. Staff and contract clinicians must reach Google Cloud apps with their AD sign-in, and a contractor must lose access the moment AD disables them.',
      steps: [
        {
          n: 1,
          icon: 'users',
          zone: 'On premises',
          label: 'Active Directory',
          note: 'The one source of truth for people and groups.',
          tone: 'plain',
        },
        {
          n: 2,
          icon: 'refresh',
          label: 'GCDS',
          note: 'Copies users and groups one way, on a schedule.',
          tone: 'sky',
        },
        {
          n: 3,
          icon: 'user',
          label: 'Cloud Identity',
          note: 'Google accounts and groups for IAM to use.',
          tone: 'brand',
        },
        {
          n: 4,
          icon: 'permissions',
          label: 'IAM on groups',
          note: 'Roles name groups, so AD group changes change access.',
          tone: 'easy',
        },
      ],
      edges: ['sync', 'groups', 'bindings'],
      fork: {
        label: 'Sign-in and elevation',
        boxes: [
          {
            n: 5,
            icon: 'lock',
            label: 'SSO to AD',
            note: 'AD checks the password; a disabled account fails at once.',
            tone: 'iris',
          },
          {
            n: 6,
            icon: 'key',
            label: 'Privileged Access Manager',
            note: 'Admin roles for hours, with approval and a log.',
            tone: 'gold',
          },
        ],
      },
      walk: [
        'Active Directory stays the only place where people are created, changed and disabled.',
        'Google Cloud Directory Sync reads AD and copies users and groups to Cloud Identity. It never writes to AD.',
        'Cloud Identity holds the accounts and groups that IAM can name.',
        'Roles go to groups, such as contractors on the patient app projects only, so joining or leaving a group in AD changes access.',
        'Each sign-in goes to AD through SAML SSO. A disabled AD account cannot sign in, with no change window.',
        'Engineers who need production write access request it in Privileged Access Manager for a few hours, with approval.',
      ],
      caption:
        'Workforce Identity Federation is the other path: users of the external provider reach the console and APIs with no Cloud Identity account and no sync.',
    },
  ],

  compliance: [
    {
      concept: 1,
      kind: 'pairs',
      title: 'The rule, and what it asks of the design',
      scenario:
        'A health-tech company serves patients in the US and Europe, and its app has a section for children. Each law adds a specific duty to the architecture.',
      left: 'The rule',
      right: 'What the design does',
      pairs: [
        ['HIPAA: US health data', 'Sign a BAA; use only covered products', 'shield'],
        ['COPPA: children under 13 in the US', 'Parental consent; collect the minimum', 'users'],
        [
          'GDPR: personal data in the EU',
          'Lawful basis, erasure on request, data location',
          'globe',
        ],
        ['Data sovereignty', 'Assured Workloads; location org policy', 'org'],
      ],
      walk: [
        'Name the law the question mentions, then the duty it adds.',
        'Compliance is shared: Google covers the platform, you cover how you use it.',
      ],
      caption:
        'For HIPAA, the answer is a Business Associate Agreement with Google plus your own controls; Google Cloud is not "HIPAA certified" on its own.',
    },
    {
      concept: 2,
      kind: 'boundary',
      title: 'Keep card data in the smallest possible box',
      scenario:
        'An online shop takes card payments. Every system that touches card numbers is in PCI DSS scope and must be audited. The design keeps card data in one small, isolated place.',
      inside: {
        label: 'PCI scope: its own project and network',
        boxes: [
          {
            n: 1,
            icon: 'cloud-run',
            label: 'Payment service',
            note: 'The only code that sees card numbers.',
            tone: 'hard',
          },
          {
            n: 2,
            icon: 'kms',
            label: 'Token vault',
            note: 'Swaps card numbers for tokens; encrypted with CMEK.',
            tone: 'iris',
          },
        ],
      },
      outside: [
        {
          n: 3,
          icon: 'bigquery',
          label: 'Analytics with tokens',
          note: 'Sees tokens only, so it is out of scope.',
          tone: 'easy',
          verdict: 'allowed',
        },
        {
          n: 3,
          icon: 'compute-engine',
          label: 'Other apps reading raw cards',
          note: 'No network path, no IAM grant.',
          tone: 'plain',
          verdict: 'blocked',
        },
      ],
      walk: [
        'Only the payment service handles card numbers, in its own project and VPC.',
        'Card numbers become tokens at once; the vault keeps the mapping, encrypted.',
        'Every other system works with tokens, so it stays outside the audit scope.',
      ],
      caption:
        'Shrink the scope first, then protect it. Sensitive Data Protection can find and de-identify card numbers and other personal data that leaked into logs or tables.',
    },
    {
      concept: 3,
      kind: 'flow',
      title: 'Audit logs that an auditor can trust',
      scenario:
        'An auditor asks a bank who changed IAM roles and who read customer data last year. The bank must show complete logs that nobody could edit or delete.',
      steps: [
        {
          n: 1,
          icon: 'audit-logs',
          label: 'Cloud Audit Logs',
          note: 'Admin Activity is always on. Turn on Data Access logs.',
          tone: 'brand',
        },
        {
          n: 2,
          icon: 'logging',
          label: 'Aggregated sink',
          note: 'At the organisation, with all child projects included.',
          tone: 'iris',
        },
        {
          n: 3,
          icon: 'lock',
          label: 'Locked storage',
          note: 'A log bucket or Cloud Storage with a locked retention policy.',
          tone: 'gold',
        },
        {
          n: 4,
          icon: 'users',
          label: 'Auditors',
          note: 'Read-only access to the logs and to compliance reports.',
          tone: 'easy',
        },
      ],
      edges: ['every project', 'kept', 'read'],
      walk: [
        'Admin Activity logs record every configuration change; Data Access logs record reads, and you must enable most of them.',
        'One sink at the organisation collects the logs of every project, even new ones.',
        'A locked retention policy keeps the logs for the required years, unchanged.',
        'Auditors get a read-only role; Google’s own certificates (ISO, SOC) are in the Compliance Reports Manager.',
      ],
      caption:
        'A sink set at the project level misses new projects. The exam answer is an aggregated sink at the organisation or folder.',
    },
  ],
};
