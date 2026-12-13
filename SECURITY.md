# Security policy

## Current scope

Open Verified Mail is an experimental local demo. It has no real accounts, mail delivery, payments, or identity proofing. The default branch is the active prototype; there is no production-supported release or security response SLA.

Use fictional data only. Do not deploy this demo as a real email service or use its simulated badges as proof of identity. A working UI and passing tests are not a security audit.

## Reporting a security concern

Check the repository's **Security** tab. **If "Report a vulnerability" is available**, use that private GitHub reporting flow. This document does not establish that private reporting is currently enabled.

If that option is unavailable and no private contact has been published, open a minimal issue titled **"Private security contact requested"**. State that you need a private reporting channel, without publishing exploit details, credentials, personal information, or a working reproduction that could harm users. Wait for maintainers to provide and confirm a private route before sharing sensitive details.

For a private report, include the affected commit/version, the impact, and the smallest reproduction using synthetic data. Never send real identity documents, mailbox contents, tokens, or recovery codes. There is no bounty or promised response time at this stage.

Test only a local copy or an environment you are authorized to assess. This policy does not authorize testing GitHub, external providers, or other people's accounts.

## Before any real service

A tested private reporting channel, accountable incident contact, triage procedure, patch process, and user-notification plan are required by [the launch gates](docs/LAUNCH_GATES.md). These operational capabilities have not been established by publishing this file.

See [the threat model](docs/THREAT_MODEL.md) for risks and [the privacy record](docs/PRIVACY.md) for the difference between current behavior and future commitments. Report misleading privacy or verification claims as product issues using fictional examples.
