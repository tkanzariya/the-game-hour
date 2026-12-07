# Coach registration and migration

Replaces the Bubble form at `the-game-hour.bubbleapps.io/version-test/coach_registration`.

## Registration (built 2026-12-07)

- [x] Public page `/coach-registration` with the same questions and agreement as the Bubble form (resume optional)
- [x] Saves to the existing `team_members` table with `status = 'new'`; new columns `status` and `terms_accepted_at` are added on first use
- [x] Admin, Team: new registrations, details, resume, mark active, delete, copy or share the link
- [x] New registrations are not offered when assigning a team to an event until marked active
- [x] Email to the booking alert address on each registration
- [ ] Deploy, then submit one test registration on live and delete it

| What | Where |
|------|-------|
| Server rules | `cms/includes/ops-coaches.php` |
| Public API | `cms/api/coach/register.php` (honeypot, 5 per hour per connection, duplicate email or phone refused) |
| Admin API | `cms/api/ops/team.php` |
| Form | `src/pages/CoachRegistrationPage.tsx`, text in `src/data/content/coach-registration.json` |
| Resumes | `uploads/coach-resumes/` on the server, private, served only to a signed-in admin |

## Next: migrate existing coaches

There is already a Bubble importer (`cms/includes/bubble-import.php`, `cms/api/ops/import-bubble.php`) that maps the
coach export columns (Name, Email, Phone, Address, DOB, Position, Employment Status, company, post, Qualification,
Referral, Resume, Vehicle Status, Willingness to Travel) into the same table. Before using it:

- [ ] Check what is already in the live `team_members` table, so nobody is added twice
- [ ] Owner: export the coach (User/Team) data from Bubble as CSV
- [ ] Check the importer keeps imported people `active`
- [ ] Decide whether to copy resume files from Bubble to this server (the importer stores Bubble links, which stop working if the Bubble app is closed)
