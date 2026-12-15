# ADR-0026: Link Google and phone sign-in to one account

- **Status:** Accepted
- **Date:** 2026-12-15
- **Deciders:** repository owner
- **Superseded in part by:** [ADR-0027](./0027-move-a-phone-number-with-its-progress.md), for a number that belongs to another account.
- **Extends:** [ADR-0005](./0005-use-firebase-auth-for-sign-in.md). Sign-in stays Firebase Auth with a server session cookie.

## Context

A person can sign in with Google or with an OTP to a phone. Before this change, each way made its own Firebase account. A person who joined with Google and later signed in with an OTP got a new, empty account. Progress lives in `learners/{uid}`, so the second account had no progress.

The owner asked for this: a person adds a phone number on the profile page, verifies it with an OTP, and then an OTP sign-in opens the same account. The reverse is also necessary: a phone account adds Google.

Constraints:

- Progress is keyed by the Firebase uid. Both ways in must give the same uid.
- A number or a Google account can already belong to another account, with its own progress.
- The session cookie is `httpOnly`, so page script cannot use it to act as the user in the Firebase SDK.

## Decision

We will use Firebase account linking. One account holds both ways in.

- The profile page shows "Ways to sign in". It lists the phone number and the Google email, and offers to add the missing one.
- A phone is added with `linkWithPhoneNumber` and the OTP. Google is added with `linkWithPopup`.
- After a link, the browser posts a fresh ID token to `POST /api/auth/session`. The new cookie carries the new phone or email, and the profile stores it.
- The link needs the account as a Firebase user in the browser. Usually the SDK still holds it from sign-in. When it does not, `POST /api/auth/link-token` mints a custom token for the session's uid, and the SDK signs in with it. The uid comes from the session, never from the request.
- A number or a Google account that belongs to another account is refused (`auth/credential-already-in-use`). The page says so in words. We do not merge accounts and do not make a second one.

## Alternatives considered

### Option A: Firebase account linking (chosen)

One uid, so nothing about progress changes. Firebase checks the OTP and the Google account. It costs one small route.

### Option B: map several uids to one learner document

Each way keeps its own Firebase account, and a table maps them to one `learners/{uid}`. Every read of progress needs the table first, and every rule that uses the uid needs a change. Rejected: more code, and every new feature must remember the mapping.

### Option C: merge two accounts automatically

When a number already has an account, copy its progress into the current account and delete the other. Rejected for now: the merge of two trackers is a decision for the person, and a wrong merge loses data. It can be a later, explicit tool.

### Option D: ask the person to sign in again before a link

No custom-token route. Rejected: the person is already signed in, and a second sign-in on a phone is the friction this change removes.

## Consequences

- An OTP sign-in after a link opens the same account and the same progress.
- `POST /api/auth/link-token` turns a session into a Firebase sign-in for the same uid. A session already controls the account in this app, so this adds no new power. The route is `no-store`.
- Signing a custom token uses IAM `signBlob` as the runtime account. It already holds `roles/iam.serviceAccountTokenCreator` on itself (trap 15). If that binding is missing, only the fallback fails; a browser that still holds its Firebase user does not call the route.
- Two accounts that a person already made separately stay separate. The page tells them which account the number belongs to.
