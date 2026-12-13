# Feature scope: controlled recall + free verification

T-Mail's current experiment has two journeys: recovering from a mistaken send within a controlled system, and showing what verification actually proves. The existing mailbox is a test harness for those journeys. Building a complete Gmail/Yahoo replacement is outside the current scope.

The reference screenshots informed the original control inventory. Their personal messages, addresses, phone numbers, photos, and provider branding are not in this repository. A feature absent from a screenshot does not establish that a provider lacks it.

## Focused capabilities

| Capability | Current implementation | Boundary |
| --- | --- | --- |
| Equal verification badge | Free and Plus use the same badge appearance and meaning; unverified accounts get none. | Fictional sample badges say simulated. Payment cannot establish verification. |
| Domain check | A separate page creates a unique TXT challenge and checks the actual record through Cloudflare after explicit consent. | Domain control only; no personal/legal identity, reputation, mailbox ownership, signed credential, or deliverability assertion. |
| Send cancellation | Simulated Outbox can be cancelled for 10 seconds on Free, or 10/30/60/120 seconds in Plus preview. | No message leaves the app. This is a pre-delivery hold. |
| Selective recall | Plus preview can withdraw selected unopened `@tmail.example` copies for 15 minutes after the original simulated send time. | External, opened, recalled, and expired copies are ineligible. No universal email recall. |
| Replacement draft | Create a separate editable draft for recalled recipients while retaining their To/Cc/Bcc roles. | Review before sending; the original sender record remains. |
| Recipient review | Basic recipient and duplicate checks; Plus preview adds outside-domain confirmation and a move-to-Bcc control. | Bare-address hints, not full RFC validation or real address verification. |
| Persistence | Versioned localStorage saves mailbox, drafts, metadata, timers, settings, and simulated copy states. | Plaintext, one browser/origin, no backup/sync; storage errors and stale-tab conflicts are surfaced. |
| Demo disclosure | Demo ribbons, action labels, and a [production requirements page](../demo/service.html). | Public static hosting is not a real email-service launch. |
| Interaction checks | Keyboard navigation, narrow layout, Arabic/Urdu RTL, and Playwright regression tests are part of the focused work. | See [validation evidence](VALIDATION.md); automated checks do not establish complete accessibility. |

Plus is a free-to-try feature preview in this demo. There is no billing. The plan chosen when queuing determines whether simulated recipient states are created; a Free send does not acquire recall retroactively. Changing the preview plan does not change verification or badge styling.

## Existing supporting mailbox controls

| Area | Included demonstration | Limits |
| --- | --- | --- |
| Views | Inbox, Unread, Starred, Important, Sent, Drafts, Outbox, Scheduled, Snoozed, Archive, Spam, Trash, All Mail, Purchases; categories. | Synthetic/local data; no real classification or spam detection. Supporting controls may be hidden behind the expanded demo view. |
| Organization | Folder/label creation, labels independent of folders, scoped search, checkbox selection, bulk actions, read/unread, stars, importance, move/restore. | No remote sync or large-mailbox indexing. Spam/Trash stay out of ordinary virtual views. |
| Undo and deletion | Up to 20 in-memory history entries; Trash restore; explicit erasure clears history. | No secure device erasure. History is not persisted and cannot rewind a completed send/open/recall. |
| Drafts | To/Cc/Bcc, Unicode subject/body, emoji, partial-recipient autosave, close/save, reopen, minimize, fullscreen. | Drafts persist in plaintext browser storage; no real account or crash-proof guarantee. |
| Formatting | Selection bold/italic/underline/strike and HTTP(S) links; font, size, color, alignment, lists, indent; plain text and clear formatting. | Text editor plus structured preview, not a complete rich-text/MIME editor. Pasted HTML is not executed. |
| Message helpers | Reply, reply all, forward, signature insertion, browser print, draft labels. | Reply/forward helpers omit hidden Bcc. Print can produce copies outside app control. |
| Files/photos | File/image pickers and attachment overview. | Metadata only: no bytes, uploads, inline images, scanning, actual previews, or downloads. |
| Timing | Scheduled sends and snooze with device-time display and cancel/edit paths. | Timestamps persist; due simulations catch up when the page runs again. No background delivery while closed. |
| Preferences | Light/dark/system appearance, density, language, composer settings, optional browser spellcheck, shortcuts and help. | Browser spelling can involve its own provider. Language packs still need human review. |
| Utilities | Metadata size estimate, local newsletter archive organizer, explicit public feedback link. | No actual storage quota or remote unsubscribe; no feedback is submitted automatically. |

Moving an unfinished draft or pending send to Spam/Trash cancels its timer; restoring returns a draft. Pending messages cannot be moved into ordinary Inbox/Archive/custom folders. Folder deletion moves messages to Inbox; label deletion keeps messages. Selection is transient and Undo is session-only, while the current mailbox is persisted.

## Verification is a separate claim

Sample badges demonstrate UI only. The real TXT experiment has its own clearly labeled result, which does not turn the fictional account into a verified person. Its challenge/proof are in-memory only; refresh clears them. A production badge would require authoritative challenges, authenticated account binding, expiry, revocation, and tamper-resistant verification by the service. See [VERIFICATION.md](VERIFICATION.md).

Free and Plus must use the same verification standard and the same badge. A subscription never repairs a failed check, extends a revoked claim, or changes its visual credibility. Membership belongs in separate feature controls.

## Languages and accessibility

The mailbox has nine draft UI packs: English, Hindi, Bengali, Arabic, Urdu, Spanish, French, Simplified Chinese, and Traditional Chinese. Arabic/Urdu use RTL layout; user content retains its own direction and language. Unicode text and emoji support do not imply complete UI translations, SMTPUTF8 delivery, or testing of every input method. The separate domain page has English, Arabic, and Urdu text; longer technical documentation is English. [Language scope](LANGUAGES.md).

Keyboard focus, dialog behavior, contrast, touch targets, overflow, RTL, mixed-direction addresses, reduced motion, and screen-reader meaning need ongoing review. Current test results belong in [VALIDATION.md](VALIDATION.md), not an unsupported accessibility certification.

## Deliberately outside the current experiment

Real mail transport, personal identity/KYC, paid subscriptions, mailbox import, mobile-native apps, calendars/meeting invitations, cloud-drive insertion, secure/expiring viewers, AI assistance, weather, advertising, and a universal email-client feature race are not implemented commitments. A visible concept or requirement is not an active provider connection.

Real sending requires robust SMTP/MIME behavior, authenticated delivery, account isolation, durable queues, recovery, abuse response, funded operations, and independent review. International-address delivery needs transport support beyond Unicode fields: [RFC 6531](https://www.rfc-editor.org/rfc/rfc6531.html). Access revocation cannot erase copies already saved by recipients. Follow the [launch gates](LAUNCH_GATES.md) before handling actual users' mail.
