# Privacy: what the demo actually does

T-Mail is a public static demonstration of controlled recall and free verification. It is **not a hosted mailbox, personal-identity verifier, or production privacy service**. The GitHub Pages website is public; the mailbox data you type is stored by the app in your browser, not in a T-Mail account. Use fictional information and synthetic filenames.

## Data inventory

| Data or action | Current behavior | Retention or boundary |
| --- | --- | --- |
| Bundled messages | Synthetic example people, addresses, and text are included in source. | Public source files. |
| Mailbox and drafts | Text, recipients including Bcc, folders, labels, formatting, timers, and simulated recall states are saved to `localStorage`. | Retained in this browser until reset/clearing, eviction, or loss of site data. |
| Preferences | Language, appearance, density, signature, membership preview, and supported view settings are saved. | Same browser store; no user account or synchronization. |
| Attachments/photos | The app retains names, declared types, and sizes only. It does not read, upload, preview, scan, or download file bytes. | Metadata persists with its draft/message; filenames can still disclose personal information. |
| Undo | Up to 20 action snapshots may exist in memory. | Not persisted; reload clears history. Completed transitions, recipient opens, recall, and explicit erase clear relevant history as defined by the model. |
| Sending, recall, scheduling | Local model changes only. No recipient, mail server, tracking pixel, or SMTP service is contacted. | Original deadlines persist; overdue simulations are processed when the page runs again. Closed tabs do not send anything. |
| Sample verification | Explicitly simulated status for fictional people; identical badge treatment across plans. | Presentation data only. Membership cannot grant verification. |
| Real domain-check experiment | A separate page creates a DNS TXT challenge and, only after consent and Check DNS, queries Cloudflare. | Challenge and observed proof stay in memory on that page; refresh clears them. They are never restored as trusted localStorage claims. |
| Payments and identity evidence | None accepted. No DigiLocker, PAN, government-ID, billing, or payment SDK is connected. | Do not submit identity documents or payment information. |

## Browser storage is plaintext

The app uses the namespaced key **`tmail-demo:state:v1`**. The versioned schema validates loaded data and limits sizes; unknown fields, real provider claims, attachment bytes, and Undo history are excluded. Corrupt or unsupported data triggers a fallback notice and is not silently overwritten by ordinary autosave. Quota or browser-policy failures leave the current in-memory session usable and show that persistence failed.

**localStorage is not encryption, a secure vault, or a backup.** A person with access to this browser profile, malicious browser extensions, compromised same-origin scripts, or a compromised device may read or alter it. GitHub Pages project paths under the same `username.github.io` origin share browser storage access. The key prefix prevents accidental name collisions; it does not provide security isolation from another application on that origin.

Use the clear/reset control to remove this app's saved mailbox and preferences. It removes the app's key rather than clearing unrelated applications' data. Browser site-data clearing can remove more. Neither mechanism promises secure erasure of browser files, device backups, previously printed copies, screenshots, or data already copied elsewhere. Clearing browser/site data also means the demo cannot recover your drafts.

When another tab saves, the app detects a changed revision and pauses conflicting autosave. Choose to reload the saved version or explicitly retain this tab. This is a small-demo conflict flow, not collaborative editing: localStorage has no atomic transaction spanning separate tabs, and simultaneous writes can still race. Do not use the demo for irreplaceable work.

## Explicit network boundaries

Normal mailbox actions do not upload mailbox content. The browser fetches static assets from GitHub Pages or your local development server. Hosting providers receive ordinary website-request metadata, including network information; the project cannot promise that a host keeps no access logs. See [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

The separate [domain-check page](../demo/verify.html) uses Cloudflare's DNS-over-HTTPS JSON endpoint only after the visitor opts in and clicks Check DNS. Cloudflare receives the queried record hostname and the visitor's network IP. The TXT record itself is public DNS data. The lookup does not include mailbox text, recipient lists, identity documents, cookies, or a page referrer. A result shows an observation of domain control; it is not personal identity or a production credential. See [verification design](VERIFICATION.md), [Cloudflare's endpoint documentation](https://developers.cloudflare.com/1.1.1.1/encryption/dns-over-https/make-api-requests/dns-json/), and [resolver privacy information](https://developers.cloudflare.com/1.1.1.1/privacy/public-dns-resolver/).

Explicit links can open GitHub or a user-added HTTP(S) destination. Browser printing can create files or paper copies outside the application. Spellcheck is off by default; browser spelling services, extensions, keyboard apps, operating-system features, and device backups have separate behavior. No analytics SDK, advertising system, remote font, automatic translation, AI content service, or remote tracking image is part of the demo.

## Recall is an access simulation

The sender can manually simulate an internal recipient opening a message. This does not detect real opens. Selective recall changes eligible local copy states and retains the sender's original record. Bcc remains sender-side metadata; reply helpers exclude it. A replacement is a new draft, never an automatic resend. Real recipient copies, forwards, downloaded messages, and screenshots cannot be recalled by this app.

## Before handling real mail

A future system needs an accurate data map and provider list, defined retention and deletion, account isolation, secure recovery, access logs with minimization, tested backups/export, and a funded operator. Verification claims must be issued and checked by an authenticated backend, bound to an account and method, and support expiry and revocation. Payment cannot buy a result or stronger badge.

The project’s design commitment is not to sell mailbox contents, use them for advertising, or train models on them. That requires implementation, provider agreements, and review before a service exists. We make no claim of end-to-end encryption, zero-access storage, anonymity, compliance certification, perfect security, or a completed independent audit. [Production requirements](../demo/service.html) · [Threat model](THREAT_MODEL.md) · [Launch gates](LAUNCH_GATES.md).
