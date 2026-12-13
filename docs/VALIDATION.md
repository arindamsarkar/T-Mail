# Initial prototype validation

Date: 2026-12-13. Runtime used: Node.js 24.24.0.

## Checks completed

`npm test` passed **27 tests** with zero failures:

| Area | Evidence |
| --- | --- |
| Badge rules | Verified free and Plus states, equal verification level, paid-but-unverified accounts, membership expiry, and verification revocation. |
| Interface languages | Eight locale packs with the English key set, regional fallback, invalid-input fallback, Arabic/Urdu direction, literal interpolation, and safe unknown-key handling. |
| Local server | Asset responses, security headers, HEAD requests, unsupported endpoints, invalid URLs, foreign Host headers, traversal attempts, and symlink rejection. |
| Unicode and emoji | Exact draft-content preservation, multiple scripts, combining accents, mixed text, complete emoji sequences, and insertion/replacement at grapheme boundaries. |

JavaScript syntax checks passed. A separate static consistency check found 119 translated interface keys in each of eight packs, with no missing literal UI keys or placeholder mismatches. These checks verify structure and behavior; they do not establish translation accuracy.

## Remaining validation

- Visual browser testing, keyboard and screen-reader review, and mobile layout review have not been completed. The available browser could not reach the local preview.
- Translations are drafts and need native-speaker review. Emoji picker names are currently English.
- Rendering of all scripts and emoji on all devices has not been tested; glyph support depends on browser and fonts.
- No live mailbox, SMTP delivery, identity verification, payments, production authentication, or encryption architecture exists to validate.
- No independent security audit has been performed.

Reproduce the automated checks with `npm test`; inspect the interface with `npm start` and open `http://127.0.0.1:4173`. Use fictional text only. Future contributions should update evidence when behavior changes. Passing these demo tests does not satisfy the [public-launch gates](LAUNCH_GATES.md).
