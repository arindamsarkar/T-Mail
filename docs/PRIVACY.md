# Privacy: current behavior and future commitments

T-Mail — Trust Email is an early, local interface prototype. **It is not a hosted email service, an identity verification provider, or a production privacy product.** This document describes the demo and the requirements we intend to meet before handling real mail. It is not a privacy policy for a live service.

## What the demo does today

| Area | Current behavior |
| --- | --- |
| Inbox | Uses fictional example messages bundled with the source. |
| Compose and sending | Keeps drafts and simulated Outbox/Sent messages in browser memory. Nothing is delivered to a recipient. |
| Plus send controls | Check typed domains locally, including Bcc. Simulated copy states stay in the sender’s tab. Only a manual demo action simulates a recipient opening mail. No receipts, tracking pixels, domain lookups or recall requests are sent. Replacement drafts preserve hidden recipients in Bcc. |
| Schedule and snooze | Store timestamps in memory and process due changes while this tab runs. They do not work after the tab is closed or survive refresh. |
| Attachments and photos | Keep selected file names, declared types, and sizes in memory. The app does not read file contents, upload, scan, open, or download them. |
| Formatting and signatures | Keep text, selection marks, and display preferences in memory. Formatting is a local preview, not a MIME email renderer. |
| Folders, labels, subscription controls | Organize fictional/local messages only. A subscription action does not contact a sender or unsubscribe an address. |
| Undo | Reversible mailbox actions retain up to 20 prior state snapshots in this tab. These can include earlier draft text and attachment metadata. Completed timers, simulated recipient opens and recalls clear the history. |
| Verification | Uses a demonstration control. No identity check takes place. |
| Membership | Uses a demonstration control. No payment takes place. |
| Persistence | The app does not use cookies, localStorage, IndexedDB, or a database. Refreshing resets its state, including drafts, queued actions, settings, and signature. |
| External services | No analytics, remote fonts, tracking pixels, identity providers, or payment SDKs are integrated. |
| Server | A local server delivers the demo's static files. It is not a mailbox or SMTP server. |

Run the demo on your own computer and use fictional data only. File names can also contain personal information; use synthetic test files. The browser requests the HTML, CSS, and JavaScript files from your local server. App controls do not upload messages or identity information. Your browser, extensions, operating system, and any server you choose to host the files on have their own behavior; this repository cannot make privacy promises on their behalf.

Publishing or downloading this repository involves GitHub. Stars, issues, pull requests, and your GitHub profile are handled under [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement), separately from the local demo. Do not put real messages, identity documents, recovery codes, or credentials in issues or pull requests.

### Explicit actions and device settings

Printing uses the browser's print interface and can create a paper or saved PDF copy outside the demo. Opening a link or choosing the GitHub feedback link leaves the local app and is subject to the destination's policies. No feedback message is submitted automatically.

Spell check is optional and uses the browser or device's own settings. It is not an offline proofreading service supplied by T-Mail. For example, [Chrome's basic spell check does not send entered text to Google, while Enhanced spell check does](https://support.google.com/chrome/answer/12027911?hl=en). Operating-system keyboards, browser extensions, browser translation, printing services, and device-level sync remain outside the application's control.

The session storage display estimates serialized mailbox data and selected/sample attachment-entry sizes. It excludes Undo snapshots and browser/runtime overhead. The attachment browser includes metadata in Spam and Trash until erased. It is not a measurement of browser process memory, a hosted storage allowance, or evidence that attachment bytes have been stored.

Moving an item to Trash or discarding a draft is an application action, not a secure-erasure operation. The Undo history can retain earlier state until it is replaced, explicitly cleared by an action, or the page is refreshed. Refreshing clears application state; the project does not make claims about forensic erasure from device memory or browser crash recovery.

Repository checks run separately in GitHub Actions and download their tooling. The absence of external application requests describes interactions with the local demo; it does not describe GitHub, developer-tool installation, or a separately hosted copy of the files.

## Privacy requirements for a future service

These are proposed launch requirements, **not implemented protections**:

- Collect the minimum information needed for each feature, and explain its purpose before collection.
- Do not sell or rent mailbox contents or identity information, or use private mail for advertising profiles or model training.
- Publish a data inventory covering mail, addresses, delivery metadata, account records, verification results, billing records, support requests, and security logs.
- Document which staff and providers can access each category, under what conditions, and how privileged access is reviewed.
- Set specific retention periods for each data category. Explain deletion delays, backup retention, and any required exceptions before a user signs up.
- Provide usable mail export, account deletion, and a shutdown or migration plan. Test these operations rather than treating them as policy text alone.
- Keep message bodies, attachments, passwords, recovery secrets, and identity evidence out of ordinary application logs and monitoring tools.
- Block remote email images by default and make loading them an informed choice. Review HTML email rendering and attachments before supporting them.
- Publish an incident contact, response process, and a way to notify affected users. Review applicable obligations before accepting real accounts.

Hosting locations, vendors, retention periods, support processes, and operating costs remain undecided. Before a beta, we must publish a service-specific notice describing the actual implementation and have the relevant privacy and legal requirements reviewed. No compliance certification is claimed.

## Identity verification needs its own privacy design

Verifying an email address, enabling two-factor authentication, paying for a plan, and proving a person's identity are different things. The future badge needs an explicit verification method, evidence standard, validity period, and revocation process. [NIST's identity proofing guidance](https://pages.nist.gov/800-63-4/sp800-63a.html) is a reference for understanding that distinction; this project does not claim conformance or a NIST assurance level.

The method, provider, legal basis, accessibility, cost, and minimum necessary data have not been selected. **Do not submit Aadhaar, passports, selfies, or other identity evidence to this project.** We should first determine whether the intended benefit can be achieved without retaining identity documents. If an external verifier is used, its data handling and deletion practices must also be evaluated and disclosed.

The intended public badge would disclose a clearly defined verification status, not publish the underlying documents or private identity attributes. Free and paid users must meet the same verification standard. Verification being free to the user does not mean providing it has no operating cost.

## A badge has limited meaning

- Gray/white: the account has passed the defined verification process.
- Blue with a subtle glow: the account has passed the same process and has an active paid membership.
- Unverified: no identity badge, even if a paid membership is active.
- Expired membership: gray/white if verification is still valid.
- Revoked or expired verification: no identity badge on either plan.

These rules describe a proposed product; all badges in the current demo are simulated. A future verified identity would not prove that a message is honest, safe, or free from scams. Paid membership must not imply stronger verification. An account may be compromised after verification. The badge belongs to this application's interface and must not be marketed as an official Gmail or Outlook badge.

## Limits we must explain honestly

TLS for a connection and encryption of a server disk do not by themselves establish end-to-end encryption. SMTP transport security protects connections between mail systems, and a mail system receiving a message can still process it; see [RFC 8689, especially its discussion of bad-actor mail transfer agents](https://www.rfc-editor.org/rfc/rfc8689.html#section-8.3).

An eventual service must explain what its operators can read, what routing metadata remains available, and what happens when mail leaves for another provider. Recipients can retain or forward their copies. Account deletion cannot erase mail already delivered to someone else. Encryption, key management, account recovery, spam handling, and search require an explicit design and review.

We do not claim end-to-end encryption, zero-access architecture, anonymity, an independent audit, guaranteed inbox delivery, or complete security. Open source makes review possible; it is not proof that a hosted deployment is secure.

See the [feature status map](FEATURES.md), [launch gates](LAUNCH_GATES.md), [the threat model](THREAT_MODEL.md), and [security reporting](../SECURITY.md).
