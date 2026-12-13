# Contributing to T-Mail

Help test **controlled recall + free verification**. The public website is a static demo, not an email provider. Existing mailbox controls support this experiment; prefer a focused reliability/usability fix over expanding toward every email-client feature.

## Start locally

Use Node.js 22 or newer and fictional data:

```bash
npm start
```

The app has no third-party runtime dependencies. Install the locked development dependencies for browser testing:

```bash
npm ci
npm test
npx playwright install chromium
npm run test:e2e
```

Some systems need Playwright's documented browser operating-system dependencies. See [validation](docs/VALIDATION.md) for actual commands and evidence. Do not claim a browser run passed because unit tests passed. Screenshots/GIFs must come from the app with synthetic content.

## Useful contributions now

- Reproduce a failure in cancel, recall, replacement, refresh recovery, or the explicit DNS challenge.
- Improve keyboard focus, dialogs, touch targets, narrow layouts, screen-reader meaning or Arabic/Urdu RTL.
- Review persistence corruption/quota/conflict behavior and eliminate misleading success messages.
- Review domain-claim wording and the distinction between simulated samples, domain control and personal identity.
- Review one language pack with native-speaker context and report untranslated critical actions.

## Pull requests

1. Work on a focused branch and explain the user problem.
2. Update behavior and relevant docs together, including data-flow or provider changes.
3. Run unit tests and meaningful Playwright paths for the affected workflow; report exact results and limitations.
4. Check keyboard-only and narrow RTL interaction for interface changes; automated checks do not replace human review.
5. Add regression tests for real behavior or a security boundary, not copies of implementation details.
6. Open a PR with clear before/after behavior and remaining limitations.

Keep runtime dependencies minimal and development dependencies locked and justified. No trackers, hosted fonts, secret keys, hidden provider requests, automatic message upload, or real identity documents belong in this prototype. Browser persistence is intentional: keep its schema bounded, versioned, recoverable and honestly disclosed. Never persist a real provider verification result as trusted UI authority.

## Verification and membership rules

Verification is free to the user and cannot be purchased. Free and Plus use the **same badge, meaning and verification standard**. Plus controls features only. An OTP, payment, or domain-control result must not be renamed “verified legal identity.” A browser DNS success is an observed result; production claims need an authenticated backend, account binding, expiry and revocation.

The demo's real DNS request is opt-in, isolated from mailbox data, and clearly names Cloudflare. Adding providers, KYC, auth, mail transport or billing requires concrete design, data/cost review and a task that authorizes that scope. See [VERIFICATION.md](docs/VERIFICATION.md).

## Languages, emoji and evidence

Read [LANGUAGES.md](docs/LANGUAGES.md). Preserve key parity, placeholders and accurate limitation labels; set RTL metadata and native selector names. Interface translation must not send mail text to a third party or alter user-written content. Test mixed scripts, combining marks, emoji sequences and input methods. The nine mailbox packs remain drafts; do not advertise reviewed all-language coverage.

Public issues/PRs are public records. Use only synthetic examples and follow [SECURITY.md](SECURITY.md) for sensitive reports. Keep discussions respectful and specific; no harassment, doxxing, spam, bought stars, or deceptive endorsements. Contribute only code/assets you have rights to share under the [MIT License](LICENSE).
