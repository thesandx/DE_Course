/**
 * The Altostrat Media case study, in the course's own words, with its drill.
 * The official text is Google's: the page links to it and never copies it.
 */

import type { CaseStudy } from '@/types/gcp';

export const study: CaseStudy = {
  slug: 'altostrat-media',
  company: 'Altostrat Media',
  tagline: 'A media company with a huge audio and video library that wants generative AI',
  hue: 7,
  source:
    'https://services.google.com/fh/files/misc/v6.1_pca_altostrat_media_case_study_english.pdf',
  overview:
    'Altostrat owns a very large library of podcasts, interviews, news and documentaries. It already runs on Google Cloud: **GKE** serves the platform, **Cloud Storage** holds the media, **BigQuery** is the warehouse, and **Cloud Run functions** do event work such as transcoding. Some ingestion and archive systems still run **on premises** and will move later. Sign-in mixes Google identity and outside providers. Monitoring mixes Cloud Monitoring and Prometheus, with alerts by email.\n\n### What they want\n\nGenerative AI everywhere: a chat assistant that answers users at any hour, automatic summaries and metadata for every asset, detection of harmful content, and insight into trends. The executives say **reliability and cost** come first.\n\n### How to read it\n\n- They already use GKE, Cloud Storage, BigQuery and Cloud Run functions. Build on them; do not replace them.\n- Hybrid is real: Kubernetes both on premises and in the cloud, and fast, secure links for ingest.\n- Every AI feature needs a **prebuilt or Gemini answer first**, and it must be **auditable and explainable**.',
  business: [
    'Make operations faster and more reliable in the cloud and on premises',
    'Make deploying apps simpler',
    'Cut storage cost while keeping media available and scalable',
    'Talk to users in natural language, with support at any hour',
    'Summarise media and extract rich metadata automatically',
    'Find and filter inappropriate content',
    'Use data on content and trends to guide strategy',
  ],
  technical: [
    'Modern CI/CD for containers, managed from one place',
    'Secure, fast hybrid connectivity for ingest',
    'Scalable Kubernetes on premises and in the cloud',
    'Lower storage cost as the library grows',
    'AI detection of harmful content',
    'AI that can be audited and explained',
    'LLM chat and summaries for personalised experiences',
  ],
  solutions: [
    {
      need: 'Kubernetes on premises and in the cloud, managed the same way',
      answer:
        '**GKE Enterprise** fleets (GKE clusters in the cloud, GKE on bare metal on premises) with Config Sync',
      why: 'One management plane and one policy set for both sides. Running separate tools per site is what they want to stop.',
    },
    {
      need: 'Modern, central CI/CD for containers',
      answer:
        '**Cloud Build** and **Artifact Registry**, with **Cloud Deploy** promoting releases to every cluster',
      why: 'Build once, scan, and promote the same image everywhere, with approvals and rollback.',
    },
    {
      need: 'Secure, high-performance hybrid ingest',
      answer: '**Dedicated or Partner Interconnect**, with HA VPN or MACsec for encryption',
      why: 'Interconnect gives steady bandwidth for large media files; encryption covers the security part.',
    },
    {
      need: 'Cheaper storage for a growing library',
      answer: '**Cloud Storage Autoclass**, or lifecycle rules to Nearline, Coldline and Archive',
      why: 'Old media is watched rarely. Moving it to colder classes cuts cost and keeps it available.',
    },
    {
      need: 'Summaries and metadata for audio and video',
      answer:
        '**Gemini** for summaries; **Speech-to-Text**, **Video Intelligence** and **Natural Language** for transcripts, labels and entities',
      why: 'Prebuilt APIs and Gemini need no model training. Run them from Cloud Run functions when a file lands.',
    },
    {
      need: 'Detect harmful content',
      answer:
        '**Vision** and **Video Intelligence** safe-search and explicit-content detection, Gemini safety filters, and a human review queue',
      why: 'Prebuilt detection finds most cases; people review the borderline ones.',
    },
    {
      need: 'A 24/7 assistant that answers in natural language',
      answer:
        'A **Conversational Agents** chatbot or an agent on the **Agent Platform**, grounded on the catalogue with RAG',
      why: 'Grounding keeps answers on real content and lets the bot cite it.',
    },
    {
      need: 'Auditable, explainable AI',
      answer:
        'Log prompts and answers, keep model versions in the Model Registry, use **evaluation** and explanations, and screen with **Model Armor**',
      why: 'An audit needs to know which model gave which answer, why, and what was blocked.',
    },
    {
      need: 'Alerts that people act on',
      answer:
        '**Cloud Monitoring** with Managed Service for Prometheus, SLO-based alerts, and channels other than email',
      why: 'Their email alerts are ignored. Symptom alerts to a paging channel get action.',
    },
  ],
  traps: [
    'Replacing GKE with VMs or another platform. They already chose GKE; extend it to on premises with GKE Enterprise.',
    'Training custom models for summaries or moderation. Gemini and the prebuilt APIs do it now.',
    'Archive class for media that is still watched often. Use Autoclass or rules by age.',
    'An AI design with no audit trail. The case asks for auditable, explainable AI.',
  ],
  diagram: {
    kind: 'flow',
    title: 'From a new episode to a searchable, safe asset',
    scenario:
      'Altostrat’s on-premises studio finishes a new documentary episode. It must reach the cloud fast, be transcribed, summarised, tagged and checked for harmful content, and then be findable by the chat assistant.',
    steps: [
      {
        n: 1,
        icon: 'interconnect',
        zone: 'On premises to cloud',
        label: 'Ingest over Interconnect',
        note: 'Large files, steady bandwidth, encrypted with MACsec or HA VPN',
      },
      {
        n: 2,
        icon: 'cloud-storage',
        label: 'Land in Cloud Storage',
        note: 'Autoclass keeps old media cheap',
        chips: ['Autoclass'],
      },
      {
        n: 3,
        icon: 'functions',
        label: 'Cloud Run functions run on upload',
        note: 'Transcode, then call the AI services',
      },
      {
        n: 4,
        icon: 'vertex-ai',
        label: 'Gemini and prebuilt APIs',
        note: 'Transcript, summary, labels, unsafe-content checks',
        tone: 'brand',
        chips: ['Speech-to-Text', 'Video Intelligence', 'Gemini'],
      },
    ],
    edges: ['upload', 'object event', 'API calls'],
    fork: {
      label: 'Results go to',
      boxes: [
        { icon: 'bigquery', label: 'BigQuery', note: 'Metadata and trends for analysts' },
        { icon: 'search', label: 'Grounded chat assistant', note: 'Answers from the catalogue' },
        { icon: 'users', label: 'Human review queue', note: 'Borderline content', tone: 'gold' },
      ],
    },
    walk: [
      'The studio sends the finished episode over Interconnect, which gives steady bandwidth for large files; MACsec or HA VPN encrypts it.',
      'The file lands in a Cloud Storage bucket with Autoclass, so it gets cheaper by itself as people stop watching it.',
      'The upload event starts Cloud Run functions, which transcode the file and call the AI services.',
      'Speech-to-Text, Video Intelligence and Gemini write the transcript, summary and labels, and flag unsafe content; the results go to BigQuery, the chat assistant’s index, and a human review queue.',
    ],
    caption:
      'Build on what Altostrat already has: Cloud Storage, Cloud Run functions, BigQuery and GKE. Prebuilt AI and Gemini first, with a human in the loop for borderline content.',
  },
  questions: [
    {
      station: 'network-storage-compute',
      prompt:
        'Altostrat wants to run its content platform on Kubernetes both in its own data centre and on Google Cloud, with one way to manage policy and configuration. What should you recommend?',
      options: [
        'GKE Enterprise with fleets: GKE in the cloud, GKE on bare metal on premises, and Config Sync',
        'Separate self-managed Kubernetes clusters with different tools on each side',
        'Move everything to Compute Engine VMs',
        'Cloud Run only, and shut down the on-premises clusters this month',
      ],
      answers: [0],
      why: 'GKE Enterprise manages clusters in both places as one fleet with shared policy, which meets the hybrid Kubernetes requirement.',
    },
    {
      station: 'storage-systems',
      prompt:
        'Altostrat’s library grows by terabytes each month. New media is watched heavily, and older media is rarely played, but must stay available. How should they cut storage cost?',
      options: [
        'Turn on Autoclass (or lifecycle rules by age) on the media buckets',
        'Move all media to the Archive class now',
        'Store media on persistent disks attached to GKE nodes',
        'Delete media older than a year',
      ],
      answers: [0],
      why: 'Autoclass moves rarely used objects to colder classes and back when they are read, so cost falls and media stays available.',
    },
    {
      station: 'prebuilt-ai',
      prompt:
        'Altostrat needs a short summary and searchable metadata for every new podcast episode, with as little ML work as possible. What should you use?',
      options: [
        'Speech-to-Text for the transcript, Gemini for the summary, and Natural Language for entities, started by a Cloud Run function on upload',
        'Train a custom summarisation model from scratch',
        'Ask staff to write summaries by hand',
        'Translation API only',
      ],
      answers: [0],
      why: 'Prebuilt APIs and Gemini handle transcripts, summaries and entities with no training, and the event-driven function fits their current setup.',
    },
    {
      station: 'prebuilt-ai',
      prompt:
        'Altostrat must detect and filter inappropriate video content before it is published. Which design fits best?',
      options: [
        'Video Intelligence explicit-content detection and Gemini safety checks, with borderline items sent to human reviewers',
        'A keyword filter on the file names',
        'Let users report bad content after publishing',
        'A VPC firewall rule',
      ],
      answers: [0],
      why: 'Prebuilt detection catches most cases at upload; a human review step handles the uncertain ones.',
    },
    {
      station: 'security-design',
      prompt:
        'Altostrat’s executives require that AI decisions can be audited and explained. What should the AI design include? Choose two.',
      options: [
        'Logging of prompts, responses and the model version for each answer',
        'Model evaluation and explanation records kept with each model version in the registry',
        'Turning off all logs to protect privacy',
        'Using a different model for every request at random',
      ],
      answers: [0, 1],
      why: 'Logs show what happened; versioned models with evaluations explain which model decided and how well it performs.',
    },
    {
      station: 'network-topologies',
      prompt:
        'Altostrat ingests large media files from on premises every day and needs a secure, high-performance link. What should you set up?',
      options: [
        'Dedicated or Partner Interconnect, encrypted with MACsec or HA VPN over the Interconnect',
        'Classic VPN with one tunnel over the internet',
        'Upload files through the public console',
        'Cloud NAT',
      ],
      answers: [0],
      why: 'Interconnect gives the bandwidth and reliability for big files; MACsec or HA VPN adds the encryption.',
    },
    {
      station: 'release-management',
      prompt:
        'Altostrat wants modern, centrally managed CI/CD for its container deployments to many clusters. What should you recommend?',
      options: [
        'Cloud Build and Artifact Registry to build and scan once, and Cloud Deploy to promote releases to each cluster with approvals',
        'Each team builds images on its laptop and pushes to production',
        'A cron job that copies images to every node',
        'Cloud Scheduler with a shell script',
      ],
      answers: [0],
      why: 'A single pipeline builds and scans one artifact, and Cloud Deploy promotes it to every target with approvals and rollback.',
    },
    {
      station: 'observability',
      prompt:
        'Altostrat’s alerts go to email and are often missed. They use Cloud Monitoring and Prometheus. What should you change?',
      options: [
        'Use Managed Service for Prometheus with Cloud Monitoring, alert on SLO burn rates, and send pages to an on-call channel',
        'Add more email recipients',
        'Turn off Prometheus and all alerts',
        'Check dashboards once a week',
      ],
      answers: [0],
      why: 'One managed monitoring stack with symptom-based alerts to a paging channel gets attention and keeps Prometheus metrics.',
    },
    {
      station: 'prebuilt-ai',
      prompt:
        'Altostrat wants a 24/7 assistant that answers users’ questions about its content in natural language and recommends shows. What is the best approach?',
      options: [
        'An agent on the Agent Platform (or Conversational Agents) grounded on the catalogue and viewing data, with recommendations from the data',
        'A fixed FAQ page',
        'A chatbot with no access to the catalogue',
        'A call centre open 24 hours',
      ],
      answers: [0],
      why: 'Grounding on the catalogue keeps answers correct, and the agent can call tools for personal recommendations.',
    },
    {
      station: 'business-requirements',
      prompt:
        'The Altostrat executive statement puts reliability and cost management first. Which choice best reflects that?',
      options: [
        'Prefer managed services and prebuilt AI with autoscaling, and track SLOs and spend per feature',
        'Build every AI model in-house for full control',
        'Buy the largest machines to be safe',
        'Delay all AI features until costs are zero',
      ],
      answers: [0],
      why: 'Managed and prebuilt services cut operations work and scale with demand, and tracking SLOs and spend makes reliability and cost visible.',
    },
    {
      station: 'network-storage-compute',
      prompt:
        'Altostrat transcodes long documentaries with Cloud Run functions when files land in Cloud Storage. Two-hour films now fail because the work runs past the function’s time limit, and the team wants less code to maintain. What should it use?',
      options: [
        'The Transcoder API, started by an Eventarc trigger when a file lands',
        'A larger memory setting on the same function',
        'A VM that polls the bucket every minute',
        'A GKE Standard cluster with a custom FFmpeg operator',
      ],
      answers: [0],
      why: 'The Transcoder API is a managed service for long media jobs, so the team stops maintaining transcoding code, and Eventarc starts it on each upload. More memory does not lift the time limit.',
    },
    {
      station: 'security-design',
      prompt:
        'Altostrat staff sign in with Google Identity, but partner editors use their own third-party identity provider. Editors need the console and APIs for one project only, and Altostrat does not want to copy their accounts. What fits?',
      options: [
        'Workforce Identity Federation for the partner provider, with roles granted to the federated editors’ group on that project',
        'Create Cloud Identity accounts for each editor and sync them by hand',
        'Share one Google account among the editors',
        'Give the editors a service account key',
      ],
      answers: [0],
      why: 'Workforce Identity Federation lets users of an external provider use Google Cloud with no account copies, and the grant stays on one project. Shared accounts and keys remove accountability.',
    },
    {
      station: 'prebuilt-ai',
      prompt:
        'Altostrat wants to replace the model behind its content assistant with a newer one, but executives require evidence that answers stay accurate and safe. What should the team do? Choose two.',
      options: [
        'Run a fixed evaluation set on both models with the Gen AI evaluation service and compare groundedness and safety',
        'Roll out to a small share of users first and watch feedback and quality metrics before full rollout',
        'Switch all users at once because newer models are always better',
        'Fine-tune the old model instead',
        'Remove the safety filters to make answers more complete',
      ],
      answers: [0, 1],
      why: 'Offline evaluation compares the models on the same prompts, and a gradual rollout checks real use with a small blast radius. Switching blindly gives no evidence, and removing filters breaks the safety need.',
    },
    {
      station: 'business-processes',
      prompt:
        'Altostrat runs many teams’ workloads on shared GKE clusters, and finance cannot tell which team spends what. What should it set up? Choose two.',
      options: [
        'GKE cost allocation, so namespace and label costs appear in the billing export',
        'Detailed billing export to BigQuery with dashboards per team (showback)',
        'One cluster per developer',
        'A monthly email asking teams to guess their share',
        'A budget that stops the clusters when reached',
      ],
      answers: [0, 1],
      why: 'GKE cost allocation splits shared cluster costs by namespace and label, and the billing export makes them visible per team. Budgets alert rather than stop, and a cluster per developer wastes money.',
    },
    {
      station: 'release-management',
      prompt:
        'Altostrat wants only images built by its pipeline and scanned for vulnerabilities to run on its clusters on premises and in the cloud, released the same way to every cluster. What should it use? Choose two.',
      options: [
        'Binary Authorization with attestations from the build and the scan',
        'Cloud Deploy delivery pipelines that promote the same release to each target cluster',
        'kubectl apply from each developer’s laptop',
        'A wiki page listing approved image tags',
        'A different pipeline tool for each cluster',
      ],
      answers: [0, 1],
      why: 'Binary Authorization enforces which images may run, and Cloud Deploy promotes one release through all targets with approvals and rollback. Laptop deploys and wiki lists enforce nothing.',
    },
  ],
};
