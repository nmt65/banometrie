# Account email flows implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add complete Romanian email-account recovery and confirmation flows inside the game and provide production-ready Supabase email templates.

**Architecture:** Extend the existing account state machine without changing cloud-save revision logic. Supabase continues to own token verification; the app owns only clear flow states and callback presentation.

**Tech Stack:** TypeScript, Supabase JS Auth, Vitest, HTML email templates.

**Spec:** `docs/superpowers/specs/2026-11-29-account-email-flows-design.md`

## Global Constraints

- Do not store or print SMTP/API credentials.
- Do not change DNS or send test emails.
- Keep local play and cloud conflict protection intact.
- Use Romanian, enumeration-safe account copy.

## Review Focus

- An unknown email receives the same reset-sent UI as a known email.
- A stale recovery callback opens an expired-link UI instead of silently returning to sign-in.
- A delayed auth result cannot overwrite a newer account session.
- Resend requires a previously entered valid-looking address and uses the configured redirect.
- Closing and reopening the modal does not lose the current recovery phase.

---

### Task 1: Account flow state machine

**Files:**
- Modify: `src/account.ts`
- Test: `tests/account.test.ts`

**Interfaces:**
- Consumes: existing `AccountClient`, `AccountHooks`, authentication epoch guards.
- Produces: optional `AccountHooks.showAccount()`, new account actions, and rendered flow panels.

- [ ] Add failing tests for sign-up sent, resend, reset request, recovery success, and expired callbacks.
- [ ] Run `npx vitest run tests/account.test.ts` and confirm the new tests fail.
- [ ] Add the minimal phases/actions and generic messages while preserving cloud code.
- [ ] Run the focused account tests and confirm they pass.

### Task 2: Account panel styling

**Files:**
- Modify: `src/account.css`

**Interfaces:**
- Consumes: the new `.account-status`, `.account-status-icon`, and `.account-secondary-actions` markup.
- Produces: responsive, readable status and recovery panels.

- [ ] Add styles matching the existing warm, navy, and gold account visual system.
- [ ] Verify selectors do not alter save-conflict cards or danger controls.

### Task 3: Supabase Romanian email templates

**Files:**
- Create: `supabase/email-templates/*.html`
- Create: `docs/SUPABASE-EMAILS.md`

**Interfaces:**
- Consumes: official Supabase template variables such as `{{ .ConfirmationURL }}`, `{{ .Token }}`, and `{{ .NewEmail }}`.
- Produces: dashboard-ready HTML and an exact SMTP/template setup checklist.

- [ ] Create accessible, table-based Romanian email templates with inline styles and plain fallback links.
- [ ] Map every template to its Supabase dashboard slot and subject.
- [ ] Document Resend SMTP host, port, username, sender, sender name, redirect allow-list, rate limits, and tracking-off requirement without credentials.
- [ ] Run focused unit tests and inspect all template files for the required variable.

