# Open Verified Mail

### Privacy comes first. Verification stays free. Style is optional.

An open-source email project exploring a simple idea: **identity verification should be available without buying a subscription; a paid plan may change the appearance of the badge, never the verification standard.**

**Stage: local concept demo.** There is no hosted email service, real account registration, identity verification, payment processing, or working mail backend in this repository. All people, addresses, messages, and verification states in the demo are fictional. No security audit has been completed.

## Help decide what comes next

**If this idea gets a strong community response through genuine GitHub stars, useful feedback, and contributors, we plan to work toward a public beta.**

A star tells us you are interested. A working demonstration, experienced reviewers, and a sustainable operating plan tell us whether we are ready. Public launch will also require the [launch gates](docs/LAUNCH_GATES.md): a documented privacy design, security review, abuse controls, recovery and backup tests, email delivery testing, and a budget for ongoing operations. **Stars alone will not trigger deployment. There is no promised launch date.**

- Star this repository if you want to follow its development.
- Open an idea or feedback issue describing a problem you would want this service to solve. Feedback is public: do not share private emails, identity documents, or contact details.
- Try the local demo and report usability problems.
- Help review privacy, accessibility, verification design, and future mail architecture.

We do not buy stars, offer verification in exchange for stars, or treat popularity as proof of safety.

## Try the demo — no install or account required

Use a maintained **Node.js 22 or newer** installation. The project has **zero third-party runtime or development dependencies**.

```bash
git clone https://github.com/arindamsarkar/open-verified-mail.git
cd open-verified-mail
npm start
```

Open **http://127.0.0.1:4173** in your browser. Stop the local server with **Ctrl+C**.

If you downloaded the ZIP, extract it, open a terminal in the folder containing `package.json`, and run `npm start`. There is no `npm install` step. The clone command above works after the repository has been published on GitHub.

### What you can try

- Read and search a fictional inbox.
- Compose a simulated message without sending real email.
- Compare a gray/white verification badge with the blue premium appearance.
- Inspect what each badge means, including verification and membership separately.
- Turn simulated verification off: a paid membership must not produce a verification badge.
- Refresh the page to clear the in-memory demo state.
- Switch the interface language and try a right-to-left layout.
- Write multilingual subjects and messages, and insert emoji in the composer.

**Use fictional text only.** The demo deliberately has no durable mailbox or draft storage; refreshing clears the state. Your browser, extensions, operating system, or a third-party host can have behavior outside the application's control. See [the privacy document](docs/PRIVACY.md).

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

The initial interface includes eight **draft translation packs**: English, Hindi, Bengali, Arabic, Urdu, Spanish, French, and Simplified Chinese. These are previews awaiting native-speaker review. More languages can be added through the same local translation system, with English as the fallback for unsupported locales. We do **not** claim that every language already has a complete, reviewed interface translation.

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
- Plain-text message rendering; message content is not inserted as executable HTML.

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

The checks cover badge eligibility and local server boundaries. Passing them is evidence about this demo; it is not a security audit of a future email service.
The initial checks and remaining review work are recorded in [validation notes](docs/VALIDATION.md).

```text
demo/                   Static local interface and synthetic messages
scripts/                Local demo server
tests/                  Badge rules and server checks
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
