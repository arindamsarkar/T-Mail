# Security policy

## Current scope

T-Mail is a public static demo of controlled recall and free verification. It has no actual mailbox accounts, mail transport, payment processing, or personal-identity proofing. A separate explicit DNS challenge checks domain control through a real resolver; its browser result is not a server-issued account credential. The default branch is the active prototype; no production-supported release or response SLA is promised.

Use fictional mailbox data. Drafts, recipients, metadata, and preferences persist in **plaintext localStorage**, accessible to scripts on the same origin and to anyone with suitable browser/device access. Public GitHub Pages project paths do not isolate origins. The clear/reset control removes the app's key, not every possible device copy. See [PRIVACY.md](docs/PRIVACY.md).

Sample badges are simulated; real domain observations do not prove legal identity, sender honesty, or message safety. A Plus preview cannot buy verification. Passing checks and publicly inspectable source are not an independent security audit.

## Reporting a security concern

Check the repository's **Security** tab. **If “Report a vulnerability” is available**, use that private GitHub reporting flow. This document does not assert that private reporting is enabled.

If no private route is published or available, open a minimal issue titled **“Private security contact requested”**. Request a private channel without exploit details, credentials, personal information, or a reproduction that could harm users. Wait for a confirmed private route before sharing sensitive material.

A report should identify the affected commit, impact and smallest reproduction using synthetic data. Never send private mail, identity documents, passwords, tokens, recovery codes, or someone else's personal details. There is no bounty or promised response time at this stage.

Test only your local copy or an environment you are authorized to assess. This policy does not authorize probing GitHub, Cloudflare, other domains, providers, or people's accounts. Use DNS domains you control and avoid publishing sensitive names in public records.

## Before a real service

A tested private reporting channel, accountable incident contact, triage/patch process, and user-notification plan are required by [the launch gates](docs/LAUNCH_GATES.md). They are not established merely by publishing this policy. Consult the [threat model](docs/THREAT_MODEL.md) for current boundaries and missing production controls.
