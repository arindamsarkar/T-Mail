# Validation record

## Focused demo update · 2026-12-13

The reviewed scope is a static browser demo of controlled recall and free domain verification. It is not a mail server, identity service, or security audit.

### Completed locally

- **101 unit/integration checks passed** with Node 24.24.0: mailbox transitions, recall eligibility, equal badges, Unicode/formatting, translations, versioned browser storage, strict DNS challenge matching, static route security and the Pages artifact.
- `npm run build:pages` builds 17 explicitly allowed demo files plus `.nojekyll`; repository files, test reports and private files are excluded.
- JavaScript syntax checks and `git diff --check` passed.
- Nine mailbox locale packs have 280 matching keys and interpolation placeholders. The separate verification page has English, Arabic and Urdu draft translations. None has received native-speaker certification.
- A real negative Cloudflare provider check returned `recordNotFound` for a fresh unpublished challenge. This demonstrates resolver connectivity and rejection, not domain ownership. A genuine positive proof requires a tester to publish the generated TXT record on a domain they control.
- Independent source/model review checked guided recall, persistence of opened/recalled/external states, excluded verification claims, focus handling and mobile send controls.

### Completed browser gate

Playwright includes desktop and 375-pixel mobile configurations covering reload persistence, queued deadlines, selective recall, keyboard focus, Arabic/Urdu layout, Demo labels, storage denial/corruption/reset, and strict provider response handling. DNS success/error browser cases use intercepted responses and are not evidence of real ownership.

**36 Playwright checks passed in 17.9 seconds**, with no failures, skips or flaky retries, on Chromium 151.0.7922.34 in [GitHub Actions run 49129117760](https://github.com/arindamsarkar/T-Mail/actions/runs/49129117760), for application commit `350be56f32f308d01e2afe58de7df82f95facea1`. The same run passed all 101 unit/static checks and built the reviewed public artifact.

The run captured the actual application into `docs/media/tmail-desktop.png`, `tmail-recall.png`, `tmail-mobile-rtl.png` and a five-frame `tmail-demo.gif`; the three stills were also visually inspected. No private mailbox screenshot was used. The README media comes from this run, not a rendered mockup.

The local runtime installed the pinned test package, but browser download was denied by its network policy. The actual browser evidence is from Actions; no local browser pass is claimed. Deployment from main runs the same gate before publishing the static artifact to Pages.

### Reproduce

```bash
npm ci
npm test
npx playwright install --with-deps chromium
npm run test:e2e
python3 -m pip install Pillow==13.0.0
npm run capture:demo
npm run build:pages
```

`TMAIL_CHROMIUM_EXECUTABLE` can select an already installed Chromium executable. `TMAIL_BASE_URL` can target an existing static deployment, including its project path. Tests otherwise start the loopback preview automatically. Capture files use only synthetic data.

### Practical limits

Chromium tests do not establish Safari/Firefox compatibility, real-device behavior, full screen-reader usability or support for every script/input method. Browser storage is plaintext, can be unavailable/evicted, and has no atomic cross-tab transaction. Due timers reconcile when the page opens; no background scheduler exists. Static Pages metadata policies are not equivalent to configurable server response headers.

No genuine positive DNS ownership test, identity provider, authoritative account-bound credential, SMTP service, universal recall, billing or production encryption is claimed. A modified browser can falsify its own display. Independent security and accessibility reviews remain outstanding. See [launch gates](LAUNCH_GATES.md), [privacy](PRIVACY.md) and [verification](VERIFICATION.md).
