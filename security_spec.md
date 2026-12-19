# Firestore Security Specification — SRK Modular Furniture Company

## 1. Data Invariants
1. Every `CarpenterApplication` document in `/applications/{applicationId}` MUST contain all 12 schema keys and NO extra/shadow keys.
2. `phone` must be an exact 10-digit string (`^[0-9]{10}$`), `knownItems` must have between 1 and 30 entries, and `notUsedItems` must have at most 30 entries.
3. Newly created applications MUST start with `status == 'new'`, `createdAt == request.time`, and `updatedAt == request.time`.
4. Unauthenticated applicants may ONLY create an application with `applicantUid == 'public_applicant'`. Authenticated applicants must pass `email_verified == true` and `applicantUid == request.auth.uid`.
5. Public users CANNOT read, list, update, or delete `/applications` (protecting applicant phone numbers and PII). Only verified admins (`marketing.srkmodular@gmail.com` with `email_verified == true`, or listed in `/admins/{uid}`) may list/read/update/delete applications, and verified signed-in owners may read only their own submitted applications.

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field Injection**: Create application with extra key `isVerified: true` -> denied by `hasOnly`.
2. **Pre-Approved Status Spoof**: Create application with `status: 'hired'` -> denied by `incoming().status == 'new'`.
3. **Timestamp Spoofing**: Create application with client timestamp instead of `request.time` -> denied.
4. **UID Spoofing (Unauthenticated)**: Unauthenticated create with `applicantUid: 'some-other-uid'` -> denied.
5. **Unverified Email Spoof**: Signed-in user with `email: 'marketing.srkmodular@gmail.com'` and `email_verified: false` attempting `list` -> denied.
6. **Public PII Scraping (Get)**: Unauthenticated `get(/applications/app-1)` -> denied.
7. **Public PII Scraping (List)**: Signed-in non-admin user querying `collection('applications')` without `applicantUid == request.auth.uid` -> denied.
8. **ID Poisoning**: Create `/applications/a...` (150 chars or invalid characters `$!`) -> denied by `isValidId`.
9. **Empty Skills Payload**: Create application with `knownItems: []` -> denied by `knownItems.size() >= 1`.
10. **Denial-of-Wallet Oversized String**: Create application with 2000-char `notes` or 200-char `city` -> denied by `.size()` bounds.
11. **Non-Admin Status Escalation**: Applicant attempts to `update` their application's `status` to `'shortlisted'` -> denied (`update` restricted to `isAdmin()`).
12. **Self-Admin Promotion**: Signed-in user writes `/admins/{uid}` -> denied (`allow create, update, delete: if false`).
