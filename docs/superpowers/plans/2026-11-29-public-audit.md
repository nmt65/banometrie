# Public audit remediation — approved implementation plan

Goal: repair the 29 November audit while retaining landscape gameplay and the existing visual identity.
Architecture: integer monetary state remains in engine; display adapters format transfers. Versioned preferences/reflection helpers own local persistence. Main coordinates lazy optional modules and accessible dialogs. A small offline controller coordinates explicit downloads with the service worker.
Stack: TypeScript, Vite, native DOM, Vitest and Playwright.

- [x] Finance: reproduce raw reserve labels; store numeric allocation separately; translate history categories; format old and new transfers in UI/Word; verify balances.
- [x] Persistence: versioned preferences with system motion default and explicit overrides; reflection value restored immediately/reopen/reload; semantic account forms and return focus.
- [x] Layout: 681×468 start utility wrap; flash/phone/control collision checks; readable opaque phone; stronger coral contrast; short laptop and creator checks.
- [x] Orientation: landscape game retained; portrait offers usable menu/help/settings and reading without exposing map controls.
- [x] Performance: optimized visual assets; lazy account and DOCX; explicit offline download size/progress/status; safe update handling and limited image preloading.
- [x] Distribution: social preview metadata, robots and sitemap. Keep DNS untouched.
- [x] Verify: regression tests for B01–B08, widths/input/zoom matrix, five-day and two-week journeys, cold/offline/update cases; inspect rendered images and Word if changed.
- [x] Publish: copy reviewed source to banometrie-publish, push main; observe Vercel live files and run public smoke. Never manually dispatch GitHub workflows.

Additional authorized scope: doubled joystick, curbside pickup and boarding, phone-audible engine, contextual non-repetitive NPC dialogue, full account email UX and eight server templates. Supabase private configuration remains unverified; templates are ready for activation.
