# Account email flows design

## Intent

Make every email and password account step understandable in Romanian, inside the existing game dialog, while preserving optional local play and the current conflict-safe cloud synchronization.

## Scope

- Add explicit sign-up, confirmation sent, resend confirmation, forgot-password, reset sent, password recovery, expired-link, and success states to the account panel.
- Keep responses enumeration-safe: password-reset requests do not reveal whether an address exists.
- Keep the existing authentication epoch, user identity, and save revision protections unchanged.
- Provide polished Romanian Supabase templates for confirmation, recovery, invitation, email change, magic link, reauthentication, and the relevant security notifications.
- Document the exact Supabase/Resend SMTP and template mapping without storing credentials or changing DNS.

## Constraints

- Account use remains optional; local game progress continues without authentication.
- No unsolicited test email is sent.
- No API key is committed or printed.
- Supabase callbacks return to the existing application URL and open the account panel through an optional host hook.
- Link tracking must remain disabled because rewritten confirmation URLs can break authentication links.

## Approach

Use one account state machine and one modal. Separate routes would duplicate session and focus handling, while a second recovery application would split cloud-save ownership. The account module exposes an optional `showAccount()` hook for recovery and expired-link callbacks; the host keeps ownership of navigation.

