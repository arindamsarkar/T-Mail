# Threat model

Status: initial design record. The implemented scope is a local interface demo using synthetic messages. There is no real identity verification, account system, payment service, or mail delivery. This document identifies what must be considered before adding those capabilities; it is not a completed security assessment.

## Scope and trust boundaries

**Current demo:** bundled sample data and user-entered fictional text are rendered in a browser. A local static server serves files. Demo state, draft signatures, attachment metadata, queued timestamps, and up to 20 Undo snapshots exist in memory and reset on refresh. No file bytes are read or uploaded. A visitor can edit their own JavaScript state, so a demo badge is never evidence of identity.

**Future service:** a browser, account API, verification provider, mail processing workers, mailbox storage, backups, administrators, billing provider, and other email providers would form separate trust boundaries. Their design and access controls have not been implemented.

Assets that need protection in a future service include message bodies and attachments, recipient lists, routing metadata, account credentials, recovery material, verification records, payment references, server keys, and the integrity of a displayed badge.

Potential adversaries include spammers, credential thieves, malicious senders, abusive account holders, compromised dependencies or hosts, a compromised verification provider, and malicious or compromised operators. Accidental deletion, configuration mistakes, and provider failure also matter.

## Threats and planned treatment

| Threat | Current scope | Required work before handling real users |
| --- | --- | --- |
| Sender text executes script | The demo renders message text as text rather than trusted HTML. | Review rendering paths; isolate and sanitize HTML mail; test attachment and link handling. |
| A pasted message or formatting selection injects active markup | The composer accepts text and builds a limited formatting preview. It does not accept pasted HTML as trusted email markup. | Review any future HTML/MIME parser, link sanitizer, attachment preview, and rich text serialization; maintain adversarial rendering tests. |
| A selected file or file name triggers code or leaks data | Only name/type/size metadata are used; no file content is loaded, previewed, scanned, or uploaded. | Review storage, MIME handling, size limits, executable content, malware scanning, permissions, and metadata disclosure before actual attachments. |
| A link creates false confidence | Links are user-authored preview content, not checked for reputation or authenticity. | Display destination domains clearly, isolate navigation, reject unsafe schemes, and account for deceptive Unicode and redirects. |
| Bcc recipients become visible through a reply or forward | Drafts keep To/Cc/Bcc separately; helper-generated replies and forwards omit the original Bcc list. | Test real envelope/header generation, per-recipient delivery, logs, exports, quoted content, and sharing permissions. |
| Undo or deletion restores more data than expected | The in-memory mailbox keeps at most 20 action snapshots; Trash and Undo are reversible actions, not secure erasure. | Define deletion and retention semantics across devices, caches, queued work, backups, and audit records. |
| Scheduled mail sends twice, disappears, or sends after cancellation | There is no mail transport. Local timers only move simulated messages between views while the tab is running. | Implement durable queues, idempotency, cancellation races, time zone display, retries, recovery, and observable delivery status. |
| A browser spelling service receives message text | Spell check is controlled by browser/device settings and can involve an external provider. | Make opt-in and provider boundaries clear; do not market a browser-provided feature as guaranteed offline processing. |
| Remote image reveals a message was opened | Demo messages have no remotely loaded content. | Block remote content by default; explain proxying and any remaining metadata exposure. |
| A paid account buys apparent trust | Demo badge state separates verification from membership. | Enforce the distinction on the server; test expiry, revocation, account recovery, and refunds. |
| Someone copies a badge into a name or message | The prototype is a UI demonstration only. | Reserve a distinct trusted UI area, always show the actual sender address, and do not infer trust from text or an image. |
| Verification is forged, stale, or attached to the wrong person | All demo verification is simulated. | Select and assess the proofing method; bind the result to the correct account; document expiry, changes, appeals, and revocation. |
| A verified account is taken over | No real accounts exist. | Add strong authentication, secure sessions, recovery review, device/session revocation, and abuse monitoring with limited data. |
| Identity evidence leaks | No evidence is accepted. | Minimize collection; assess verifier retention and access; avoid document retention where possible; define deletion and incident handling. |
| An operator or host reads private mail | No hosted mailbox exists. | Document administrator and provider access, key ownership, encryption boundaries, and audited privileged operations. |
| Logs or backups retain private data unexpectedly | No mailbox storage or backup system exists. | Redact logs, restrict access, set retention and rotation, encrypt backups, and test restoration and deletion behavior. |
| SMTP abuse damages recipients and domain reputation | Demo cannot send or receive mail. | Prevent open relay, restrict signup and sending, validate sender authorization, detect abuse, and staff an abuse response process. |
| Spoofed mail impersonates another domain | Demo messages are fictional. | Evaluate SPF, DKIM, DMARC, alignment and forwarding behavior; distinguish authentication signals from identity and safety. |
| Encryption claims exceed actual protection | No cryptographic privacy feature is claimed. | Publish the threat model and key/recovery design; review transport security and any content encryption separately. |
| Outages or storage failure lose mail | No production data exists. | Exercise recovery, queue durability, capacity limits, monitoring, incident response, export, and shutdown procedures. |
| Dependency or release compromise ships malicious code | Demo has no third-party runtime dependency. | Review source and dependencies, protect repository and release access, and document a repeatable release process. |

These future controls are requirements to design and validate, not features available now. A test suite checks only the behavior it covers and does not replace a security review.

## Badge invariants

1. Payment alone must never create a verification result.
2. Free and paid users must use the same defined identity verification standard.
3. A valid verification result with no active paid membership produces gray/white styling.
4. A valid verification result with active paid membership permits blue styling.
5. Revoked, expired, missing, or invalid verification produces no identity badge, regardless of membership.
6. Verification and membership must be described separately in accessible text, not only by color.
7. Changing a display name or recovering an account must not silently carry over an identity claim that is no longer justified.
8. A badge must not imply that a message is safe, that the sender is reputable, or that another email provider has endorsed the sender.

Only simulated UI state exists today. Future server-side enforcement, tamper resistance, expiry, recovery, and proofing are not implemented.

## Deliberate limitations

A local browser or device compromise can expose anything entered on that device. A recipient can save or forward a message. Ordinary mail routing reveals metadata to systems that handle delivery. A verified person can still behave dishonestly. These are not solved by a badge or an open-source license.

Before choosing a real architecture, maintainers must record who can access plaintext, which metadata is required, how recovery works, how abuse is handled without disproportionate surveillance, and which threats remain outside the protection offered.

The full [feature status map](FEATURES.md) separates these local demonstrations from planned mail-service capabilities.

Changes involving real users, identity evidence, remote requests, authentication, mail parsing, persistent storage, or payment processing must update this document and [the privacy record](PRIVACY.md). Progression to a hosted service follows [launch gates](LAUNCH_GATES.md).
