# Free domain-control verification

[Open the verification demo](https://arindamsarkar.github.io/T-Mail/verify.html).

Verification is independent of Plus. The standalone page makes an **actual public DNS lookup**. It checks control of a domain’s DNS records; it does not check a person’s legal identity, mailbox ownership, or whether their messages are safe. It creates neither a T-Mail account nor a recipient-trusted account badge.

## Try it with a domain you already control

1. Enter the domain, without a URL, port, or path. International names are normalized to ASCII/Punycode and shown explicitly.
2. Create a challenge. The browser uses `crypto.getRandomValues` to generate 32 random bytes, and binds the challenge to that exact domain.
3. At your existing DNS provider, add the displayed TXT record. The full name is `_tmail-challenge.your-domain.com`; a provider that appends your domain may ask only for `_tmail-challenge`. Keep other DNS records. The displayed TXT value is public and contains no password or identity document.
4. Keep this tab open, allow DNS changes to propagate, select the privacy acknowledgement, and click **Check domain control**. Generation alone makes no network request.
5. The page grants a **Domain control verified** observation only after the exact challenge value appears in a TXT answer with the expected owner and question. The observation shows its domain, resolver, and timestamp.

There is no paid API or service account in this flow. It works with a domain you already administer; T-Mail does not buy or register one for you. Reserved example/test names, local names, IP addresses, malformed names and URLs are rejected. Adding a challenge record is your action at your DNS provider: T-Mail never edits DNS automatically.

## Provider and data flow

The page uses [Cloudflare’s DNS-over-HTTPS JSON endpoint](https://developers.cloudflare.com/1.1.1.1/encryption/dns-over-https/make-api-requests/dns-json/), `https://cloudflare-dns.com/dns-query`, with a TXT question. Cloudflare documents JSON GET queries, the `application/dns-json` Accept header, and response fields for the question, answer owner, type and value. Cloudflare also cautions that this JSON format has no formal RFC and may change. The implementation rejects unexpected responses rather than granting verification.

The explicit lookup discloses the requested record hostname and network IP address to Cloudflare. DNS records are public. Fetch omits cookies, credentials and referrers, rejects redirects, and sends no mailbox content or identity documents. The mail-demo page can retain `connect-src 'none'`; only this separate page permits connections to the fixed Cloudflare endpoint. Hosting and browser services retain their own data policies.

## Freshness and failure behavior

Each challenge expires after 24 hours. Both challenge and observation are **memory-only**; refreshing discards them. Successful evidence stays visible for at most 15 minutes, or until challenge expiry if sooner. It is a timestamped observation, not a promise that DNS control will continue for the whole period.

Requests time out after eight seconds and responses are limited to 64 KiB. A DNS error, mismatched value, wrong owner/type/question, truncated response, unsupported CNAME delegation, oversized response, or expired challenge grants no proof. Negative caches and DNS propagation may delay a valid record. A fresh successful check is required after any previous result becomes stale. Browser storage cannot restore a positive verdict.

The resolver’s `AD` flag, when returned, is only resolver-reported DNSSEC validation; the browser does not independently validate a DNSSEC chain. This prototype intentionally requires an exact TXT owner rather than following CNAME delegation.

## What still needs a backend

A person can modify their own browser code or clock. A browser-displayed observation therefore cannot act as a trusted credential for other recipients. A real service must issue unpredictable challenges on its server, bind them to an authenticated account and exact domain, validate records from the server, enforce expiry and single use, protect against replay, and sign or otherwise authenticate verification records. It also needs rate limits, renewal, revocation, domain transfer handling, audit records with limited retention, and an appeals process.

Personal identity checks through DigiLocker, PAN or another identity provider are **not connected**. Such a feature would require a deliberate provider agreement, permissions, cost review, user consent, data-minimization and deletion design. No government ID uploads or numbers are requested here. Domain control must never be relabelled as personal identity verification.

See [the real-service checklist](../demo/service.html), [privacy boundaries](PRIVACY.md), and [launch requirements](LAUNCH_GATES.md). The mail-demo sample badges remain explicitly labelled samples. The same free verification rule applies regardless of membership.

## Validation scope

Unit tests exercise normalization, random challenge binding, exact TXT matching, DNS failures, expiry, response bounds, timeout and request privacy options. Browser tests can mock DNS responses to cover the UI deterministically; a mocked positive result does not demonstrate control of a real domain. A genuine positive end-to-end test requires publishing the generated TXT record on a domain controlled by the tester.
