# KH Dream CRM — Client Page Professional Upgrade

Goal: client add → info upload → daily handling, professional & scalable.
Rule: protita phase shesh hole build + deploy + verify.

## Phase 1 — Real file storage (P0)
- [x] Supabase Storage bucket `client-files` (private, 25MB, pdf/image/doc)
- [x] Storage RLS: owner + active workspace members
- [x] `ClientFile` type: storagePath, mimeType, uploadedBy, sizeBytes
- [x] ClientEditorModal upload → Storage (no base64 in DB)
- [x] ClientDossierView upload → Storage
- [x] Dossier file list: open via signed URL (preview/download), delete file + storage object
- [x] Backward compatible with old base64 files

## Phase 2 — Ownership & visibility (P0)
- [x] `Client.accountManager` (staff email) + assigned team
- [x] Add Client/Edit: Account Manager select
- [x] Client list: manager column + "My Clients" filter
- [x] Staff sees "My Clients" by default (ADMIN sees all)
- [x] Client dossier header shows account manager

## Phase 3 — Portal credential safety (P0)
- [x] Passwords masked by default, eye toggle + copy
- [x] No plaintext password in client list / search / export
- [x] Audit log on reveal/copy

## Phase 4 — Data quality (P1)
- [x] Duplicate check (CR / phone / email) with warning
- [x] Validation: CR 10 digit, Iqama 10 digit, phone +966, VAT 15 digit
- [x] Required fields + inline errors
- [x] Contacts array (multiple people per client)

## Phase 5 — Activity & renewals (P1)
- [x] Per-client activity timeline (add note, call log, status/doc/task events)
- [x] Document expiry badges + due reminders
- [x] Overview tab: health summary (open tasks, unpaid, renewals)

## Phase 6 — Wizard + import (P2)
- [ ] 5-step Add Client wizard
- [x] CSV / Google Sheet import with column mapping + duplicate skip
- [ ] Saved filters + bulk actions (assign manager, status, export)

## Phase 7 — Enforcement & polish
- [x] STAFF defaults to "My Clients" in directory
- [x] STAFF dossier dropdown limited to assigned clients
- [ ] Server-side row-level access (RLS on crm_collections payload)
- [ ] Portal password encryption at rest (edge function + key)
- [ ] Client portal link/shareable statement for clients

## Deploy checklist (every phase)
- [ ] `npm run build`
- [ ] `git commit` + `git push` (Vercel auto-deploy)
- [ ] live verify (asset hash + feature string)
- [ ] Supabase SQL / bucket changes documented
