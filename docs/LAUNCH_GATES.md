# From community interest to a public service

TMail — Trust Email starts with a public repository. The public-repository plan lets people inspect the concept, try the local demo, suggest improvements, and decide whether they want it to exist. **If stars and useful feedback show strong interest, we intend to work toward a hosted public beta after the readiness gates below are met.**

A star is an expression of interest. It is not a security review, proof of product demand, a funding commitment, or a guarantee of launch. We have not set a launch date or automatic star threshold. No payment, identity-document collection, or public mailbox signup is open in this prototype.

## Gate 1: useful, honest prototype

The current scope is a local demo. Before expanding it:

- Make the synthetic nature of messages, verification, membership, and sending clear in the UI and README.
- Verify that normal demo interactions do not send entered data to external services or retain it after refresh.
- Test the free/paid badge rules, including a paid but unverified account.
- Keep the [screenshot feature map](FEATURES.md) accurate. A visible control is not evidence that delivery, encryption, identity proofing, or an external integration works.
- Exercise compose, To/Cc/Bcc, drafts, organization, Trash/restore, Undo, search, and simulated scheduled transitions with fictional data.
- Explain that simulated sending, scheduling, snoozing, signatures, and draft autosave last only for the current page session.
- Check narrow-screen layouts, keyboard interaction, focus handling, contrast, RTL, input methods, and the actual meaning of each translation. Code tests alone do not establish accessibility or all-language coverage.
- Collect feedback about a concrete need: what problem this service would solve and why someone would use it alongside their current email.
- Record limitations and accept contributions without requesting private mail or identity evidence.

Feedback quality, repeat use, and contributor interest matter alongside stars. Any later milestone should state its purpose and evidence rather than promising safety from a popularity target.

## Gate 2: architecture and operating decision

Before inviting anyone to use real email:

- Choose a maintainable mail stack and write an architecture and deployment plan. Review dependencies and their licenses.
- Decide whether identity proofing is justified, what precisely a badge means, and whether a less intrusive alternative can meet the need.
- Assess verification methods, false results, accessibility, appeals, revocation, evidence handling, and cost.
- Specify authentication, recovery, authorization, message rendering, storage, encryption boundaries, and key management.
- Publish the data inventory, provider list, hosting region, retention periods, deletion behavior, and actual privacy notice.
- Establish the operator's responsibilities and review applicable privacy, security, consumer, and identity-verification requirements.
- Produce a funded operating plan for domains, mail infrastructure, backups, monitoring, abuse handling, verification, support, and incident response.

The repository and local demo can be built without a paid infrastructure purchase. A reliable hosted mail service has continuing costs. Free verification for users is a product goal, not a claim that verification costs the operator nothing. Prices and storage quotas are not committed.

## Gate 3: controlled private beta

This gate remains unmet until there is implementation evidence:

- Authentication, account recovery, access isolation, and badge enforcement have been reviewed and tested.
- Mail submission is authenticated, the system is not an open relay, and signup/sending limits and abuse response work.
- SPF, DKIM, DMARC, reverse DNS, and transport-security decisions are configured and tested for the selected stack.
- Mail routing, bounces, retry queues, provider rejection, and delivery failure are observable. Inbox placement is never guaranteed.
- Message rendering and attachments have a reviewed safety design, including MIME parsing, sanitized HTML, link destinations, remote images, file-size limits, and malicious content.
- To/Cc/Bcc produce the correct headers and recipient envelopes; replies and forwards do not expose hidden recipients.
- Scheduled delivery uses durable, idempotent jobs with tested cancellation, retry, time-zone, and restart behavior. Undo is accurately described as a pre-delivery cancellation window, never guaranteed recall from another person's mailbox.
- Internationalized address support and failure paths are tested against the selected SMTPUTF8-capable stack and receiving systems. Unicode text fields alone are insufficient.
- Subscription removal uses a reviewed, authenticated mechanism with clear consequences; a local archive rule must never be presented as a successful remote unsubscribe.
- Backups restore successfully, export works, and deletion behavior matches the published retention policy.
- An incident drill and shutdown/migration drill have been completed; an accountable operator can respond.
- A private vulnerability reporting channel is enabled, tested, and published.
- A qualified reviewer independent of the feature implementation has assessed the design and critical flows; material findings have been addressed.

Invite testers gradually, disclose residual risks and known limitations, and make it clear they should retain an established email account for critical use. The beta must be able to stop new enrollment if capacity, abuse, or safety problems appear.

## External integrations have separate gates

Cloud file providers, meeting scheduling, calendar access, confidential-message access controls, import/migration, push notifications, and any AI assistance are tracked in [FEATURES.md](FEATURES.md). None are activated by the local prototype.

Each integration needs a concrete data-flow review, minimal permissions, cancellation/revocation behavior, visible provider disclosure, error handling, and an approved operating budget. An integration that sends mail or invitations needs explicit user intent at the action. An expiring link must explain what access it can revoke and what recipients can still retain. AI assistance must never silently send private message content to a provider.

Repository stars do not authorize collecting addresses for a waitlist, requesting identity documents, billing users, or enabling third-party integrations.

## Gate 4: public beta decision

Public availability requires evidence from the private beta, working export/recovery, sustainable support and funding, acceptable abuse controls, and a review of unresolved security findings. Publish the scope and date of reviews accurately; do not label the service "audited" without a real, documented audit.

Maintainers should publish a go/no-go decision explaining readiness, remaining limitations, and operational responsibility. Stars cannot override a failed readiness gate. Paid plans should start only after terms, billing behavior, cancellation, and the separation between verification and membership are implemented and reviewed.

If a gate cannot be met, the project can remain a useful local prototype and design resource. Community enthusiasm does not justify collecting sensitive data before we can protect and support it.

## Evidence to maintain

| Area | Evidence needed before launch |
| --- | --- |
| Demand | Specific use cases, repeated tester feedback, interest from contributors, and stars interpreted as interest only. |
| Privacy | Actual data map, provider review, retention schedule, export/deletion tests, and notice matching behavior. |
| Security | Threat-model review, meaningful tests, independent review findings and their disposition. |
| Reliability | Recovery and restore results, delivery monitoring, operational ownership, and capacity limits. |
| Verification | Defined method and meaning, minimized data, revocation/appeal behavior, and equal treatment across plans. |
| Sustainability | Budget and responsibility for infrastructure, support, verification, and abuse response. |

No row is a declaration that the requirement has already been met. Record dated evidence as the project develops.
