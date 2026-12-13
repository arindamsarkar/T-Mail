# Static demo now; real service only after evidence

The public GitHub Pages site is a **static demonstration**, not a mailbox-service launch. It lets visitors explore controlled recall, equal free verification, and an explicit DNS control check with fictional mail. No accounts, mail delivery, identity documents, payments, or waitlist collection are enabled.

Community stars express interest. Repeated useful feedback, working prototypes, maintainers, and funded operations provide different evidence. There is no automatic star threshold or promised date for a real email service.

## Gate 1: an honest, usable experiment

- Keep the Demo label visible on mailbox, dialogs, verification, and explanatory pages.
- Let visitors try the focused recall/verification journey without installing software or paying.
- Give Free and Plus identical verification treatment; membership adds features only.
- Label sample badges as simulated and actual DNS observations as domain control, with method and limits.
- Disclose plaintext browser persistence, same-origin risks, reset, storage failure and multi-tab conflict behavior.
- Preserve draft content and original timer deadlines across reload; do not revive completed recall windows.
- Show the DNS provider before an explicit check and keep mailbox data out of requests.
- Exercise keyboard-only, narrow-screen, RTL, mixed-language and meaningful browser regression paths.
- Record real test outcomes, remaining failures, human-language review, accessibility gaps, and evidence provenance in [VALIDATION.md](VALIDATION.md).

This gate permits a public static demo. It does not authorize collecting identity evidence or hosting real private mail. Test results and screenshots must use synthetic information.

## Gate 2: choose the smallest real product

Validate demand for controlled recall plus clear verification before expanding mailbox breadth. Decide whether a controlled sender/recipient workspace, interoperable mail integration, or another narrow approach actually solves the demonstrated problem.

Before collecting real user data, document:

- The exact recall scope, including recipient-open races, downloads, forwards, offline clients, and nonparticipating providers.
- Account authentication, recovery, session revocation and authorization; server-side domain challenges bound to the account and nonce.
- Verification method, wording, expiry, changes of ownership, rechecks, revocation, appeals, abuse limits, and equal treatment across plans.
- Whether any personal-identity proofing is justified. DigiLocker/PAN require a separate reviewed provider integration; a logo or mock endpoint is not an integration.
- Data inventory, retention, deletion, export, provider access, hosting regions, logging, backup policy and incident responsibilities.
- Encryption/key management and limitations, with established reviewed components and no unsupported end-to-end or zero-access claim.
- A funded operating plan and accountable maintainer. No paid domain, hosting, KYC provider, or payment service is activated by this demo.

## Gate 3: controlled private service trial

These are future readiness requirements, not capabilities declared complete:

| Area | Required evidence |
| --- | --- |
| Identity and domains | Authenticated challenge issuance, exact proof/account binding, signed or otherwise server-verifiable claims, expiry/revocation and takeover tests. |
| Recall | Atomic open/revoke semantics, original clock/deadline enforcement, no access after successful controlled revocation, honest limits for retained copies. |
| Account safety | Isolation, secure sessions/recovery, rate limits and reviewed privilege boundaries. |
| Mail transport, if introduced | Authenticated submission, no open relay, sender authorization, SPF/DKIM/DMARC decisions, reverse DNS and transport security, bounces/retries and deliverability monitoring. |
| Message handling | Reviewed MIME/HTML rendering, attachments, remote-image policy, link handling and correct To/Cc/Bcc envelope/header behavior. |
| Reliability | Durable/idempotent queues, restart/cancellation races, capacity limits, backups restored in practice, export, deletion and shutdown/migration drills. |
| Privacy | Actual notices/provider list/retention matching deployed behavior; minimal identity evidence and logs. |
| Abuse and operations | Accountable abuse contact, anti-spam controls, incident response, monitoring and support capacity. |
| Independent review | Qualified review of critical design/flows; documented findings and fixes, accurately scoped. |
| Sustainability | Approved ongoing budget, responsible operator, support/abuse workload and capacity to stop enrollment. |

Invite testers gradually after these requirements are met. Explain residual risks and let the trial stop safely. An ordinary browser unit test cannot establish service readiness, audited security, mail deliverability, or full accessibility.

## Gate 4: public service and paid features

Publish a go/no-go decision based on trial evidence, unresolved findings, operating ownership and sustainable funding. Working export/recovery, abuse response and an enabled/tested private security channel must exist. A public launch needs its own review; deploying static demonstration files does not supply that decision.

Paid plans need real entitlement enforcement, clear prices/terms, billing/cancellation/refund behavior, and a reviewed payment provider before charging. Verification remains free and identical across plans. Plan expiry never revokes an otherwise valid verification claim; verification revocation cannot be overridden by payment.

Calendar, cloud files, AI, import, weather and other integrations are outside the current wedge. Adding any requires a specific user need, provider/data-flow review, minimal permissions, explicit consent, tested failure/revocation and approved cost. Stars do not authorize those integrations.

If real-service gates cannot be met, the project can remain a useful public demo. [Current feature scope](FEATURES.md) · [Privacy](PRIVACY.md) · [Threat model](THREAT_MODEL.md).
