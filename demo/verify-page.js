import { createChallenge, checkDomainControl } from './verification.js';

// Small standalone translation packs. No shared mailbox, storage, or membership state.
const rows = [
  ['skip', 'Skip to domain verification', 'انتقل إلى توثيق النطاق', 'ڈومین کی تصدیق پر جائیں'],
  ['demo', 'DEMO', 'عرض تجريبي', 'ڈیمو'],
  ['demoNote', 'No email service or verified account is created.', 'لا يتم إنشاء خدمة بريد أو حساب موثّق.', 'کوئی ای میل سروس یا تصدیق شدہ اکاؤنٹ نہیں بنایا جاتا۔'],
  ['language', 'Language', 'اللغة', 'زبان'],
  ['eyebrow', 'FREE VERIFICATION · REAL DNS LOOKUP', 'توثيق مجاني · استعلام DNS حقيقي', 'مفت تصدیق · حقیقی DNS جانچ'],
  ['title', 'Show control of your domain.', 'أثبت التحكم في نطاقك.', 'اپنے ڈومین کا اختیار ثابت کریں۔'],
  ['lead', 'Publish a fresh TXT record, then check it with Cloudflare’s public DNS resolver. Verification is free. Plus never changes the result.', 'انشر سجل TXT جديدًا، ثم افحصه باستخدام محلّل DNS العام من Cloudflare. التوثيق مجاني ولا تغيّر عضوية Plus النتيجة.', 'ایک نیا TXT ریکارڈ شائع کریں، پھر Cloudflare کے عوامی DNS سے جانچیں۔ تصدیق مفت ہے۔ Plus نتیجہ تبدیل نہیں کرتا۔'],
  ['boundary', 'This checks a domain’s DNS control, not a person’s identity. The result belongs to this browser session; it is not an account credential or an email badge.', 'يفحص هذا التحكم في DNS للنطاق، وليس هوية شخص. النتيجة تخص جلسة المتصفح هذه؛ وليست إثباتًا لحساب أو شارة بريد.', 'یہ ڈومین کے DNS کا اختیار جانچتا ہے، کسی شخص کی شناخت نہیں۔ نتیجہ صرف اس براؤزر سیشن کا ہے؛ یہ اکاؤنٹ کی سند یا ای میل کا بیج نہیں۔'],
  ['step1', 'Choose a domain you control', 'اختر نطاقًا تتحكم فيه', 'اپنے اختیار کا ڈومین منتخب کریں'],
  ['domainLabel', 'Domain name', 'اسم النطاق', 'ڈومین کا نام'],
  ['generate', 'Create TXT challenge', 'أنشئ تحدّي TXT', 'TXT چیلنج بنائیں'],
  ['domainHint', 'Enter a hostname, without https://, a port, or a path. International names are shown in ASCII (Punycode) to make the queried name explicit.', 'أدخل اسم المضيف دون https:// أو منفذ أو مسار. تُعرض الأسماء الدولية بصيغة ASCII (Punycode) لتوضيح الاسم الذي سيُفحص.', 'میزبان کا نام لکھیں؛ https://، پورٹ یا راستہ شامل نہ کریں۔ بین الاقوامی نام ASCII (Punycode) میں دکھائے جاتے ہیں تاکہ جانچا جانے والا نام واضح ہو۔'],
  ['step2', 'Add this public TXT record', 'أضف سجل TXT العام هذا', 'یہ عوامی TXT ریکارڈ شامل کریں'],
  ['forDomain', 'For domain:', 'للنطاق:', 'ڈومین:'],
  ['recordType', 'Type', 'النوع', 'قسم'],
  ['recordTtl', 'Suggested TTL', 'قيمة TTL مقترحة', 'تجویز کردہ TTL'],
  ['seconds', 'seconds', 'ثانية', 'سیکنڈ'],
  ['recordName', 'Full record name', 'اسم السجل الكامل', 'ریکارڈ کا مکمل نام'],
  ['recordValue', 'TXT value', 'قيمة TXT', 'TXT کی قدر'],
  ['copyName', 'Copy name', 'انسخ الاسم', 'نام کاپی کریں'],
  ['copyValue', 'Copy TXT value', 'انسخ قيمة TXT', 'TXT قدر کاپی کریں'],
  ['dnsHint', 'If your DNS provider adds the domain automatically, use _tmail-challenge as the record name. Add a new TXT record; keep your other records. The value is public, so never put a password or an identity document here.', 'إذا أضاف مزوّد DNS النطاق تلقائيًا، فاستخدم _tmail-challenge اسمًا للسجل. أضف سجل TXT جديدًا واحتفظ بالسجلات الأخرى. القيمة عامة، فلا تضع فيها كلمة مرور أو مستند هوية.', 'اگر DNS فراہم کنندہ خود ڈومین شامل کرتا ہے تو ریکارڈ کا نام _tmail-challenge رکھیں۔ نیا TXT ریکارڈ شامل کریں اور دوسرے ریکارڈ برقرار رکھیں۔ یہ قدر عوامی ہے؛ اس میں پاس ورڈ یا شناختی دستاویز نہ ڈالیں۔'],
  ['challengeExpires', 'Challenge expires:', 'تنتهي صلاحية التحدّي:', 'چیلنج کی میعاد:'],
  ['sessionHint', 'Keep this tab open while updating DNS. Refreshing clears this challenge and its result. DNS propagation and caching can delay a match.', 'أبقِ علامة التبويب مفتوحة أثناء تحديث DNS. التحديث يمسح التحدّي ونتيجته. قد يؤخّر انتشار DNS والتخزين المؤقت ظهور التطابق.', 'DNS بدلتے وقت یہ ٹیب کھلا رکھیں۔ ریفریش سے چیلنج اور نتیجہ صاف ہو جاتے ہیں۔ DNS کی تبدیلی پھیلنے اور کیش کی وجہ سے نتیجہ آنے میں وقت لگ سکتا ہے۔'],
  ['beforeCheck', 'Before the lookup', 'قبل الاستعلام', 'جانچ سے پہلے'],
  ['privacy', 'Clicking Check sends the TXT record hostname and your network IP address to Cloudflare. DNS records are public. This page sends no mailbox text, identity documents, cookies, or account credentials.', 'عند الضغط على الفحص، يُرسل اسم مضيف سجل TXT وعنوان IP الخاص باتصالك إلى Cloudflare. سجلات DNS عامة. لا ترسل هذه الصفحة نصوص البريد أو مستندات الهوية أو ملفات تعريف الارتباط أو بيانات الحساب.', 'جانچنے پر TXT ریکارڈ کا میزبان نام اور آپ کا نیٹ ورک IP پتہ Cloudflare کو جاتا ہے۔ DNS ریکارڈ عوامی ہیں۔ یہ صفحہ میل کا متن، شناختی دستاویزات، کوکیز یا اکاؤنٹ کی اسناد نہیں بھیجتا۔'],
  ['consent', 'I understand and want to query Cloudflare for this domain.', 'أفهم ذلك وأريد الاستعلام من Cloudflare عن هذا النطاق.', 'میں سمجھتا ہوں اور اس ڈومین کے لیے Cloudflare سے جانچ چاہتا ہوں۔'],
  ['check', 'Check domain control', 'افحص التحكم في النطاق', 'ڈومین کا اختیار جانچیں'],
  ['checking', 'Checking the exact TXT challenge…', 'جارٍ فحص تحدّي TXT المطابق…', 'عین TXT چیلنج کی جانچ جاری ہے…'],
  ['created', 'Challenge ready. Publish the TXT record, then check it below.', 'التحدّي جاهز. انشر سجل TXT ثم افحصه أدناه.', 'چیلنج تیار ہے۔ TXT ریکارڈ شائع کریں، پھر نیچے جانچیں۔'],
  ['copied', 'Copied to clipboard.', 'نُسخ إلى الحافظة.', 'کلپ بورڈ پر کاپی ہوگیا۔'],
  ['copyFailed', 'Copy is unavailable. The text is selected; use your device’s Copy command.', 'النسخ غير متاح. النص محدّد؛ استخدم أمر النسخ في جهازك.', 'کاپی دستیاب نہیں۔ متن منتخب ہے؛ اپنے آلے کا کاپی حکم استعمال کریں۔'],
  ['verified', 'Domain control verified', 'تم التحقق من التحكم في النطاق', 'ڈومین کے اختیار کی تصدیق ہوگئی'],
  ['provider', 'Resolver', 'المحلّل', 'ریزولور'],
  ['checkedAt', 'Observed at', 'وقت الرصد', 'جانچ کا وقت'],
  ['freshUntil', 'Recheck after', 'أعد الفحص بعد', 'دوبارہ جانچیں'],
  ['evidenceMeaning', 'This browser observed the exact fresh challenge in a TXT answer for this domain. It does not establish a legal identity, mailbox ownership, message safety, or control of other domains.', 'رصد المتصفح التحدّي الجديد المطابق في إجابة TXT لهذا النطاق. لا يثبت ذلك هوية قانونية أو ملكية صندوق بريد أو سلامة رسالة أو التحكم في نطاقات أخرى.', 'اس براؤزر کو اس ڈومین کے TXT جواب میں عین نیا چیلنج ملا۔ اس سے قانونی شناخت، میل باکس کی ملکیت، پیغام کی حفاظت یا دوسرے ڈومین کا اختیار ثابت نہیں ہوتا۔'],
  ['evidenceLimit', 'The result is kept in memory for up to 15 minutes. A modified browser can falsify its own display. A real service needs server-issued challenges, account binding and signed verification records before recipients can trust a badge.', 'تُحفظ النتيجة في الذاكرة لمدة أقصاها 15 دقيقة. يمكن لمتصفح معدّل تزوير عرضه. تحتاج الخدمة الحقيقية إلى تحدّيات يصدرها الخادم وربطها بالحساب وسجلات توثيق موقّعة قبل اعتماد المستلمين على الشارة.', 'نتیجہ زیادہ سے زیادہ 15 منٹ میموری میں رہتا ہے۔ تبدیل شدہ براؤزر اپنی اسکرین پر جعلی نتیجہ دکھا سکتا ہے۔ حقیقی سروس میں قابلِ اعتماد بیج کے لیے سرور کے چیلنج، اکاؤنٹ سے تعلق اور دستخط شدہ تصدیقی ریکارڈ درکار ہیں۔'],
  ['back', '← Back to the mail demo', 'العودة إلى عرض البريد التجريبي', 'میل ڈیمو پر واپس جائیں'],
  ['service', 'What a real service still needs', 'ما الذي تحتاجه الخدمة الحقيقية', 'حقیقی سروس کے لیے کیا درکار ہے'],
  ['providerDocs', 'Cloudflare DNS API documentation ↗', 'توثيق واجهة Cloudflare DNS ↗', 'Cloudflare DNS API کی دستاویزات ↗'],
  ['translationNote', 'This page has English, Arabic and Urdu draft translations. Community language review is welcome.', 'تحتوي هذه الصفحة على مسودّات ترجمة بالإنجليزية والعربية والأردية. نرحّب بمراجعة المجتمع للترجمات.', 'اس صفحے پر انگریزی، عربی اور اردو کے ابتدائی تراجم ہیں۔ زبان کی کمیونٹی جانچ خوش آئند ہے۔'],
  ['invalidDomain', 'Enter a public domain you control. URLs, IP addresses, local names and reserved example/test domains are not accepted.', 'أدخل نطاقًا عامًا تتحكم فيه. لا تُقبل الروابط أو عناوين IP أو الأسماء المحلية أو النطاقات المحجوزة للأمثلة والاختبار.', 'اپنے اختیار کا عوامی ڈومین درج کریں۔ URLs، IP پتے، مقامی نام اور مثال یا جانچ کے محفوظ ڈومین قبول نہیں ہوتے۔'],
  ['invalidChallenge', 'This challenge is invalid. Create a new challenge.', 'هذا التحدّي غير صالح. أنشئ تحدّيًا جديدًا.', 'یہ چیلنج درست نہیں۔ نیا چیلنج بنائیں۔'],
  ['expiredChallenge', 'This challenge expired. Create and publish a new TXT challenge.', 'انتهت صلاحية التحدّي. أنشئ تحدّي TXT جديدًا وانشره.', 'چیلنج کی میعاد ختم ہوگئی۔ نیا TXT چیلنج بنا کر شائع کریں۔'],
  ['cryptoUnavailable', 'Secure random generation is unavailable. Open the HTTPS demo in a current browser.', 'التوليد العشوائي الآمن غير متاح. افتح العرض عبر HTTPS في متصفح حديث.', 'محفوظ بے ترتیب قدر بنانا دستیاب نہیں۔ موجودہ براؤزر میں HTTPS ڈیمو کھولیں۔'],
  ['recordNotFound', 'No matching TXT record was found. Check the exact name and value, wait for DNS propagation, then try again. No verification was granted.', 'لم يُعثر على سجل TXT مطابق. تحقّق من الاسم والقيمة، وانتظر انتشار DNS ثم أعد المحاولة. لم يُمنح أي توثيق.', 'مطابق TXT ریکارڈ نہیں ملا۔ عین نام اور قدر جانچیں، DNS تبدیلی پھیلنے کا انتظار کریں اور پھر کوشش کریں۔ تصدیق نہیں دی گئی۔'],
  ['dnsError', 'The DNS resolver could not return a successful answer. Check the domain and try again later. No verification was granted.', 'لم يتمكّن محلّل DNS من إرجاع إجابة ناجحة. تحقّق من النطاق وأعد المحاولة لاحقًا. لم يُمنح أي توثيق.', 'DNS سے کامیاب جواب نہیں ملا۔ ڈومین جانچیں اور بعد میں کوشش کریں۔ تصدیق نہیں دی گئی۔'],
  ['invalidResponse', 'The resolver response could not be validated. No verification was granted.', 'تعذّر التحقق من صحة إجابة المحلّل. لم يُمنح أي توثيق.', 'ریزولور کے جواب کی توثیق نہیں ہوسکی۔ تصدیق نہیں دی گئی۔'],
  ['responseTooLarge', 'The resolver returned an oversized response. No verification was granted.', 'أعاد المحلّل إجابة كبيرة جدًا. لم يُمنح أي توثيق.', 'ریزولور کا جواب بہت بڑا تھا۔ تصدیق نہیں دی گئی۔'],
  ['httpError', 'Cloudflare could not complete this request. Try again later; no verification was granted.', 'تعذّر على Cloudflare إكمال الطلب. أعد المحاولة لاحقًا؛ لم يُمنح أي توثيق.', 'Cloudflare درخواست مکمل نہیں کرسکا۔ بعد میں کوشش کریں؛ تصدیق نہیں دی گئی۔'],
  ['networkError', 'The lookup could not reach Cloudflare. Check your connection and try again. No verification was granted.', 'تعذّر الاتصال بـ Cloudflare. تحقّق من الاتصال وأعد المحاولة. لم يُمنح أي توثيق.', 'Cloudflare سے رابطہ نہیں ہوسکا۔ کنکشن جانچیں اور دوبارہ کوشش کریں۔ تصدیق نہیں دی گئی۔'],
  ['timeout', 'The lookup timed out. Try again later. No verification was granted.', 'انتهت مهلة الاستعلام. أعد المحاولة لاحقًا. لم يُمنح أي توثيق.', 'جانچ کا وقت ختم ہوگیا۔ بعد میں کوشش کریں۔ تصدیق نہیں دی گئی۔'],
  ['stale', 'This observation is no longer fresh. Check the domain again to show a current result.', 'لم تعد هذه الملاحظة حديثة. افحص النطاق مجددًا لعرض نتيجة حالية.', 'یہ جانچ اب تازہ نہیں۔ موجودہ نتیجے کے لیے ڈومین دوبارہ جانچیں۔'],
];
const packs = Object.fromEntries(['en', 'ar', 'ur'].map((code, i) => [code, Object.fromEntries(rows.map(row => [row[0], row[i + 1]]))]));
const $ = selector => document.querySelector(selector);
const preferred = new URL(location.href).searchParams.get('lang')?.split('-')[0];
let locale = Object.hasOwn(packs, preferred || '') ? preferred : 'en';
let challenge = null, evidence = null, busy = false, serial = 0, statusKey = '', statusError = false;
const t = key => packs[locale][key] || packs.en[key] || key;
const date = timestamp => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp);
function setTime(selector, timestamp) { const node = $(selector); node.dateTime = new Date(timestamp).toISOString(); node.textContent = date(timestamp); }
function render() {
  document.documentElement.lang = locale;
  document.documentElement.dir = ['ar', 'ur'].includes(locale) ? 'rtl' : 'ltr';
  $('#verify-language').value = locale;
  document.querySelectorAll('[data-v]').forEach(node => { node.textContent = t(node.dataset.v); });
  $('#challenge-card').hidden = !challenge;
  if (challenge) {
    $('#challenge-domain').textContent = challenge.domain;
    $('#record-name').value = challenge.name;
    $('#record-value').value = challenge.value;
    setTime('#challenge-expiry', challenge.expiresAt);
  }
  $('#check-domain').disabled = busy || !challenge || !$('#lookup-consent').checked;
  $('#check-domain').textContent = t(busy ? 'checking' : 'check');
  $('#check-domain').setAttribute('aria-busy', String(busy));
  $('#verify-status').textContent = statusKey ? t(statusKey) : '';
  $('#verify-status').dataset.error = String(statusError);
  $('#verification-result').hidden = !evidence;
  if (evidence) {
    $('#verified-domain').textContent = evidence.domain;
    setTime('#checked-at', evidence.checkedAt);
    setTime('#fresh-until', evidence.expiresAt);
  }
}
function status(key, isError = false) { statusKey = key; statusError = isError; render(); }
function invalidate() {
  serial++; challenge = null; evidence = null; busy = false;
  $('#lookup-consent').checked = false;
  status('', false);
}
$('#domain').addEventListener('input', invalidate);
$('#domain-form').addEventListener('submit', event => {
  event.preventDefault(); invalidate();
  try {
    challenge = createChallenge($('#domain').value);
    $('#domain').value = challenge.domain;
    $('#domain').removeAttribute('aria-invalid');
    status('created'); $('#challenge-heading').focus();
  } catch (error) {
    $('#domain').setAttribute('aria-invalid', 'true');
    status(Object.hasOwn(packs.en, error.code) ? error.code : 'invalidDomain', true);
    $('#domain').focus();
  }
});
$('#lookup-consent').addEventListener('change', render);
$('#verify-language').addEventListener('change', event => {
  locale = Object.hasOwn(packs, event.target.value) ? event.target.value : 'en';
  const url = new URL(location.href); url.searchParams.set('lang', locale); history.replaceState(null, '', url);
  render();
});
document.querySelectorAll('[data-copy]').forEach(button => button.addEventListener('click', async () => {
  const source = document.getElementById(button.dataset.copy);
  const value = source.value;
  try {
    if (!navigator.clipboard?.writeText) throw new Error('unavailable');
    await navigator.clipboard.writeText(value); status('copied');
  } catch { source.focus(); source.select(); status('copyFailed'); }
}));
$('#check-domain').addEventListener('click', async () => {
  if (busy || !challenge || !$('#lookup-consent').checked) return;
  const request = ++serial;
  const current = challenge;
  busy = true; evidence = null; status('checking');
  try {
    const proof = await checkDomainControl(current);
    if (request !== serial) return;
    evidence = proof; status('verified');
  } catch (error) {
    if (request !== serial) return;
    evidence = null;
    status(Object.hasOwn(packs.en, error.code) ? error.code : 'networkError', true);
  } finally {
    if (request === serial) { busy = false; render(); }
  }
});
function expireEvidence() {
  if (evidence && Date.now() >= evidence.expiresAt) { evidence = null; status('stale'); }
}
setInterval(expireEvidence, 1000);
window.addEventListener('pageshow', expireEvidence);
window.addEventListener('focus', expireEvidence);
document.addEventListener('visibilitychange', expireEvidence);
render();
