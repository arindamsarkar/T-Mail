# Local mailbox prototype validation

Date: 2026-12-13. Runtime used: Node.js 24.24.0. Prototype version: 0.2.0.

## Checks completed

`npm test` passed **70 tests** with zero failures:

| Area | Tests | Evidence |
| --- | --- | --- |
| Shipped static application | 1 | Starts the actual local server and walks the HTML/module/style dependency graph. Imported modules are available through the restrictive route allowlist, with no remote asset dependencies. |
| Badge rules | 5 | Verified free and Plus states, equal verification level, paid-but-unverified accounts, membership expiry and verification revocation. |
| Structured formatting | 5 | Rejects executable and credential-bearing URLs, preserves literal text, handles overlapping marks, rebases edited selections and keeps emoji/combining sequences intact. |
| Interface languages | 10 | Nine packs with the same key set and interpolation placeholders, Chinese script precedence, regional/invalid-input fallback, Arabic/Urdu direction, literal interpolation and safe unknown-key handling. |
| Mailbox and drafts | 25 | Immutable bulk actions, folder/label/search semantics, Spam/Trash exclusion and restore, bounded Undo, partial draft saving, metadata-only attachments, recipient review, Bcc handling, scheduling and cancellation, autosave consistency and pending-message lifecycle. |
| Plus send controls | 10 | Free and Plus eligibility, timer boundaries, suspended schedules, domain confirmation, Bcc, mixed recipients, selective recall, replacement drafts, localized counts and safe Undo. |
| Local server | 8 | Security headers, asset types, HEAD, unsupported methods/endpoints, malformed URLs, foreign Host headers, traversal attempts and symlink rejection. |
| Unicode and emoji input | 6 | Exact draft-content preservation, multiple scripts, combining accents, mixed text and grapheme-safe insertion/replacement. |

JavaScript syntax checks and `git diff --check` passed. A static consistency pass found **262 translation keys in each of nine packs**, no missing literal interface keys or interpolation mismatches, no duplicate HTML IDs, and no missing static control/label targets. These checks verify structure and behavior; they do not establish translation accuracy or browser usability.

## Specific regressions covered or corrected

- A scheduled or queued message moved to Spam/Trash loses its timer and cannot later become Sent. Restore returns an editable draft.
- A completed simulated send cannot be recalled through stale Undo history. Undoing a deletion after an expired pending timer returns a draft without restarting a send.
- Drafts/Outbox/Scheduled cannot be moved into ordinary received-mail folders and lose their editing route; labels remain available.
- Autosave preserves recent text when undoing an unrelated action, and does not leave orphan label references after label creation is undone.
- Reply/Reply All/Forward never carry hidden Bcc recipients; Reply All excludes self and duplicates. Received-message search does not index Bcc.
- Adding a skin tone, combining accent or family sequence after text is formatted does not split a grapheme into separate preview segments.
- Independent source review found and corrected the Unread reader/checkbox selection mismatch and a misleading Undo-success notice at the send deadline. This was source-level integration review, not browser execution.
- Closed composer buffers are cleared after their content has been saved or queued. Explicit erasure also clears a matching minimized editor buffer; the print-only DOM is cleared after the browser's print event. This does not promise secure device-memory erasure.

A supplementary local check exercised the app handlers with a simulated DOM and clock across all nine language choices. It covered enabling Plus, moving recipients to Bcc, cancelling during a 120-second hold, sending again, simulating an open, recalling the other internal copy and editing the replacement. This check used a temporary test harness outside the repository. It did not render pixels or exercise native browser events.

## Remaining validation

- **Visual browser testing, interactive end-to-end testing, keyboard/screen-reader review and mobile layout review have not been completed.** The available browser could not reach the local preview. Source inspection and pure-model tests do not replace these reviews.
- The nine translation packs are drafts and need native-speaker review. New detailed help/error copy and emoji descriptions include explicitly marked English text.
- Rich formatting is a text editor plus a structured preview. Per-selection typography, imported HTML, actual MIME generation and recipient-client rendering are not implemented or validated.
- Attachment handling is metadata only. There is no file-content loading, upload, download, scanning, safe document viewer or inline photo rendering to validate.
- Scheduling/snoozing require a running tab, can be delayed by browser throttling, and disappear on refresh/close. There is no durable scheduler.
- Rendering of all scripts and emoji on all devices/input methods has not been tested. Glyph support depends on the browser and fonts.
- No SMTP delivery, real mailbox, identity verification, payments, production authentication or encryption architecture exists to validate.
- No independent security audit has been performed.

Reproduce the automated checks with `npm test`. For human review, run `npm start` and open `http://127.0.0.1:4173`; follow the README walkthrough using fictional text and test files. The [feature map](FEATURES.md) explains local, limited and planned behavior. Passing these prototype checks does not satisfy the [public-launch gates](LAUNCH_GATES.md).
