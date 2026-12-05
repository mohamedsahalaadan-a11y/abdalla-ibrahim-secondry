# ABDALLA IBRAHIM SECONDARY UFEYN — Examination Management System

React + Vite frontend, Supabase database/auth/Edge Functions, and GitHub Pages deployment.

## What is included
- Student portal: Student ID lookup through a server-side Edge Function; only published stages are returned.
- Teacher portal: unique bearer URL, class/subject assignment checks, server-side mark validation, and revocation.
- Admin portal: Supabase Auth login, student registration, teacher creation/assignment/revocation, mark review, principal's manners assessment, and per-class/per-stage publication.
- 11 subjects and the required 20+80 / 20+80 formulas. Missing data is not coerced to zero.
- Manners is stored separately and never contributes to academic calculations.

## Important deployment/security notes
1. Student ID alone is not identity verification. A person who knows a student's ID can request that student's published results. This implementation adds a server-side 8-attempt / 15-minute per-IP-and-ID limit. For stronger protection, enable Cloudflare Turnstile or require a second secret known to the student. The ID-only requirement is inherently weaker.
2. Teacher URLs are bearer credentials. Anyone possessing the full URL can act as that teacher until the administrator revokes the link. Share privately; do not post in public groups. Token hashes, not raw tokens, are stored in the database.
3. The Supabase service-role key is used only by Edge Functions and must never be added to Vite environment variables or committed to Git.
4. Enable Supabase Auth email confirmation and use strong administrator passwords. Create a separate admin profile as described below.
5. This repository is an implementation baseline. Complete the live Supabase/GitHub configuration and run the acceptance tests before using it for official school records. No live external account was provisioned by this project.

## 1. Create Supabase project
Create a project at https://supabase.com. In SQL Editor, run `supabase/migrations/0001_schema.sql`.

In Authentication → Users, create the first administrator user with the administrator's email and a strong password. Copy that user's UUID. In SQL Editor run (replace the UUID):

```sql
insert into public.profiles(user_id, role)
values ('YOUR_AUTH_USER_UUID', 'admin');
```

The profile row is what grants administrator dashboard access. Do not make the first admin from the public website.

## 2. Configure Edge Function secrets
Install Supabase CLI, log in, and link this folder to your project:

```bash
npm install
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase secrets set PUBLIC_SITE_URL=https://YOUR_GITHUB_USERNAME.github.io/abdalla-ibrahim-exams
```

Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions. Do not set the service-role key in GitHub Actions or the browser. Deploy:

```bash
npx supabase functions deploy student-results --no-verify-jwt
npx supabase functions deploy teacher-api --no-verify-jwt
npx supabase functions deploy teacher-admin --no-verify-jwt
```

`teacher-admin` independently validates the caller's Supabase JWT and admin profile. `teacher-api` validates the teacher bearer token. `student-results` is public but rate-limited server-side.

## 3. Configure GitHub Pages
Create a GitHub repository named exactly `abdalla-ibrahim-exams` (or change `base` in `vite.config.js` and the teacher `PUBLIC_SITE_URL` if using another repository name). Push this project to its `main` branch. In repository Settings → Secrets and variables → Actions, add:
- `VITE_SUPABASE_URL` = Supabase project URL
- `VITE_SUPABASE_ANON_KEY` = Supabase anon/public key

In Settings → Pages, set the source to **GitHub Actions**. The included workflow builds and deploys on each push to `main`. The public site URL will be `https://YOUR_GITHUB_USERNAME.github.io/abdalla-ibrahim-exams/`.

The anon key is intended for browser use; the database's RLS and Edge Function authorization are the security boundary.

## 4. Local development
```bash
cp .env.example .env.local
# Fill VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
npm run dev
npm run build
```

## 5. Daily school workflow
1. Administrator signs in and registers students with unique Student IDs and F1–F4 class.
2. Administrator creates each teacher, selects one or more class/subject assignments, and privately sends the generated URL. The URL is shown once; copy it immediately.
3. Teachers open their personal URL, select an examination stage, enter marks for assigned students/subjects, and save. Monthly stages accept 0–20; term exam stages accept 0–80.
4. Administrator checks submissions in Marks. Direct corrections can be made in the protected Supabase Table Editor (Marks table) or through an administrator database tool; the browser dashboard currently provides monitoring rather than an inline edit form.
5. Principal enters a Manners score and its chosen maximum separately for each student.
6. Administrator publishes each class and stage independently. Students only receive marks belonging to published stages. The academic summary requires all 11 subjects to have both term totals.

## Calculation rules
- Midterm total = First Monthly + Midterm Exam.
- Final total = Second Monthly + Final Exam.
- Final subject result = (Midterm total + Final total) / 2.
- Midterm Average and Final Average are averages across all 11 subjects, and remain incomplete until the relevant 11 marks exist.
- Overall Average is the average of the 11 final subject results. 50 or higher is PASS; below 50 is FAIL.
- Manners is excluded from every academic calculation.

## Acceptance tests before go-live
- [ ] Register test students in all four classes; confirm duplicate Student IDs are rejected.
- [ ] Create two teacher links with different assignments. Confirm each sees only assigned classes and subjects.
- [ ] Try invalid marks (21 in monthly, 81 in term exam, negative values); confirm server rejects them.
- [ ] Revoke a teacher link and confirm its next API request fails.
- [ ] Confirm one class's publication does not publish another class or another stage.
- [ ] Confirm a student cannot retrieve unpublished stages and cannot access data through direct PostgREST table requests (RLS).
- [ ] Confirm missing marks show incomplete, not zero; complete all 11 subjects and independently verify averages and PASS/FAIL.
- [ ] Confirm Manners is displayed separately and changing it does not alter academic averages.
- [ ] Test mobile widths and the final GitHub Pages repository URL.

## Known items to finish before production
- The dashboard's marks page is a submission monitor; administrator corrections are currently performed in Supabase Table Editor, not an inline edit screen.
- Teacher page currently preloads first-monthly marks for convenience; reloading marks after switching stage should be added before staff use it for repeated data entry.
- Add a Turnstile challenge and configure a strict allowed-origin list for production. Consider a student second factor if student result confidentiality is required.
- Add audit logs, database backups, and a formal school data-retention policy before handling official records.
