# T-Mail — Trust Email: feature map

T-Mail is a local email-interface prototype. This document tracks the controls requested from Gmail and Yahoo Mail reference screenshots, plus improvements for the T-Mail experience. **Every pictured option is recorded; that does not mean every option is implemented as a real email service.**

The screenshots were used to identify interaction requirements. Their personal mailbox contents, addresses, phone numbers, photographs, and provider branding are not part of this repository. A feature missing from a screenshot is not evidence that the pictured provider lacks it.

## Reading the status

- **Local:** implemented for fictional messages in this browser tab. Refreshing resets everything.
- **Limited:** a smaller preview or browser-provided behavior; the boundary is stated beside it.
- **Planned:** a requirement recorded for future work. No working service or integration is implied.

The word “Sent” means a simulated state in this demo. No email, invitation, unsubscribe request, payment, identity evidence, attachment bytes, or message content is sent by the application's mailbox actions. GitHub feedback and explicit link navigation can open an external website. See [privacy](PRIVACY.md) for browser/device boundaries.

## Mailbox and organization

| Requested option | Current scope | What remains for a real service |
| --- | --- | --- |
| New message / Compose | Local composer with session drafts. | Authenticated mail submission and delivery. |
| Inbox | Local synthetic mailbox. | Inbound delivery, account isolation, sync, quotas, and durable storage. |
| Unread | Local unread view and read/unread actions. | Consistent state across devices. |
| Starred | Local star toggle and filtered view. | Durable preferences and sync. |
| Important | Local importance toggle and view. | Durable state; any automatic classification needs a separate design. |
| Sent | Local simulated outgoing messages. | Delivery status, bounces, retries, and accurate distinction between accepted and delivered. |
| Drafts | Local save, reopen, edit, and discard. Session autosave does not survive reload. | Durable drafts, conflict handling, recovery, and offline policy. |
| Scheduled | Local future timestamp; Edit cancels the pending simulation and reopens the draft. The tab must remain running. | Durable jobs, time-zone clarity, retries, cancellation races, and restart recovery. |
| Snoozed | Local future timestamp and return to the previous safe folder when due. | Server-side scheduling and cross-device state. |
| Archive | Local organization separate from Trash. | Durable storage and predictable archive/search semantics. |
| Spam / Junk | Local move/restore actions. “Junk” is treated as the same product concept as Spam. | Actual detection, sender blocking, review/appeal, and abuse response. |
| Deleted items / Trash | Local move, restore, and explicit erase from the demo. Erasing clears Undo history; it is not secure device-memory erasure. | Server retention policy, deletion, backup behavior, and recovery guarantees. |
| All Mail | Local view excluding Spam and Trash. | Consistent server search and documented special-folder semantics. |
| Purchases | Local category view using synthetic classification. | Reviewed receipt/order detection, error correction, and privacy controls. |
| Primary / Updates categories | Local category filters. | Consistent and user-correctable classification. |
| Folders / New Folder | Local custom folders and moving messages. Removing a custom folder moves its messages to Inbox. | Persistence, renaming, sync, and migration. |
| Labels / Manage labels / Create new label | Local create, apply, remove, and delete. Labels attach independently of a folder; deleting a label keeps its messages. | Persistence, renaming, nested-label decisions, and sync. |
| Search mail / Search in current folder | Local text search over demo fields, scoped to the selected view. | Server indexing, advanced operators, large-mailbox performance, and encryption/privacy tradeoffs. |
| Checkbox / Select all / Bulk actions | Local selection, organization, and Undo. Select-all applies to the visible filtered list. | Cross-page selection, concurrency, and authoritative server results. |
| Refresh | Updates the current local view and due simulated events; it does not contact a mail provider. Browser reload resets the demo. | Real synchronization, connection status, and error recovery. |
| Account avatar / account menu | Fictional account and badge playground. | Actual sign-in, secure sessions, account switching, recovery, and profile controls. |

Folders answer “where is this message?”; labels answer “what does this message relate to?” A message can have more than one label. Spam and Trash should not unexpectedly reappear in ordinary Starred, Unread, Important, Purchases, or All Mail views.

Unfinished outgoing messages stay in Drafts, Outbox or Scheduled so their edit/cancel controls remain available. They can receive labels, but cannot move into Inbox, Archive or custom folders. Moving them to Spam or Trash cancels pending timers; restoration returns an editable draft. Sent and received messages retain normal folder moves.

## Compose and read

| Requested option | Current scope | What remains or needs care |
| --- | --- | --- |
| To, Cc, Bcc | Local separate fields with basic recipient checks and duplicate reporting. | A complete address parser, delivery validation, correct recipient envelopes, and Bcc privacy in actual MIME messages. |
| Subject and message body | Local Unicode text, mixed scripts, and emoji. | Every device/input method and actual international mail transport remain to be tested. |
| Minimize / reopen | Local composer state remains in the tab. | Durable draft recovery after crashes/reload. |
| Expand / full screen / default full screen | Local composer layout preference. | Broader mobile, focus, and assistive-technology review. |
| Close and discard | Closing saves the local draft; explicit discard moves it to Trash. | Clear persistence and recovery rules in a real account. |
| Send and Send dropdown | Local simulated Send with 10 seconds to cancel on Free and 10, 30, 60 or 120 seconds on Plus. Cancel and edit reopens the draft. | Mail transport. Undo after actual delivery is not promised. |
| Plus recipient review | Before sending or scheduling, confirm outside domains across To, Cc and Bcc. With multiple visible recipients, move all to Bcc and review again. | Reliable directory and domain policy, accessible warnings and private recipient handling. |
| Plus selective recall | Within 15 minutes of simulated delivery, withdraw selected unread copies at the exact domain `tmail.example`. Other domains, opened copies and expired windows are ineligible. | Authenticated, atomic server-side access rules and honest client, sync and offline limits. No universal recall. |
| Plus replacement draft | Create a new draft for all recalled addresses, retaining field privacy, text, formatting and file metadata. Review again before sending. | Real attachment handling, recipient checks and clear version history. |
| Schedule send | Local future date/time selection and open-tab processing. | Time-zone/retry behavior and durable server queues. |
| Attach files | Limited: file name, declared type, and size only. File content is neither read nor uploaded. | Actual uploads, MIME attachment construction, limits, malware handling, previews, and downloads. |
| Insert photo | Limited: image selection is tracked as file metadata, not rendered inline. | Reviewed image decoding, inline MIME content, remote-image policy, and metadata handling. |
| Emoji | Local palette plus normal keyboard/paste input. | Localized descriptions and broader glyph/input-method testing. |
| Bold / italic / underline / strikethrough | Limited: selection-based marks shown in a separate rich preview. | A complete accessible rich text editor and safe MIME/HTML serialization. |
| Font / text size / text color | Limited: safe preview styles for the message. | Full per-selection typography and interoperable email rendering. |
| Left / center / right alignment | Limited: preview paragraph/layout choice. | Rich paragraph-level editing and email-client compatibility. |
| Bulleted / numbered lists | Limited: preview list choice applied to body lines. | Nested lists, complex editing, and interoperable serialization. |
| Indent / outdent | Limited: preview indentation controls. | Paragraph-level rich editing and accessibility review. |
| Insert link | Limited: a text selection can become a safe-protocol link in the preview. No destination reputation check is provided. | Phishing safeguards, clear destination display, and robust imported-HTML handling. |
| Clear formatting | Local reset of preview marks/styles. | Rich editor behavior and preservation of intended plain-text structure. |
| Plain text mode | Local text-only preview option. The underlying typed text stays available. | Actual `text/plain` / `text/html` MIME alternative generation. |
| Signature | Local session signature and insertion. | Account identities, signature sync, multiple signatures, and accessible editing. |
| Print | Browser print interface for local content. A printed/saved copy leaves the app's memory boundary. | Tested print layouts across browsers and a documented handling policy. |
| Spell check | Limited: optional browser/device spelling support. It is not a T-Mail language service. | Reviewed language coverage and clear disclosure of any external spelling provider. |
| Label from composer | Local draft organization using available labels. | Consistent label behavior after sending and syncing. |
| Reply / reply all / forward | Local new draft helpers; Bcc is not copied into replies or forwards. | Standards-compliant headers/threading, attachment-forwarding rules, and full recipient review. |
| Cloud Drive / cloud file insertion | Planned. No Google Drive or other cloud account is connected. | Provider permission review, file access/revocation, billing, and explicit user consent. |
| Confidential / expiring message mode | Planned. No encryption, secure viewer, passcode, or expiring access feature exists. | A reviewed threat model, recipient experience, key/access design, and honest limits on copying. |
| Set up a time to meet | Planned. No calendar is read and no invitation is sent. | Calendar permissions, free/busy disclosure, time zones, conflicts, ICS interoperability, and consent. |

The rich preview intentionally accepts text and a limited formatting model. Pasting a web page does not import its HTML, scripts, external images, or styles. This is a useful prototype boundary; it is not a claim of a complete or independently reviewed HTML email renderer.

## Utilities and settings

| Requested option | Current scope | Future requirement |
| --- | --- | --- |
| Manage storage / usage meter | Limited: estimate of current serialized mailbox data and selected/sample attachment-entry sizes. No purchased quota or cloud storage is provided. | Authoritative server accounting, quota notices, cleanup, export, and retention. |
| Attachments view | Limited: metadata list from local messages, including Spam and Trash until erased. | Actual safe file storage, search, previews, and authorized download. |
| Manage subscriptions | Limited: organize/archive current local messages from a selected synthetic sender. No remote unsubscribe request is made. | Safe List-Unsubscribe handling, authentication, status/error reporting, and user confirmation. |
| Settings | Local light/dark/system appearance, density, composer and signature preferences. Settings reset on reload. | Durable per-account preferences and accessibility review. |
| Help | Local explanations and feature limits. | Maintained support content, accountable support contact, and incident communication. |
| Give feedback | Explicit link to the public GitHub issue tracker; nothing is submitted automatically. | A supported private channel for account-specific help and sensitive reports. |
| Keyboard shortcuts | Local shortcuts with a visible guide and an enable/disable preference. | Full accessibility testing and reliable behavior across layouts/assistive tools. |
| Unlabeled or unclear provider-specific toolbar icons | Planned review. Their precise action is not inferred from appearance alone. | Define the behavior and data access before claiming a matching feature. |
| Weather shown in the reference sidebar | Planned as an optional, low-priority widget. No location is requested. | A justified provider, optional manual location, permission disclosure, and no automatic precise-location collection. |
| Advertising shown in the reference mailbox | T-Mail's demo contains no ad slots or advertising SDK. | Future operating plans must fund the no-mail-advertising commitment. |

## Improvements we are designing into T-Mail

These are requirements for our product, not claims that other mail providers do not offer similar features.

1. **Recover from ordinary mistakes.** Use visible Undo for reversible organization, preserve the prior folder for Trash/Spam restore, and keep the simulated send cancellation window separate from a completed Sent state. The current history is capped at 20 actions. A completed scheduled/send/snooze transition clears it so Undo cannot rewind a completed timer. It is not a permanent audit log or backup.
2. **Review the message before sending.** Keep To/Cc/Bcc separate, reject duplicate recipients, and show reminders for an empty subject/body, an English attachment mention without an attached file, or more than five visible To/Cc addresses. These are limited reminders, not proof that a message is correct or safe. Multilingual reminder coverage is future work.
3. **Make trust understandable.** Show the actual sender address and explain identity status separately from membership. Free verification is proposed to use gray/white styling; the same verification plus paid membership can use blue styling. A paid, unverified account receives no identity badge. The current controls are all simulated and have no effect in Gmail or other providers.
4. **Make privacy behavior inspectable.** Keep the prototype free of advertising, analytics, external fonts, message upload, and persistent storage. Ask explicitly before adding integrations. Show attachment metadata without loading file contents. Never silently send private text to an AI service.
5. **Keep actions understandable without color.** Use text labels, visible states, keyboard focus, and explanations for destructive or limited actions. Provide density/theme controls and reduced-motion behavior. Visual, keyboard, screen-reader, and native-speaker testing remain required.
6. **Separate language promises.** Unicode content, translated controls, browser spelling, and international email delivery are distinct capabilities. Nine draft interface packs and English fallbacks do not constitute complete support for every language. See [languages](LANGUAGES.md).
7. **Explain where control ends.** A local Send preview is not delivery. A cancellation window is not universal recall. An expiring viewer cannot prevent every recipient copy. A badge does not establish that a message is safe.

## Plus preview rules

The Plus toggle is a local demonstration control. It does not authenticate a member. The selected plan at queue time determines whether the simulation creates recipient states. Returning to Free keeps existing timers intact and disables recall and replacement until Plus is enabled again. A Free send never gains recall retroactively. Scheduled messages skip the Outbox delay. The recall clock starts at the intended send time, even if the tab wakes up late.

The sender can simulate a recipient opening a copy. This does not track anyone. A recall changes only the selected unread states and leaves the original sender record in Sent. Opening a copy or recalling it clears Undo history. Undo cannot requeue cancelled mail. Replacement drafts include every recalled address for that original, so check the list again if you recall in several batches.

## Why some features need a separate implementation

Google documents a short cancellation period for Gmail's Undo Send, with selectable durations. That is a useful reference for presenting a time-limited opportunity to cancel rather than promising removal from an arbitrary recipient's mailbox. T-Mail models the local Outbox hold and a separate, limited simulation of internal recall. [Official Gmail Send/unsend help](https://support.google.com/mail/answer/2819488?hl=en).

Google's confidential-mode help explicitly notes that recipients can still photograph or screenshot a message. T-Mail will not label a lock icon as encryption or promise that expiration can erase recipient copies. [Official Gmail confidential-mode help](https://support.google.com/mail/answer/7674059?hl=en).

International email addresses need transport capabilities beyond Unicode input fields. T-Mail has not implemented SMTPUTF8 or any mail transport. [RFC 6531](https://www.rfc-editor.org/rfc/rfc6531.html).

Browser spelling can use an external service. Chrome's documentation distinguishes Basic and Enhanced spell check; the latter sends text to Google. T-Mail's spelling control must expose that provider boundary. [Official Chrome spelling help](https://support.google.com/chrome/answer/12027911?hl=en).

## Delivery order and acceptance

| Stage | Exit evidence |
| --- | --- |
| Local prototype | Core folders, composition, recipient safeguards, reversible actions, Unicode behavior, and simulated timing are exercised with synthetic data. The status map matches actual code. Visual/accessibility and native-language gaps are recorded. |
| Real email foundation | Authenticated accounts, reviewed storage/rendering, SMTP delivery and reception, durable queues, abuse controls, backups, export/deletion, funding, and independent review meet the [launch gates](LAUNCH_GATES.md). |
| Optional integrations | File, calendar, confidential-access, import, and other providers have reviewed permissions/data flows, tested errors/revocation, clear costs, and an understandable recipient experience. |
| Membership | The verification method is defined and reviewed; paid styling cannot elevate its assurance. Terms, cancellation, payment processing, and accessibility are implemented before charging. |

Source code and focused checks are reviewable in the repository. See [validation](VALIDATION.md) for what was actually run and what still needs human/browser review. A working demo, stars, or a green test run is not evidence that the real-service stages have been completed.
