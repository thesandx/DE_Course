/**
 * The behavioral track's Docker lab: work a real data incident end to end,
 * then turn it into a timed STAR story and a postmortem. The containers give
 * you a true story to tell; the practice is telling it.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-behavioral
services:
  db:
    image: postgres:18.7
    environment:
      POSTGRES_USER: lab
      POSTGRES_PASSWORD: lab
      POSTGRES_DB: lab
    volumes:
      - ./seed.sql:/docker-entrypoint-initdb.d/01-seed.sql:ro
      - ./:/lab:ro
      - pgdata:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U lab -d lab"]
      interval: 2s
      timeout: 3s
      retries: 60
volumes:
  pgdata:`;

const Q = `#!/usr/bin/env sh
# Runs psql inside the lab's Postgres container.
exec docker compose exec -T db psql -U lab -d lab -X -P pager=off "$@"`;

const SEED = `SELECT setseed(0.5);
-- Payments in local currency, one week, four cities.
CREATE TABLE payments (payment_id bigserial PRIMARY KEY, city text, currency text, paid_on date, amount numeric(12,2));
INSERT INTO payments (city, currency, paid_on, amount)
SELECT c.city, c.currency, d, round((c.base * (0.5 + random()))::numeric, 2)
FROM generate_series(DATE '2026-03-02', DATE '2026-03-08', INTERVAL '1 day') AS d,
     (VALUES ('SF','USD',20.0), ('NYC','USD',25.0), ('LON','GBP',18.0), ('BLR','INR',450.0)) AS c(city, currency, base),
     generate_series(1, 400);

-- Daily FX rates to USD. A partner feed retried on 6 March and sent INR twice,
-- with a slightly different rate the second time.
CREATE TABLE fx_rates (rate_date date, currency text, usd_rate numeric(12,6), loaded_at timestamptz);
INSERT INTO fx_rates
SELECT d, cur.currency, cur.rate, d + INTERVAL '1 hour'
FROM generate_series(DATE '2026-03-02', DATE '2026-03-08', INTERVAL '1 day') AS d,
     (VALUES ('USD', 1.0), ('GBP', 1.27), ('INR', 0.0119)) AS cur(currency, rate);
INSERT INTO fx_rates VALUES ('2026-03-06', 'INR', 0.0118, '2026-03-06 02:10+00');

CREATE TABLE incident_log (at timestamptz DEFAULT now(), note text);`;

const BUILD = `-- The nightly job that feeds the revenue dashboard.
DROP TABLE IF EXISTS daily_revenue_usd;
CREATE TABLE daily_revenue_usd AS
SELECT p.paid_on, p.city, round(sum(p.amount * f.usd_rate), 2) AS revenue_usd
FROM payments p
JOIN fx_rates f ON f.rate_date = p.paid_on AND f.currency = p.currency
GROUP BY p.paid_on, p.city;`;

const POSTMORTEM = `# Postmortem: BLR revenue doubled on 6 March

Status: draft. Blameless: describe systems and decisions, not people.

## Summary (two sentences)

## Impact
- Who saw wrong numbers, for how long, and what decisions they touched:

## Timeline (times from your terminal)
- Paged:
- Contained:
- Root cause found:
- Fixed and verified:

## Root cause

## Why our checks missed it

## Actions (owner, date)
1. Prevent:
2. Detect sooner:
3. Make recovery faster:`;

const STAR = `# STAR story: the doubled revenue

Situation (one sentence: the system, the stakes):

Task (what was yours to do; say "I"):

Action (three to five things you did, with the reasoning and the trade-off):

Result (a number, and what changed in the team or the system afterwards):

Reflection (what you would do differently, and the habit you kept):

Follow-ups to prepare:
- What was the hardest call?
- Who disagreed, and how did you handle it?
- How did you make sure it cannot happen again?`;

const TIMER = `#!/usr/bin/env bash
# Speak your story aloud while this runs. Usage: ./timer.sh 120
total=\${1:-120}
for ((left = total; left > 0; left -= 30)); do
  echo "$left seconds left"
  sleep $(( left < 30 ? left : 30 ))
done
echo "Time. Did you reach the result and a number?"`;

export const LAB: DockerLab = {
  track: 'behavioral',
  title: 'Work an incident, then tell it as a story',
  scenario:
    'Behavioral rounds reward true stories with numbers. You are paged: the revenue dashboard shows Bengaluru up 100% on one day. You find the cause in the data, contain it, fix it, prove the fix, and add a guard. Then you turn the next 30 minutes into a postmortem and a two-minute STAR story, and say it aloud against a timer.',
  minutes: 50,
  images: [{ ref: 'postgres:18.7', why: 'The warehouse behind the dashboard.' }],
  memoryGb: 1,
  ports: [],
  standIn:
    'A behavioral round is a conversation, so no container can run it. Docker gives you a real incident with real numbers to talk about. The practice is writing the story and saying it out loud: do the last steps with your voice, not only in your head. Save the finished story in your story bank at «/de/stories».',
  files: [
    {
      name: 'compose.yaml',
      about: 'One Postgres service with a week of payments and FX rates.',
      content: COMPOSE,
    },
    { name: 'q', about: 'Runs «psql» inside the container.', content: Q },
    {
      name: 'seed.sql',
      about: 'Payments in four currencies, FX rates with a hidden duplicate.',
      content: SEED,
    },
    {
      name: 'build_revenue.sql',
      about: 'The nightly job that builds the dashboard table.',
      content: BUILD,
    },
    {
      name: 'postmortem.md',
      about: 'A blameless postmortem template to fill in.',
      content: POSTMORTEM,
    },
    {
      name: 'star.md',
      about: 'A STAR template with the follow-ups an interviewer asks.',
      content: STAR,
    },
    { name: 'timer.sh', about: 'A countdown to speak against.', content: TIMER },
  ],
  steps: [
    {
      title: 'Start, run the nightly job, and get paged',
      body: 'Write down the time: it is the start of your timeline. The dashboard reads «daily_revenue_usd». Look at Bengaluru across the week.',
      lessons: ['scope-and-ownership'],
      shell: `chmod +x q timer.sh
docker compose up -d --wait
./q -f /lab/build_revenue.sql
date -u +"Paged at %H:%M UTC"
./q -c "SELECT paid_on, revenue_usd FROM daily_revenue_usd WHERE city = 'BLR' ORDER BY paid_on"`,
      check:
        'Seven days of BLR revenue between 2,089 and 2,202 USD, except 6 March at 4,286.93: about twice the normal day. Every other city looks normal.',
    },
    {
      title: 'Find the cause in the data',
      body: 'Do not guess. Compare the dashboard with its inputs: the payments did not double, so the multiplication did. Look for a join that can fan out. One duplicate row in a lookup table turns one payment into two.',
      lessons: ['scope-and-ownership', 'hiring-manager-round'],
      predict: 'Payments for BLR on 6 March: did they double, or did something else?',
      shell: `./q <<'SQL'
SELECT paid_on, count(*) AS payments FROM payments WHERE city = 'BLR' GROUP BY 1 ORDER BY 1;
SELECT rate_date, currency, count(*) AS rows, array_agg(usd_rate ORDER BY loaded_at) AS rates
FROM fx_rates GROUP BY 1, 2 HAVING count(*) > 1;
SQL`,
      check:
        '400 payments every day, so the volume is normal. The FX table has two INR rows for 6 March (0.0119 and 0.0118): the partner feed retried. The join matched each payment twice.',
    },
    {
      title: 'Contain, fix and prove it',
      body: 'Contain first: record that the number is wrong, so nobody acts on it. Then fix the data (keep the latest rate per day), add the guard that makes the bug impossible (a primary key), rebuild, and prove the result against an independent calculation.',
      lessons: ['conflict-and-failure', 'scope-and-ownership'],
      shell: `./q -c "INSERT INTO incident_log (note) VALUES ('BLR revenue 2026-03-06 is wrong: duplicate INR FX rate. Do not use.')"
./q <<'SQL'
DELETE FROM fx_rates f USING fx_rates newer
WHERE f.rate_date = newer.rate_date AND f.currency = newer.currency AND f.loaded_at < newer.loaded_at;
ALTER TABLE fx_rates ADD PRIMARY KEY (rate_date, currency);
SQL
./q -f /lab/build_revenue.sql
./q <<'SQL'
SELECT r.revenue_usd AS dashboard,
       (SELECT round(sum(amount) * 0.0118, 2) FROM payments WHERE city = 'BLR' AND paid_on = '2026-03-06') AS independent
FROM daily_revenue_usd r WHERE city = 'BLR' AND paid_on = '2026-03-06';
SQL
date -u +"Fixed at %H:%M UTC"`,
      check:
        '«dashboard» and «independent» are both 2134.42 for 6 March, back in the normal range. The primary key now rejects a second rate for the same day and currency, so a retried feed fails loudly instead of doubling revenue quietly.',
    },
    {
      title: 'Break it: the guard holds',
      kind: 'break',
      body: 'Replay the partner’s retry. The load that once corrupted the dashboard now fails at the door. A fix that only cleaned the data would have let it happen again next month.',
      lessons: ['conflict-and-failure'],
      shell: `./q -c "INSERT INTO fx_rates VALUES ('2026-03-07', 'INR', 0.0120, now())"`,
      check:
        '«ERROR: duplicate key value violates unique constraint "fx_rates_pkey"». In the story, this is your strongest line: you made the failure impossible, not just fixed it once.',
    },
    {
      title: 'Write the blameless postmortem',
      body: 'Fill in the template with the times from your terminal and the numbers from the queries. Blameless means you write about systems and decisions: «the feed retried without an idempotency key», not «the partner messed up».',
      lessons: ['conflict-and-failure', 'amazon-leadership-principles'],
      shell: `cp postmortem.md my-postmortem.md
code my-postmortem.md 2>/dev/null || nano my-postmortem.md`,
      check:
        'A good postmortem has: one day of wrong BLR revenue as the impact; the duplicate FX row and a join without a uniqueness guarantee as the root cause; «no test on the FX table’s grain» under why checks missed it; and three actions with owners: the primary key (prevent), a reconciliation of daily revenue against payments (detect), a runbook to rebuild one day (recover).',
    },
    {
      title: 'Turn it into a two-minute STAR story',
      body: 'Write it in the STAR template: one sentence of situation, your task in the first person, three to five actions with the trade-off behind each, and a result with a number. Then speak it aloud against the timer. Stop where the timer stops: rambling past two minutes is the most common miss.',
      lessons: ['star-and-story-bank', 'build-your-story-bank', 'pitching-your-project'],
      shell: `cp star.md my-star.md
code my-star.md 2>/dev/null || nano my-star.md
./timer.sh 120`,
      check:
        'The countdown prints 120, 90, 60 and 30 seconds, then «Time.». A strong version ends with a number («caught within 40 minutes, zero repeats in the next quarter, the reconciliation now guards 30 tables») and one honest reflection. Save it in your story bank and tag it with ownership, failure and impact.',
    },
    {
      title: 'Answer the follow-ups out loud',
      body: 'Interviewers dig with follow-ups to find where your part ends. Answer each one in under a minute, with the timer. Mention what you would do differently: that is the self-awareness the culture rounds of Uber, Google and Amazon listen for.',
      lessons: ['uber-and-google-culture', 'amazon-leadership-principles', 'hiring-manager-round'],
      shell: `printf '%s\\n' "1. What was the hardest call you made?" "2. Someone wanted to keep the dashboard up. How did you handle it?" "3. How do you know it cannot happen again?" "4. What would you do differently?"
./timer.sh 60`,
      check:
        'For each question: one decision, the reason, and the cost you accepted. For question 2, show disagreement with data and a commitment once decided. For question 3, name the guard and the detector you added, not «we will be careful».',
    },
  ],
  cleanup: [
    {
      title: 'Remove the container and the volume; keep your writing',
      body: '«my-postmortem.md» and «my-star.md» are in your lab folder, outside Docker, so they stay. Copy the story into your story bank.',
      lessons: [],
      shell: `cd ~/de-labs/behavioral
docker compose down -v
ls my-*.md`,
      check:
        'The container, the volume and the network are removed, and «ls» still lists your two files.',
    },
  ],
  verify: verifyNothingLeft('behavioral'),
};
