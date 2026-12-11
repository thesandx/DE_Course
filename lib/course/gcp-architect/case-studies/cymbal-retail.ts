/**
 * The Cymbal Retail case study, in the course's own words, with its drill.
 * The official text is Google's: the page links to it and never copies it.
 */

import type { CaseStudy } from '@/types/gcp';

export const study: CaseStudy = {
  slug: 'cymbal-retail',
  company: 'Cymbal Retail',
  tagline: 'A fast-growing online retailer that wants generative AI for its catalogue and sales',
  hue: 8,
  source: 'https://services.google.com/fh/files/misc/v6.1_pca_cymbal_retail_case_study_english.pdf',
  overview:
    'Cymbal sells a very large range of products online, and keeping the catalogue correct is a constant fight. Its systems are a mix of **on premises and cloud**: MySQL, SQL Server, Redis and MongoDB databases, Kubernetes clusters, **SFTP file transfers and batch ETL** with suppliers, a web shop that searches by exact names and categories, an **IVR** phone system, and call-centre staff who type orders by hand. Monitoring uses several open-source tools.\n\n### What they want\n\nThree things: **generative AI to enrich the catalogue** (attributes, descriptions and image variants from supplier data, checked by staff), **conversational shopping** with AI agents that understand what customers mean, and a **modern technical stack** with less manual work, better data handling and proactive monitoring. Goals: better search, more engagement and sales, fewer returns, lower call-centre and data-centre costs.\n\n### How to read it\n\n- Generated content needs a **human-in-the-loop** review step before it reaches the catalogue.\n- Product search in natural language points to **AI Commerce Search** (formerly Vertex AI Search for commerce, part of Discovery AI) and conversational agents.\n- Cost cuts come from automation (fewer manual orders) and leaving the data centre.',
  business: [
    'Automate catalogue enrichment with fewer errors and consistent data',
    'Help customers find products faster with better search',
    'Make shopping more personal and engaging, and cut returns',
    'Raise conversion and revenue',
    'Cut call-centre staff costs and data-centre hosting costs',
  ],
  technical: [
    'Generate product attributes from supplier titles, descriptions and images, in Cymbal’s catalogue structure',
    'Create image variants: colours, backgrounds, text overlays',
    'Understand natural-language requests and return relevant products',
    'Scale with a huge, growing catalogue',
    'A review screen where staff approve, reject or edit AI suggestions',
    'Secure, compliant handling of customer and product data, including agent chats',
  ],
  solutions: [
    {
      need: 'Attributes and descriptions from supplier data',
      answer:
        '**Gemini** (multimodal) on the Agent Platform, prompted with Cymbal’s attribute schema and grounded on the existing catalogue',
      why: 'Gemini reads text and images together and can return structured attributes that fit the catalogue.',
    },
    {
      need: 'Image variants and edits',
      answer:
        '**Imagen** on the Agent Platform for editing: colour changes, new backgrounds, text overlays',
      why: 'An image generation model does variants from one base photo with no photo shoot.',
    },
    {
      need: 'Staff review before publishing',
      answer:
        'A **human-in-the-loop** review app (for example on Cloud Run) that writes approved items to the catalogue',
      why: 'Generated content can be wrong. People approve, reject or edit it before customers see it.',
    },
    {
      need: 'Natural-language product discovery',
      answer:
        '**AI Commerce Search** (formerly Vertex AI Search for commerce, Discovery AI) for search and recommendations, behind a **conversational agent**',
      why: 'It understands intent and ranks products for retail; the agent turns a chat into searches.',
    },
    {
      need: 'Fewer call-centre orders',
      answer:
        'Virtual agents in the web, app and phone channel (**Gemini Enterprise for Customer Experience**, formerly Customer Engagement Suite) that can complete orders and hand off to people',
      why: 'Customers finish more orders themselves, and staff take only the hard cases.',
    },
    {
      need: 'Replace SFTP and batch ETL with suppliers',
      answer:
        'Supplier uploads to **Cloud Storage** or APIs through **Apigee**, events to **Pub/Sub**, processing in **Dataflow** or Cloud Run',
      why: 'Event-driven intake removes manual transfers and catches errors at once.',
    },
    {
      need: 'Leave the data centre for the databases',
      answer:
        '**Database Migration Service** to Cloud SQL or AlloyDB; **Memorystore** for Redis; **Firestore with MongoDB compatibility** for documents',
      why: 'Managed services cut hosting and admin cost, and each one matches the engine they use today.',
    },
    {
      need: 'Secure, compliant customer data',
      answer:
        'IAM least privilege, CMEK where needed, **Sensitive Data Protection** on chat logs, **Model Armor** on the agents, VPC Service Controls around data',
      why: 'Chats can hold personal data; screening and perimeters keep it safe and auditable.',
    },
  ],
  traps: [
    'Publishing generated attributes or images straight to the catalogue. The case asks for human review.',
    'Building a search engine from scratch. AI Commerce Search is the retail answer.',
    'Keeping SFTP and nightly batch jobs. They are named as the problem.',
    'Ignoring the call centre. Cutting its cost is a business requirement.',
  ],
  diagram: {
    kind: 'flow',
    title: 'From a supplier file to a product customers can find',
    scenario:
      'A supplier sends 2,000 new products with short titles and one photo each. Cymbal wants full attributes, colour variants and descriptions in its catalogue within a day, checked by staff, and findable by customers who describe what they want in plain words.',
    steps: [
      {
        n: 1,
        icon: 'apigee',
        zone: 'Supplier',
        label: 'Supplier API or upload',
        note: 'Through Apigee or into Cloud Storage, not SFTP',
      },
      {
        n: 2,
        icon: 'pubsub',
        label: 'Event on Pub/Sub',
        note: 'Each new product starts the enrichment',
      },
      {
        n: 3,
        icon: 'vertex-ai',
        label: 'Gemini and Imagen',
        note: 'Attributes, descriptions and image variants',
        tone: 'brand',
      },
      {
        n: 4,
        icon: 'users',
        label: 'Staff review screen',
        note: 'Approve, reject or edit each suggestion',
        tone: 'gold',
      },
      {
        n: 5,
        icon: 'search',
        label: 'AI Commerce Search',
        note: 'Catalogue indexed for natural-language search',
      },
    ],
    edges: ['product data', 'trigger', 'suggestions', 'approved'],
    fork: {
      label: 'Customers reach it through',
      boxes: [
        { icon: 'device', label: 'Web and app agent', note: 'Chat that finds and orders products' },
        { icon: 'user', label: 'Phone agent', note: 'Fewer calls reach staff' },
      ],
    },
    walk: [
      'The supplier sends product data through an Apigee API or a Cloud Storage upload, which replaces the SFTP transfers.',
      'Each new product publishes an event to Pub/Sub, so enrichment starts at once instead of in a nightly batch.',
      'Gemini writes the attributes and description in Cymbal’s catalogue structure, and Imagen makes colour and background variants of the photo.',
      'Staff see each suggestion in a review screen and approve, reject or edit it; only approved items reach the catalogue.',
      'The catalogue is indexed in AI Commerce Search, so customers find products by describing them to the web, app or phone agent.',
    ],
    caption:
      'Generated content always passes a human review before customers see it. AI Commerce Search and conversational agents answer the discovery and call-centre requirements.',
  },
  questions: [
    {
      station: 'prebuilt-ai',
      prompt:
        'Cymbal receives supplier products with short titles and one image. They need attributes that fit their catalogue structure, with the least custom ML. What should you use?',
      options: [
        'A multimodal Gemini model prompted with Cymbal’s attribute schema, with output checked by staff',
        'Train a custom vision model for every product category',
        'Translation API on the titles',
        'Manual data entry by more staff',
      ],
      answers: [0],
      why: 'Gemini reads text and images and can return structured attributes in a given schema, with no custom training.',
    },
    {
      station: 'prebuilt-ai',
      prompt:
        'Cymbal wants several colour variants and new backgrounds for each product photo. What should you use?',
      options: [
        'Imagen image editing on the Agent Platform',
        'Cloud Vision label detection',
        'Document AI',
        'Video Intelligence',
      ],
      answers: [0],
      why: 'Imagen generates and edits images, including colour changes, backgrounds and text overlays. Vision only analyses images.',
    },
    {
      station: 'business-requirements',
      prompt:
        'Cymbal’s merchandisers worry that AI-generated descriptions might be wrong. How should the design handle this requirement?',
      options: [
        'A human-in-the-loop review screen where staff approve, reject or edit suggestions before they are published',
        'Publish everything at once and fix complaints later',
        'Turn off generation for all products',
        'Let customers edit the catalogue',
      ],
      answers: [0],
      why: 'The case asks for a review UI. Staff keep control of what customers see while AI does the heavy work.',
    },
    {
      station: 'prebuilt-ai',
      prompt:
        'Customers type requests such as “a waterproof jacket for hiking under 100 dollars”. Today the site only matches exact names. What should Cymbal use?',
      options: [
        'AI Commerce Search (formerly Vertex AI Search for commerce), used by a conversational shopping agent',
        'A LIKE query on the product name column',
        'A larger MySQL server',
        'Cloud Translation',
      ],
      answers: [0],
      why: 'AI Commerce Search understands intent and ranks products for retail, which is the discovery requirement in the case.',
    },
    {
      station: 'business-processes',
      prompt:
        'Cymbal must cut call-centre costs. Agents now type orders for customers who could not finish online. What helps most?',
      options: [
        'Virtual agents on the web, app and phone that can find products and complete orders, handing off to staff when needed',
        'Hire more call-centre staff',
        'Remove the phone number from the website',
        'Make the IVR menu longer',
      ],
      answers: [0],
      why: 'Self-service agents finish more orders without staff and pass hard cases to people, which cuts cost and keeps service.',
    },
    {
      station: 'technical-processes',
      prompt:
        'Supplier data arrives by SFTP and is processed in nightly batch ETL that often fails silently. What modern design should replace it?',
      options: [
        'Supplier uploads to Cloud Storage or an Apigee API, Pub/Sub events, and processing in Dataflow or Cloud Run with alerts on errors',
        'A bigger SFTP server',
        'Run the batch twice a night',
        'Email the files to the data team',
      ],
      answers: [0],
      why: 'Event-driven intake processes each file when it arrives and surfaces errors at once.',
    },
    {
      station: 'migration-plan',
      prompt:
        'Cymbal wants to leave its data centre. Its catalogue runs on MySQL, sessions on Redis, and some product data on MongoDB. What is the best target set with little code change?',
      options: [
        'Cloud SQL for MySQL (via Database Migration Service), Memorystore for Redis, and Firestore with MongoDB compatibility',
        'Bigtable for everything',
        'BigQuery for all three',
        'Self-managed databases on VMs only',
      ],
      answers: [0],
      why: 'Each managed service matches the engine in use, which keeps changes small and removes admin work.',
    },
    {
      station: 'security-design',
      prompt:
        'Conversations with Cymbal’s shopping agent may include customers’ addresses and phone numbers. How should the design protect this data? Choose two.',
      options: [
        'Use Sensitive Data Protection to find and mask personal data in stored chat logs',
        'Screen prompts and responses with Model Armor',
        'Store chat logs in a public bucket for training',
        'Give all developers Owner on the production project',
      ],
      answers: [0, 1],
      why: 'Masking protects stored logs, and Model Armor screens what enters and leaves the model, including sensitive data.',
    },
    {
      station: 'observability',
      prompt:
        'Cymbal uses Grafana, Nagios and Elastic, and wants proactive monitoring of the new platform. What should you recommend?',
      options: [
        'Cloud Monitoring and Cloud Logging with SLOs and alerts, using Managed Service for Prometheus where metrics already exist',
        'Keep three separate tools and check them by hand',
        'Remove monitoring to cut cost',
        'Rely on customer complaints',
      ],
      answers: [0],
      why: 'One managed observability stack with SLO alerts is proactive and removes the work of running several tools.',
    },
    {
      station: 'technical-requirements',
      prompt:
        'Cymbal’s catalogue and traffic will keep growing quickly. Which design choice best meets the scalability requirement?',
      options: [
        'Managed, autoscaling services: Cloud Run or GKE Autopilot for apps, and a managed search and database tier',
        'Fixed VMs sized for today’s traffic',
        'One large database server with no replicas',
        'Manual scaling by the operations team at night',
      ],
      answers: [0],
      why: 'Autoscaling managed services follow demand, so growth does not need re-planning or manual work.',
    },
  ],
};
