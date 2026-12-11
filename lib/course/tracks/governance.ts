import { governanceDepthLessons } from '@/lib/course/tracks/governance-depth';
import { governanceProblems } from '@/lib/course/tracks/governance-problems';
import type { Problem, Track } from '@/types/course';

/**
 * The data governance track: who decides, catalogs, classification, access
 * policies, masking, pseudonymization, audit trails, quality scorecards,
 * master data, retention, privacy laws and rolling governance out. The first
 * six lessons are here; the rest are in `governance-depth.ts`, and the
 * problems in `governance-problems.ts`.
 *
 * It builds on the quality track. Where a topic is taught there (contracts,
 * tests, lineage, deletion), a lesson links to it instead of repeating it.
 */

export const track: Track = {
  slug: 'governance',
  title: 'Data governance, access and compliance',
  summary:
    'Owners, catalogs, classification, access policies, masking, audit trails, quality scorecards, master data, retention and privacy laws.',
  tone: 'grape',
  why: 'Senior and staff loops ask who may see a column, how you prove it to an auditor, and how you roll rules out to 40 teams without stopping them. Fintech, health and Indian companies under the DPDP Act ask it in design rounds.',
  lessons: [
    {
      slug: 'governance-foundations',
      title: 'What data governance is, and who decides',
      summary:
        'Name the owner, steward and custodian of a dataset, and choose a central, federated or computational operating model.',
      minutes: 15,
      body: `
        ## Start with the problem

        A food delivery company has 4,000 tables. The finance team says "active customers" were 12.1
        million last month. Marketing says 14.8 million. Both numbers come from the warehouse, and both
        queries are correct. They count different things: finance counts customers who paid, marketing
        counts customers who opened the app.

        The same week, an intern finds a table of customer phone numbers that anyone in the company can
        read. Nobody knows who created it, and nobody wants to delete it in case something breaks.

        No new tool fixes either problem. Both are about **decisions**: who decides what "active" means,
        who decides who may read phone numbers, and who decides whether a table can be deleted.
        **Data governance** is the set of decisions, rules and roles that answer those questions, and
        the habits that keep the answers true over time.

        ## Idea 1: governance is decision rights

        Think of a block of flats. The building has rules (no bikes in the hall), someone who decides the
        rules (the residents' committee), someone who looks after each flat (the tenant), and a caretaker
        who fixes the lifts. Nobody argues about who should fix the lift, because it was decided once.

        Data governance does the same for data. For each important dataset it answers:

        - Who may change its meaning or its schema?
        - Who may read it, and who approves a new reader?
        - What quality must it have, and who is paged when it fails?
        - How long do we keep it, and who may delete it?

        The answers are **policies** (what must be true: "customer phone numbers are confidential") and
        **standards** (how we make it true: "confidential columns carry the «pii» tag and are masked by
        default").

        ## Idea 2: three roles for every dataset

        - **Data owner.** A business leader who is accountable for the dataset: what it means, who may
          use it, and the risk it carries. The head of payments owns payments data. An owner is a
          person or a team with a name, never "the data team".
        - **Data steward.** The person who does the day-to-day work for the owner: writes the
          definitions, triages quality issues, and reviews access requests. Often an analyst or an
          engineer close to the domain.
        - **Data custodian.** The platform team that runs the storage and enforces the rules in code:
          grants, masking, backups and deletion. The custodian does what the policy says; it does not
          decide the policy.

        In the story, the phone number table had no owner. That is the real defect. Once it has an
        owner, the questions "may we delete it?" and "who may read it?" have someone to answer them.

        ## Idea 3: the business glossary settles "what does it mean?"

        A **business glossary** is a list of business terms with one agreed definition each, an owner,
        and the tables and columns that implement it.

        - **Active customer:** placed and paid for at least one order in the last 30 days. Owner:
          finance. Implemented by «gold.customer_activity.is_active_30d».

        Marketing's number is still useful, so it gets its own term: **app-active customer**. The two
        numbers stop fighting because they have different names. A glossary term that points at no
        column is a wish; a column that matches no term is a guess.

        ## Idea 4: three operating models

        Who makes the decisions? Companies choose one of three shapes, and interviewers ask you to
        compare them.

        - **Central.** One data governance team writes every rule and approves every access request.
          Consistent, but it becomes a queue. With 40 product teams, the queue is weeks long, and teams
          route around it with copies.
        - **Federated (hub and spoke).** A small central team sets the few rules that must be the same
          everywhere (classification levels, retention classes, how access is granted). Each domain has
          its own owners and stewards who decide inside those rules.
        - **Federated and computational.** The federated model, where the global rules are enforced by
          the platform in code instead of by review. A new column tagged «pii» is masked automatically;
          a table without an owner fails the deploy. This is the governance idea inside
          [data mesh](/de/tracks/architecture/data-mesh).

        A **data governance council** is the meeting where owners from each domain agree the global
        rules and settle disputes, such as two definitions of "active". It meets monthly, not for every
        request.

        ## Now say it like a senior engineer

        Governance is decision rights: who defines, who may read, what quality, how long. Every important
        dataset has a named owner who is accountable, a steward who does the work, and a custodian
        platform that enforces the rules in code. A glossary gives each business term one definition and
        links it to columns. At scale, use a federated model: a few global rules set centrally and
        enforced by the platform, and decisions inside those rules made by domain owners.

        > [!trap] "The data team owns all the data"
        > The platform team can run the warehouse, but it cannot decide what "refund" means or
        > whether marketing may read salaries. When the platform owns everything, decisions stall
        > or get made by whoever writes the SQL. Ownership belongs with the business domain.

        > [!senior] Start with the crown jewels
        > Do not try to govern 4,000 tables at once. Find the 50 tables that feed money, regulators
        > and executives, give each an owner, a definition and a quality bar, and expand from there.
        > Interviewers like a rollout plan with an order.

        ## In one breath

        Data governance decides who defines, reads, fixes and deletes each dataset: a business owner is
        accountable, a steward does the work, and the platform enforces the rules. A glossary gives every
        term one meaning, and a federated model with rules in code scales where a central queue cannot.
      `,
      checks: [
        {
          question:
            'Two teams report different numbers for "active customers". What is the governance fix?',
          options: [
            'Delete one of the two queries',
            'Agree one glossary definition with an owner, and give the other measure its own name',
            'Move both teams to the same BI tool',
            'Add more data tests',
          ],
          answer: 1,
          why: 'The queries are both correct; the term is ambiguous. A glossary term with an owner settles the meaning, and a second name keeps the other useful measure.',
        },
        {
          question: 'Which role decides who may read the payments tables?',
          options: [
            'The platform team that runs the warehouse',
            'Any engineer with admin rights',
            'The data owner, usually a business leader in payments',
            'The person who created the table',
          ],
          answer: 2,
          why: 'The owner is accountable for the data and its risk. The custodian platform enforces the decision; it does not make it.',
        },
        {
          question: 'What makes federated governance "computational"?',
          options: [
            'Every rule is approved by a central team',
            'The global rules are enforced by the platform in code, such as tag-driven masking and deploy checks',
            'Each team writes its own classification levels',
            'A machine learning model decides access',
          ],
          answer: 1,
          why: 'Computational means the agreed rules run automatically, so no review queue is needed for the common case.',
        },
      ],
    },
    {
      slug: 'catalog-and-glossary',
      title: 'Catalogs, metadata and discovery',
      summary:
        'Explain what a data catalog stores, how metadata gets in, and how certification and lineage make people trust a table.',
      minutes: 16,
      body: `
        ## Start with the problem

        A new analyst needs last quarter's refunds by city. She searches the warehouse for "refund" and
        finds 37 tables: «refunds», «refunds_v2», «refunds_final», «tmp_refunds_jan», and more. She picks
        the one with the most rows. It is a test table that stopped updating eight months ago. Her
        numbers go into a board deck.

        The data was there; the knowledge about the data was not. A **data catalog** is the place where
        the knowledge lives: what each table means, who owns it, whether it is fresh, whether it is
        trusted, and where it comes from.

        This lesson is about the discovery catalog that people search. The table catalog that engines use
        to find files (Hive Metastore, Glue, Iceberg REST) is a different layer, taught in
        [the catalogs lesson](/de/tracks/lakehouse/catalogs).

        ## Idea 1: three kinds of metadata

        A library catalog card tells you the title, the author, the shelf, and whether the book is out.
        A data catalog stores three kinds of facts about each table:

        - **Technical metadata:** schema, types, partitions, size, the SQL that builds it. Machines
          produce it.
        - **Business metadata:** the description, the owner, the glossary terms, the classification
          tags, and whether the table is certified. People write it.
        - **Operational metadata:** freshness, last run, quality test results, query counts, the top
          users, and lineage. The running platform produces it.

        The analyst needed all three: business metadata ("certified, owner finance"), operational
        metadata ("updated 2 hours ago, used by 140 people") and lineage ("built from the payments
        ledger").

        ## Idea 2: getting metadata in, pull or push

        A catalog is only as good as its freshness. Metadata arrives in two ways.

        - **Pull (crawl).** The catalog connects to each system on a schedule and reads schemas, query
          logs and job definitions. Easy to start, but always a little stale, and it misses what it
          cannot see.
        - **Push (emit).** Pipelines and engines send metadata events as they run: "job X read table A
          and wrote table B at 02:14". The catalog is current to the minute.

        **OpenLineage** is an open standard for those run events. Airflow, Spark, dbt and Flink can emit
        it, and catalogs such as DataHub, OpenMetadata and Marquez read it. Large companies use both:
        crawl for coverage, push for freshness and lineage.

        ## Idea 3: the tools, by family

        - **Open source:** DataHub (from LinkedIn), OpenMetadata, Amundsen (from Lyft, now less active).
        - **Commercial:** Collibra and Alation (strong on glossary and stewardship workflows), Atlan.
        - **Built into a platform:** Unity Catalog on Databricks, Microsoft Purview, Google's Dataplex
          Universal Catalog, the SageMaker catalog on AWS, Snowflake Horizon.

        In an interview, the product names matter less than the design: one search box over every
        system, an owner and a description on every important table, and lineage across systems.

        ## Idea 4: trust signals, so people pick the right table

        Search returns 37 tables. The catalog must rank the good one first and say why.

        - **Certification.** An owner marks a table as the trusted source for a term, such as «certified:
          revenue». Some companies use tiers: gold (certified, with an SLO), silver (owned and tested),
          bronze (raw or personal work).
        - **Usage.** A table that 140 people query every week is more likely to be right than one with
          no reader. Rank by it.
        - **Freshness and tests.** Show the last successful update and the latest test results next to
          the name. A stale table shows a warning badge.
        - **Deprecation.** Mark old tables as deprecated with a pointer to the replacement, then drop
          them after a notice period. «refunds_v2» should say "use «finance.fct_refunds» instead".

        ## Idea 5: column-level lineage

        Table-level lineage says «fct_refunds» reads «payments.ledger». **Column-level** lineage says
        «fct_refunds.amount_usd» comes from «ledger.amount» times «fx_rates.rate». It is built by parsing
        the SQL of each job (tools such as sqlglot do this) or by reading the plans that engines emit.

        Governance uses it every day:

        - **Impact:** "If I drop «ledger.amount», which dashboards break?" (The quality track's
          [observability lesson](/de/tracks/quality/observability-and-slos) uses the same lineage
          for incidents.)
        - **Tag propagation:** a column copied from an email column is also an email column. The next
          lesson builds on this.

        ## Now say it like a senior engineer

        A discovery catalog holds technical, business and operational metadata in one search. Metadata
        arrives by crawling for coverage and by push events, such as OpenLineage, for freshness and
        lineage. Trust comes from certification by an owner, usage ranking, freshness and test badges,
        and deprecation with a pointer. Column-level lineage drives impact analysis and tag propagation.

        > [!trap] A catalog nobody updates
        > A catalog filled once by a project team and never again is worse than none: it looks
        > official and is wrong. Make metadata part of the deploy. A dbt model or a table without an
        > owner and a description fails CI, so the catalog stays true without a cleanup project.

        > [!senior] Measure the catalog by questions answered
        > Track the share of queries that hit certified tables, and the time a new hire needs to find
        > the right table. Those numbers show whether the catalog works; the count of documented
        > tables does not.

        ## In one breath

        A catalog is the library card for every table: what it means, who owns it, how fresh it is and
        where it came from. Fill it by crawling and by events from the pipelines, rank by certification
        and usage, and fail the deploy of a table with no owner so it never goes stale.
      `,
      checks: [
        {
          question: 'Which metadata is operational rather than business metadata?',
          options: [
            'The table description',
            'The owner of the table',
            'The time of the last successful update and the latest test results',
            'The glossary term the table implements',
          ],
          answer: 2,
          why: 'Operational metadata comes from the running platform: freshness, runs, tests, usage and lineage.',
        },
        {
          question: 'Why do large companies push metadata events as well as crawl?',
          options: [
            'Crawling is not allowed in production',
            'Push events such as OpenLineage are current to the run and carry lineage that a crawler cannot see',
            'Push events need no catalog',
            'Crawling only works for Snowflake',
          ],
          answer: 1,
          why: 'A crawler is periodic and sees only what it can read. Run events arrive as jobs run and record what each job read and wrote.',
        },
      ],
    },
    {
      slug: 'classification-and-tags',
      title: 'Classify data and let tags drive policy',
      summary:
        'Define sensitivity levels, find personal data with scanners, and propagate tags through lineage so new copies are protected.',
      minutes: 16,
      body: `
        ## Start with the problem

        A payments company masks the «email» column in «customers». It took a month of reviews. Then an
        engineer builds a support dashboard and writes «SELECT * FROM customers» into a new table,
        «support_snapshot». The emails are in plain text again, readable by 300 people.

        The mask was attached to one column of one table. The data moved; the protection did not.

        The fix has two parts. First, **classify**: label each column with how sensitive it is. Second,
        let the **label drive the rules**, and make labels follow the data when it is copied.

        ## Idea 1: a small set of sensitivity levels

        Most companies use four levels. Fewer than three is too coarse; more than five, and people pick
        at random.

        - **Public:** may leave the company. Published prices, city names.
        - **Internal:** any employee may read it. Trip counts, product catalog.
        - **Confidential:** a business need is required. Revenue by merchant, personal data such as
          email and phone.
        - **Restricted:** a few named people, with every read logged. Card numbers, health data,
          government ids such as Aadhaar or SSN, passwords and keys.

        Then add **data types** as tags under the levels: «pii.email», «pii.phone», «pii.gov_id»,
        «pci.card_number», «phi.diagnosis». The level says how careful to be; the type says which law
        and which mask apply.

        ## Idea 2: find personal data you did not label

        Nobody labels 400,000 columns by hand. A **classification scanner** samples values and proposes
        tags. It combines several signals:

        - **Patterns:** a regular expression for an email, a phone number or a PAN («ABCDE1234F»).
        - **Validators:** a card number must pass the Luhn checksum; an Aadhaar number must pass the
          Verhoeff checksum. Without them, every 16-digit order id looks like a card.
        - **Column names:** «email», «mobile_no», «dob». Useful, but names lie both ways: «notes» can
          hold emails, and «phone» can hold junk.
        - **Machine learning** for free text, such as names and addresses inside support tickets.

        It scores a column by the share of non-empty sampled values that match, such as "92% of 1,000
        samples are valid emails". Above a threshold, it tags the column; in a grey zone, it asks a
        steward. Products do this for you: Google Sensitive Data Protection (once called Cloud DLP),
        Amazon Macie for S3, Microsoft Purview, Snowflake's «SYSTEM$CLASSIFY», and the open-source
        Microsoft Presidio for text.

        ## Idea 3: tags drive the rules

        With tags in place, write each rule once, against the tag:

        - Columns tagged «pii» are masked for everyone without the «pii_reader» role.
        - Tables holding any «restricted» column log every read and allow no export.
        - Raw data tagged «pii» is deleted after 90 days.

        A new column tagged «pii» is protected the day it lands, with no new ticket. Snowflake calls this
        tag-based masking, BigQuery uses policy tags, and Databricks has tag-based policies in
        [Unity Catalog](/de/tracks/snowflake-databricks/unity-catalog). The next lessons show the
        syntax.

        ## Idea 4: tags follow the data through lineage

        Back to «support_snapshot». Column-level lineage says its «email» column is a copy of
        «customers.email». So the tag can travel:

        ~~~text
        customers.email [pii]
           │ copy
           ▼
        support_snapshot.email
           [pii] ← inherited
        ~~~

        Some transforms change the tag instead of copying it:

        - **Copy, filter, join:** the tag travels as it is.
        - **Keyed hash or token:** «pii» becomes «pseudonymous». It is still personal data under GDPR,
          but it can be joined without revealing the email.
        - **Aggregate above a minimum group size:** a count of riders per city is no longer personal.

        Propagate on every deploy, and alert when a column inherits «pii» but has no policy. That catches
        «support_snapshot» before anyone opens the dashboard.

        ## Idea 5: classify at the door, then re-scan

        The cheapest place to classify is at ingestion. A new source must declare its sensitive fields
        in its [data contract](/de/tracks/quality/data-contracts), and the scanner checks the
        declaration on the first load. Then re-scan on a schedule: sources change, and someone will put a
        phone number in a «comments» field.

        ## Now say it like a senior engineer

        Use about four sensitivity levels plus data-type tags. Find unlabelled personal data with
        scanners that combine patterns, checksums, names and ML, and route the grey zone to stewards.
        Write each policy once against a tag, propagate tags through column-level lineage (copies keep
        them, keyed hashes downgrade them, safe aggregates drop them), and classify new sources at the
        door through their contract.

        > [!trap] Policies on table names instead of tags
        > A mask on «customers.email» protects one column. The first «CREATE TABLE AS SELECT» copies
        > the data out from under it. Attach rules to tags, and make tags follow lineage.

        > [!senior] Measure coverage, not effort
        > Report the share of columns scanned in the last 30 days, the share of «pii» columns with an
        > enforced policy, and the number of columns that inherited «pii» this week without one. The
        > last number should be zero.

        ## In one breath

        Label each column with a small set of sensitivity levels and data types, use scanners with
        checksums to find what nobody labelled, and attach every rule to a tag. Let tags follow the data
        through lineage, so a copy of an email column is protected the day it appears.
      `,
      checks: [
        {
          question:
            'A scanner tags a column of 16-digit order ids as card numbers. What check was it missing?',
          options: [
            'A column name check',
            'The Luhn checksum that real card numbers pass',
            'A larger sample',
            'A data contract',
          ],
          answer: 1,
          why: 'Most random 16-digit numbers fail the Luhn check, so a validator removes almost all of these false matches.',
        },
        {
          question:
            'A pipeline writes «sha256(email || secret_key)» into a new table. What should happen to the tag?',
          options: [
            'Keep «pii» unchanged',
            'Drop all tags: hashed data is anonymous',
            'Change «pii» to «pseudonymous»: it can still be linked to a person, so it is still personal data',
            'Mark the table restricted',
          ],
          answer: 2,
          why: 'A keyed hash hides the value but still identifies one person consistently. Under GDPR, pseudonymous data is still personal data.',
        },
      ],
    },
    {
      slug: 'access-control-models',
      title: 'Access control: roles, attributes and least privilege',
      summary:
        'Design roles that scale, compare RBAC and ABAC, and run requests, expiry and break-glass access like a senior.',
      minutes: 16,
      body: `
        ## Start with the problem

        A warehouse starts with 20 analysts. Each new person gets the grants of "someone like them":
        "give Priya what Arjun has". Three years later there are 900 users, 41,000 direct grants, and
        three people who can read salaries even though they moved to marketing two years ago. The
        auditor asks: "Who can read card data, and why?" Nobody can answer in less than a week.

        Access control is the part of governance that decides **who may do what to which data**. Done
        badly, it fails both ways: people wait days for access they should have, and keep access they
        should have lost.

        ## Idea 1: grant to roles, never to people

        A hotel does not cut a key for each guest and each door. It programs key cards by type: guest of
        room 412, cleaner on floor 4, manager. When a cleaner leaves, one card is switched off.

        **Role-based access control (RBAC)** works the same way. Privileges go to roles, and people get
        roles. Snowflake teaches a clean two-layer pattern that works on any platform:

        - **Access roles** hold privileges on objects: «payments_read», «payments_write»,
          «pii_reader». They say *what*.
        - **Functional roles** match jobs: «finance_analyst», «payments_engineer». They are granted
          access roles, and people are granted functional roles. They say *who*.

        ~~~text
        priya ─► finance_analyst
                  ├─► payments_read
                  └─► revenue_read
        ~~~

        When Priya moves to marketing, one membership changes. The auditor's question becomes a query:
        which functional roles include «pii_reader», and who holds them?

        ## Idea 2: least privilege, with an end date

        **Least privilege** means each person and each service gets only what the job needs, for only
        as long as it needs it. Three habits make it real:

        - **Default deny.** No grant means no access. New schemas are not readable by «PUBLIC».
        - **Expiry.** Access to confidential data is granted for 90 days, then renewed or dropped.
          Temporary project access expires with the project.
        - **Service accounts per pipeline.** The nightly revenue job has its own identity that can
          write «finance.revenue» and nothing else. A shared «etl_user» that can write everything turns
          one leaked password into a company-wide incident.

        ## Idea 3: RBAC, ABAC, and when roles explode

        RBAC breaks down when access depends on **attributes**. Suppose analysts may read trips only in
        their own country, and only finance may see fares. With roles alone you need «trips_in_finance»,
        «trips_in_ops», «trips_br_finance», and so on: countries times teams. This is **role
        explosion**.

        **Attribute-based access control (ABAC)** writes the rule once using attributes of the user, the
        data and the request:

        - **User attributes:** department, country, clearance.
        - **Data attributes:** the classification tags from the previous lesson, the row's country.
        - **Context:** time, network, purpose.

        "A user may read a row if the row's country is in the user's countries, and may see a «pii»
        column only if the user's clearance is confidential or higher." One rule replaces hundreds of
        roles. In practice, platforms combine them: roles for coarse access to schemas, attributes and
        tags for rows and columns. The next lesson shows the row and column part.

        ## Idea 4: the access request flow

        People will need new access every day. Make the right path the fast path:

        1. The user requests a **role** (not a table) from the catalog page, with a reason.
        2. Low-risk roles (internal data) are approved automatically and logged.
        3. Confidential roles go to the data owner or steward, who approves in one click.
        4. Restricted roles need the owner plus security, and are time-boxed.
        5. Every grant has an expiry date, and a reminder goes out before it lapses.

        The grants themselves live in code, such as Terraform or a permissions file in Git, so every
        change has a reviewer and a history.

        ## Idea 5: break-glass access

        At 03:00 an on-call engineer needs to read restricted data to fix an incident, and the owner is
        asleep. **Break-glass** access is a pre-approved emergency role:

        - Anyone on call can activate it, for at most a few hours.
        - Activating it pages the security team and opens a ticket.
        - Every query run under it is logged and reviewed the next day.

        It is like the fire alarm glass in a hallway: anyone may break it, and everyone knows it was
        broken.

        ## Now say it like a senior engineer

        Grant privileges to access roles, grant access roles to functional roles, and grant people only
        functional roles. Default deny, expire confidential access, and give each pipeline its own
        identity. Use attributes and tags (ABAC) for row and column rules to avoid role explosion. Run
        access as a self-service request flow with risk-based approval and grants in code, and keep a
        logged break-glass path for emergencies.

        > [!trap] CURRENT_ROLE() is not "the roles I have"
        > In Snowflake, a policy that checks «CURRENT_ROLE() = 'PII_READER'» fails for a user whose
        > role inherits «PII_READER». Use «IS_ROLE_IN_SESSION('PII_READER')», which follows the role
        > hierarchy. Each platform has its own version of this trap; test policies with real users.

        > [!senior] Make leaving as automatic as joining
        > Connect roles to the HR system through the identity provider and SCIM, so a team change or
        > an exit removes roles the same day. Most audit findings are access that should have ended.

        ## In one breath

        Give data privileges to roles, roles to jobs, and jobs to people, with default deny, expiry and one
        identity per pipeline. Add attribute rules where roles would explode, make requests self-service
        with risk-based approval, and keep a loud, logged break-glass path for the night shift.
      `,
      checks: [
        {
          question:
            'Analysts may see trips only in their own country, and there are 30 countries and 8 teams. What avoids 240 roles?',
          options: [
            'Give everyone access to all countries',
            'An attribute-based row rule that compares the row country with the user’s countries',
            'One view per country',
            'A separate warehouse per country',
          ],
          answer: 1,
          why: 'ABAC writes the rule once with attributes, instead of one role per combination.',
        },
        {
          question: 'Why give each pipeline its own service account?',
          options: [
            'It makes jobs faster',
            'It limits what one leaked credential can do, and audit logs show which job did what',
            'Warehouses require it',
            'It avoids the need for roles',
          ],
          answer: 1,
          why: 'Least privilege applies to machines too. A shared account turns one leak into access to everything and blurs the audit trail.',
        },
      ],
    },
    {
      slug: 'masking-and-row-policies',
      title: 'Column masking and row access policies',
      summary:
        'Write masking and row policies in Snowflake, BigQuery and PostgreSQL, and avoid the views and roles that leak around them.',
      minutes: 17,
      body: `
        ## Start with the problem

        A ride-hailing company has one «trips» table for 30 countries. Support agents in India must see
        Indian trips with the rider's phone number. Analysts in Brazil must see Brazilian trips with the
        phone hidden. The fraud team must see everything.

        The first design is one view per audience: «trips_in_support», «trips_br_analyst», and so on.
        After a year there are 70 views. One of them was created with «SELECT *» before the phone column
        was added, and another forgot the country filter.

        **Fine-grained access control** puts the rules on the table itself, so every query by every tool
        gets them. Two kinds of policy do it:

        - A **row access policy** decides which rows a user sees.
        - A **masking policy** decides what a column shows: the value, a partial value, a hash, or NULL.

        ## Idea 1: a masking policy is a function on every read

        A masking policy is a small function: it takes the real value and returns what this user may
        see. The engine calls it on every read, so nobody can forget it. In Snowflake:

        ~~~snowflake
        CREATE MASKING POLICY gov.mask_phone AS (val STRING) RETURNS STRING ->
          CASE
            WHEN IS_ROLE_IN_SESSION('PII_READER') THEN val
            WHEN IS_ROLE_IN_SESSION('SUPPORT') THEN '******' || RIGHT(val, 4)
            ELSE NULL
          END;

        ALTER TABLE rides.trips MODIFY COLUMN rider_phone
          SET MASKING POLICY gov.mask_phone;
        ~~~

        Better still, attach it to a tag, so every column tagged «pii_phone» gets it:

        ~~~snowflake
        ALTER TAG gov.pii_phone SET MASKING POLICY gov.mask_phone;
        ~~~

        Common masks: full redaction, the last four digits, the email domain only, a year instead of a
        date of birth, and a keyed hash that keeps joins working (the next lesson).

        ## Idea 2: a row policy is a filter on every read

        A row access policy returns true for the rows a user may see. Keep the rules in a **mapping
        table**, not inside the policy, so adding a country is an insert, not a code change:

        ~~~snowflake
        CREATE ROW ACCESS POLICY gov.trips_by_country AS (country STRING) RETURNS BOOLEAN ->
          IS_ROLE_IN_SESSION('FRAUD_GLOBAL')
          OR EXISTS (
            SELECT 1 FROM gov.country_access a
            WHERE a.country = country AND IS_ROLE_IN_SESSION(a.role_name)
          );

        ALTER TABLE rides.trips ADD ROW ACCESS POLICY gov.trips_by_country ON (country);
        ~~~

        The same ideas in other engines:

        - **BigQuery:** column access through **policy tags** (a user needs the Fine-Grained Reader role
          on the tag), dynamic data masking through data policies (rules such as nullify, hash or email
          mask, for users with the Masked Reader role), and row-level security with
          «CREATE ROW ACCESS POLICY ... GRANT TO (...) FILTER USING (country = 'IN')».
        - **Databricks:** row filters and column masks are SQL functions, shown in
          [the Unity Catalog lesson](/de/tracks/snowflake-databricks/unity-catalog).
        - **PostgreSQL:** row-level security with «CREATE POLICY», and masking through views or column
          privileges. The Docker lab of this track builds it.

        ## Idea 3: the views that leak

        Policies live on tables. Views are where they leak. In PostgreSQL, a plain view runs with the
        rights of the **view's owner**, not the reader. If the owner is not subject to the row policy
        (table owners are not, by default), every reader of the view sees every row.

        ~~~sql
        -- Reads through this view skip the row policy of trips.
        CREATE VIEW ops.trips_v AS SELECT * FROM rides.trips;

        -- PostgreSQL 15 and later: check the reader's rights instead.
        CREATE VIEW ops.trips_v WITH (security_invoker = true) AS
          SELECT * FROM rides.trips;
        ~~~

        Two more holes to close:

        - **The table owner.** In PostgreSQL, row policies do not apply to the owner unless you run
          «ALTER TABLE ... FORCE ROW LEVEL SECURITY». Superusers and roles with «BYPASSRLS» skip them
          always. Pipelines should not run as the owner.
        - **The files underneath.** If a user can read the bucket or the Parquet files directly, no
          table policy applies. Remove direct storage access once tables are governed.

        ## Idea 4: policies cost performance

        A row policy is an extra filter, and a mask is an extra function call, on every query.

        - Keep policy functions simple, and look up mapping tables that are small.
        - Filter on a column the table is partitioned or clustered by, such as «country», so the policy
          also prunes files.
        - A mask on a column used in a «JOIN» or «GROUP BY» changes the result. Joining on a masked
          NULL returns nothing. Use a keyed hash mask on join keys.

        ## Idea 5: test policies like code

        A policy is code that decides who sees what, so it needs tests. For each role, run the same
        query and assert the result: the Brazil analyst sees 0 Indian rows and no phone digits; support
        India sees only the last four digits; fraud sees everything. Run the tests in CI on every policy
        change, with test users for each role.

        ## Now say it like a senior engineer

        Put row access and masking policies on the tables, not on per-audience views, so every tool gets
        them. Keep the rules in mapping tables, attach masks to tags, and use the role-hierarchy check
        of your platform. Close the leaks: views that run as their owner, table owners and bypass roles,
        and direct file access. Filter on clustered columns, hash join keys instead of nulling them, and
        test each policy per role in CI.

        > [!trap] The view owner sees everything
        > A view created by an admin, over a table with row security, can show every row to every
        > reader. In PostgreSQL use «security_invoker = true»; in any engine, test the view as a
        > restricted user before you trust it.

        > [!senior] One policy, many tables
        > Interviewers like the numbers: 70 views and 70 chances to forget a filter, against one row
        > policy and one mapping table that the access request flow writes to. Fewer objects is
        > fewer leaks.

        ## In one breath

        A row policy filters and a masking policy rewrites, on every read of the table, for every tool.
        Drive them from tags and mapping tables, close the holes that views, owners and raw files open,
        and test each policy as each role.
      `,
      checks: [
        {
          question:
            'In PostgreSQL, readers of a plain view see rows that the table’s row policy should hide. Why?',
          options: [
            'Views cannot read tables with policies',
            'A plain view checks rights as its owner, and the owner is not subject to the policy',
            'Row policies only apply to INSERT',
            'The view is cached',
          ],
          answer: 1,
          why: 'Before «security_invoker», a view uses its owner’s rights, and table owners skip row security unless it is forced.',
        },
        {
          question: 'Why keep the country rules of a row policy in a mapping table?',
          options: [
            'Policies cannot contain literals',
            'Adding a country or a role becomes a data change that the access flow can make, not a policy rewrite',
            'It makes the policy faster than any literal',
            'Mapping tables are required by law',
          ],
          answer: 1,
          why: 'The policy logic stays fixed and tested, while the access request flow inserts or deletes rows in the mapping table.',
        },
        {
          question: 'Which mask keeps a join on «email» working without showing emails?',
          options: [
            'NULL',
            'A fixed string such as ***',
            'A keyed hash of the email',
            'The domain only',
          ],
          answer: 2,
          why: 'A keyed hash maps the same email to the same value in every table, so joins match while the email stays hidden.',
        },
      ],
    },
    {
      slug: 'pseudonymize-and-anonymize',
      title: 'Pseudonymize, tokenize, anonymize',
      summary:
        'Choose between hashing, tokenization, encryption and true anonymization, and know which ones the law still treats as personal data.',
      minutes: 16,
      body: `
        ## Start with the problem

        A marketing team wants to join app events with orders and CRM data to measure campaigns. All
        three join on the customer's email. Security says analysts must never see emails. A junior
        engineer replaces every email with «md5(email)», and everyone is happy.

        A week later a red-team engineer downloads a list of 50 million leaked emails, hashes each one
        with MD5, and matches 70% of the "anonymous" customers in an afternoon. An unkeyed hash of a
        guessable value is a disguise, not a protection.

        This lesson sorts the techniques by what they protect against, and by what the law thinks of
        them.

        ## Idea 1: pseudonymous is not anonymous

        Two words that sound alike and mean different things in law:

        - **Pseudonymized** data has the identifier replaced by a code, but someone with extra
          information (a key or a lookup table) can link it back to the person. Under GDPR it is **still
          personal data**: all the rules apply, but the risk is lower.
        - **Anonymized** data cannot be linked to a person by anyone, with reasonable effort, even
          by combining it with other data. It is no longer personal data, and the privacy rules stop
          applying.

        Most "anonymized" datasets in companies are only pseudonymized. Saying the difference clearly is
        a strong interview signal.

        ## Idea 2: four ways to replace an identifier

        - **Plain hash** («sha256(email)»): same input, same output, so joins work. But anyone can hash
          a list of guesses and match them. Phone numbers are worse: India has under ten billion
          possible mobile numbers, and a laptop hashes them all quickly. Never use a plain hash for
          identifiers.
        - **Keyed hash** (HMAC with a secret key, kept in a key management service): joins still work,
          and without the key nobody can test guesses. Rotate the key and every hash changes, so plan
          rotation with consumers.
        - **Tokenization:** a vault service swaps each value for a random token and keeps the map. The
          token says nothing about the value. Only the vault can reverse it, so the vault is where you
          put access control and audit. Payment companies tokenize card numbers this way to keep most
          systems outside PCI DSS scope.
        - **Encryption:** reversible by anyone with the key. Use it to protect data you must read back,
          such as an address for delivery. Deterministic encryption (same input, same output) allows
          joins but leaks which rows are equal; randomized encryption does not allow joins.

        Pick by what the consumers need:

        - Joins, and nobody may reverse it: a **keyed hash**.
        - A few people may reverse it: a **token vault**.
        - An application must read the value: **encryption**.
        - Nobody needs it: **drop the field**. Data you never stored cannot leak.

        ## Idea 3: why removing names is not anonymization

        A table of trips with no names, but with home pickup point, work dropoff point and times, is
        not anonymous: two points and a schedule identify most people. Columns like these are
        **quasi-identifiers**: harmless alone, identifying together. A well-known study found that ZIP
        code, date of birth and gender alone pick out most Americans.

        Three techniques give real protection for analytics:

        - **k-anonymity:** generalize quasi-identifiers (age 34 becomes 30 to 39, a GPS point becomes a
          neighbourhood) until each combination matches at least k people, such as k = 10.
        - **Aggregation thresholds:** only release groups with at least k people. Snowflake aggregation
          policies and BigQuery aggregation threshold rules enforce this in the engine.
        - **Differential privacy:** add calibrated random noise to aggregate results, so that no single
          person's presence changes the answer by much. A privacy budget, epsilon, limits how much is
          revealed over many queries. The US Census Bureau used it for the 2020 census, and BigQuery
          supports it in SQL.

        ## Idea 4: sharing without handing over data

        Two companies want to know how many customers they share, without giving each other their
        customer lists. A **data clean room** lets both sides put data in a controlled space where only
        approved aggregate queries run, with minimum group sizes. Snowflake, BigQuery and AWS each offer
        one. It is the governance answer to "the partner wants our customer table".

        ## Now say it like a senior engineer

        Pseudonymized data is still personal data; only data that nobody can re-identify is anonymous.
        Never plain-hash identifiers: use a keyed hash in a key service for joins, a token vault when a
        few people must reverse it, and encryption when an application must. Treat quasi-identifiers as
        identifying, and protect analytics with generalization, minimum group sizes or differential
        privacy. Share with partners through clean rooms, not copies.

        > [!trap] "We hashed it, so it is anonymous"
        > A hash of an email or a phone number is reversible by guessing, and even a keyed hash is
        > pseudonymous, not anonymous. Saying this before the interviewer does is a senior signal.

        > [!senior] Tokenize at the edge
        > The fewer systems that ever see the real value, the smaller the audit. Tokenize card
        > numbers and government ids at ingestion, so the lake, the warehouse and every pipeline hold
        > only tokens, and only the vault and one or two services are in scope.

        ## In one breath

        Replacing an email with a code is pseudonymization, and the law still sees a person behind it.
        Use keyed hashes for joins, a vault for reversible tokens, and real anonymization (minimum group
        sizes, generalization, noise) when data must stop being personal.
      `,
      checks: [
        {
          question: 'Why is «sha256(phone_number)» weak protection?',
          options: [
            'SHA-256 is broken',
            'The space of phone numbers is small enough to hash every possible number and match',
            'Hashes cannot be joined',
            'It is too slow for a warehouse',
          ],
          answer: 1,
          why: 'Without a secret key, anyone can hash every candidate and look up the matches.',
        },
        {
          question: 'Under GDPR, data with emails replaced by a keyed hash is…',
          options: [
            'Anonymous, so GDPR no longer applies',
            'Still personal data, because it can be linked back with the key or other data',
            'Public data',
            'Restricted only if it is in the EU',
          ],
          answer: 1,
          why: 'Pseudonymized data remains personal data. It lowers the risk, but the rules still apply.',
        },
      ],
    },
    ...governanceDepthLessons,
  ],
};

export const problems: readonly Problem[] = governanceProblems;
