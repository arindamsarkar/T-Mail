# Contributing to Open Verified Mail

Thank you for helping us explore an email service people could understand and trust. The current repository is a local concept demo, not a working mail provider.

## Start locally

Use Node.js 22 or newer, then run:

```bash
npm start
npm test
```

No package installation, database, API key, cloud account, or payment is needed. Use only fictional data.

## Useful contributions now

- Explain a concrete user need and how an existing email tool handles it.
- Improve keyboard navigation, screen-reader labels, mobile layout, or plain-language explanations.
- Review the badge rules for misleading trust signals and possible abuse.
- Challenge our privacy assumptions with specific threats and practical mitigations.
- Propose an established mail stack or identity-verification approach with cost and data-handling tradeoffs.
- Report a reproducible demo bug using the issue template.

We are not ready to accept real identity documents, production mailbox credentials, a public registration service, paid integrations, or claims that the project has passed an audit.

## Pull requests

1. Fork the repository and create a focused branch.
2. Make a small change and explain the user problem it solves.
3. Run `npm test`. For interface changes, check a narrow screen, keyboard focus, and the simulated badge states.
4. Add a regression test only when it verifies meaningful behavior or a security boundary.
5. Open a pull request with a summary, verification evidence, and remaining limitations.

Keep the demo dependency-free unless a dependency has a clear purpose, license review, maintenance plan, and documented privacy impact. Do not add trackers, hosted fonts, external assets, persistent browser storage, hidden requests, or secrets.

## Languages and emoji

The goal is broad language coverage. The shipped interface translations are drafts and need native-speaker review. See [docs/LANGUAGES.md](docs/LANGUAGES.md) before adding a locale. Preserve the English key set, interpolation placeholders, and the distinction between simulated verification and real identity checks. Include direction metadata for right-to-left scripts, and use native language names in the selector.

Interface translation must never send message content to an external service. Keep user-authored text in its original form. Do not slice Unicode strings through a grapheme cluster or assume a character occupies one UTF-16 code unit. Test combined emoji, mixed scripts, combining marks, keyboard navigation, and narrow layouts.

## What a badge may say

Payment alone must never create a verification badge. A free verified user and a paid verified user have the same verification standard. Changes to these rules require explicit design discussion. Do not describe a phone OTP or an email confirmation as proof of legal identity.

## Security reports and personal data

Read [SECURITY.md](SECURITY.md). Public issues and pull requests are public records. Share only synthetic examples, not private correspondence, identity documents, access tokens, passwords, or someone else's personal information.

## Community expectations

Be respectful and specific. Critique the design or code, not the person. Harassment, discrimination, doxxing, spam, bought stars, and deceptive endorsements are unwelcome. Maintainers may moderate contributions that violate these expectations; no response-time guarantee is made.

By submitting a contribution, you confirm you have the right to contribute it under the repository's MIT License. Do not include third-party code or assets without compatible rights and attribution.
