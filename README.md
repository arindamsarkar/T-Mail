# T-Mail — Trust Email

### A multilingual mailbox with free verification as a design goal and optional Plus send controls.

**T-Mail (Trust Email)** is an open-source mailbox demo with nine interface previews, Unicode and emoji support, and simulated verification badges. Try cancelling a send, catching an outside address or recalling an unread T-Mail copy. The proposed Plus membership adds controls for handling mistakes. Everyone would use the same identity check, regardless of membership.

**Stage: local concept demo.** There is no hosted email service, real account registration, identity verification, payment processing, or working mail backend in this repository. All people, addresses, messages, and verification states in the demo are fictional. No security audit has been completed.

T-Mail is the current working name. Final branding is still being refined.

## Help decide what comes next

**If this idea gets a strong community response through genuine GitHub stars, useful feedback, and contributors, we plan to work toward a public beta.**

A star tells us you are interested. A working demonstration, experienced reviewers, and a sustainable operating plan tell us whether we are ready. Public launch will also require the [launch gates](docs/LAUNCH_GATES.md): a documented privacy design, security review, abuse controls, recovery and backup tests, email delivery testing, and a budget for ongoing operations. **Stars alone will not trigger deployment. There is no promised launch date.**

- Star this repository if you want to follow its development.
- Open an idea or feedback issue describing a problem you would want this service to solve. Feedback is public: do not share private emails, identity documents, or contact details.
- Try the local demo and report usability problems.
- Help review privacy, accessibility, verification design, and future mail architecture.

We do not buy stars, offer verification in exchange for stars, or treat popularity as proof of safety.

## Run the demo locally — no account or paid service required

Use a maintained **Node.js 22 or newer** installation. The project has **zero third-party runtime or development dependencies**.

```bash
git clone https://github.com/arindamsarkar/T-Mail.git
cd T-Mail
npm start
```

Open **http://127.0.0.1:4173** in your browser. Stop the local server with **Ctrl+C**.

If you downloaded the ZIP, extract it, open a terminal in the folder containing `package.json`, and run `npm start`. There is no `npm install` step.

### Try Plus with a fictional email

Choose **Try Plus · demo** below Compose, then enable the preview in the dialog. No payment or identity check is required. Choose **Try a sample draft** to address two T-Mail recipients and one external recipient.

1. Select **Send demo** and review the outside domain. You can move the whole list to Bcc and review the draft again. Confirm the domain to continue.
2. While the message waits in Outbox, **Cancel and edit** returns it to the editor. To test recall, let the countdown finish instead.
3. In Sent, choose **Recall · demo**. Use **Simulate opening** for one T-Mail recipient. Only the other T-Mail copy remains eligible for recall.
4. Recall the selected copy, then choose **Edit a replacement**. Check the recipient list before sending again. The original stays in Sent.

| Local control | Free | Plus preview |
| --- | --- | --- |
| Cancel an immediate send in Outbox | 10 seconds | 10, 30, 60 or 120 seconds |
| Recipient validation, duplicate checks and manual Bcc | Yes | Yes |
| Outside-domain confirmation and one-click move to Bcc | — | Yes |
| Selective recall after simulated delivery | — | Unopened `@tmail.example` copies for 15 minutes |
| New draft for just the recalled addresses | — | Yes, with To, Cc and Bcc preserved |
| Verification standard | Same | Same |

**Recall has limits.** The demo changes the status of a fictional recipient copy in this tab. It cannot retrieve real messages from Gmail, Outlook or any other mailbox, detect actual opens, or erase screenshots. No message leaves the demo. Refreshing clears all changes.

### Mailbox feature scope

The feature plan incorporates the mailbox and composer controls in the reference screenshots. It does not assume a provider lacks a feature just because a screenshot does not show it. The [complete feature map](docs/FEATURES.md) records current behavior, limits, and requirements for a future service.

| Area | Local demo scope | What still needs a real service |
| --- | --- | --- |
| Mailbox organization | Inbox, Unread, Starred, Important, Snoozed, Sent, Drafts, Scheduled, All Mail, Purchases, Archive, Spam and Trash; categories; custom folders and labels | Durable storage, syncing, automatic classification and reliable filtering of real mail |
| Everyday actions | Search, select messages, bulk organization, Undo and Trash restore; reply, reply all and forward drafts | Receiving mail, conversations across devices and delivery |
| Composer | To/Cc/Bcc, Unicode subjects and messages, emoji, formatting preview, plain text, links, signature, session drafts and composer display controls | MIME generation and tested recipient/formatting compatibility |
| Sending and reminders | Clearly labeled send, cancellation, schedule and snooze simulations | Server queues, delivery retries, background scheduling and time-zone handling across devices |
| Files and storage | Local attachment names/types/sizes, attachment overview and estimated session data size | File bytes, safe previews, malware handling, upload/download and actual account quotas |
| Settings and help | Appearance, density, shortcuts, language selection, local help and a public GitHub feedback link | Real account management, billing, support and service health |
| Connected tools | Requirements for cloud files, calendar meetings, secure access-controlled messages and real subscription management | Integrations, explicit permissions, privacy design and backend implementation |

The interface makes the simulation visible: **Send does not contact a recipient**. Scheduling and snoozing advance only while the demo tab can run; background tabs may delay timers. Closing or refreshing the page clears the session, including drafts and pending actions. The storage estimate is not a server quota or a measurement of total browser memory.

### Useful improvements to try

- Recover from accidental actions with Undo and Trash restore.
- Review To/Cc/Bcc and draft warnings before a simulated send; reply-all does not copy hidden Bcc recipients.
- Write in multiple scripts without converting message content to the selected interface language.
- Choose a readable appearance and inspect badge meaning without relying on color alone.
- See what stays in the tab, what is simulated, and what needs future implementation.
- Explore without ads, analytics, external fonts, mailbox connections or an automatic cloud AI service.

### A short walkthrough

1. Open the inbox, search a fictional subject, and select several messages.
2. Archive or move them to Trash, then use Undo or Restore.
3. Create a folder or label and use it to organize the sample messages.
4. Compose a fictional draft with Cc/Bcc, multilingual text and emoji. Try formatting and its preview.
5. Simulate sending and cancel it during the indicated window, or schedule it while keeping the tab open.
6. Switch the language or appearance, then compare free and Plus simulated badges.

**Use fictional text and test files only.** The demo deliberately has no durable mailbox or draft storage; refreshing clears the state. Attachment selection records metadata, not file contents. Browser spellcheck is optional and its provider can have separate data behavior. Your browser, extensions, operating system, print destination, or a third-party host can behave outside the application's control. See [the privacy document](docs/PRIVACY.md).

## The badge proposal

| Account state | Badge in our interface | Meaning |
| --- | --- | --- |
| Verification not completed, any plan | No identity badge | No identity-verification assertion |
| Verified, free plan | Gray badge with a white check | Proposed identity-verification standard completed |
| Verified, paid plan | Blue badge with a subtle glow | The **same** verification standard, plus paid membership |
| Paid plan ends, verification remains valid | Gray/white badge | Membership changed; verification did not |
| Verification is revoked or no longer valid | No identity badge | A subscription cannot override verification status |

These are simulated states in the current demo. The real verification method, eligibility, vendor costs, review process, and retention rules are still to be designed. Email ownership, a phone OTP, or payment alone must not be described as a verified legal identity. Verification may be free to the user while still costing the operator money.

A badge will not mean that every message is safe or that a sender is endorsed. A badge drawn by our application **will not automatically become a Gmail or Outlook verification badge**. It must never be inserted into a sender name to impersonate another provider's verification.

For accessibility, both appearances have readable labels and an explanation. Color and glow must never be the only way to understand status. Reduced-motion preferences are respected.

## Languages and emoji

**The product goal is to welcome every language, without sending private mail to a translation service.** The demo accepts Unicode text in message subjects and bodies, including mixed scripts and emoji. Arabic and Urdu interface previews use a right-to-left layout. User-written content keeps its original language; changing the interface language does not translate an email.

The initial interface includes nine **draft translation packs**: English, Hindi, Bengali, Arabic, Urdu, Spanish, French, Simplified Chinese, and Traditional Chinese. These are previews awaiting native-speaker review. Some detailed feature explanations and status messages are English previews. More languages can be added through the same local translation system, with English as the fallback for unsupported locales. We do **not** claim that every language already has a complete, reviewed interface translation.

An emoji picker is included, and emoji can also be typed or pasted from a device keyboard. Rendering depends on the device's fonts and emoji support. No external emoji service or translation API is used.

Supporting multilingual text does not establish support for every internationalized email address. Real sending, receiving, internationalized domains, and SMTPUTF8 compatibility require a future backend and delivery tests. See [languages and emoji](docs/LANGUAGES.md) for the implemented scope and contribution guide.

## Privacy: commitments backed by evidence

Privacy is a release requirement for this project. It is not an untested promise of perfect security.

### Implemented in this demo

- Synthetic messages and addresses; no mailbox connections or identity-document collection.
- No advertising, analytics SDK, external font, remote tracking image, or application telemetry.
- No outbound application requests, payment connection, or email delivery.
- Demo edits remain in JavaScript memory; no application cookies, local storage, or database.
- A local-only development server serving the demo, with restrictive browser security headers.
- Message text and formatting are rendered using safe DOM construction; pasted message text is not executed as HTML.
- Attachment metadata stays in the tab; there is no upload endpoint or automatic file preview.
- Verification and membership are explained separately, including paid accounts that have no verified identity.

### Required design work before hosting real mail

- Collect only the data needed for a stated purpose; define retention and deletion for every category.
- Do not sell mailbox content, use it for advertising, or train AI on it.
- Document what the operator, hosting provider, verification provider, and receiving mail servers can access.
- Design encryption and key management using established, reviewed components.
- Provide secure authentication, recovery, session controls, export, deletion, and tested backup recovery.
- Keep remote email images off by default and disclose when loading them contacts a third party.
- Publish security findings, material limitations, and an incident response process.

**No end-to-end encryption, zero-access storage, anonymity, compliance certification, uptime guarantee, or completed independent audit is claimed.** Ordinary internet email and metadata require careful treatment; an attractive interface cannot settle these questions.

Read the [privacy document](docs/PRIVACY.md), [threat model](docs/THREAT_MODEL.md), and [security policy](SECURITY.md) for boundaries and open questions.

## Roadmap

| Stage | Outcome | Status |
| --- | --- | --- |
| 0 — Open concept | Local demo, badge rules, privacy requirements, contribution guide | Included in this repository |
| 1 — Community validation | Useful feedback, contributors, verification research, mail architecture review | Next |
| 2 — Engineering prototype | Established mail components, authentication, data handling, abuse controls | Planned; not implemented |
| 3 — Invite-only beta | Small opt-in trial after all readiness gates pass | Conditional |
| 4 — Public service | Operated reliably with sustainable funding and transparent limitations | Conditional; no date promised |

We will evaluate established mail software before deciding on a backend. We will not invent a cryptographic protocol or treat this static demo as production infrastructure.

## Costs and paid plans

Running this demo with an existing computer and Node installation needs no paid API, domain, cloud account, or subscription. GitHub supports public repositories on its free plan ([official documentation](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)).

An actual public email service will have infrastructure, storage, backups, delivery, abuse handling, support, and potentially identity-verification costs. No server has been purchased and no hosting or billing integration is included here. Paid plan prices, storage allowances, and any ongoing free tier are **not finalized**. The premium toggle is a preview and does not sell anything.

## Development and checks

```bash
npm test
```

The checks cover badge eligibility, Plus recall and replacement, mailbox transitions, draft handling, Unicode, formatting, localization and local server boundaries. Passing them is evidence about this demo; it is not a security audit of a future email service.
Completed checks and remaining browser, accessibility and language review are recorded in [validation notes](docs/VALIDATION.md).

```text
demo/                   Local mailbox UI, models and synthetic messages
scripts/                Local static demo server
tests/                  Mailbox, badge, language, formatting and server checks
docs/FEATURES.md         Screenshot feature map, improvements and status
docs/PRIVACY.md          Current data behavior and future commitments
docs/THREAT_MODEL.md     Threats, trust boundaries, and open decisions
docs/LAUNCH_GATES.md     Conditions before real users or public hosting
SECURITY.md             Responsible security reporting
CONTRIBUTING.md         How to contribute
```

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md). Small, clearly explained pull requests are welcome, especially improvements to accessibility, privacy boundaries, realistic verification design, and abuse prevention. Never commit real inboxes, identity documents, credentials, or personal data.

For security concerns, follow [SECURITY.md](SECURITY.md) before posting details publicly.

## License

The code and documentation in this repository are available under the [MIT License](LICENSE). This covers the prototype; future service terms and data policies must be published separately before anyone uses a hosted service.

---

### Hindi mein

Yeh abhi **local demo** hai, live email service nahi. Agar stars, useful feedback aur contributors se achha response milta hai, hum public beta ki taraf kaam karenge. Real users ka data lene se pehle privacy design, security review, reliable mail delivery aur running costs ready hone chahiye. Free verified account ko gray/white badge aur verified paid account ko blue appearance dene ka idea hai — dono ki verification standard ek hi rahegi.
