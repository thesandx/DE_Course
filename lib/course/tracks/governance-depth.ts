import type { Lesson } from '@/types/course';

/**
 * The second half of the governance track: audit trails, quality as a
 * governance measure, master and reference data, retention and legal hold,
 * the privacy and finance laws, and rolling governance out at scale. They join
 * the track in `governance.ts`.
 */

export const governanceDepthLessons: readonly Lesson[] = [
  {
    slug: 'audit-trails',
    title: 'Audit logs, access history and access reviews',
    summary:
      'Record who read and changed what, keep the record safe from the people it watches, and run the access reviews auditors ask for.',
    minutes: 17,
    body: `
      ## Start with the problem

      An auditor visits a payments company and asks two questions.

      1. "List every person and service that read card data between July and September, and show
         me that the list is complete and that nobody edited it."
      2. "The March revenue figure changed after the books closed. Who changed it, when, and who
         approved the change?"

      The team has query logs in a bucket. They keep 30 days, the warehouse admins can delete them,
      and they show the SQL text but not which columns a view read underneath. The second question
      has no answer at all: the pipeline overwrote the table in place.

      An **audit trail** is the record that answers "who did what, to which data, when, and was it
      allowed". Its reader is not you: it is an auditor, a regulator or an investigator, and it must
      convince them.

      ## Idea 1: three trails, three questions

      - **Access audit:** who read which data. "Who saw card numbers?"
      - **Change audit:** who changed data, schemas or permissions. "Who granted Ravi access to
        salaries, and who changed March revenue?"
      - **Pipeline audit:** which job, at which code version, produced each table or partition. "Which
        run wrote this number?"

      Like a building with a visitor book at reception, a log of who changed the locks, and CCTV on
      the loading dock: each answers a different question, and you need all three.

      ## Idea 2: what one audit record must hold

      - **Who:** the person or service, and on whose behalf (a BI tool often runs queries as one
        service user; pass the real user through, or the trail says "tableau" for everyone).
      - **What:** the objects and columns touched, including the base tables behind a view.
      - **Action:** read, insert, update, delete, grant, schema change, export.
      - **When:** a UTC timestamp.
      - **Where and how:** client tool, IP address, query id and text.
      - **Outcome:** allowed or denied, and which policies applied (masked or not).

      ## Idea 3: where platforms keep it

      You rarely build access logging yourself. You collect it:

      - **Snowflake:** «ACCOUNT_USAGE.ACCESS_HISTORY» (Enterprise Edition) lists the columns each
        query read directly and the base columns behind views, the objects it wrote, and the masking
        and row policies applied. It arrives with up to 3 hours of delay and keeps 365 days.
      - **BigQuery:** Cloud Audit Logs. Admin Activity logs are always on, and BigQuery writes Data
        Access logs for reads. «INFORMATION_SCHEMA.JOBS» keeps 180 days of jobs.
      - **Databricks:** «system.access.audit» in Unity Catalog.
      - **PostgreSQL:** the pgaudit extension writes structured audit lines to the server log. The
        Docker lab of this track turns it on.
      - **Object storage:** AWS CloudTrail data events for S3 reads are off by default and cost money,
        so turn them on for the buckets that hold restricted data.

      ## Idea 4: keep it where the watched cannot reach

      A log that the warehouse admins can delete does not convince anyone, because the admins are
      among the people it watches. Like CCTV whose tapes the night guard can erase.

      - Ship audit logs to a **separate account or project** that the security team owns. Data
        platform admins can write to it, not delete from it.
      - Store them on **write-once storage**: S3 Object Lock in compliance mode, or a GCS bucket with
        a locked retention policy. Nobody, including the root account, can delete before the date.
      - Keep them as long as the rules require. PCI DSS asks for at least 12 months, with the last 3
        months ready to query at once. Built-in views expire (Snowflake keeps 365 days), so copy them
        into your own long-term table.
      - Record **gaps**: if the collector was down for two hours, the trail must say so. A silent
        gap looks like tampering.

      ## Idea 5: use the trail, every week

      An audit trail that is only read during an audit catches nothing. Two uses pay for it:

      - **Detection.** Alert on a bulk export of restricted columns, a new user reading card data at
        03:00, a service account used from a laptop, or a run of denied queries.
      - **Access reviews.** Each quarter, every data owner gets the list of who holds access to their
        restricted data, with the last time each person used it. They confirm or revoke. Access not
        used in 90 days is revoked automatically. This review is what SOX and PCI auditors ask to
        see, with the evidence that it happened.

      ## Idea 6: change audit for the data itself

      "Who changed March revenue?" is answered by how you write data, not by a log:

      - **Never overwrite financial facts in place.** Post an **adjustment** row with who, why and
        the approval id, like a bank ledger. The original stays.
      - For master tables, keep an **audit table** fed by change data capture: operation, before and
        after values, actor, time.
      - Table-format history (Delta's «DESCRIBE HISTORY», Iceberg snapshots) shows commits, but it
        expires with snapshot cleanup. It is a debugging aid, not an audit trail.

      Pipeline audit comes from the orchestrator and lineage events: each run records the code
      version, the inputs it read and the partitions it wrote. The quality track's
      [incident lesson](/de/tracks/quality/data-incidents) uses the same record to find bad runs.

      ## Now say it like a senior engineer

      Keep three trails: access, change and pipeline. Each record names the real user, the columns
      including those behind views, the action, time, client, outcome and policies. Collect from the
      platform views (Snowflake access history, BigQuery audit logs, Unity Catalog system tables,
      pgaudit), ship them to an account the platform admins cannot delete from, on write-once storage,
      for the period the regulations require. Use them weekly for detection and quarterly access
      reviews, and make financial data append-only with adjustments.

      > [!trap] The BI tool is the only user
      > If dashboards query as one service account, the trail says "looker" read the salaries, and
      > nobody can tell which employee. Pass the end user through (OAuth to the warehouse, or the
      > tool's user attribute in the query tag), or the access audit is useless.

      > [!senior] Design the trail for its reader
      > Ask what the auditor will ask: "show all reads of restricted data by people outside
      > finance in Q3". Then test that you can answer it in minutes. An audit trail is a product,
      > and its customer is the auditor.

      ## In one breath

      Record who read, changed and produced each piece of data, with the real user and the columns
      behind views. Keep the record where its subjects cannot delete it, read it weekly for alerts and
      quarterly for access reviews, and write financial data as append-only adjustments.
    `,
    checks: [
      {
        question:
          'Why should audit logs live in an account that the data platform admins cannot delete from?',
        options: [
          'It is cheaper',
          'The admins are among the people the logs watch, so logs they can erase prove nothing',
          'The warehouse cannot store logs',
          'Auditors cannot read the warehouse',
        ],
        answer: 1,
        why: 'Evidence must be out of reach of the people it is evidence about: a separate owner and write-once storage.',
      },
      {
        question: 'Who changed a closed month’s revenue? Which design answers it best?',
        options: [
          'Iceberg snapshots, kept for 7 days',
          'Overwriting the table and keeping the query log',
          'Append-only adjustment rows that record who, why and the approval',
          'A daily backup',
        ],
        answer: 2,
        why: 'The original stays, and each change is a row with its author and approval, like a ledger. Snapshots expire and overwrite loses history.',
      },
      {
        question: 'What is a quarterly access review?',
        options: [
          'A security scan of the warehouse',
          'Each data owner confirms or revokes every grant on their restricted data, using last-use dates',
          'A review of query performance',
          'A penetration test',
        ],
        answer: 1,
        why: 'Owners recertify who has access, with evidence. Unused access is revoked. Auditors ask for exactly this.',
      },
    ],
  },
  {
    slug: 'quality-scorecards',
    title: 'Data quality as governance: dimensions, scorecards and issues',
    summary:
      'Measure quality by dimension on the data that matters, publish scorecards with targets, and run quality issues to a fix at the source.',
    minutes: 15,
    body: `
      ## Start with the problem

      The chief data officer asks: "How good is our data, and is it getting better?" The platform has
      3,200 dbt tests. On a typical day 410 fail. Nobody can say whether that is good, bad or normal.

      Meanwhile, the delivery address in the customer table has been wrong for 8% of new users for
      four months. The analytics team noticed, wrote a fix in their model, and moved on. The marketing
      team wrote a different fix. The source app still sends bad addresses.

      The quality track teaches how to catch bad data: [tests and
      write-audit-publish](/de/tracks/quality/testing-pipelines),
      [observability and SLOs](/de/tracks/quality/observability-and-slos) and
      [anomaly detection](/de/tracks/quality/anomaly-detection). This lesson is the governance
      layer on top: how to **measure** quality so leaders can manage it, and how to make sure
      someone **owns the fix**.

      ## Idea 1: six dimensions

      "Good data" is too vague to measure. Split it into dimensions, each with a test you can run.
      With a trips table:

      - **Completeness:** required values are present. 99.9% of completed trips have a fare.
      - **Validity:** values follow the rules. Status is one of four codes; fare is not negative.
      - **Uniqueness:** one row per real thing. No trip id twice.
      - **Consistency:** the same fact agrees across places. Trip count in «fct_trips» equals the
        count in the city dashboard's source.
      - **Timeliness:** data arrives when needed. Yesterday's trips by 06:00.
      - **Accuracy:** the value matches the real world. The fare equals what the payment system
        charged.

      Accuracy is the hardest, because a table cannot check itself against reality. You need an
      independent source: **reconcile** with the system of record, such as summed fares against the
      payments ledger, within 0.1%.

      ## Idea 2: critical data elements

      Not every column deserves the same care. A **critical data element** (CDE) is a column that
      money, regulators or executive decisions depend on: «fare_usd», «rider_id», «trip_ts»,
      «country». A big company has a few hundred, not a few hundred thousand.

      Put strict, blocking tests and an owner on each CDE. Monitor the rest loosely.

      ## Idea 3: from tests to a scorecard

      A scorecard turns test results into a number per dataset and dimension, with a target:

      ~~~text
      fct_trips (gold)   target
      completeness 99.97  99.9
      validity     99.99  99.9
      uniqueness  100.00 100.0
      timeliness   96.7   99.0 ✗
      accuracy     99.95  99.9
      ~~~

      - Map every test to one dataset, one dimension and, where it applies, one CDE.
      - Score a dimension as the share of checked rows or runs that passed, not the share of tests.
      - Set targets by tier: certified (gold) tables have the strict ones.
      - Show the **trend** over 90 days. Leaders manage direction, not a single day.

      Now the answer to "how good is our data?" is "gold tables meet 46 of 50 targets; timeliness of
      trips is the gap, and here is why".

      ## Idea 4: every issue has an owner and a fix at the source

      When a check fails for a known reason, open a **data quality issue**, like a bug ticket:

      - **Owner:** the owner of the source data, not the team that noticed.
      - **Severity and impact:** from lineage, which certified tables and dashboards it reaches.
      - **Root cause and fix:** fix at the source (the app's address form), and backfill.
      - **Target date by severity:** a critical issue in days, a low one this quarter.

      The two "fixes" in the story were the expensive kind: each consumer patched it in its own
      model, in a different way, and the source never changed. Stewards triage the issue log weekly,
      and the council looks at the ones that are stuck.

      ## Now say it like a senior engineer

      Measure quality by dimension (completeness, validity, uniqueness, consistency, timeliness,
      accuracy), with accuracy checked by reconciling against a system of record. Focus strict tests on
      critical data elements. Publish a scorecard per certified dataset with targets and trends, scored
      by rows or runs, not test counts. Run failures as issues owned by the source owner and fixed at
      the source, with a deadline by severity.

      > [!trap] A pass rate that hides the one test that matters
      > "97% of tests pass" can mean 3,000 not-null checks on unused columns pass while the revenue
      > reconciliation fails. Weight by criticality, or report critical data elements separately.

      > [!senior] Quality is the owner's metric
      > Put each domain's scorecard in front of its business owner, next to their other numbers.
      > Quality improves when the people who can change the source see it, not when the platform
      > team adds more tests.

      ## In one breath

      Split quality into six measurable dimensions, check accuracy against an independent system, and
      focus on the few critical columns. Publish scorecards with targets and trends, and send every
      issue to the source owner for a fix at the source.
    `,
    checks: [
      {
        question: 'Which dimension needs an independent source to check?',
        options: ['Validity', 'Uniqueness', 'Accuracy', 'Completeness'],
        answer: 2,
        why: 'Accuracy asks whether the value matches reality, so you compare with a system of record, such as the payments ledger.',
      },
      {
        question:
          'Analytics and marketing each patch the same bad addresses in their own models. What is wrong?',
        options: [
          'Nothing, as long as both patches work',
          'The fix belongs at the source, with an issue owned by the source owner; consumer patches diverge and hide the problem',
          'Only marketing should patch it',
          'They should patch it in the BI tool instead',
        ],
        answer: 1,
        why: 'Fixing at the source fixes it once for everyone. Each consumer patch is a different answer, and the source keeps sending bad data.',
      },
    ],
  },
  {
    slug: 'master-data',
    title: 'Master data and reference data',
    summary:
      'Resolve one customer across many systems, build a golden record with survivorship rules, and keep reference data in one owned place.',
    minutes: 17,
    body: `
      ## Start with the problem

      A food delivery company has customers in four systems: the app (keyed by phone), the website
      (by email), the support tool (by name and phone) and payments (by card token). The warehouse
      has 18 million customer rows. Marketing sends three welcome coupons to the same person. Fraud
      misses one person running 40 accounts. Finance asks "how many customers do we have?" and gets
      four answers.

      The company has 18 million **records** and about 11 million **people**. Master data management
      is the work of turning the first number into the second, and keeping it right.

      ## Idea 1: three kinds of data

      - **Transactional data:** the events. Orders, trips, payments. Many rows, written once.
      - **Master data:** the nouns that many processes share. Customer, merchant, driver, product,
        store. Fewer rows, they change slowly, and everyone needs the same version.
      - **Reference data:** small lists of allowed codes. Countries (ISO 3166), currencies
        (ISO 4217), order statuses, city zones. Often an outside standard.

      A mistake in master data multiplies: every order joined to the wrong customer is wrong.

      ## Idea 2: entity resolution, finding the same person

      **Entity resolution** decides which records describe the same real thing. It has three steps.

      **1. Blocking.** Comparing every pair of 18 million records is 1.6 × 10^14 pairs. Instead, only
      compare records that share a cheap key: the same phone, the same normalized email, or the same
      postcode and first three letters of the name. That cuts it to a few hundred million pairs.

      **2. Scoring a pair.** Compare fields and add up the evidence:

      - Normalize first: lowercase emails, remove dots in Gmail names, put phones in +91 format.
      - Exact matches on strong fields (phone, email) count a lot.
      - Fuzzy matches on weak fields (name similarity, such as Jaro-Winkler) count a little.
      - Probabilistic tools learn the weights from the data. Splink, an open-source library, uses the
        Fellegi-Sunter model and runs on Spark or DuckDB.

      Then use two thresholds: above the high one, merge automatically; between them, send the pair
      to a **steward review queue**; below the low one, keep them apart.

      **3. Clustering.** Matched pairs form a graph, and each connected group is one person. Union-find
      or a connected-components job on Spark does this at scale.

      ## Idea 3: the golden record and survivorship

      Once you know records 17, 902 and 4,410 are one person, build one **golden record**. For each
      attribute, a **survivorship rule** picks the value:

      - **Most trusted source:** legal name from payments, which checked an id.
      - **Most recent:** address from the latest order.
      - **Most complete:** the date of birth that is present.

      Keep a **crosswalk** table: «source_system, source_id, master_id». Every fact table joins
      through it, so orders from the app and the website land on the same «master_id». Never delete
      the source records: you will need to **unmerge** when a match was wrong.

      ## Idea 4: four styles of MDM

      - **Registry:** only the crosswalk. Sources stay as they are; queries join through it.
      - **Consolidation:** a golden record for analytics, read-only. The usual data engineering build.
      - **Coexistence:** the golden record is written back to the source systems.
      - **Centralized hub:** new customers are created in the hub first, and sources take them from
        there.

      Each step up is more consistent and more work. Start with registry or consolidation.

      ## Idea 5: reference data in one owned place

      In the story, the order status list was hard-coded in 40 «CASE» statements. When the app added
      «partially_refunded», 12 of them were updated.

      - Keep each reference list in one table with an owner, such as a dbt seed or a governed table.
      - Give rows **effective dates**: city zones and tax rates change, and old facts must join to
        the old value.
      - Test that every code in the facts exists in the reference table, so a new code fails loudly.

      ## Now say it like a senior engineer

      Separate transactional, master and reference data. Resolve entities with blocking, normalized
      pairwise scoring and two thresholds with a steward queue, then cluster with connected components.
      Build a golden record with per-attribute survivorship rules, join facts through a crosswalk,
      keep source records so you can unmerge, and keep master ids stable across runs. Hold reference
      data once, owned, with effective dates and a referential test.

      > [!trap] One shared value merges thousands of people
      > A support agent types «9999999999» when a customer has no phone. Blocking and matching on
      > phone then joins thousands of strangers into one giant cluster, through transitive links.
      > Exclude placeholder values, and alert on clusters above a sane size, such as 20 records.

      > [!senior] A master id must not change between runs
      > If you assign ids by re-clustering from scratch each night, a merge can renumber people, and
      > every downstream join shifts. Keep a persistent id map: new clusters get new ids, a merge
      > keeps the oldest id and records the merge, and an unmerge creates a new id.

      ## In one breath

      Master data is the shared nouns, like customers and merchants, and it must mean one thing
      everywhere. Find duplicates with blocking, scoring and clustering, build a golden record with
      survivorship rules and a crosswalk, keep ids stable, and keep code lists once with an owner.
    `,
    checks: [
      {
        question: 'Why does entity resolution use blocking?',
        options: [
          'To hide personal data',
          'To compare only records that share a cheap key, instead of every pair',
          'To block fraudulent customers',
          'To lock the table during the merge',
        ],
        answer: 1,
        why: 'Comparing all pairs of millions of records is impossible. Blocking keeps only plausible candidate pairs.',
      },
      {
        question: 'Why keep the source records after building golden records?',
        options: [
          'Regulators require two copies',
          'To unmerge when a match was wrong, and to trace each golden value to its source',
          'Golden records are slower to query',
          'There is no reason; delete them',
        ],
        answer: 1,
        why: 'Matches are probabilistic and some are wrong. Without the sources you cannot split a bad merge or explain a value.',
      },
    ],
  },
  {
    slug: 'retention-and-legal-hold',
    title: 'Retention, legal hold and the copies you forget',
    summary:
      'Write a retention schedule, enforce it per layer, let legal hold override it, and account for time travel, backups and replicas.',
    minutes: 15,
    body: `
      ## Start with the problem

      The policy says raw app events, which hold phone numbers and locations, are deleted after two
      years. An engineer writes a nightly job that drops event partitions older than 730 days.

      Two months later, legal sends a note: a lawsuit about driver payments in 2024 has started, and
      everything about 1,200 named drivers must be kept until the case ends. The nightly job does not
      know about the note. It deletes three days of evidence before anyone notices.

      Separately, a privacy review finds that "deleted" events are still readable for 90 days through
      time travel, and for a year in backups.

      ## Idea 1: a retention schedule by data class

      A **retention schedule** says how long each class of data is kept, and why. Laws push both ways:

      - **Keep at least:** tax and accounting records, anti-money-laundering records (India's PMLA
        asks for five years for many records), audit logs.
      - **Keep at most:** privacy laws say personal data must not be kept longer than its purpose
        needs. GDPR calls this storage limitation.

      ~~~text
      raw events with pii   90 d
      trip facts (no pii)    7 y
      support chats          2 y
      audit logs             7 y
      ~~~

      Write the schedule per **data class**, not per table, and let the classification tags decide
      which class a table is in. A new table tagged «raw_pii» gets 90 days without anyone writing a new
      rule.

      ## Idea 2: enforce it in every layer

      - **Warehouse:** partition expiration (BigQuery sets it per table), or a job that deletes old
        partitions.
      - **Lakehouse:** delete old partitions, then expire snapshots and remove old files (Iceberg
        «expire_snapshots», Delta «VACUUM»). Without the second step the files stay.
      - **Object storage:** lifecycle rules that delete or move objects by age.
      - **Kafka:** topic retention, such as «retention.ms» for seven days.

      Delete by the date the rule is about, usually the **event date**, not the load date. A backfill
      that loads 2021 events today must not keep them until 2027.

      ## Idea 3: legal hold beats retention

      A **legal hold** stops deletion of data that might matter to a lawsuit, an investigation or a
      regulator's request. It overrides every retention rule, for as long as it lasts.

      - Keep a **hold register**: case id, scope (which people, dates and systems), start date, owner
        in legal, and release date when it ends.
      - The retention job reads the register and skips anything in scope. It never deletes first and
        checks later.
      - Storage can enforce holds too: S3 Object Lock has a legal hold flag, and Google Cloud Storage
        has object holds.
      - Release holds explicitly when the case ends, so the data goes back to its normal schedule.
        Holding everything forever "to be safe" breaks the privacy limit.

      Think of a library that throws out old newspapers every month, except the ones a researcher has
      reserved. The reservation list is checked first, every time.

      ## Idea 4: the copies you forget

      Deleting the main table is the easy part. Count every other copy:

      - **Time travel:** Snowflake keeps changed or deleted data for the time travel period (up to 90
        days on Enterprise Edition), then 7 more days of Fail-safe for permanent tables, which only
        Snowflake support can recover. Use transient tables for staging data that needs neither.
      - **Table-format snapshots:** until snapshots expire and files are removed.
      - **Backups and replicas:** state their own deletion window in the policy, such as "removed from
        backups within 35 days".
      - **Extracts:** CSVs in shared drives, spreadsheets, BI extracts and ML training sets.

      The honest policy says "deleted from live systems within 1 day and from backups within 35 days",
      not "deleted".

      ## Idea 5: prove the schedule is kept

      - The retention job logs what it deleted: table, partition, row count, rule, time.
      - A monthly check asks every table "do you hold data older than your class allows, outside a
        hold?" The answer must be zero rows.
      - For one person's data, deletion on request works differently: see
        [personal data and deletion](/de/tracks/quality/privacy-and-deletion).

      ## Now say it like a senior engineer

      Keep a retention schedule per data class, with minimum periods from law and maximum periods
      from privacy, driven by tags. Enforce it in every layer, by event date, including snapshot expiry
      and file cleanup. Let a hold register override retention, check it before every delete, and
      release holds explicitly. Count time travel, Fail-safe, backups, replicas and extracts in the
      deletion window, and prove compliance with deletion logs and a monthly zero-rows check.

      > [!trap] Deleting by load date
      > A job that drops partitions by ingestion date keeps backfilled old events for years past
      > the limit, and deletes recent events that were loaded late in the wrong order. Partition
      > and delete by the event date the rule is written about.

      > [!senior] Retention saves money too
      > Raw events are often the biggest and least used data. A 90-day limit on raw personal data
      > lowers storage, breach impact and deletion work at once. Interviewers like a governance
      > change that also cuts cost.

      ## In one breath

      Decide how long each class of data lives, enforce it in every layer by event date, and let a
      legal hold stop the clock. Remember time travel, snapshots, backups and extracts, and prove it
      with deletion logs and a check that finds nothing too old.
    `,
    checks: [
      {
        question: 'Legal places a hold on 1,200 drivers. What must the retention job do?',
        options: [
          'Delete as usual; legal keeps its own copy',
          'Check the hold register and skip data in scope until the hold is released',
          'Stop deleting anything in the whole company',
          'Move the data to a cheaper storage class and delete it later',
        ],
        answer: 1,
        why: 'A hold overrides retention for its scope only. The job checks the register before every delete, and normal retention resumes when the hold is released.',
      },
      {
        question: 'A table is deleted in Snowflake. Which statement about the data is honest?',
        options: [
          'It is gone at once',
          'It stays recoverable through time travel, then Fail-safe, before it is truly gone',
          'It stays forever',
          'Only the metadata is deleted',
        ],
        answer: 1,
        why: 'Time travel and Fail-safe keep deleted data for a period, so the deletion window must include them.',
      },
    ],
  },
  {
    slug: 'privacy-laws',
    title: 'GDPR, CCPA, HIPAA, PCI DSS, SOX and India’s DPDP Act',
    summary:
      'Know what each law asks the data platform to build, and build the shared capabilities once instead of once per law.',
    minutes: 18,
    body: `
      ## Start with the problem

      A company launches in Europe, signs a health insurance partner in the US, starts taking card
      payments, and is preparing to list on a US stock exchange. It already operates in India. The
      product manager asks the data team: "What do we need to build for all these laws?"

      Nobody expects a data engineer to be a lawyer. Interviewers do expect you to know what each law
      asks of a data platform, and to notice that most of the work is the same.

      ## Idea 1: the shared core

      Almost every privacy law rests on the same principles. Build each as a platform capability
      once, and each law becomes mostly configuration:

      - **Know your data:** a catalog with classification (earlier lessons).
      - **Purpose and consent:** record why data was collected, and the person's consent or opt-out,
        and carry that flag to every pipeline that uses the data.
      - **Minimize and retain less:** collect only what is needed; retention by data class.
      - **Protect:** access control, masking, encryption, tokenization.
      - **Rights requests:** find, export, correct and delete one person's data across systems.
      - **Prove it:** audit trails, records of processing, impact assessments.
      - **Breach response:** know within hours which people and which data a leak touched.

      ## Idea 2: GDPR (EU and UK)

      - Every use of personal data needs a **lawful basis** for its purpose. Consent is one of six;
        a contract and legitimate interest are others.
      - People can ask for a copy of their data, correction, erasure and portability. Answer within
        one month, extendable in hard cases.
      - Keep **records of processing**, and run a **data protection impact assessment** (DPIA)
        before high-risk processing, such as large-scale tracking.
      - Report a personal data breach to the regulator within **72 hours** of becoming aware.
      - Moving data out of the EU needs a legal mechanism, such as an adequacy decision (the EU–US
        Data Privacy Framework is one) or standard contractual clauses.
      - Fines reach 4% of global annual turnover or 20 million euros, whichever is higher.

      ## Idea 3: CCPA and CPRA (California)

      - Rights to know, delete and correct, answered within 45 days.
      - The right to **opt out of the sale or sharing** of personal data, including for cross-site
        advertising, and to limit the use of sensitive data. Browsers can send the Global Privacy
        Control signal, which counts as an opt-out.
      - For data engineers: the opt-out flag must reach the ad pipelines, the reverse ETL syncs and
        partner exports, within the deadline. A flag stuck in the CRM is a violation.

      ## Idea 4: HIPAA (US health data)

      - Protected health information (PHI) held by health providers, insurers and their **business
        associates**. A cloud or analytics vendor that handles PHI signs a business associate
        agreement (BAA).
      - **Minimum necessary:** people see only the PHI their job needs.
      - **Audit controls:** record who accessed PHI.
      - Data is de-identified by **Safe Harbor** (remove 18 kinds of identifiers, including names,
        most dates except the year, and locations smaller than a state except the first three ZIP
        digits in large areas) or by **expert determination** of low re-identification risk.

      ## Idea 5: PCI DSS (card payments)

      - Version 4.0.1 is the current standard; its future-dated requirements became mandatory on 31
        March 2025.
      - Never store the card security code after authorization.
      - The card number (PAN) must be unreadable wherever it is stored: tokens, strong encryption or
        truncation. When shown, mask it to at most the first six and last four digits.
      - Keep audit logs for at least 12 months, the last 3 ready to query.
      - Every system that stores, processes or can reach card data is **in scope**. Tokenizing at
        the edge keeps the lake and the warehouse out of scope.

      ## Idea 6: SOX (US listed companies)

      SOX is about trustworthy financial reports, not privacy. Pipelines that feed the financial
      statements are in scope, and auditors test three controls:

      - **Change management:** every change to those pipelines is reviewed, tested and approved, and
        the author cannot deploy it alone (separation of duties).
      - **Access management:** periodic access reviews with evidence.
      - **Operations:** evidence that jobs ran, failures were handled, and totals reconciled.

      ## Idea 7: India's DPDP Act

      The Digital Personal Data Protection Act, 2023, and its Rules, notified on 14 November 2025,
      phase in over about 18 months, with most duties applying from around May 2027. Check the
      current text before you rely on a date.

      - The company is a **data fiduciary**; the person is a **data principal**. Processing needs
        consent with a clear notice, or a listed legitimate use. **Consent managers** are registered
        companies that let people give and withdraw consent across services.
      - **Significant data fiduciaries**, chosen by the government on volume and risk, appoint a data
        protection officer based in India and run a yearly DPIA and audit.
      - On a breach, tell the Data Protection Board and the affected people without delay, with a
        detailed report to the Board within 72 hours.
      - Keep logs of processing for at least one year. Large e-commerce, social media and gaming
        platforms must erase data of users inactive for three years, after 48 hours' notice.
      - Penalties reach 250 crore rupees for a failure to protect data.

      Separately, the **RBI's 2018 rule on payment data** requires payment system data to be stored
      only in India. A payments company's lake must keep that data in Indian regions.

      ## Now say it like a senior engineer

      Build the shared capabilities once: classification, purpose and consent flags carried to every
      pipeline, retention by class, access control and tokenization, a rights-request pipeline across
      systems, audit trails, and breach impact from lineage. Then map each law to them: GDPR adds
      lawful basis, DPIAs, 72-hour breach notice and transfer rules; CCPA adds opt-out of sale and
      sharing; HIPAA adds BAAs, minimum necessary and de-identification; PCI DSS adds tokenization and
      12-month logs; SOX adds change control and evidence; the DPDP Act adds consent notices, consent
      managers, one-year logs and India-specific timelines.

      > [!trap] Residency is about access, not only storage
      > EU data stored in Frankfurt but read every day by a support team in another country is
      > still a transfer. Residency designs must control where data is processed and who reads it
      > from where, not only the bucket's region.

      > [!senior] One capability, many laws
      > Say "a deletion pipeline that fans out through lineage serves GDPR erasure, CCPA delete, the
      > DPDP Act's erasure and our own retention". It shows you design platforms, not one-off
      > compliance projects.

      ## In one breath

      Privacy and finance laws ask a data platform for the same few things: know the data, carry
      consent, keep less, protect it, serve rights requests, and prove all of it. Build those once,
      and treat each law, GDPR, CCPA, HIPAA, PCI DSS, SOX or the DPDP Act, as a set of rules on top.
    `,
    checks: [
      {
        question:
          'Under GDPR, how quickly must a personal data breach be reported to the regulator?',
        options: ['24 hours', '72 hours after becoming aware', '30 days', 'Only if fined'],
        answer: 1,
        why: 'GDPR sets 72 hours from awareness for notifying the supervisory authority, where the breach is a risk to people.',
      },
      {
        question: 'How does tokenizing card numbers at the edge help with PCI DSS?',
        options: [
          'It removes the need for audit logs',
          'Systems that hold only tokens, such as the lake and the warehouse, can stay out of PCI scope',
          'It makes card numbers public',
          'PCI DSS requires plain card numbers in analytics',
        ],
        answer: 1,
        why: 'Scope is every system that stores, processes or can reach card data. Tokens keep most systems outside it.',
      },
      {
        question: 'What does SOX ask of a pipeline that feeds the financial statements?',
        options: [
          'That it runs on a specific cloud',
          'Reviewed and approved changes with separation of duties, access reviews, and evidence of runs and reconciliations',
          'That it deletes personal data',
          'That it uses differential privacy',
        ],
        answer: 1,
        why: 'SOX tests controls over financial reporting: change management, access management and operations.',
      },
    ],
  },
  {
    slug: 'governance-at-scale',
    title: 'Roll out governance without stopping the company',
    summary:
      'Plan a governance rollout across many teams at staff level: tier by risk, pave the road, enforce in report-only mode first, and measure friction.',
    minutes: 15,
    body: `
      ## Start with the problem

      After a leak of customer phone numbers, the security chief of a company with 40 data teams and
      25,000 tables announces: "From Monday, all data access is approved by the central governance
      team."

      Three months later the median wait for access is 9 days, up from 1 hour. Teams start exporting
      data to spreadsheets and personal buckets to get work done. There are now more uncontrolled
      copies of phone numbers than before the leak. Governance got stricter, and the company got less
      safe.

      You are the staff engineer asked to fix it. This is a common staff interview question, and the
      answer is a plan, not a tool.

      ## Idea 1: spend control where the risk is

      Not all data needs the same care. Use the classification levels as **risk tiers**:

      - **Restricted** (a few hundred tables): named owners, approval by owner and security, expiry,
        every read logged and reviewed.
      - **Confidential:** owner approval in one click, masking by default, quarterly reviews.
      - **Internal** (most tables): self-service, approved automatically, logged.

      Usually most requests touch internal data. Approving them automatically removes most of the
      queue, and the reviewers have time to look carefully at the requests that matter.

      ## Idea 2: pave the road

      People take the easiest path. Make the governed path the easiest one:

      - **A template** for a new dataset that already has the owner, the classification tags, the
        retention class and the access roles filled in, so declaring them takes a minute.
      - **Policy as code:** grants, masks and row policies live in Git, reviewed like code, applied by
        Terraform or the platform's API.
      - **Guardrails in CI:** a model with no owner, an untagged column that the scanner thinks is an
        email, or a grant with no expiry fails the build with a message that says how to fix it.
      - **Fast access in the catalog:** the request button sits next to the table, and the answer
        arrives in minutes.

      A guardrail stops a mistake and lets you keep driving. A gate stops everyone and checks each
      car. Use gates only for restricted data.

      ## Idea 3: roll out in phases, enforce in report-only mode first

      1. **Inventory:** scan every system, list tables, owners (or none) and likely personal data.
      2. **Crown jewels:** owners, classification and policies for the 500 tables that hold
         restricted data or feed money and regulators.
      3. **Report-only:** turn on the new masks and row policies in a mode that logs what they
         would block, for two weeks. Fix the dashboards and jobs that would break, with their
         owners.
      4. **Enforce:** switch on, team by team, with a named contact and a rollback path.
      5. **Long tail:** tables with no owner after a notice period are archived, then deleted.

      Report-only mode is the step people skip, and it is the one that keeps the business running on
      enforcement day.

      ## Idea 4: measure both risk and friction

      A rollout that only measures risk will happily make access impossible. Track both:

      - **Risk:** restricted columns without an enforced policy, tier 1 tables without an owner, grants
        unused for 90 days, exports of personal data.
      - **Friction:** median time to access, share of requests approved automatically, number of new
        copies in personal spaces.

      When friction goes up, uncontrolled copies follow within weeks. In the story, the right signal
      was there: exports to spreadsheets rose while access requests fell.

      ## Idea 5: win the people, not only the argument

      - Form a **council** of domain owners who agree the few global rules. Rules they helped write
        get followed.
      - Give teams something they want: faster access, a catalog that finds the right table, fewer
        audit interruptions.
      - Tie deadlines to real dates: the DPDP Act timelines, the next SOX audit, a customer contract.

      The [influence lesson](/de/tracks/staff/influence-and-alignment) in the staff track covers
      how to bring 40 teams along without authority over them.

      ## Now say it like a senior engineer

      Tier controls by risk: heavy for restricted data, one-click for confidential, automatic for
      internal. Pave the road with templates, policy as code and CI guardrails, and keep gates for
      restricted data. Roll out by inventory, crown jewels, report-only, enforce and long tail. Measure
      risk and friction together, because friction creates shadow copies. Govern through a council of
      owners and deadlines that matter to them.

      > [!trap] A central approval queue for everything
      > It feels safe and creates the opposite: long waits, exports and personal copies outside
      > every control. If the interviewer proposes it, agree on the goal and show the queue time
      > and the shadow copies it creates.

      > [!senior] Say what you will not govern yet
      > A staff answer names its order and its exclusions: "first the 500 tables with restricted
      > data or money in them; the 20,000 scratch tables get automatic expiry instead of review".
      > Choosing what to leave alone is part of the design.

      ## In one breath

      Govern by risk, not uniformly: automate the easy majority, guard the middle, and gate only the
      dangerous few. Pave the road, switch rules on in report-only mode first, and watch friction as
      closely as risk, because slow access breeds uncontrolled copies.
    `,
    checks: [
      {
        question: 'Why turn new masking policies on in report-only mode first?',
        options: [
          'It is required by GDPR',
          'To find and fix the dashboards and jobs that would break before enforcement day',
          'Report-only mode is faster',
          'To avoid writing tests',
        ],
        answer: 1,
        why: 'Logging what would be blocked shows the breakage in advance, so owners can fix it and enforcement does not stop the business.',
      },
      {
        question:
          'After a governance change, exports to spreadsheets rise sharply. What does it signal?',
        options: [
          'Better data literacy',
          'Friction is too high, and people are routing around the controls with uncontrolled copies',
          'The catalog is working',
          'Nothing; exports are always safe',
        ],
        answer: 1,
        why: 'Slow access drives shadow copies. Friction metrics like this one must be watched next to risk metrics.',
      },
    ],
  },
];
