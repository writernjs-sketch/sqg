# Security Specification for Squeegee App

## 1. Data Invariants
- `settings`: Only one active configuration should exist. Public read-only. Admins can update.
- `services`: Public read-only. Admins can create, update, and delete.
- `posts`: Public read-only. Admins can create, update, and delete.
- `inquiries`: Public can create (submit an inquiry). Admins can read, update status, and delete.

## 2. The "Dirty Dozen" Payloads
The following payloads must be rejected by the security rules:
1. Create a service with missing fields (Integrity).
2. Create a post with a future timestamp or client-spoofed views (Integrity).
3. Update settings without being authenticated (Identity).
4. Update inquiries status without being authenticated (Identity).
5. Inject massive string into service ID (Resource Poisoning).
6. Mutate immutable `createdAt` field on posts (Integrity).
7. Delete a service without admin auth (Identity).
8. Read private inquiries list as a non-admin (PII isolation).
9. Spoofing admin email with an unverified account (Identity Spoofing).
10. Shadow update on settings with extra random fields (Integrity).
11. Injecting 1MB string into inquiry phone field (Resource Poisoning).
12. Attempt to write to a non-existent collection (Safety Net).
