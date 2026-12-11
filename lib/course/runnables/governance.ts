import type { RunnableSpec } from '@/types/runner';

/**
 * Runnable specs for the governance track: a row policy and an email mask
 * written as SQL, an access review query, a classification scanner and tag
 * propagation through lineage. The SQL runs on PostgreSQL 18 and the Python
 * on CPython, like the other tracks.
 */

const TRIP_COLUMNS = [
  { name: 'trip_id', type: 'text' },
  { name: 'region', type: 'text' },
  { name: 'rider_id', type: 'int' },
  { name: 'fare_usd', type: 'numeric(10,2)' },
] as const;

const GRANT_COLUMNS = [
  { name: 'grantee', type: 'text' },
  { name: 'table_name', type: 'text' },
  { name: 'granted_on', type: 'date' },
] as const;

const ACCESS_COLUMNS = [
  { name: 'user_name', type: 'text' },
  { name: 'table_name', type: 'text' },
  { name: 'accessed_at', type: 'timestamp' },
] as const;

export const GOVERNANCE_RUNNABLES: Record<string, RunnableSpec> = {
  'gov-row-policy-sql': {
    language: 'sql',
    task: `Return «trip_id, region, fare_usd, email» for the trips that the user in «app_session» may see, each trip once. A user sees a trip when «region_grants» gives them its region or the region «'*'»; with no grant, they see nothing. Users in «pii_readers» see the rider's full email. Everyone else sees the first character, then «***@» and the domain: «asha@mail.com» becomes «a***@mail.com». A trip with no rider row, or a rider with no email, shows NULL. Read the user from «app_session», not from «current_user»: the BI tool logs in as one service account. Row order does not matter.`,
    tables: [
      {
        name: 'trips',
        columns: TRIP_COLUMNS,
        rows: [
          ['t1', 'IN', 1, 12.5],
          ['t2', 'IN', 2, 8.0],
          ['t3', 'BR', 3, 15.0],
          ['t4', 'US', 1, 22.0],
          ['t5', 'BR', 9, 9.5],
          ['t6', 'IN', 4, 5.25],
        ],
      },
      {
        name: 'riders',
        columns: [
          { name: 'rider_id', type: 'int' },
          { name: 'email', type: 'text' },
        ],
        rows: [
          [1, 'asha@mail.com'],
          [2, 'ravi.k@corp.in'],
          [3, 'bruno@mail.com.br'],
          [4, null],
        ],
      },
      {
        name: 'region_grants',
        columns: [
          { name: 'user_name', type: 'text' },
          { name: 'region', type: 'text' },
        ],
        rows: [
          ['ravi', 'IN'],
          ['ravi', 'BR'],
          ['zoya', 'US'],
          ['meera', '*'],
          ['meera', 'IN'],
        ],
      },
      {
        name: 'pii_readers',
        columns: [{ name: 'user_name', type: 'text' }],
        rows: [['meera'], ['zoya']],
      },
      {
        name: 'app_session',
        columns: [{ name: 'user_name', type: 'text' }],
        rows: [['ravi']],
      },
    ],
    starter: `-- trips(trip_id, region, rider_id, fare_usd)
-- riders(rider_id, email)
-- region_grants(user_name, region)   '*' = every region
-- pii_readers(user_name)
-- app_session(user_name)             one row: who is asking
SELECT t.trip_id, t.region, t.fare_usd, r.email
FROM trips t
JOIN riders r ON r.rider_id = t.rider_id;
`,
    solution: `WITH me AS (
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
`,
    cases: [
      {
        name: 'Sample',
        note: 'Ravi may see India and Brazil, masked. Trip t5 has no rider row and t6 a rider with no email: both show NULL.',
      },
      {
        name: 'A global PII reader with an overlapping grant',
        note: 'Meera has «*» and «IN». She sees all six trips once each, with full emails.',
        setup: `UPDATE app_session SET user_name = 'meera';`,
      },
      {
        name: 'No grant, no rows',
        hidden: true,
        note: 'A user with no grant sees nothing: the policy fails closed.',
        setup: `UPDATE app_session SET user_name = 'nobody';`,
      },
      {
        name: 'A PII reader listed twice',
        hidden: true,
        note: 'Zoya appears twice in «pii_readers». She still sees trip t4 once, with the full email.',
        setup: `UPDATE app_session SET user_name = 'zoya';
INSERT INTO pii_readers VALUES ('zoya');`,
      },
      {
        name: 'A grant given twice, and many trips',
        hidden: true,
        note: 'Ravi’s India grant is listed twice. Each trip still appears once.',
        setup: `INSERT INTO region_grants VALUES ('ravi', 'IN');
INSERT INTO riders SELECT 100 + n, 'user' || n || '@shop.example' FROM generate_series(1, 40) AS n;
INSERT INTO trips
SELECT 'x' || n, (ARRAY['IN', 'BR', 'US', 'MX'])[1 + n % 4], 100 + (n % 45), 3 + n % 20
FROM generate_series(1, 200) AS n;`,
      },
    ],
  },
  'gov-stale-grants-sql': {
    language: 'sql',
    task: `The access review runs on 30 June 2026. Return «grantee, table_name, last_access», one row per grantee and table, for each grant given on or before 2026-05-31 that was **not used on or after 2026-04-01 00:00**: no row in «access_log» for that user and that table at or after that moment. «last_access» is the latest «accessed_at» of that user on that table at any time, or NULL if they never used it. Use of other tables does not count. A grant can be listed twice. Row order does not matter.`,
    tables: [
      {
        name: 'grants',
        columns: GRANT_COLUMNS,
        rows: [
          ['asha', 'sales.orders', '2026-01-10'],
          ['asha', 'hr.salaries', '2026-02-01'],
          ['ravi', 'hr.salaries', '2026-03-01'],
          ['ravi', 'sales.orders', '2026-06-10'],
          ['meera', 'fin.ledger', '2025-11-01'],
          ['zoya', 'fin.ledger', '2026-05-31'],
        ],
      },
      {
        name: 'access_log',
        columns: ACCESS_COLUMNS,
        rows: [
          ['asha', 'sales.orders', '2026-06-20 10:00'],
          ['asha', 'sales.orders', '2026-03-01 08:00'],
          ['asha', 'hr.salaries', '2026-02-15 09:00'],
          ['ravi', 'sales.orders', '2026-06-15 11:00'],
          ['meera', 'fin.ledger', '2026-04-01 00:00'],
          ['meera', 'fin.ledger', '2026-01-05 12:00'],
        ],
      },
    ],
    starter: `-- grants(grantee, table_name, granted_on)
-- access_log(user_name, table_name, accessed_at)
SELECT g.grantee, g.table_name, MAX(a.accessed_at) AS last_access
FROM grants g
JOIN access_log a ON a.user_name = g.grantee
GROUP BY g.grantee, g.table_name;
`,
    solution: `SELECT g.grantee, g.table_name, MAX(a.accessed_at) AS last_access
FROM grants g
LEFT JOIN access_log a
  ON a.user_name = g.grantee
 AND a.table_name = g.table_name
WHERE g.granted_on <= DATE '2026-05-31'
GROUP BY g.grantee, g.table_name
HAVING MAX(a.accessed_at) IS NULL
    OR MAX(a.accessed_at) < TIMESTAMP '2026-04-01 00:00';
`,
    cases: [
      {
        name: 'Sample',
        note: 'Asha last read salaries in February; Ravi never read salaries, although he reads orders; Zoya’s grant from 31 May was never used. Meera read the ledger at exactly 1 April 00:00, so she keeps it, and Ravi’s orders grant is too new to review.',
      },
      {
        name: 'A grant listed twice',
        hidden: true,
        note: 'Asha’s salaries grant was given twice. It is one row in the review.',
        setup: `INSERT INTO grants VALUES ('asha', 'hr.salaries', '2026-03-05');`,
      },
      {
        name: 'Many users and tables',
        hidden: true,
        note: 'Forty users, five tables, and three months of reads.',
        setup: `TRUNCATE grants, access_log;
INSERT INTO grants
SELECT 'u' || u, (ARRAY['sales.orders', 'hr.salaries', 'fin.ledger', 'ops.trips', 'mkt.leads'])[1 + (u * 7 + t) % 5],
       DATE '2025-12-01' + ((u * 13 + t * 29) % 200)
FROM generate_series(1, 40) AS u, generate_series(1, 3) AS t;
INSERT INTO access_log
SELECT 'u' || (1 + n % 40), (ARRAY['sales.orders', 'hr.salaries', 'fin.ledger', 'ops.trips', 'mkt.leads'])[1 + (n * 3) % 5],
       TIMESTAMP '2026-01-01' + (n % 170) * INTERVAL '1 day' + (n % 24) * INTERVAL '1 hour'
FROM generate_series(1, 900) AS n
WHERE n % 11 <> 0;`,
      },
    ],
  },
  'gov-pii-column-classifier': {
    language: 'python',
    task: `Write «classify_columns(samples)». «samples» maps a column name to a list of sampled values: strings, ints or None. Return a dict that maps every column to «"email"», «"card"», «"phone"» or «"none"». Ignore None and values that are empty after stripping spaces; use the decimal string of an int. **email:** no spaces, exactly one «@», and a domain that ends in a dot and two or more letters. **card:** after removing spaces and dashes, 13 to 19 digits that pass the Luhn check. **phone:** after removing spaces and dashes, 10 digits starting with 6, 7, 8 or 9, with an optional «+91» or «0» in front. A column gets the first type, checked in the order email, card, phone, that at least 80% of its non-empty values have. Otherwise, or with no non-empty values, it is «"none"». Do not use the column names.`,
    setup: `samples = {
    "contact": ["asha@mail.com", "ravi.k@corp.in", None, "", "meera@mail.co.in", "zoya@mail.com", "not-an-email"],
    "card_no": ["4111 1111 1111 1111", "5500-0000-0000-0004", "4012888888881881", "378282246310005", None],
    "order_ref": ["1234567812345678", "8765432187654321", "1111222233334444", "9999888877776666"],
    "mobile": ["+91 98765 43210", "09876543210", "7012345678", "8899-001-122", "12345"],
    "phone": ["n/a", "unknown", "-", "call later"],
    "notes": ["asha@mail.com", "ravi@x.org", "bruno@mail.com.br"],
    "empty": [None, "", "   "],
}`,
    starter: `def classify_columns(samples):
    # Return {column: "email" | "card" | "phone" | "none"}.
    ...


print(classify_columns(samples))
`,
    solution: `import re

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
`,
    cases: [
      {
        name: 'Sample',
        note: '«contact» is 4 emails out of 5 non-empty values: exactly 80%. «order_ref» looks like cards but fails the Luhn check. «notes» holds emails and «phone» holds junk, whatever their names say.',
        check: 'classify_columns(samples)',
      },
      {
        name: 'Numbers stored as ints',
        note: 'Phones and cards can arrive as ints. Turn each into its decimal string first.',
        setup: `samples = {
    "msisdn": [9876543210, 8123456789, 7000000001, 6999999999, 5123456789],
    "pan": [4111111111111111, 6011111111111117, 5105105105105100],
    "count": [1, 2, 3, 40],
}`,
        check: 'classify_columns(samples)',
      },
      {
        name: '79% is not enough',
        hidden: true,
        note: 'A column needs at least 80% of its non-empty values. Ids that start with 1 to 5 are not Indian mobile numbers.',
        setup: `samples = {
    "mostly_emails": ["user%d@shop.example" % i for i in range(79)] + ["n/a"] * 21,
    "account_id": ["1234567890", "2345678901", "3456789012", "4567890123", "5678901234"],
    "spaced_cards": ["3530 1113 3330 0000", "4000 0566 5566 5556", "  4111-1111-1111-1111  "],
    "two_ats": ["a@b@c.com", "x@y@z.org", "ok@mail.com"],
}`,
        check: 'classify_columns(samples)',
      },
      {
        name: 'Blanks do not count against a column',
        hidden: true,
        note: 'A column that is mostly empty, and all emails where filled, is an email column.',
        setup: `samples = {
    "alt_email": [None] * 30 + [""] * 10 + ["meera@mail.com", "zoya@corp.in"],
    "nothing": [],
}`,
        check: 'classify_columns(samples)',
      },
    ],
  },
  'gov-tag-propagation': {
    language: 'python',
    task: `Write «propagate_tags(tags, edges)». «tags» maps a column to the set of tags set by hand. «edges» is a list of «(source, target, transform)»; the transform is «"copy"», «"hash"» or «"aggregate"». Along an edge the target receives: for «copy», every tag of the source; for «hash», every tag of the source, except that «"pii"» becomes «"pseudonymous"»; for «aggregate», every tag of the source except «"pii"» and «"pseudonymous"». A column ends with its own tags plus every tag that reaches it, repeated until nothing changes. Edges come in any order, and lineage can have cycles. Return a dict of every column named in «tags» or «edges», each mapped to a sorted list of its tags (empty when it has none).`,
    setup: `tags = {
    "crm.email": {"pii"},
    "crm.city": {"internal"},
    "pay.amount": {"finance"},
}
edges = [
    ("mart.email_hash", "mart.campaign_counts", "aggregate"),
    ("stg.email", "mart.email_hash", "hash"),
    ("crm.email", "stg.email", "copy"),
    ("crm.city", "stg.city", "copy"),
    ("pay.amount", "mart.revenue", "aggregate"),
    ("stg.city", "mart.campaign_counts", "copy"),
]`,
    starter: `def propagate_tags(tags, edges):
    # Return {column: sorted list of tags} for every column in tags or edges.
    ...


print(propagate_tags(tags, edges))
`,
    solution: `from collections import defaultdict, deque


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
`,
    cases: [
      {
        name: 'Sample',
        note: 'The edges are listed backwards, so one pass in order misses the chain crm.email → stg.email → mart.email_hash. The hash turns «pii» into «pseudonymous», and the aggregate drops it but keeps «internal».',
        check: 'propagate_tags(tags, edges)',
      },
      {
        name: 'A cycle in the lineage',
        note: '«b» and «c» feed each other. The loop must stop, and «b» ends with tags from both directions.',
        setup: `tags = {"a": {"pii"}, "c": {"finance"}}
edges = [("a", "b", "copy"), ("b", "c", "hash"), ("c", "b", "copy"), ("b", "d", "aggregate")]`,
        check: 'propagate_tags(tags, edges)',
      },
      {
        name: 'Columns with no tags still appear',
        hidden: true,
        note: 'Every column in the edges is in the result, with an empty list when nothing reaches it. A hash keeps tags other than «pii».',
        setup: `tags = {"ledger.amount": {"finance", "sox"}}
edges = [("x.raw", "y.clean", "copy"), ("ledger.amount", "gl.total", "hash"), ("gl.total", "dash.kpi", "aggregate")]`,
        check: 'propagate_tags(tags, edges)',
      },
      {
        name: 'A long chain, listed backwards',
        hidden: true,
        note: 'Three hundred columns in a chain whose edges come in reverse order. A fixed number of passes is not enough.',
        setup: `tags = {"c0": {"pii", "restricted"}}
edges = []
for i in range(299, 0, -1):
    edges.append(("c%d" % (i - 1), "c%d" % i, "hash" if i == 150 else "copy"))`,
        check: 'propagate_tags(tags, edges)',
      },
    ],
  },
};
