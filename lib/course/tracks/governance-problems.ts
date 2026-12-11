import type { Problem } from '@/types/course';

/**
 * The problems of the governance track: two runnable SQL problems, two
 * runnable Python problems, and design, modeling, concept and behavioral
 * questions at senior and staff level. They join the track in
 * `governance.ts`. The runnable specs are in `runnables/governance.ts`.
 */

export const governanceProblems: readonly Problem[] = [
  {
    slug: 'gov-row-policy-sql',
    title: 'Apply a row policy and an email mask in SQL',
    track: 'governance',
    kind: 'sql',
    difficulty: 'medium',
    companies: ['uber', 'google', 'microsoft', 'flipkart', 'phonepe'],
    prompt: `
      Your warehouse has no built-in row policies yet, so the policy is a query. Write the query
      that a BI tool runs for the user in «app_session».

      - «trips(trip_id, region, rider_id, fare_usd)»
      - «riders(rider_id, email)»
      - «region_grants(user_name, region)»: the regions each user may see. The region «'*'» means
        every region.
      - «pii_readers(user_name)»: users who may see full emails.
      - «app_session(user_name)»: one row, the user running the query.

      Return «trip_id, region, fare_usd, email» for the trips the user may see, each trip once.
      Users in «pii_readers» see the full email. Everyone else sees the first character, then
      «***@» and the domain: «asha@mail.com» becomes «a***@mail.com». A trip with no rider row or
      no email shows NULL.
    `,
    hints: [
      'Which users may see a trip depends only on the session user’s grants. Filter grants by that user first.',
      'A user can have both «*» and «IN». A join on grants then returns a trip twice. «EXISTS» returns it once.',
      'Keep trips whose rider is missing: the rider table needs an outer join. «left()» and «split_part()» build the mask.',
    ],
    answer: `
      Treat the policy as two independent decisions: **may this user see this row**, and **what may
      this user see in this column**. Both read the session user from «app_session», never from the
      database login, because the BI tool connects as one service account.

      ~~~sql
      WITH me AS (
        SELECT user_name FROM app_session
      ),
      pii AS (
        SELECT EXISTS (
          SELECT 1 FROM pii_readers p JOIN me ON p.user_name = me.user_name
        ) AS ok
      )
      SELECT t.trip_id, t.region, t.fare_usd,
             CASE
               WHEN (SELECT ok FROM pii) THEN r.email
               ELSE left(r.email, 1) || '***@' || split_part(r.email, '@', 2)
             END AS email
      FROM trips t
      LEFT JOIN riders r ON r.rider_id = t.rider_id
      WHERE EXISTS (
        SELECT 1
        FROM region_grants g
        JOIN me ON g.user_name = me.user_name
        WHERE g.region = t.region OR g.region = '*'
      );
      ~~~

      - **The row rule is an «EXISTS».** A join to «region_grants» repeats a trip for every grant
        that matches, so a user with «*» and «IN» would see Indian trips twice and every total
        would double.
      - **The mask is a «CASE» on one boolean** computed once per query, not a join that could
        multiply rows if «pii_readers» has a duplicate.
      - **NULL stays NULL.** In PostgreSQL, «||» with NULL gives NULL, so a missing email needs no
        extra branch.
      - **No grant means no rows.** The policy fails closed.

      In production, this logic moves into the engine: a Snowflake row access policy and masking
      policy, BigQuery row-level security and data masking, or a Unity Catalog row filter and
      column mask. Then no query can forget it.
    `,
    signals: [
      'Filters grants by the session user before matching regions',
      'Uses EXISTS so a trip appears once even with overlapping grants',
      'Keeps trips with no rider row through an outer join',
      'Builds the mask so NULL emails stay NULL',
      'Says the policy belongs in the engine (row access and masking policies) in production',
    ],
    followUps: [
      'The BI tool connects as one service user. How does the warehouse learn who the real user is?',
      'A support agent needs the last four digits of the phone too. Where does that rule live?',
    ],
  },
  {
    slug: 'gov-stale-grants-sql',
    title: 'Find the grants to revoke in an access review',
    track: 'governance',
    kind: 'sql',
    difficulty: 'medium',
    companies: ['amazon', 'microsoft', 'walmart', 'phonepe'],
    prompt: `
      Your quarterly access review runs on 30 June 2026. Owners want a list of grants that nobody
      uses, so they can revoke them.

      - «grants(grantee, table_name, granted_on)»: a grant can appear twice if it was given twice.
      - «access_log(user_name, table_name, accessed_at)»: every query on a governed table.

      Return «grantee, table_name, last_access», one row per grantee and table, for each grant
      that was given on or before 31 May 2026 and was **not used on or after 1 April 2026
      00:00**. «last_access» is the latest use of that table by that user at any time, or NULL if
      they never used it. Use of other tables does not count.
    `,
    hints: [
      'Never-used grants have no access row at all, so an inner join loses them.',
      'Match the log on both the user and the table.',
      'Compute the latest access over all time, then compare it with the cut-off. A filter inside the join changes «last_access».',
    ],
    answer: `
      Group each grant with its accesses, keep the latest one, and compare it with the cut-off.

      ~~~sql
      SELECT g.grantee, g.table_name, MAX(a.accessed_at) AS last_access
      FROM grants g
      LEFT JOIN access_log a
        ON a.user_name = g.grantee
       AND a.table_name = g.table_name
      WHERE g.granted_on <= DATE '2026-05-31'
      GROUP BY g.grantee, g.table_name
      HAVING MAX(a.accessed_at) IS NULL
          OR MAX(a.accessed_at) < TIMESTAMP '2026-04-01 00:00';
      ~~~

      - **Left join** keeps grants that were never used; they are the easiest revokes.
      - **Both keys in the join.** A user who reads «orders» every day has not used their grant on
        «salaries».
      - **The cut-off is in «HAVING», not in the join.** Filtering the log to old accesses would
        report a grant used yesterday as stale, with an old «last_access».
      - **Grants younger than 30 days are skipped.** A new joiner has not had time to use access.
      - **«GROUP BY»** gives one row per grant even when it was granted twice.

      In a real review, the list goes to each data owner with the evidence (this query and its
      run time), they confirm or keep each line, and revocations after 90 days of no use can be
      automatic. Snowflake's «ACCESS_HISTORY», BigQuery audit logs and Unity Catalog's
      «system.access.audit» provide the access log.
    `,
    signals: [
      'Uses a left join so never-used grants are reported',
      'Joins the log on both user and table',
      'Applies the cut-off after finding the latest access, not inside the join',
      'Handles the boundary at exactly 1 April 00:00 as a use',
      'Explains how owners act on the list and keep evidence for auditors',
    ],
    followUps: [
      'Most access goes through roles, not direct grants. How does the query change?',
      'A service account reads a table once a quarter for a report. How do you avoid revoking it?',
    ],
  },
  {
    slug: 'gov-pii-column-classifier',
    title: 'Classify columns as email, card or phone from samples',
    track: 'governance',
    kind: 'coding',
    difficulty: 'medium',
    companies: ['google', 'amazon', 'meta', 'phonepe', 'swiggy'],
    prompt: `
      Write the core of a classification scanner. «classify_columns(samples)» takes a dict from a
      column name to a list of sampled values, and returns a dict from each column name to
      «"email"», «"card"», «"phone"» or «"none"».

      - Ignore None and values that are empty after stripping spaces. A value may be an «int»:
        use its decimal string.
      - **email:** after stripping, text with no spaces, exactly one «@», and a domain that ends
        in a dot and at least two letters.
      - **card:** after removing spaces and dashes, 13 to 19 digits that pass the Luhn check.
      - **phone:** after removing spaces and dashes, an Indian mobile number: 10 digits starting
        with 6, 7, 8 or 9, with an optional «+91» or «0» in front.
      - A column gets a type when at least 80% of its non-empty values have it. Check email, then
        card, then phone. Otherwise, or with no non-empty values, it is «"none"».
      - Do not use the column names: they lie.
    `,
    hints: [
      'Write one small function per type that answers True or False for one value, then count.',
      'The Luhn check: from the right, double every second digit, subtract 9 from results above 9, and the sum must end in 0.',
      'The denominator is the number of non-empty values, and 80% exactly is enough.',
    ],
    answer: `
      One predicate per type, then a share per column. The validators matter more than the
      patterns: without the Luhn check, every 16-digit order id would look like a card.

      ~~~python
      import re

      EMAIL = re.compile(r"^[^@\\s]+@[^@\\s]+\\.[A-Za-z]{2,}$")
      PHONE = re.compile(r"^(\\+91|0)?[6-9]\\d{9}$")


      def luhn_ok(digits):
          total = 0
          for i, ch in enumerate(reversed(digits)):
              d = int(ch)
              if i % 2 == 1:
                  d *= 2
                  if d > 9:
                      d -= 9
              total += d
          return total % 10 == 0


      def is_email(text):
          return EMAIL.match(text) is not None


      def is_card(text):
          digits = text.replace(" ", "").replace("-", "")
          return digits.isdigit() and 13 <= len(digits) <= 19 and luhn_ok(digits)


      def is_phone(text):
          return PHONE.match(text.replace(" ", "").replace("-", "")) is not None


      CHECKS = [("email", is_email), ("card", is_card), ("phone", is_phone)]


      def classify_columns(samples):
          result = {}
          for column, values in samples.items():
              texts = [str(v).strip() for v in values if v is not None]
              texts = [t for t in texts if t]
              label = "none"
              for name, check in CHECKS:
                  if texts and sum(1 for t in texts if check(t)) >= 0.8 * len(texts):
                      label = name
                      break
              result[column] = label
          return result
      ~~~

      - **Validators cut false positives.** The Luhn check rejects about nine in ten random digit
        strings, and the 6 to 9 rule rejects most 10-digit ids.
      - **Blanks are not evidence.** A column that is 70% empty and 100% emails where filled is an
        email column.
      - **Names are ignored** on purpose: «notes» holds emails, «phone» holds junk.

      In production: sample about a thousand values per column, store the score with the result, tag
      automatically above the threshold and send the 50 to 80% band to a steward. Add patterns for
      PAN («ABCDE1234F») and Aadhaar (12 digits with the Verhoeff check), and an ML model for free
      text. Products such as Google Sensitive Data Protection, Amazon Macie and Microsoft Presidio
      provide this.
    `,
    signals: [
      'Uses a checksum (Luhn) so random digit strings are not cards',
      'Excludes None and blanks from the denominator',
      'Treats exactly 80% as a match and applies the types in a fixed order',
      'Ignores column names and explains why',
      'Describes a steward review band and storing the score',
    ],
    followUps: [
      'How do you scan a 2 TB table every week without reading all of it?',
      'Emails hide inside free-text support notes. What changes?',
    ],
  },
  {
    slug: 'gov-tag-propagation',
    title: 'Propagate sensitivity tags through column lineage',
    track: 'governance',
    kind: 'coding',
    difficulty: 'medium',
    companies: ['google', 'meta', 'uber', 'walmart'],
    prompt: `
      Tags set on source columns must follow the data. Write «propagate_tags(tags, edges)».

      - «tags» maps a column to the set of tags a steward set by hand, such as
        «{"crm.email": {"pii"}}».
      - «edges» is a list of «(source, target, transform)» from column-level lineage. The
        transform is «"copy"», «"hash"» or «"aggregate"».

      Along an edge, the target receives:

      - **copy:** every tag of the source;
      - **hash:** every tag of the source, except that «"pii"» becomes «"pseudonymous"»;
      - **aggregate:** every tag of the source except «"pii"» and «"pseudonymous"».

      A column ends with its own tags plus all tags that reach it, repeated until nothing changes.
      Edges come in any order, and lineage can contain cycles. Return a dict of every column named
      in «tags» or «edges», each with a sorted list of tags (empty when it has none).
    `,
    hints: [
      'One pass over the edges in the given order misses chains whose edges are listed backwards.',
      'Tags only grow, so a work queue that revisits a column when its tags change will stop.',
      'Do not recurse without a guard: a cycle never ends.',
    ],
    answer: `
      This is a fixed-point problem on a graph. Tags only ever get added, so a work queue that
      reprocesses a column each time it gains a tag must finish, even with cycles.

      ~~~python
      from collections import defaultdict, deque


      def flow(source_tags, transform):
          if transform == "copy":
              return set(source_tags)
          if transform == "hash":
              out = set(source_tags)
              if "pii" in out:
                  out.discard("pii")
                  out.add("pseudonymous")
              return out
          return set(source_tags) - {"pii", "pseudonymous"}


      def propagate_tags(tags, edges):
          result = {column: set(found) for column, found in tags.items()}
          outgoing = defaultdict(list)
          for source, target, transform in edges:
              result.setdefault(source, set())
              result.setdefault(target, set())
              outgoing[source].append((target, transform))

          queue = deque(result)
          while queue:
              column = queue.popleft()
              for target, transform in outgoing[column]:
                  new = flow(result[column], transform) - result[target]
                  if new:
                      result[target] |= new
                      queue.append(target)
          return {column: sorted(found) for column, found in result.items()}
      ~~~

      - **Correct with any edge order and with cycles.** A column goes back on the queue only when
        it gains a tag, and there are finitely many tags, so the loop ends.
      - **Cost** is about edges times distinct tags, not edges squared.
      - **Every column appears**, including targets that end with no tags, so the caller can tell
        "checked, clean" from "never seen".

      In a real catalog, run it on every deploy from the lineage graph, and alert when a column
      gains «pii» but has no masking policy. The transform labels come from parsing the SQL: a
      plain select is a copy, «HMAC(...)» is a hash, and «COUNT» or «SUM» over a group is an
      aggregate, safe only above a minimum group size.
    `,
    signals: [
      'Recognises a fixed-point problem and uses a work queue or repeated passes until stable',
      'Handles cycles without infinite recursion',
      'Applies hash and aggregate rules exactly, keeping non-personal tags',
      'Returns every column, including untagged targets',
      'Connects the result to alerts on columns without a policy',
    ],
    followUps: [
      'An aggregate over groups of 2 people is not anonymous. How would you model that?',
      'The lineage graph has 2 million columns and changes hourly. How do you keep it incremental?',
    ],
  },
  {
    slug: 'gov-fine-grained-access-design',
    title: 'Design fine-grained access for a 30-country warehouse',
    track: 'governance',
    kind: 'design',
    difficulty: 'hard',
    companies: ['uber', 'google', 'microsoft', 'walmart', 'flipkart'],
    prompt: `
      A ride-hailing company has one warehouse with trips, riders, drivers and payments for 30
      countries. About 3,000 people query it: analysts per country, global teams, support agents,
      fraud investigators and data scientists. Today access is a mix of 900 views and direct
      grants, and an audit found people reading other countries' riders' phone numbers.

      Design the access control: who sees which rows and columns, how access is requested and
      removed, and how you prove it works.
    `,
    hints: [
      'Separate coarse access (which schemas) from fine access (which rows, which columns).',
      'Where do the rules live so that a new table or a new country needs no new view?',
      'How do you test a policy, and how do you leave the 900 views behind without breaking dashboards?',
    ],
    answer: `
      **Requirements.** Country analysts see only their countries; global teams see all countries
      with personal data masked; support sees its country with partial phone numbers; fraud sees
      everything, logged. Every tool gets the same rules. Access changes take minutes, and leavers
      lose access the same day. About 3,000 users, 30 countries, a few hundred personal columns.

      **1. Classify the columns.** Run a scanner and steward review, and tag columns:
      «pii.email», «pii.phone», «pii.name», «pci.card_token», «confidential.earnings». Critical
      tables first.

      **2. Coarse access with roles.** Access roles per domain («trips_read», «payments_read»),
      functional roles per job («analyst», «support», «fraud»), people in functional roles through
      the identity provider (SCIM), so team changes and exits flow from HR.

      **3. Rows with one policy and a mapping table.** One row access policy on each table with a
      «country» column. It allows global roles, or a lookup in «gov.country_access(role_or_user,
      country)». A new country is an insert by the access request flow, not a new view. Tables are
      clustered by «country», so the policy also prunes.

      **4. Columns with tag-based masks.** One masking policy per data type attached to the tag:
      full value for «pii_reader», last four digits for support, a keyed hash for data science
      join keys, NULL for everyone else. New columns tagged «pii.phone» are masked the day they
      land.

      **5. Requests and expiry.** Request a role from the catalog page with a reason. Internal data:
      automatic. Personal data: owner approval in one click, 90-day expiry. Fraud's global role:
      owner plus security, logged reads, quarterly review. Break-glass for on-call, time-boxed and
      paged.

      **6. Prove it.** Policy tests in CI: for each role, a test user runs a set of queries and the
      results are asserted (Brazil analyst: zero Indian rows, no phone digits). The audit log
      (access history with the policies applied) feeds a weekly report of reads of personal data by
      role and a quarterly access review per owner.

      **Migration.** Turn the policies on in report-only mode, compare each of the 900 views' results
      as their main users against the table with policies, repoint dashboards, then drop views
      with no readers for 30 days. Remove direct storage access last.

      **Options I rejected.**

      - *One view per audience:* that is the 900-view problem; every new column is a chance to
        leak.
      - *A copy of the warehouse per country:* simple isolation, but 30 copies of pipelines and
        global analysis becomes a federated query problem.
      - *Only roles, no attributes:* 30 countries times 8 job types is 240 roles before columns.

      **Failure walkthrough.** A dashboard tool connects as one service user: everyone gets the
      service user's rows. Fix: pass the end user through (OAuth to the warehouse) or set a session
      attribute that policies read. A policy function uses the current role instead of the role
      hierarchy: inherited roles see nothing. Fix: use the hierarchy-aware function and a test per
      role.
    `,
    signals: [
      'Classifies columns first and attaches masks to tags, not to tables',
      'Uses one row policy with a mapping table instead of per-audience views',
      'Ties role membership to the identity provider so leavers lose access the same day',
      'Plans testing of policies per role in CI',
      'Plans a migration with report-only mode and view retirement',
      'Catches the shared service-account problem of BI tools',
    ],
    followUps: [
      'A data scientist needs to train a model on all countries with phone numbers as a feature. What do you allow?',
      'How do you show the auditor that no one outside fraud read raw phone numbers last quarter?',
    ],
  },
  {
    slug: 'gov-catalog-design',
    title: 'Design a data catalog for 60,000 tables',
    track: 'governance',
    kind: 'design',
    difficulty: 'hard',
    companies: ['meta', 'google', 'uber', 'amazon'],
    prompt: `
      Your company has about 60,000 tables across a lakehouse, a warehouse, Kafka topics and a few
      operational databases, built by 2,000 engineers and analysts. People cannot find the right
      table, nobody knows who owns half of them, and an incident last month took a day just to find
      the affected dashboards.

      Design the data catalog: what it stores, how metadata gets in and stays fresh, how search
      ranks results, and how it serves governance.
    `,
    hints: [
      'List the three kinds of metadata and where each comes from.',
      'Crawling alone is stale. What can the pipelines send as they run?',
      'Search for 60,000 tables needs ranking signals. Which ones say "this is the right table"?',
    ],
    answer: `
      **Requirements.** One search over every system. Each important table shows an owner,
      description, freshness, quality, lineage and classification. Metadata less than an hour old
      for pipelines that run. Lineage at column level for impact analysis. An API for other tools
      (access requests, policy engines). About 60,000 tables, 3 million columns, a few million
      lineage edges, a few thousand searches a day.

      **Metadata model.** A graph of entities (dataset, column, job, dashboard, user, team, glossary
      term, tag) and edges (owns, reads, writes, derived-from, tagged-with). Each entity keeps
      **aspects** with their own history: schema, ownership, tags, statistics. DataHub and
      OpenMetadata use this model, and so would I.

      **Ingestion, both ways.**

      - **Pull:** scheduled crawlers per system for schemas, statistics and query logs (usage).
        Hourly for warehouses, daily for slow systems.
      - **Push:** pipelines emit OpenLineage run events from Airflow, Spark, dbt and Flink: inputs,
        outputs, column lineage, run state. Schema changes from the warehouse's change feed. Events go
        through Kafka into the catalog, so it is current within minutes.
      - **Declared:** owners, descriptions and tags live next to the code (dbt «meta», a YAML file
        per dataset) and are published on deploy. CI fails a new model without an owner.

      **Storage.** A primary store for entities and aspects (a relational or key-value store),
      a search index (OpenSearch or Elasticsearch) for text search, and a graph index for lineage
      queries such as "everything downstream of this column, five hops".

      **Search ranking.** Text match on names, descriptions and column names, boosted by
      certification (gold tables first), usage in the last 30 days (distinct users), freshness, and
      the searcher's own team. Deprecated tables sink with a "use instead" link. Measure success by
      clicks on certified results and time to first useful query for new hires.

      **Governance on top.** Classification tags from scanners and stewards, propagated through
      column lineage; the access request button on each table; glossary terms linked to columns;
      ownership coverage reports; and an API that the policy engine reads, so tags drive masking.

      **Options I rejected.**

      - *A wiki:* free, but never updated and not connected to lineage or access.
      - *Crawling only:* simple, but lineage would be guessed from logs and stale by a day.
      - *Building search from scratch:* use an open-source catalog and invest in connectors and
        ranking instead.

      **Failure walkthrough.** The lineage emitter breaks in one Spark version, and lineage silently
      stops for 200 jobs. Detect it: alert when a job that ran has no lineage event. The crawler
      overloads a production database: crawl replicas, with rate limits, at quiet hours.
    `,
    signals: [
      'Separates technical, business and operational metadata and their sources',
      'Combines crawling with push events such as OpenLineage',
      'Keeps ownership and descriptions in code and enforces them in CI',
      'Ranks search by certification, usage and freshness, not text alone',
      'Uses column-level lineage for impact analysis and tag propagation',
      'Detects missing lineage instead of trusting silence',
    ],
    followUps: [
      'Two teams claim ownership of the same table. What does the catalog do?',
      'How would you let an AI assistant answer "which table has revenue by city?" safely?',
    ],
  },
  {
    slug: 'gov-audit-trail-design',
    title: 'Design an audit trail that convinces an auditor',
    track: 'governance',
    kind: 'design',
    difficulty: 'hard',
    companies: ['amazon', 'microsoft', 'phonepe', 'walmart'],
    prompt: `
      A payments company runs Snowflake for analytics, Spark jobs on a lake, and PostgreSQL for
      the ledger. Card data is tokenized, but some tables hold personal data and earnings. PCI and
      SOX auditors want to know who read restricted data, who changed financial tables and
      permissions, and that the record is complete and untouched. Security wants alerts on data
      theft.

      Design the audit trail for all three systems: what you collect, where it is stored, for how
      long, and how it is used.
    `,
    hints: [
      'Name three trails: access, change and pipeline. Where does each come from in each system?',
      'Who must not be able to delete the logs?',
      'An audit trail nobody reads catches nothing. What reads it every day?',
    ],
    answer: `
      **Requirements.** Every read of restricted data and every change to financial tables,
      permissions and policies, by the real user, with the columns touched. Complete (gaps are
      recorded), tamper-evident, kept at least 12 months with 3 months hot for PCI, and 7 years
      for financial change records. Queries over the trail answer in minutes. Alerts within 15
      minutes for the worst patterns.

      **Collect.**

      - **Snowflake:** «ACCESS_HISTORY» (columns read, including base columns behind views, objects
        written, policies applied), «QUERY_HISTORY», «LOGIN_HISTORY» and «GRANTS_TO_USERS».
        Access history lags up to 3 hours and keeps 365 days, so copy it out hourly.
      - **Lake:** S3 CloudTrail data events on the restricted buckets (off by default), plus the
        catalog's audit log for table reads through the governed engines.
      - **PostgreSQL ledger:** pgaudit for reads of restricted tables and all DDL and role changes.
        Ledger changes are append-only adjustments that carry the author and approval id.
      - **Pipeline audit:** orchestrator run records and OpenLineage events: code version, inputs and
        outputs per run.
      - **Identity:** BI tools pass the end user (OAuth or a query tag), so the trail never says
        "looker" for 400 people.

      **Store.** A separate security account. Collectors write normalized events (who, what,
      action, when, where, outcome, policies) to object storage with Object Lock in compliance mode,
      partitioned by day and source, and into a queryable table. Data platform admins can write,
      not delete. Each batch file records its hash and the hash of the previous batch, so a missing
      or edited file is visible. Collectors write heartbeat events, and gaps raise an alert.

      **Retain.** Hot for 3 months in the query engine, then cold storage; 12 months minimum for
      access events, 7 years for financial changes and access reviews.

      **Use.**

      - **Detection rules:** bulk reads of restricted columns (above a row threshold), a first read
        of restricted data by a user, reads at unusual hours, a service account used interactively,
        repeated denied queries, permission grants outside the request system. Alerts go to
        security, not to the data team.
      - **Access reviews:** each quarter, every owner gets grants with last-use dates, confirms or
        revokes, and the decisions are stored as evidence.
      - **Auditor queries:** saved, tested queries for the questions auditors ask, run in minutes.

      **Options I rejected.** *Keeping logs in the warehouse they describe* (the admins could
      delete them); *logging every query's result rows* (huge, and it would copy personal data into
      the logs); *relying on built-in retention* (365 days is shorter than 7 years).

      **Failure walkthrough.** The Snowflake export job fails over a weekend. The heartbeat check
      fires on Saturday; the backfill reads the 365-day view, so nothing is lost, and the gap
      record shows when it was repaired. An admin grants himself access outside the request flow:
      the grant event does not match a request ticket, and security is paged.
    `,
    signals: [
      'Covers access, change and pipeline trails for each system',
      'Records the real end user behind BI tools',
      'Stores logs in a separate account on write-once storage, out of the admins’ reach',
      'Detects gaps and tampering with heartbeats and hash chaining',
      'Uses the trail for detection and quarterly access reviews',
      'Gives retention periods tied to PCI and SOX needs',
    ],
    followUps: [
      'An investigator needs to know what rows a user saw, not only the query. What would you add, and what does it cost?',
      'How do you keep personal data out of the audit logs themselves?',
    ],
  },
  {
    slug: 'gov-customer-golden-record',
    title: 'Model a golden customer record from four systems',
    track: 'governance',
    kind: 'modeling',
    difficulty: 'hard',
    companies: ['flipkart', 'swiggy', 'walmart', 'amazon', 'meta'],
    prompt: `
      Customers exist in four systems: the app (keyed by phone), the website (by email), the
      support tool (name and phone), and payments (by card token, with a verified legal name).
      There are 18 million records and perhaps 11 million people. Marketing, fraud and finance all
      need "one customer".

      Model the tables for entity resolution and a golden record, explain how matching works, and
      how facts such as orders join to the right customer.
    `,
    hints: [
      'You need a table that maps every source record to a master id. What else must it record?',
      'Each attribute of the golden record may come from a different source. How is it chosen?',
      'What happens when a merge was wrong, or two clusters join tomorrow?',
    ],
    answer: `
      **Tables.**

      - «src_customer_records»: one row per source record, normalized. «source_system, source_id,
        phone_e164, email_norm, name, legal_name, address, updated_at».
      - «match_pairs»: candidate pairs from blocking, with «score», «rule_version» and «decision»
        (auto_match, steward_match, steward_reject, no_match).
      - «customer_xref» (the crosswalk): «source_system, source_id, master_id, valid_from,
        valid_to, merge_reason». One current row per source record; history kept for audit.
      - «customer_master»: one row per «master_id», the golden record, with each attribute and
        the source it came from («email, email_source», ...).
      - «master_id_events»: created, merged (old ids into one), unmerged, with time and reason.

      **Matching.**

      1. Normalize: phones to +91 format, emails lowercased (Gmail dots and «+tags» removed),
         names in a standard case.
      2. Block on exact phone, exact email, and on postcode plus the first three letters of the
         name. Exclude placeholder values such as «9999999999» and shared office emails.
      3. Score pairs: exact phone or email are strong evidence, name similarity (Jaro-Winkler) is
         weak. A probabilistic model (Splink, Fellegi-Sunter) learns the weights.
      4. Above the high threshold, match automatically; between the thresholds, a steward queue;
         below, no match.
      5. Cluster with connected components. Alert on clusters above 20 records.

      **Golden record by survivorship.** Legal name from payments (verified), email from the most
      recent verified login, phone from the app, address from the latest delivered order, marketing
      consent from the consent service only. Every value keeps its source and timestamp.

      **Stable ids.** Keep «master_id» persistent across runs: a new cluster gets a new id; when two
      clusters merge, the oldest id survives and the event is logged; an unmerge creates a new id for
      the split records. Downstream, «fct_orders» stores the source key and joins through
      «customer_xref» at query time or in a nightly view, so a merge does not rewrite history.

      **Consumers.** Marketing counts «master_id», fraud looks at clusters with many cards and
      devices, finance reports customers from the golden record. Each gets the same number.

      **Options rejected.** *Matching on email only* misses app users with only a phone. *Rewriting
      the source systems* (a coexistence hub) is the right long-term step for some companies, but the
      analytics consolidation comes first. *Re-clustering from scratch each night* renumbers people.

      **Failure walkthrough.** A support agent types the same office number for 3,000 customers;
      they collapse into one master id. Cluster-size alerts fire, the placeholder goes on the
      exclusion list, and an unmerge restores the old ids from «master_id_events».
    `,
    signals: [
      'Keeps a crosswalk from every source record to the master id, with history',
      'Normalizes and blocks before scoring pairs',
      'Uses two thresholds with a steward review queue',
      'Chooses each golden attribute by an explicit survivorship rule and keeps its source',
      'Keeps master ids stable through merges and supports unmerge',
      'Guards against placeholder values creating giant clusters',
    ],
    followUps: [
      'A customer asks to be deleted under GDPR. What do you delete in these tables?',
      'How would you measure the precision and recall of the matching?',
    ],
  },
  {
    slug: 'gov-retention-legal-hold',
    title: 'Retention says delete, legal says keep',
    track: 'governance',
    kind: 'concept',
    difficulty: 'medium',
    companies: ['amazon', 'microsoft', 'uber', 'walmart'],
    prompt: `
      Your retention policy says raw driver location events are deleted after 365 days. A nightly
      job drops old partitions of an Iceberg table. Today, legal sends a hold: keep all data about
      120 named drivers from January to June 2025 until a court case ends.

      How do you change the system? What else must you check to call data "deleted", and how do you
      prove both rules are kept?
    `,
    hints: [
      'The job deletes whole partitions by date. The hold names people, not dates only.',
      'Where does the job learn about holds, and what happens when a hold ends?',
      'After a partition is deleted in Iceberg, where else is the data?',
    ],
    answer: `
      **1. A hold register.** Legal owns a table: «hold_id, case_ref, scope (driver ids, date range,
      systems), created_by, started_at, released_at». The retention job reads it before every run
      and refuses to run if it cannot read it: fail closed.

      **2. Split the held data out before the partition goes.** The job can no longer drop whole
      partitions in the held date range. For each partition in January to June 2025 that reaches
      365 days: copy the rows of the 120 drivers into «legal_hold.driver_locations» (a separate,
      restricted table with its own owner and access), then delete the partition. The held copy
      carries the hold id. Partitions outside the range are dropped as before.

      **3. Lock it at the storage layer too.** Put the held table's files under S3 Object Lock legal
      hold (or a GCS object hold), so an engineer with delete rights cannot remove them by mistake.

      **4. Finish the deletion of everything else.** Dropping a partition in Iceberg only creates a
      new snapshot. Run «expire_snapshots» and remove orphan files so the old files are really
      deleted. Then account for backups and replicas: the policy states "removed from backups
      within 35 days". Check that no extract or training set copied the raw events.

      **5. Release.** When legal releases the hold, the register records it, and the held rows go
      back to their normal schedule: they are already past 365 days, so the next run deletes them
      and logs it.

      **6. Prove it.**

      - Each run logs partitions deleted, row counts, rows moved under each hold, and the hold ids.
      - A monthly check asserts zero rows older than 365 days outside the hold table, and that
        every held row maps to an open hold.
      - Delete by event date, not load date, so backfilled events do not escape the limit.
    `,
    signals: [
      'Introduces a hold register owned by legal and read before every delete',
      'Fails closed when the hold list cannot be read',
      'Preserves held rows at row level when holds name people, not only dates',
      'Includes snapshot expiry, file cleanup, backups and extracts in "deleted"',
      'Releases holds explicitly and returns data to its schedule',
      'Proves compliance with deletion logs and a zero-rows check',
    ],
    followUps: [
      'The hold covers "all systems". How do you find every system that holds data on these drivers?',
      'A deletion request under GDPR arrives for one of the held drivers. What wins?',
    ],
  },
  {
    slug: 'gov-hipaa-partner-share',
    title: 'Share health claims data with a research partner',
    track: 'governance',
    kind: 'concept',
    difficulty: 'medium',
    companies: ['google', 'microsoft', 'amazon'],
    prompt: `
      You work at a US health insurer. A university wants claims data to study diabetes costs by
      region and age over five years: diagnoses, procedures, costs, dates, member age and ZIP code.
      The data is protected health information under HIPAA.

      What do you share, how do you prepare it, and what controls do you put around it?
    `,
    hints: [
      'HIPAA allows sharing de-identified data. Which two routes exist?',
      'Dates, ages and ZIP codes are in the request. What does Safe Harbor do to each?',
      'Is there a way to give the researchers the questions they need without handing over rows?',
    ],
    answer: `
      **Start with the purpose and minimum necessary.** The study needs costs by region, age band
      and time. It does not need names, member ids, exact dates or exact ZIP codes. Share only the
      fields that answer the question.

      **Route 1: Safe Harbor de-identification.** Remove the 18 identifier types: names, member and
      claim ids, exact dates (keep the year, or a date shifted per person), ZIP codes beyond the
      first three digits (and «000» where those three digits cover 20,000 people or fewer), ages
      above 89 (group them as 90 or older), and the others. Replace member ids with random study ids
      that the partner cannot link back. The result is no longer PHI, if you also have no actual
      knowledge that it could identify someone.

      **Route 2: expert determination.** If the study needs finer detail, such as the month of a
      diagnosis, a qualified expert analyzes the re-identification risk and certifies the dataset,
      often with generalization and minimum group sizes. More useful data, more work.

      **Route 3: limited data set.** HIPAA also allows a limited data set (dates and city or ZIP may
      stay) under a data use agreement that forbids re-identification. It is still PHI.

      **Prepare it as a pipeline, not a one-off.** A governed job builds the extract from a
      certified source, applies the de-identification rules in code, checks k-anonymity on the
      quasi-identifiers (age band, region, sex, year) with k of at least 11, suppresses small cells,
      and writes to a share area with an expiry date. The code, the parameters and the expert's
      certificate are versioned together.

      **Controls.** A signed agreement with the partner (data use agreement, or a BAA if they work
      on PHI on your behalf), access through a clean room or a share with logged queries rather
      than a file download where possible, an audit trail of what was shared, and deletion of the
      share at the end of the study.

      **Trap to name.** Removing names is not de-identification. Five years of dated claims with
      ZIP code and age can identify a member, especially for rare conditions.
    `,
    signals: [
      'Starts from the study’s purpose and the minimum necessary fields',
      'Names Safe Harbor and expert determination and what each does to dates, ages and ZIP codes',
      'Treats quasi-identifiers and small cells as re-identification risks',
      'Builds the extract as a reviewed, repeatable pipeline',
      'Puts contractual and technical controls around the share, with an end date',
    ],
    followUps: [
      'The researchers come back asking for the exact date of each diagnosis. What do you answer?',
      'How would a clean room change what you hand over?',
    ],
  },
  {
    slug: 'gov-join-without-seeing-email',
    title: 'Let analysts join on email without seeing emails',
    track: 'governance',
    kind: 'concept',
    difficulty: 'medium',
    companies: ['meta', 'google', 'uber', 'swiggy', 'flipkart'],
    prompt: `
      Marketing analysts join app events, orders and CRM records to measure campaigns. The only
      common key is the customer's email. Security says analysts must never see emails, and a
      partner wants to match their customer list with yours.

      What do you put in the email column of the analytics tables, and why? How do you handle the
      partner?
    `,
    hints: [
      'Compare a plain hash, a keyed hash, a token and encryption on two questions: do joins still work, and can someone reverse it?',
      'How many possible emails or phone numbers are there, really?',
      'Does the partner need your list, or only the overlap counts?',
    ],
    answer: `
      **Normalize, then a keyed hash.** At ingestion, normalize the email (trim, lowercase, and for
      known providers remove dots and «+tags»), then compute «HMAC-SHA256(secret, email)», with the
      secret in a key management service that only the ingestion job can use. Store the hash as
      «email_key» in every analytics table, and keep the raw email only in the restricted customer
      table.

      **Why not the alternatives.**

      - **Plain hash («sha256(email)»):** joins work, but anyone can hash a list of known emails
        (breached lists hold billions) and match them. For phone numbers, every possible number
        can be hashed in minutes. It is a disguise.
      - **Encryption:** reversible by anyone with the key, and deterministic encryption is needed for
        joins, which leaks equality anyway. Use it only where an application must read the email
        back.
      - **Token vault:** fine too, especially if a few people must reverse it (support), but it adds
        a service on the ingestion path. For join-only use, a keyed hash is simpler.

      **What the law says.** The keyed hash is pseudonymous: still personal data under GDPR and the
      DPDP Act. Analytics tables keep their access controls and retention; the hash is not a free
      pass.

      **Key rotation.** Rotating the secret changes every hash, breaking joins with historical data.
      Plan it as a migration (dual-write old and new keys for a period), or rotate rarely and protect
      the key well.

      **The partner.** Do not exchange lists, hashed or not: hashes are matched by guessing. Use a
      data clean room (Snowflake, BigQuery or AWS Clean Rooms): both sides bring normalized
      emails, the room matches them, and only aggregate results above a minimum group size come
      out, such as "38,000 shared customers, 12% bought in the campaign". Each side's raw list never
      leaves its control.
    `,
    signals: [
      'Rejects plain hashing and explains the guessing attack',
      'Uses a keyed hash with the key in a key management service',
      'Normalizes emails before hashing so joins match',
      'States that the result is pseudonymous, still personal data',
      'Handles key rotation as a migration',
      'Uses a clean room with aggregate-only output for the partner',
    ],
    followUps: [
      'Support agents sometimes need the real email for a customer in front of them. What changes?',
      'A customer asks to be deleted. What happens to their email_key in old fact tables?',
    ],
  },
  {
    slug: 'gov-data-residency',
    title: 'EU data must stay in the EU, but leaders want one dashboard',
    track: 'governance',
    kind: 'design',
    difficulty: 'hard',
    companies: ['uber', 'microsoft', 'google', 'phonepe', 'amazon'],
    prompt: `
      A mobility company operates in the EU, the US and India. New rules: EU riders' personal data
      must be stored and processed in the EU, Indian payment data must stay in India (RBI), and the
      board still wants one global dashboard of trips, revenue and growth every morning.

      Design the data platform across regions.
    `,
    hints: [
      'Which data must stay, and which data can leave the region safely?',
      'Where do the pipelines run, and who may read from which country?',
      'What crosses the border, and what checks that only that crosses?',
    ],
    answer: `
      **Classify what is bound to a region.** EU personal data (riders, drivers, precise trips with
      locations), Indian payment system data (payments, card tokens, UPI references), and US data
      under its own rules. Aggregates that cannot identify a person (trips per city per day, revenue
      per country) are not personal data and may leave.

      **Regional data planes.** One lake, warehouse, streaming cluster and orchestrator per region
      (EU, India, US), with identical code deployed by one pipeline. Raw and personal data are
      ingested, stored and processed only in their region. Encryption keys are held in the region,
      in a key service the other regions cannot use.

      **A global layer of aggregates only.** Each region publishes certified aggregate tables with
      no personal data: counts and sums by country, city, day and product, with a minimum group size
      (suppress cells under 10). A scheduled job copies only those tables to the global warehouse,
      through an allow-list. The board dashboard reads the global layer.

      **Access by location, not only by role.** Support agents outside the EU must not read EU
      riders' data: residency covers access, not only storage. Row policies by region plus network
      rules; break-glass for incidents with logging and review.

      **Enforce the border in code.**

      - The cross-region copy job accepts only tables tagged «aggregate_safe» by the owner, and a
        CI check rejects any such table with a column tagged «pii» or «payment».
      - Storage policies deny writes of personal data buckets to other regions; replication for
        disaster recovery stays inside the region (two EU regions, two Indian regions).
      - An audit report lists every byte that crossed the border each day.

      **Global questions that need detail.** A global fraud model that needs rider-level data runs
      as federated training or as regional models, or uses pseudonymous features that legal approves.
      Ad hoc global questions go through the regional aggregates or a governed federated query
      that returns only aggregates.

      **Costs and trade-offs.** Three platforms cost more to run and add latency to global numbers
      (each region publishes by its morning). Common metrics need one definition in shared code, or
      the regions drift. I rejected a single global lake with region-tagged rows, because storage
      and processing would still be outside the region, and one mistake in a policy leaks
      everything.

      **Failure walkthrough.** An analyst adds a «rider_id» to an aggregate table for debugging. The
      CI check fails the deploy because «rider_id» carries the «pii» tag. If it had slipped through,
      the daily border report would show a new column and page the owner.
    `,
    signals: [
      'Separates region-bound personal and payment data from safe aggregates',
      'Runs regional data planes with in-region keys and disaster recovery',
      'Moves only allow-listed aggregates with minimum group sizes',
      'Controls where data is accessed from, not only where it is stored',
      'Enforces the border with tags, CI checks and a daily audit',
      'Names the cost and the shared-definition risk of regional platforms',
    ],
    followUps: [
      'A new country requires residency next year. What is the work to add it?',
      'The board wants a drill-down to individual high-value riders. What do you say?',
    ],
  },
  {
    slug: 'gov-quality-scorecard',
    title: 'The CDO asks: how good is our data?',
    track: 'governance',
    kind: 'concept',
    difficulty: 'medium',
    companies: ['amazon', 'walmart', 'flipkart', 'swiggy', 'microsoft'],
    prompt: `
      The chief data officer of a retail company asks for a monthly answer to "how good is our data,
      and is it getting better?" There are 3,200 dbt tests, about 400 fail on a typical day, and
      recurring problems (bad addresses, duplicate products) bounce between teams for months.

      Design the measurement and the process.
    `,
    hints: [
      'A count of failing tests is not a measure of quality. What would you measure instead?',
      'Which data deserves strict measurement?',
      'Who owns a quality problem: the team that found it, or someone else?',
    ],
    answer: `
      **Measure by dimension, on what matters.** Choose the critical data elements first: the few
      hundred columns that revenue, inventory, regulators and executive metrics depend on (order
      amount, product id, store id, customer id, delivery address). For each certified (gold)
      dataset, score six dimensions:

      - completeness (required values present),
      - validity (codes and ranges),
      - uniqueness (one row per entity),
      - consistency (agrees with related tables),
      - timeliness (arrives by its SLO),
      - accuracy (reconciles with a system of record, such as order totals against the payment
        ledger within 0.1%).

      Score as the share of checked rows or runs that passed, so one failing check on a column that
      matters is not drowned by a thousand passing checks on columns nobody uses. Report critical
      data elements separately.

      **The scorecard.** Per domain and dataset: each dimension's score, its target by tier, and a
      90-day trend. The monthly answer to the CDO is "gold datasets meet 46 of 50 targets; misses are
      timeliness of inventory (cause known, fix due) and accuracy of addresses (issue open with the
      app team)". Publish each domain's card to its business owner, next to their other metrics.

      **The issue process.** A failed check with a real cause opens a data quality issue with the
      **source owner**, not the team that noticed. It records severity, impact from lineage (which
      gold tables and dashboards), root cause, the fix at the source, and a due date by severity.
      Stewards triage weekly; the governance council looks at issues past their date. Consumer-side
      patches are allowed only as temporary, labelled workarounds linked to the issue.

      **Clean up the noise.** Tests that fail every day without action are either wrong or
      unimportant: fix them, lower them to warnings, or delete them. A test that nobody acts on
      teaches people to ignore all tests.

      **The trap.** Reporting "87% of tests pass" makes the number go up by adding easy tests.
      Measure the data, not the tests.
    `,
    signals: [
      'Selects critical data elements instead of treating all columns alike',
      'Measures named dimensions, including accuracy by reconciliation',
      'Scores by rows or runs, with targets by tier and trends',
      'Routes issues to the source owner with severity, impact and due date',
      'Cleans up noisy tests rather than counting them',
    ],
    followUps: [
      'The address problem comes from a third-party vendor feed. Who owns the fix?',
      'How would you put a money value on a data quality issue?',
    ],
  },
  {
    slug: 'gov-dpdp-readiness',
    title: 'Get the data platform ready for India’s DPDP Act',
    track: 'governance',
    kind: 'concept',
    difficulty: 'medium',
    companies: ['flipkart', 'phonepe', 'swiggy', 'walmart'],
    prompt: `
      You lead data engineering at an Indian e-commerce company with 4 crore registered users. Legal
      says the Digital Personal Data Protection Act and its 2025 Rules apply in phases, and the
      company may be named a significant data fiduciary. They ask the data team: "What do we need
      to build, and in what order?"
    `,
    hints: [
      'Consent must reach the pipelines, not stay in the app.',
      'A breach report has a 72-hour clock. What must you be able to answer by then?',
      'Large platforms have a three-year inactivity rule. What does it need from the data?',
    ],
    answer: `
      **1. Know the data.** A catalog with classification of every table and column holding personal
      data, owners, and lineage from the app and partner sources to the lake, warehouse, feature
      store and exports. Nothing else works without this map.

      **2. Consent and purpose as data.** Store each user's consent per purpose (orders, marketing,
      personalization) with the notice version and time, including consent given or withdrawn
      through a consent manager. Publish it as a table and a stream, and make every pipeline that
      uses data for a purpose filter on it: the marketing audience build, the recommendation
      features, partner exports. Withdrawal must reach them quickly.

      **3. Rights requests.** A pipeline that finds one user's data through lineage, exports it
      (access), applies corrections, and erases it across systems, with proof per system.

      **4. Retention and the inactivity rule.** Retention by data class, plus a job that finds users
      with no login or activity for three years, sends the 48-hour notice, and then erases unless
      the user returns or another law requires keeping the data (tax, payments). Keep the logs and
      personal data needed for processing records for at least one year, as the Rules require.

      **5. Security and breach readiness.** Masking and least privilege on personal data,
      tokenization of payment fields, and an audit trail of reads. For a breach, the team must answer
      within hours: which tables, which users, which fields. That answer comes from lineage,
      classification and access logs. The Rules ask for notice to the Board and the users without
      delay, and a detailed report to the Board within 72 hours.

      **6. Significant data fiduciary duties.** Support the yearly impact assessment and audit with
      evidence the platform produces: classification coverage, access reviews, retention runs,
      deletion proofs. A data protection officer in India owns the program.

      **Order.** Inventory and classification first, then consent propagation (it touches the most
      pipelines), then rights requests and retention, then the evidence reports. Check the current
      text and dates of the Rules with legal: they phase in over about 18 months from November 2025.
      Payment data also stays in India under the RBI's 2018 rule.
    `,
    signals: [
      'Starts with an inventory and classification of personal data with lineage',
      'Treats consent per purpose as data that every pipeline filters on',
      'Builds rights requests and retention, including the three-year inactivity erasure',
      'Plans breach impact analysis within the 72-hour window',
      'Orders the work and checks the phased dates with legal',
    ],
    followUps: [
      'A user withdraws marketing consent at 10:00. Which systems must change, and by when?',
      'How do you prove to an auditor that an erased user is gone from the feature store?',
    ],
  },
  {
    slug: 'gov-rollout-40-teams',
    title: 'Roll out governance to 40 teams without stopping them',
    track: 'governance',
    kind: 'concept',
    difficulty: 'hard',
    companies: ['google', 'meta', 'uber', 'microsoft'],
    prompt: `
      After a leak of customer phone numbers, leadership asks you, a staff engineer, to fix data
      governance across 40 data teams and 25,000 tables within two quarters. The security chief
      proposes that a central team approves all data access. Teams are already complaining about
      slow access.

      What is your plan? What do you measure, and what do you say to the security chief?
    `,
    hints: [
      'Not all 25,000 tables carry the same risk.',
      'What makes the governed path faster than the workaround?',
      'How do you switch on a new policy without breaking 2,000 dashboards on day one?',
    ],
    answer: `
      **Agree on the goal, change the mechanism.** To the security chief: "We both want no repeat of
      the leak. A central queue for every request will push people to export data to spreadsheets,
      where nothing protects it. I propose strict control for the data that leaked, and automatic
      control for the rest, with numbers we review together every two weeks."

      **Tier by risk.** Restricted (personal and payment data, maybe 500 tables): owner and security
      approval, expiry, every read logged and reviewed. Confidential: owner approval in one click,
      masking by default. Internal (most tables): self-service, logged.

      **Pave the road.**

      - A dataset template with owner, classification, retention and access roles pre-filled.
      - Grants and policies as code in Git, applied by Terraform, reviewed like code.
      - CI guardrails: no owner, untagged suspected personal data, or a grant without expiry fails
        the build with a fix-it message.
      - The access request button in the catalog, with automatic approval for internal data.

      **Phases over two quarters.**

      1. Weeks 1 to 3: inventory and scan every system; find owners for the 500 restricted tables.
      2. Weeks 3 to 8: classification and tag-based masks on the restricted tables in report-only
         mode; fix what would break with each team.
      3. Weeks 8 to 12: enforce team by team, with a contact and a rollback switch; remove direct
         bucket access.
      4. Quarter 2: access reviews and expiry, the long tail, archiving tables with no owner after
         notice.

      **Measure risk and friction together.** Risk: restricted columns without an enforced policy
      (to zero), restricted tables without an owner (to zero), stale grants, exports of personal
      data. Friction: median time to access (target under 1 hour for internal, 1 day for restricted),
      share auto-approved, new copies in personal spaces. If friction rises, copies follow.

      **People.** A council of domain owners agrees the global rules; each team gets one named
      contact; progress is visible on one dashboard per team. Teams get something they want: faster
      access and a catalog that finds the right table.

      **What I would not do yet:** review the 20,000 scratch tables. They get automatic expiry
      instead.
    `,
    signals: [
      'Reframes the central-queue proposal around the shared goal and its side effects',
      'Tiers controls by risk instead of treating all data alike',
      'Uses templates, policy as code and CI guardrails as the paved road',
      'Sequences the rollout with report-only mode before enforcement',
      'Measures friction as well as risk',
      'States what will not be governed yet',
    ],
    followUps: [
      'Two teams refuse to name an owner for a shared table. What do you do?',
      'Halfway through, an executive’s dashboard breaks on enforcement day. How do you respond?',
    ],
  },
  {
    slug: 'gov-pushback-pii-request',
    title: 'Tell me about a time you said no to a data request',
    track: 'governance',
    kind: 'behavioral',
    difficulty: 'medium',
    companies: ['amazon', 'meta', 'phonepe', 'swiggy'],
    prompt: `
      "Tell me about a time a senior stakeholder asked you for data you thought they should not
      have, or in a form that was risky. What did you do?"

      Interviewers use this to test judgement, earning trust and disagreeing with seniors. Plan a
      STAR answer.
    `,
    hints: [
      'The best stories end with the stakeholder getting what they needed, safely.',
      'Show that you understood the business need before you said no.',
      'Name what changed afterwards: a process, a control, a template.',
    ],
    answer: `
      A strong answer has this shape. Use your own story; this is an example.

      **Situation.** "A VP of growth asked me for a CSV of every customer who churned last quarter,
      with names, phone numbers and order history, by Friday, to send to an outside call-centre
      agency for a win-back campaign."

      **Task.** "I owned the customer data pipelines. The request would put 400,000 people's phone
      numbers in an email attachment to a vendor with no data agreement, and many of them had not
      consented to marketing calls."

      **Action.**

      - "I asked what the campaign needed to achieve: call churned customers who allow marketing,
        and measure the win-back rate."
      - "I explained the risk in his terms: a leak would be a reportable breach, and calling people
        without consent breaks our own policy and the law."
      - "I offered a path that met his Friday date: legal and procurement fast-tracked the vendor's
        data agreement; I built a filtered audience of customers with marketing consent; we shared
        it through the vendor's secure upload with expiry, not email; and we sent only name, phone
        and a campaign code."
      - "I wrote down the decision and the reasons, and copied my manager."

      **Result.** "The campaign started on Monday, three days late, with 260,000 consented customers.
      It won back 4.2% of them. Afterwards, I turned the flow into a template for marketing exports:
      consent filter, approved vendor list, secure transfer and expiry. The next four requests took
      a day each with no escalation."

      **What the interviewer listens for:** you found the real need, you said no to the method and
      not to the person, you offered a safe yes quickly, you used data (the consent count), and you
      fixed the process so the next request was easy.
    `,
    signals: [
      'Understands the business need before refusing',
      'Explains the risk in the stakeholder’s terms',
      'Offers a safe alternative that meets the goal quickly',
      'Shows a measurable result',
      'Turns the case into a reusable process or control',
    ],
    followUps: [
      'What would you have done if the VP had insisted on the original CSV?',
      'How did you keep the relationship with the VP after saying no?',
    ],
  },
];
