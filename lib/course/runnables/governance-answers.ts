import type { SpecAnswers } from '@/lib/course/runnables/test-answers';

/**
 * Other correct answers and the usual mistakes for the governance track's
 * runnable problems, for the spec tests.
 */
export const GOVERNANCE_ANSWERS: Readonly<Record<string, SpecAnswers>> = {
  'gov-row-policy-sql': {
    pass: [
      `SELECT t.trip_id, t.region, t.fare_usd,
       CASE WHEN s.user_name IN (SELECT user_name FROM pii_readers) THEN r.email
            ELSE substr(r.email, 1, 1) || '***' || substr(r.email, strpos(r.email, '@'))
       END AS email
FROM trips t
CROSS JOIN app_session s
LEFT JOIN riders r USING (rider_id)
WHERE t.region IN (SELECT region FROM region_grants WHERE user_name = s.user_name)
   OR '*' IN (SELECT region FROM region_grants WHERE user_name = s.user_name);`,
    ],
    fail: [
      // A join to the grants repeats a trip for each grant that matches it.
      `SELECT t.trip_id, t.region, t.fare_usd,
       CASE WHEN EXISTS (SELECT 1 FROM pii_readers p JOIN app_session s ON p.user_name = s.user_name)
            THEN r.email ELSE left(r.email, 1) || '***@' || split_part(r.email, '@', 2) END AS email
FROM trips t
JOIN region_grants g ON g.region = t.region OR g.region = '*'
JOIN app_session s ON s.user_name = g.user_name
LEFT JOIN riders r ON r.rider_id = t.rider_id;`,
      // Forgets the '*' grant.
      `SELECT t.trip_id, t.region, t.fare_usd,
       CASE WHEN EXISTS (SELECT 1 FROM pii_readers p JOIN app_session s ON p.user_name = s.user_name)
            THEN r.email ELSE left(r.email, 1) || '***@' || split_part(r.email, '@', 2) END AS email
FROM trips t
LEFT JOIN riders r ON r.rider_id = t.rider_id
WHERE EXISTS (SELECT 1 FROM region_grants g JOIN app_session s ON s.user_name = g.user_name
              WHERE g.region = t.region);`,
      // current_user is the database login, not the person in the BI tool.
      `SELECT t.trip_id, t.region, t.fare_usd,
       CASE WHEN current_user IN (SELECT user_name FROM pii_readers)
            THEN r.email ELSE left(r.email, 1) || '***@' || split_part(r.email, '@', 2) END AS email
FROM trips t
LEFT JOIN riders r ON r.rider_id = t.rider_id
WHERE EXISTS (SELECT 1 FROM region_grants g JOIN app_session s ON s.user_name = g.user_name
              WHERE g.region = t.region OR g.region = '*');`,
      // An inner join to riders drops the trip whose rider row is missing.
      `SELECT t.trip_id, t.region, t.fare_usd,
       CASE WHEN EXISTS (SELECT 1 FROM pii_readers p JOIN app_session s ON p.user_name = s.user_name)
            THEN r.email ELSE left(r.email, 1) || '***@' || split_part(r.email, '@', 2) END AS email
FROM trips t
JOIN riders r ON r.rider_id = t.rider_id
WHERE EXISTS (SELECT 1 FROM region_grants g JOIN app_session s ON s.user_name = g.user_name
              WHERE g.region = t.region OR g.region = '*');`,
      // Grants of every user count, not only the session user's.
      `SELECT t.trip_id, t.region, t.fare_usd,
       CASE WHEN EXISTS (SELECT 1 FROM pii_readers p JOIN app_session s ON p.user_name = s.user_name)
            THEN r.email ELSE left(r.email, 1) || '***@' || split_part(r.email, '@', 2) END AS email
FROM trips t
LEFT JOIN riders r ON r.rider_id = t.rider_id
WHERE t.region IN (SELECT region FROM region_grants)
   OR EXISTS (SELECT 1 FROM region_grants WHERE region = '*');`,
      // A join to pii_readers repeats rows when a reader is listed twice.
      `SELECT t.trip_id, t.region, t.fare_usd,
       CASE WHEN p.user_name IS NOT NULL THEN r.email
            ELSE left(r.email, 1) || '***@' || split_part(r.email, '@', 2) END AS email
FROM trips t
CROSS JOIN app_session s
LEFT JOIN pii_readers p ON p.user_name = s.user_name
LEFT JOIN riders r ON r.rider_id = t.rider_id
WHERE EXISTS (SELECT 1 FROM region_grants g WHERE g.user_name = s.user_name
              AND (g.region = t.region OR g.region = '*'));`,
    ],
  },
  'gov-stale-grants-sql': {
    pass: [
      `SELECT DISTINCT g.grantee, g.table_name,
       (SELECT MAX(a.accessed_at) FROM access_log a
        WHERE a.user_name = g.grantee AND a.table_name = g.table_name) AS last_access
FROM grants g
WHERE g.granted_on <= DATE '2026-05-31'
  AND NOT EXISTS (
    SELECT 1 FROM access_log a
    WHERE a.user_name = g.grantee AND a.table_name = g.table_name
      AND a.accessed_at >= TIMESTAMP '2026-04-01 00:00'
  );`,
    ],
    fail: [
      // An inner join loses the grants that were never used.
      `SELECT g.grantee, g.table_name, MAX(a.accessed_at) AS last_access
FROM grants g
JOIN access_log a ON a.user_name = g.grantee AND a.table_name = g.table_name
WHERE g.granted_on <= DATE '2026-05-31'
GROUP BY g.grantee, g.table_name
HAVING MAX(a.accessed_at) < TIMESTAMP '2026-04-01 00:00';`,
      // Matches the log on the user only: reading orders keeps the salaries grant alive.
      `SELECT g.grantee, g.table_name, MAX(a.accessed_at) AS last_access
FROM grants g
LEFT JOIN access_log a ON a.user_name = g.grantee
WHERE g.granted_on <= DATE '2026-05-31'
GROUP BY g.grantee, g.table_name
HAVING MAX(a.accessed_at) IS NULL OR MAX(a.accessed_at) < TIMESTAMP '2026-04-01 00:00';`,
      // A read at exactly 1 April 00:00 is a use, so <= is wrong.
      `SELECT g.grantee, g.table_name, MAX(a.accessed_at) AS last_access
FROM grants g
LEFT JOIN access_log a ON a.user_name = g.grantee AND a.table_name = g.table_name
WHERE g.granted_on <= DATE '2026-05-31'
GROUP BY g.grantee, g.table_name
HAVING MAX(a.accessed_at) IS NULL OR MAX(a.accessed_at) <= TIMESTAMP '2026-04-01 00:00';`,
      // Forgets that grants from June are too new to review.
      `SELECT g.grantee, g.table_name, MAX(a.accessed_at) AS last_access
FROM grants g
LEFT JOIN access_log a ON a.user_name = g.grantee AND a.table_name = g.table_name
GROUP BY g.grantee, g.table_name
HAVING MAX(a.accessed_at) IS NULL OR MAX(a.accessed_at) < TIMESTAMP '2026-04-01 00:00';`,
      // The cut-off inside the join hides recent use, so every old grant looks stale.
      `SELECT g.grantee, g.table_name, MAX(a.accessed_at) AS last_access
FROM grants g
LEFT JOIN access_log a ON a.user_name = g.grantee AND a.table_name = g.table_name
 AND a.accessed_at < TIMESTAMP '2026-04-01 00:00'
WHERE g.granted_on <= DATE '2026-05-31'
GROUP BY g.grantee, g.table_name;`,
      // Right rule, but a grant listed twice comes out twice.
      `SELECT g.grantee, g.table_name,
       (SELECT MAX(a.accessed_at) FROM access_log a
        WHERE a.user_name = g.grantee AND a.table_name = g.table_name) AS last_access
FROM grants g
WHERE g.granted_on <= DATE '2026-05-31'
  AND NOT EXISTS (
    SELECT 1 FROM access_log a
    WHERE a.user_name = g.grantee AND a.table_name = g.table_name
      AND a.accessed_at >= TIMESTAMP '2026-04-01 00:00'
  );`,
    ],
  },
  'gov-pii-column-classifier': {
    pass: [
      `import re

PHONE = re.compile(r"(?:\\+91|0)?[6-9][0-9]{9}")


def luhn(number):
    digits = [int(c) for c in number][::-1]
    odd = sum(digits[0::2])
    even = sum(sum(divmod(2 * d, 10)) for d in digits[1::2])
    return (odd + even) % 10 == 0


def kind_of(value):
    if value.count("@") == 1 and " " not in value:
        local, domain = value.split("@")
        tld = domain.rsplit(".", 1)
        if local and len(tld) == 2 and tld[0] and len(tld[1]) >= 2 and tld[1].isalpha() and tld[1].isascii():
            return "email"
    compact = value.replace(" ", "").replace("-", "")
    if compact.isdigit() and compact.isascii() and 13 <= len(compact) <= 19 and luhn(compact):
        return "card"
    if PHONE.fullmatch(compact):
        return "phone"
    return None


def classify_columns(samples):
    out = {}
    for name, values in samples.items():
        kept = [str(v).strip() for v in values if v is not None and str(v).strip()]
        kinds = [kind_of(v) for v in kept]
        out[name] = "none"
        for label in ("email", "card", "phone"):
            if kept and kinds.count(label) * 5 >= len(kept) * 4:
                out[name] = label
                break
    return out
`,
    ],
    fail: [
      // No Luhn check: every 16-digit order id looks like a card.
      `import re


def classify_columns(samples):
    result = {}
    for column, values in samples.items():
        texts = [str(v).strip() for v in values if v is not None and str(v).strip()]
        def share(test):
            return sum(1 for t in texts if test(t)) / len(texts) if texts else 0
        email = share(lambda t: re.fullmatch(r"[^@\\s]+@[^@\\s]+\\.[A-Za-z]{2,}", t))
        card = share(lambda t: re.fullmatch(r"\\d{13,19}", t.replace(" ", "").replace("-", "")))
        phone = share(lambda t: re.fullmatch(r"(\\+91|0)?[6-9]\\d{9}", t.replace(" ", "").replace("-", "")))
        result[column] = "email" if email >= 0.8 else "card" if card >= 0.8 else "phone" if phone >= 0.8 else "none"
    return result
`,
      // Counts None and blanks in the denominator.
      `import re


def luhn(d):
    total = 0
    for i, ch in enumerate(reversed(d)):
        x = int(ch) * (2 if i % 2 else 1)
        total += x - 9 if x > 9 else x
    return total % 10 == 0


def classify_columns(samples):
    result = {}
    for column, values in samples.items():
        texts = ["" if v is None else str(v).strip() for v in values]
        label = "none"
        if texts:
            email = sum(1 for t in texts if re.fullmatch(r"[^@\\s]+@[^@\\s]+\\.[A-Za-z]{2,}", t))
            compact = [t.replace(" ", "").replace("-", "") for t in texts]
            card = sum(1 for t in compact if t.isdigit() and 13 <= len(t) <= 19 and luhn(t))
            phone = sum(1 for t in compact if re.fullmatch(r"(\\+91|0)?[6-9]\\d{9}", t))
            for name, count in (("email", email), ("card", card), ("phone", phone)):
                if count >= 0.8 * len(texts):
                    label = name
                    break
        result[column] = label
    return result
`,
      // More than 80% instead of at least 80%.
      `import re


def luhn(d):
    total = 0
    for i, ch in enumerate(reversed(d)):
        x = int(ch) * (2 if i % 2 else 1)
        total += x - 9 if x > 9 else x
    return total % 10 == 0


def classify_columns(samples):
    result = {}
    for column, values in samples.items():
        texts = [str(v).strip() for v in values if v is not None and str(v).strip()]
        label = "none"
        if texts:
            compact = [t.replace(" ", "").replace("-", "") for t in texts]
            email = sum(1 for t in texts if re.fullmatch(r"[^@\\s]+@[^@\\s]+\\.[A-Za-z]{2,}", t))
            card = sum(1 for t in compact if t.isdigit() and 13 <= len(t) <= 19 and luhn(t))
            phone = sum(1 for t in compact if re.fullmatch(r"(\\+91|0)?[6-9]\\d{9}", t))
            for name, count in (("email", email), ("card", card), ("phone", phone)):
                if count > 0.8 * len(texts):
                    label = name
                    break
        result[column] = label
    return result
`,
      // Trusts the column names.
      `def classify_columns(samples):
    result = {}
    for column in samples:
        name = column.lower()
        if "email" in name or "contact" in name:
            result[column] = "email"
        elif "card" in name or "pan" in name:
            result[column] = "card"
        elif "phone" in name or "mobile" in name or "msisdn" in name:
            result[column] = "phone"
        else:
            result[column] = "none"
    return result
`,
      // Any 10 digits count as a phone number.
      `import re


def luhn(d):
    total = 0
    for i, ch in enumerate(reversed(d)):
        x = int(ch) * (2 if i % 2 else 1)
        total += x - 9 if x > 9 else x
    return total % 10 == 0


def classify_columns(samples):
    result = {}
    for column, values in samples.items():
        texts = [str(v).strip() for v in values if v is not None and str(v).strip()]
        label = "none"
        if texts:
            compact = [t.replace(" ", "").replace("-", "") for t in texts]
            email = sum(1 for t in texts if re.fullmatch(r"[^@\\s]+@[^@\\s]+\\.[A-Za-z]{2,}", t))
            card = sum(1 for t in compact if t.isdigit() and 13 <= len(t) <= 19 and luhn(t))
            phone = sum(1 for t in compact if re.fullmatch(r"(\\+91|0)?\\d{10}", t))
            for name, count in (("email", email), ("card", card), ("phone", phone)):
                if count >= 0.8 * len(texts):
                    label = name
                    break
        result[column] = label
    return result
`,
      // Calls strip() on the raw value, so an int crashes.
      `import re


def luhn(d):
    total = 0
    for i, ch in enumerate(reversed(d)):
        x = int(ch) * (2 if i % 2 else 1)
        total += x - 9 if x > 9 else x
    return total % 10 == 0


def classify_columns(samples):
    result = {}
    for column, values in samples.items():
        texts = [v.strip() for v in values if v is not None and v.strip()]
        label = "none"
        if texts:
            compact = [t.replace(" ", "").replace("-", "") for t in texts]
            email = sum(1 for t in texts if re.fullmatch(r"[^@\\s]+@[^@\\s]+\\.[A-Za-z]{2,}", t))
            card = sum(1 for t in compact if t.isdigit() and 13 <= len(t) <= 19 and luhn(t))
            phone = sum(1 for t in compact if re.fullmatch(r"(\\+91|0)?[6-9]\\d{9}", t))
            for name, count in (("email", email), ("card", card), ("phone", phone)):
                if count >= 0.8 * len(texts):
                    label = name
                    break
        result[column] = label
    return result
`,
    ],
  },
  'gov-tag-propagation': {
    pass: [
      `def propagate_tags(tags, edges):
    found = {c: set(t) for c, t in tags.items()}
    for s, t, _ in edges:
        found.setdefault(s, set())
        found.setdefault(t, set())
    changed = True
    while changed:
        changed = False
        for s, t, how in edges:
            src = found[s]
            if how == "copy":
                incoming = set(src)
            elif how == "hash":
                incoming = {"pseudonymous" if x == "pii" else x for x in src}
            else:
                incoming = src - {"pii", "pseudonymous"}
            if not incoming <= found[t]:
                found[t] |= incoming
                changed = True
    return {c: sorted(t) for c, t in found.items()}
`,
    ],
    fail: [
      // One pass in the given order misses chains listed backwards.
      `def propagate_tags(tags, edges):
    found = {c: set(t) for c, t in tags.items()}
    for s, t, how in edges:
        found.setdefault(s, set())
        found.setdefault(t, set())
        src = found[s]
        if how == "copy":
            found[t] |= src
        elif how == "hash":
            found[t] |= {"pseudonymous" if x == "pii" else x for x in src}
        else:
            found[t] |= src - {"pii", "pseudonymous"}
    return {c: sorted(t) for c, t in found.items()}
`,
      // A hash drops pii but forgets to add pseudonymous.
      `def propagate_tags(tags, edges):
    found = {c: set(t) for c, t in tags.items()}
    for s, t, _ in edges:
        found.setdefault(s, set())
        found.setdefault(t, set())
    changed = True
    while changed:
        changed = False
        for s, t, how in edges:
            incoming = set(found[s]) if how == "copy" else found[s] - {"pii", "pseudonymous"}
            if not incoming <= found[t]:
                found[t] |= incoming
                changed = True
    return {c: sorted(t) for c, t in found.items()}
`,
      // An aggregate drops every tag, including finance.
      `def propagate_tags(tags, edges):
    found = {c: set(t) for c, t in tags.items()}
    for s, t, _ in edges:
        found.setdefault(s, set())
        found.setdefault(t, set())
    changed = True
    while changed:
        changed = False
        for s, t, how in edges:
            if how == "copy":
                incoming = set(found[s])
            elif how == "hash":
                incoming = {"pseudonymous" if x == "pii" else x for x in found[s]}
            else:
                incoming = set()
            if not incoming <= found[t]:
                found[t] |= incoming
                changed = True
    return {c: sorted(t) for c, t in found.items()}
`,
      // Recursion with no guard never ends on a cycle.
      `def propagate_tags(tags, edges):
    found = {c: set(t) for c, t in tags.items()}
    for s, t, _ in edges:
        found.setdefault(s, set())
        found.setdefault(t, set())

    def push(column):
        for s, t, how in edges:
            if s != column:
                continue
            if how == "copy":
                found[t] |= found[s]
            elif how == "hash":
                found[t] |= {"pseudonymous" if x == "pii" else x for x in found[s]}
            else:
                found[t] |= found[s] - {"pii", "pseudonymous"}
            push(t)

    for column in list(tags):
        push(column)
    return {c: sorted(t) for c, t in found.items()}
`,
      // Leaves out the columns that end with no tags.
      `from collections import defaultdict, deque


def propagate_tags(tags, edges):
    found = defaultdict(set)
    for c, t in tags.items():
        found[c] |= t
    outgoing = defaultdict(list)
    for s, t, how in edges:
        outgoing[s].append((t, how))
    queue = deque(list(found))
    while queue:
        c = queue.popleft()
        for t, how in outgoing[c]:
            src = found[c]
            if how == "copy":
                incoming = set(src)
            elif how == "hash":
                incoming = {"pseudonymous" if x == "pii" else x for x in src}
            else:
                incoming = src - {"pii", "pseudonymous"}
            if not incoming <= found[t]:
                found[t] |= incoming
                queue.append(t)
    return {c: sorted(t) for c, t in found.items() if t}
`,
      // A fixed number of passes is not "until nothing changes".
      `def propagate_tags(tags, edges):
    found = {c: set(t) for c, t in tags.items()}
    for s, t, _ in edges:
        found.setdefault(s, set())
        found.setdefault(t, set())
    for _ in range(5):
        for s, t, how in edges:
            src = found[s]
            if how == "copy":
                found[t] |= src
            elif how == "hash":
                found[t] |= {"pseudonymous" if x == "pii" else x for x in src}
            else:
                found[t] |= src - {"pii", "pseudonymous"}
    return {c: sorted(t) for c, t in found.items()}
`,
    ],
  },
};
