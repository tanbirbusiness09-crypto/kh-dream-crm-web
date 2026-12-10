# KH Dream CRM — Fix TODO (Employee Access)

Flow stays: **Poddhoti 1 — employee nije account khulbe** (self signup + OTP).

| # | Problem | Fix | Status |
|---|---|---|---|
| 1 | "Reset PW" button fake (only toast) | Real `resetPasswordForEmail` + sending state | ✅ done |
| 2 | Reset email link open korle set-password screen ashe na | `type=recovery` detect + "Set New Password" screen | ✅ done |
| 3 | "Force Logout" fake (session revoke kore na) | Edge Function `admin-staff` → global sign-out | 🟡 code done, deploy baki |
| 4 | Employee add korar poro re-login chara access ashe na | Workspace re-resolve on focus + every 60s | ✅ done |
| 5 | Employee ekadhik workspace-e thakle bhul workspace select | Invited workspace-ke priority | ✅ done |
| 6 | New employee "Invited just now" fake last login | Show "Never logged in" | ✅ done |
| 7 | OTP email nao pourachhe pare (Supabase SMTP limit) | Manual: custom SMTP setup | ⬜ manual |

## Manual steps (code diye hoy na)

### A. Supabase SMTP (OTP email delivery)
Supabase Dashboard → Project Settings → Authentication → SMTP Settings:
- Host: `smtp.hostinger.com`, Port: `465`, SSL on
- Username: full mailbox (e.g. `noreply@khdream.net`)
- Password: mailbox password
- Sender: `KH Dream CRM <noreply@khdream.net>`
Then Authentication → Rate Limits → "Emails per hour" barান.

### B. Auth URL allowlist (reset link er jonno)
Supabase → Authentication → URL Configuration:
- Site URL: `https://crm.khdream.net/`
- Redirect URLs: `https://crm.khdream.net/**`

### C. Deploy the Force-Logout edge function (one time)
Dashboard: Supabase → Edge Functions → *Create function* → name `admin-staff`
→ paste `supabase/functions/admin-staff/index.ts` → Deploy.

CLI:
`npx supabase login`
`npx supabase functions deploy admin-staff --project-ref vdixoqwkufdctsjmmgvr`

### D. Deploy the frontend
The live site `crm.khdream.net` is hosted on **Vercel** (not Hostinger).
`npx vercel login` → `npx vercel --prod`
(অথবা Vercel Dashboard → Project → Deployments → Redeploy after Git push)
