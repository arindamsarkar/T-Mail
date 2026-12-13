# Threat model

This is an evolving design record for a public static demo, not a completed security assessment. T-Mail has no actual mailbox accounts, personal-identity proofing, payments, or email delivery. Current work focuses on controlled recall and free verification with clearly limited claims.

## Current trust boundaries

The page source and synthetic samples are public. Fictional mailbox text, recipients, attachment metadata, settings, and simulated state are persisted in plaintext localStorage; temporary Undo history remains in memory. Any script on the same origin can potentially access that storage. A project path on GitHub Pages is not an origin-isolation boundary. User/device/browser compromise and same-origin script compromise can expose or change all demo data.

The separate verification page keeps a random DNS challenge and result in memory. With explicit consent it sends the record hostname to Cloudflare's public DNS resolver. DNS records are public; the resolver observes the request and network IP. A visitor controls their browser, so its displayed success is not a server-issued identity or account credential. No genuine provider proof is trusted from localStorage.

Static hosting, source dependencies, the user's browser, extensions, keyboard/spellcheck services, explicit external links, and printing create separate boundaries. The app has no mail-server, database, payment-provider, or government-ID connection.

## Risks and present treatment

| Risk | Present boundary or mitigation | Work still needed |
| --- | --- | --- |
| Stored or pasted text executes code | Safe DOM/text rendering and bounded structured formatting; imported HTML is not accepted as trusted markup. | Continue adversarial tests; real MIME/HTML parsing needs a reviewed design. |
| Shared browser or same-origin code reads drafts | Explicit plaintext-storage disclosure, namespaced key, scoped clear/reset, no file bytes. | Production isolation, authenticated access, encryption/key design; a namespace is not access control. |
| Corrupt, forged, oversized or stale stored state | Versioned whitelist, size limits, clean reconstruction, no persisted Undo or real trust proofs, conflict/error notices. | No collaborative transaction guarantee; simultaneous tabs can race. Real service needs authoritative concurrency. |
| A badge is bought or forged | Same appearance and verification meaning across plans; unverified has no badge; samples say simulated. | Server-enforced proof method, account binding, expiry/revocation, key management and independent verification. |
| DNS success is mistaken for personal identity | Result says domain control and explains exclusions; no ID documents accepted. | Decide whether identity proofing is necessary; assess provider, evidence minimization, false results and appeals before KYC. |
| Stale/replayed DNS claim | New random challenge, exact response matching, bounded expiry/freshness, no persistent trusted result. | Backend issuance, account/nonce binding, abuse limits, rechecks and revocation; browser-only results remain forgeable. |
| DNS provider learns private information | Explicit lookup consent and fixed resolver endpoint; no mailbox content in request. | Provider/retention review for a service; public hostname and client IP remain visible to the resolver. |
| “Recall” implies removal from arbitrary inboxes | Only eligible simulated internal copy states change; external/opened/expired states are ineligible. | Authenticated atomic access revocation in a controlled service; downloaded/forwarded/offline copies and screenshots remain outside control. |
| Refresh grants a new recall window | Original queued timestamps persist; due processing uses the intended send time. | Server clock, durable idempotent queue, cancellation/open/recall race tests. Local device time is user-controlled. |
| Bcc leaks in reply or replacement | Separate recipient fields; reply helpers exclude hidden Bcc; replacements retain original field roles. | Real SMTP envelope/header, logs, exports and per-recipient isolation review. |
| Undo or deletion unexpectedly revives content | Undo is capped and unpersisted; completed timing/open/recall events clear history; reset is scoped. | Retention/deletion across server replicas, backups, caches and exports. No secure-erasure claim. |
| Files cause leakage or code execution | Only names/types/sizes are retained; no file bytes read/uploaded/previewed. | Reviewed MIME decoding, file authorization, size controls and malware handling before attachment support. |
| External content tracks visitors | No remote images, analytics, hosted fonts or automatic translation/AI request in mailbox flows. | Explicit disclosure for any future integration; hosting and browser services have their own behavior. |
| A release or test dependency is compromised | Runtime remains free of third-party libraries; browser testing adds development dependencies. | Lockfile review, pinned CI actions, least-privilege workflows, protected maintenance access. |

## Badge invariants

1. Verification is free to the user and cannot be purchased. Operator/provider costs still need funding.
2. Free and Plus have the same badge appearance, meaning, and verification standard.
3. Membership controls features; it neither creates nor upgrades a verification result.
4. A domain-control observation is labeled as such, not described as legal identity or proof of a safe message.
5. Missing, expired, revoked, or invalid claims never become verified through subscription status or stored browser flags.
6. Genuine claims must be bound to an authenticated account, a precise method, an issuer, and an expiration/revocation policy before a service trusts them.
7. Status needs readable text and a trusted UI region; a copied symbol in a sender name is not a claim.
8. No badge automatically appears in Gmail/Outlook or implies their endorsement.

## Before real user data

A future design must address account takeover and recovery, cross-account access, malicious senders, administrators/hosts, key theft, backup/log retention, open-relay abuse, phishing, forged domains, outages, provider failure, and incident/shutdown response. Specify who can read plaintext and metadata and how access is audited and revoked.

Do not invent cryptography or equate TLS, storage encryption, and end-to-end encryption. Search, spam handling, recovery, external SMTP recipients, and metadata create tradeoffs that need a concrete architecture. A recipient may retain a copy; a verified person can still act dishonestly.

Tests are evidence for the paths they execute, not a security audit. Significant changes to persistence, providers, verification, mail handling, or authentication must update this record and [PRIVACY.md](PRIVACY.md). [Launch requirements](LAUNCH_GATES.md) remain separate from publication of the static demo.
