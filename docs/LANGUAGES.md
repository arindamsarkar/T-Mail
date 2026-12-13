# Languages and emoji

T-Mail — Trust Email aims to welcome people using any language. **The current interface has nine translation preview packs; it has not been translated or reviewed in every language.** Broader language coverage is a community roadmap goal.

The browser demo accepts Unicode text in draft subjects, messages, folder names, and labels, including mixed scripts and emoji. Switching the interface language does not translate, rewrite, or upload message content. Fictional sample messages remain in their original languages. The selected mailbox interface language is saved in browser localStorage and restored on refresh; clearing the demo state resets it.

## Interface previews

| Code | Language | Selector label | Direction |
| --- | --- | --- | --- |
| `en` | English | English | Left to right |
| `hi` | Hindi | हिन्दी | Left to right |
| `bn` | Bengali | বাংলা | Left to right |
| `ar` | Arabic | العربية | Right to left |
| `ur` | Urdu | اردو | Right to left |
| `es` | Spanish | Español | Left to right |
| `fr` | French | Français | Left to right |
| `zh` | Chinese, Simplified | 简体中文 | Left to right |
| `zh-Hant` | Chinese, Traditional | 繁體中文 | Left to right |

These are draft translations awaiting native-speaker review, including the English source wording. The original interface and added short control labels have translation previews. Some detailed help, advanced-feature explanations, and status messages in the expanded mailbox remain in English and are marked with an English language hint. Language switching is therefore partial in the expanded interface; it must not be advertised as nine fully translated products. Proper names, sample-message content, and example email addresses are not translated. The small emoji palette has English accessible descriptions marked with `lang="en"`; localized emoji descriptions are still needed.

Arabic and Urdu set the document direction to right-to-left. Draft fields and displayed message content use automatic text direction so content is not forced to follow the interface language. Mixed-direction layout and screen-reader behavior still need broader testing across browsers and assistive technologies.

The separate domain-verification page has English, Arabic, and Urdu text. Its language is selected independently through the page link/selector. Longer technical and real-service documentation is English. These differences are deliberate disclosures, not claims that every screen has nine complete translations.

## Locale resolution

The local language module uses JavaScript locale canonicalization for language tags and looks for a matching pack in this order:

1. The canonical, exact language tag, if a pack exists.
2. For Chinese, the explicit script or, when absent, the region.
3. Its base language, if a pack exists.
4. English.

For example, `HI-in` resolves to the Hindi pack and `ar-EG` resolves to Arabic. Unsupported tags such as `ja-JP`, malformed values, and non-string inputs fall back to English without making a network request. Tags use the language-tag conventions described in [BCP 47 / RFC 5646](https://www.rfc-editor.org/rfc/rfc5646.html).

Traditional Chinese (`zh-Hant`) covers explicit Hant tags and the regions Taiwan (`zh-TW`), Hong Kong (`zh-HK`), and Macao (`zh-MO`) when no script is given. Simplified Chinese (`zh`) remains the default for bare Chinese, `zh-CN`, `zh-SG`, and other Chinese tags without a matching script or region. Explicit scripts take priority, so `zh-Hans-TW` uses Simplified and `zh-Hant-CN` uses Traditional.

Missing translation keys fall back to English. Unknown keys return their key name to make omissions visible. Interpolation inserts values as plain text; it must never be used as trusted HTML. Placeholders such as `{count}` and `{address}` must keep their exact names in every translation.

## Emoji and original text

The built-in palette offers 24 local choices. It inserts an emoji into the subject or message at the last cursor selection. Users can also type or paste other emoji and scripts through their operating system's input tools; the palette is not a catalog of every emoji.

Draft text is not translated or Unicode-normalized by the app. Search can compare normalized forms without changing the stored draft text. The original subject and message are saved as plaintext browser data, and message content is rendered as text. Emoji sequences, combining characters, and mixed-language text are supported as text, but their visible glyphs depend on the browser, operating system, installed fonts, and assistive technology. The demo downloads no fonts or emoji assets. A missing glyph on a device is not evidence that the underlying characters were removed.

The composer uses a text field and a separate limited formatting preview. It is not a full WYSIWYG editor. Emoji insertion has grapheme-aware handling, but formatting selections, complex input-method behavior, language-sensitive search, date/time presentation, and accessibility still require broader testing. Native spelling is browser-dependent; no multilingual proofreading service is implemented. Tests cover selected Unicode sequences and basic selection handling; they do not establish support for every script or device.

## International email addresses are a separate feature

The draft To/Cc/Bcc fields permit Unicode text for exploration. A small parser checks bare addresses separated by commas or semicolons and identifies duplicate recipients. It is not a complete Internet email-address parser, does not validate mailbox ownership, and does not guarantee delivery. Quoted display-name addresses and every legal address form are not covered. It is not connected to SMTP or any address-verification service.

Real internationalized email addresses require mail-system support beyond a translated interface. The [SMTPUTF8 extension in RFC 6531](https://www.rfc-editor.org/rfc/rfc6531.html) defines transport support for internationalized email addresses and headers. A future service must assess sender and recipient infrastructure, address validation, internationalized domains, and delivery failures before claiming compatibility.

Visually similar characters and bidirectional text can also complicate sender identity displays. Future address and badge design must address those risks without silently rewriting a person's message. A localized interface or a verification badge does not settle them.

## Contributing a translation

UI text lives in [`demo/locales.js`](../demo/locales.js). Each row contains a key followed by text in the same order as `localeOptions`: English, Hindi, Bengali, Arabic, Urdu, Spanish, French, Simplified Chinese, and Traditional Chinese. The small table is compiled into one dictionary per language locally; no translation API or package is involved. Expanded English help uses explicit fallback text; translating this remaining text is part of the contribution roadmap.

To improve an existing pack, edit the corresponding column and preserve every placeholder. Keep safety meanings precise: sample badges are simulated, an explicit DNS result proves domain control rather than personal identity, payment never buys verification, drafts are not sent, and mailbox state is saved in plaintext browser storage. Prefer natural, concise language over literal marketing phrasing.

To propose another language, add its canonical code, native name, English name, and direction to `localeOptions`, then add a translation to each row. Pack validation rejects missing or duplicate entries. Test navigation, dialogs, long labels, narrow screens, mixed-script drafts, and keyboard use. Run `npm test`, and request native-speaker review before describing a pack as reviewed.

Public contributions must use fictional messages and addresses. Do not include private correspondence, identity evidence, or personal contact details in screenshots or issues. See [CONTRIBUTING.md](../CONTRIBUTING.md) and [the privacy record](PRIVACY.md).

