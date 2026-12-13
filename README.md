# T-Mail — Trust Email

T-Mail explores **controlled recall + verification that cannot be bought**.

Try a fictional send, cancel it, or recall an eligible unread demo copy.

Check control of your own domain through a real DNS challenge, with explicit consent.

Verification has the same badge on Free and Plus; Plus adds workflow features only.

This is an open-source browser demo: no real mail delivery, accounts, payments, or personal-identity checks.

### [Try it →](https://arindamsarkar.github.io/T-Mail/) · [What a real service needs](https://arindamsarkar.github.io/T-Mail/service.html)

![T-Mail simulated send and recall walkthrough](docs/media/tmail-demo.gif)

| Desktop | Mobile · RTL |
| --- | --- |
| ![Desktop T-Mail demo](docs/media/tmail-desktop.png) | ![T-Mail mobile Arabic layout](docs/media/tmail-mobile-rtl.png) |

## Roadmap

| Stage | Focus |
| --- | --- |
| Now | A visible Demo label, local draft persistence, equal badges, controlled recall, DNS proof experiment, keyboard/mobile/RTL checks. |
| Next | Watch people complete the recall and verification journeys; fix their failures; review translations and accessibility. |
| Later, conditional | An authenticated backend for account-bound domain claims and controlled message access, after security and operating reviews. |

We are testing one useful idea, not promising a replacement for every email client. Existing mailbox controls support the experiment; calendar, cloud storage, AI, and a general-purpose mail service are outside the current scope. Stars and useful feedback help decide what to build. They do not trigger a real-service launch; there is no promised date.

## Try the focused journey

1. Open **Try recall in 30 seconds**. The free Plus feature preview creates a fictional delivery immediately.
2. Simulate one recipient opening it, then recall the other eligible unread copy. The external copy stays ineligible.
3. Compose your own fictional draft, refresh, then send and try **Cancel and edit** during the Outbox countdown.
4. Open **Verify a domain · free**, generate a TXT challenge for your domain, then publish it through your DNS provider. **Check domain control**, after consent, queries Cloudflare.

**Limits:** recall only changes simulated access to unopened `@tmail.example` copies within 15 minutes. It cannot retrieve real Gmail/Outlook mail or erase downloaded copies. The domain result means control of a DNS record—not a verified person, legal identity, safe sender, or signed account credential. Sample badges remain visibly simulated.

## Privacy and persistence

Mailbox text, drafts, attachment **metadata**, and preferences survive refresh in this browser's **plaintext localStorage**. No real attachment bytes are read or uploaded. Clear/reset removes this app's saved state; storage failures and other-tab conflicts are surfaced. This is not encrypted storage, cross-device sync, or a backup. Use fictional data, especially on shared devices. The explicit DNS lookup has a separate provider boundary. [Data behavior](docs/PRIVACY.md) · [Verification details](docs/VERIFICATION.md).

## Run locally

Use Node.js 22 or newer. The app has no third-party runtime dependencies.

```bash
git clone https://github.com/arindamsarkar/T-Mail.git
cd T-Mail
npm start
```

Open **http://127.0.0.1:4173**. For unit and browser checks:

```bash
npm ci
npm test
npx playwright install chromium
npm run test:e2e
```

Browser setup may also require operating-system dependencies; see [validation notes](docs/VALIDATION.md) for commands and the checks actually completed. The project includes nine draft UI packs, including Arabic/Urdu RTL and Traditional Chinese. Unicode content and emoji work independently of UI translation coverage; native-speaker review remains needed.

## Contribute

Report a concrete problem using fictional data or contribute a focused fix. [Contributing](CONTRIBUTING.md) · [Feature scope](docs/FEATURES.md) · [Threat model](docs/THREAT_MODEL.md) · [Launch gates](docs/LAUNCH_GATES.md) · [Security reports](SECURITY.md).

No independent security audit, end-to-end encryption, perfect privacy, inbox-placement guarantee, or live email service is claimed. No paid provider, domain, or server is required to try the demo; a real operated service needs a funded plan.

Code and documentation: [MIT License](LICENSE).
