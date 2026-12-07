# Coach registration and migration

Replaces the Bubble form at `the-game-hour.bubbleapps.io/version-test/coach_registration`.

## Registration (built 2026-12-07)

- [x] Public page `/coach-registration` with the same questions and agreement as the Bubble form (resume optional)
- [x] Saves to the existing `team_members` table with `status = 'new'`; new columns `status` and `terms_accepted_at` are added on first use
- [x] Admin, Team: new registrations, details, resume, mark active, delete, copy or share the link
- [x] New registrations are not offered when assigning a team to an event until marked active
- [x] Email to the booking alert address on each registration
- [x] Deployed (502f3c4); page, files, footer link and sitemap checked on live
- [ ] Owner: submit one test registration on live, check it under Team, then delete it

| What | Where |
|------|-------|
| Server rules | `cms/includes/ops-coaches.php` |
| Public API | `cms/api/coach/register.php` (honeypot, 5 per hour per connection, duplicate email or phone refused) |
| Admin API | `cms/api/ops/team.php` |
| Form | `src/pages/CoachRegistrationPage.tsx`, text in `src/data/content/coach-registration.json` |
| Resumes | `uploads/coach-resumes/` on the server, private, served only to a signed-in admin |

## Second round (2026-12-08, owner feedback)

- [x] Status is Active or Inactive (no separate "new registrations"). Website registrations start Inactive
- [x] Admin can add, edit and delete coaches
- [x] Filters: status, vehicle, search. Listing shows age, mobile, email, events attended
- [x] Pointer cursor on clickable things; the coach popup closes on an outside click
- [x] Registration form: Education dropdown with "Other", Yes/No as buttons, two-column layout
- [x] Reviewed, committed and deployed (c8b146c)
- [x] Bubble import option removed (owner's choice)
- [x] Live team list compared with the coach CSV (2026-12-08); 4 missing coaches added through Add Coach, 25 on live
- [x] Team list sorting: newest first by default, also oldest, name and most events (2026-12-08)
- [ ] Later (owner): copy the 10 resumes still stored on Bubble to the server, before the Bubble app is closed

Events attended counts events a person is assigned to that have taken place and were not cancelled. The coach
CSV holds no event history: if old events show no team on live, export the Bubble events (with the coaches
column) so they can be linked.
