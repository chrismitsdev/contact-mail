# CLAUDE.md

Read `README.md` first: what the package does, its API and behaviour.

## Rules

- **Shared by four live sites.** A change here changes every contact form
  once the sites move to the new tag. Keep the API backwards compatible
  within a major version.
- **Never lose a real enquiry.** When unsure, send: Redis failing, a missing
  start time (no JavaScript) and borderline content all go through. Only a
  filled honeypot gets a fake success; a too-fast send gets a "try again"
  error (it can be a person using autofill). Real problems get an error
  result, never an exception and never a fake success.
- **Content filter:** add only phrases a guest or customer wouldn't write.
  Every new pattern needs a spam example and a real-enquiry counter-example
  in `spam.test.ts` (Greek and English).
- **Keys** follow the shared rule: `<package name>:contact:<environment>:…`,
  prefix passed in by the site. Never store raw IPs or emails.
- **TypeScript source, no build step, no lifecycle scripts** (pnpm refuses git
  dependencies with `prepare` etc.; husky runs via `pnpm hooks`).
  Extensionless relative imports in `src/`.
- `resend` and `@upstash/redis` stay peer dependencies; `@upstash/redis` only
  in `src/upstash.ts`.
- Don't commit, push, create the GitHub repo or tag releases unless asked.
