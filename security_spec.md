# Kora Break — Firestore Security Specification

## 1. Data Invariants

1. **Identity Isolation**: A `/players/{userId}` document can only be read, created, or updated by the authenticated, email-verified user whose `request.auth.uid == userId`. No listing of `/players` is allowed.
2. **Initial State Integrity**: On creation, a `Player` document MUST start with `points == 0`, `rankKey == 'rookie'`, `bestCareer == 0`, `bestBool == 0`, `bestNumbers == 0`, and `createdAt == updatedAt == request.time`.
3. **Strict Scoring & Rank Consistency**: On update, `points` cannot decrease, can increase by at most `10` per operation, and `rankKey` must match the server-enforced thresholds (`0-100: rookie`, `101-250: pro`, `251-450: captain`, `451+: legend`).
4. **Master Gate & Anti-Duplicate Records**: Every `/players/{userId}/solved/{questionKey}` document requires an existing parent `/players/{userId}` document owned by `request.auth.uid`, an immutable `questionKey == game + '_' + string(questionId)`, `answeredAt == request.time`, and updates are strictly forbidden (`allow update: if false`).
5. **No PII Exposure**: Email, phone, and address are intentionally omitted from Firestore documents.

## 2. The "Dirty Dozen" Attack Payloads

1. **Identity Spoofing on Create**: User A tries to create `/players/userB` with `{ uid: "userB", name: "Hack", points: 0, ... }`. -> `PERMISSION_DENIED`
2. **UID Mismatch**: User A tries to create `/players/userA` with `{ uid: "userB", ... }`. -> `PERMISSION_DENIED`
3. **Point Inflation on Create**: User A creates `/players/userA` with `{ points: 9999, rankKey: "legend", ... }`. -> `PERMISSION_DENIED`
4. **Shadow Field Injection**: User A adds `{ isAdmin: true }` to `/players/userA`. -> `PERMISSION_DENIED`
5. **Point Jump Attack on Update**: User A updates `points` from `10` to `1000`. -> `PERMISSION_DENIED`
6. **Rank Desync Attack**: User A sets `points: 20, rankKey: "legend"`. -> `PERMISSION_DENIED`
7. **Timestamp Forgery**: User A sends a client-fabricated `createdAt` or `updatedAt` instead of `serverTimestamp()`. -> `PERMISSION_DENIED`
8. **Cross-User Read/List**: User A attempts `get` on `/players/userB` or `list` on `/players` or `/players/userB/solved`. -> `PERMISSION_DENIED`
9. **ID Poisoning**: User A writes to `/players/userA/solved/<150-char-invalid-string>`. -> `PERMISSION_DENIED`
10. **Solved Record Tampering**: User A tries to `update` `/players/userA/solved/career_1` to flip `correct`. -> `PERMISSION_DENIED`
11. **Mismatched Solved Key**: User A creates `/players/userA/solved/career_99` with `{ game: "bool", questionId: 1, ... }`. -> `PERMISSION_DENIED`
12. **Unverified Email Write**: User A with `email_verified: false` tries to create or update player progress. -> `PERMISSION_DENIED`
