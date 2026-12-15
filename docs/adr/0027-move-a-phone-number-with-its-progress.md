# ADR-0027: Move a phone number to this account, with its progress

- **Status:** Accepted
- **Date:** 2026-12-15
- **Deciders:** repository owner
- **Supersedes in part:** [ADR-0026](./0026-link-google-and-phone-to-one-account.md). ADR-0026 refused a number that belongs to another account. This ADR lets the person move it.

## Context

ADR-0026 lets a Google account add a phone number. The owner tried it with his own number. The number already had its own account, because he signed in with an OTP before linking existed. The page refused the number, and showed the message for a Google conflict by mistake.

This case is common. Every person who signed in both ways before ADR-0026 has two accounts. The refusal leaves them with no way to join the two.

Constraints:

- Firebase allows one account per phone number.
- Only the person who holds the phone may move the number.
- Progress is in `learners/{uid}`. The other account can have progress too.

## Decision

After the OTP, the page offers "Move number here".

- Firebase returns `auth/account-exists-with-different-credential` with a proof of the OTP. The browser signs in to the other account with that proof.
- The browser posts the other account's ID token to `POST /api/auth/move-phone`. The server checks it: a phone sign-in, less than ten minutes old, not revoked, for a different uid than the session.
- The server copies the other account's progress into the session's `learners/{uid}` (`lib/course/merge-learner.ts`). It never removes progress.
- The server then takes the number off the other account and puts it on the session's account, with the Admin SDK.
- When the other account has no other way to sign in, the server disables it. It does not delete it.

## Alternatives considered

### Option A: move the number and copy progress (chosen)

The person keeps one account and all course progress. Nothing is deleted, so a mistake can be undone.

### Option B: refuse the number (ADR-0026)

Rejected: the person cannot fix it alone, and the most common case is the owner's own.

### Option C: move the number, leave progress behind

Rejected: the person loses lessons and streak days without a warning.

### Option D: merge every collection (notes, highlights, takes)

Rejected for now. Those have their own ids and conflicts. The page says they stay with the old account.

## Consequences

- One "Move number here" tap joins two accounts. Progress is the union of both.
- Notes, highlights and Mic Lab takes stay with the old account. The page says so.
- The old account is disabled, not deleted. `updateUser(uid, { disabled: false })` restores it, and its `learners` document is unchanged.
- If the server fails after the number leaves the old account, the number is free. The person adds it again with the normal OTP flow.
- Moving a Google account between accounts is not covered. The page still refuses it with a clear message.
