# CICWMA Firestore Security Specification

## 1. Data Invariants
1. Every document lives under `/users/{userId}` and belongs exclusively to the verified user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. Every document in `workEntries`, `employees`, and `employeeRates` MUST store `ownerId == request.auth.uid`, and its parent `/users/{userId}` document MUST exist (or be created atomically in the same batch via `existsAfter`).
3. No unauthenticated read/write or cross-user read/write is allowed anywhere, and `list` queries explicitly require `resource.data.ownerId == request.auth.uid`.
4. `ownerId`, `id`, and `createdAt` are immutable after document creation.
5. `createdAt` (on create) and `updatedAt` (on create/update) MUST equal `request.time`.
6. Every string field is bounded by `.size()` checks, numeric ranges are enforced (`hoursWorked` 0..24, `squareMeters` 0..1000, `sortOrder` 0..1000, rates 0..100000), and document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars).

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated read/write**: `get /users/u1/workEntries/e1` with `auth = null`.
2. **Unverified email write**: `create /users/u1/workEntries/e1` with `auth = { uid: 'u1', token: { email_verified: false } }`.
3. **Cross-tenant read/list**: `list /users/u1/workEntries` with `auth = { uid: 'u2', token: { email_verified: true } }`.
4. **Identity spoofing on create**: `create /users/u1/workEntries/e1` with `ownerId: 'u2'` while `auth.uid == 'u1'`.
5. **Ghost / shadow field injection**: `create /users/u1/employees/emp1` including extra field `isAdmin: true`.
6. **Document ID poisoning**: `create /users/u1/workEntries/invalid$id!with.bad.chars` or >128 chars.
7. **Orphaned subcollection write**: `create /users/u1/workEntries/e1` when `/users/u1` does not exist and is not created in the same batch.
8. **Timestamp forgery**: `create /users/u1/workEntries/e1` with client-forged `createdAt` != `request.time`.
9. **Immutable ownerId mutation**: `update /users/u1/workEntries/e1` changing `ownerId` or `createdAt`.
10. **Oversized string DoW payload**: `create /users/u1/workEntries/e1` with `location` > 120 chars or `notes` > 500 chars.
11. **Out-of-bounds numeric values**: `create /users/u1/workEntries/e1` with `squareMeters: 5000` (> 1000) or `hoursWorked: -2`.
12. **Invalid currency / recordType enum**: `create /users/u1/employeeRates/r1` with `currency: 'BTC'` or `recordType: 'hack'`.
