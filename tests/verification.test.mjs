import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeDomain, createChallenge, decodeTxtRecord, evaluateDnsResponse, checkDomainControl,
  CHALLENGE_LIFETIME_MS, EVIDENCE_LIFETIME_MS, RESPONSE_LIMIT_BYTES, DNS_ENDPOINT,
} from '../demo/verification.js';

const NOW = 1_800_000_000_000;
const fresh = () => createChallenge('my-domain.com', { now: NOW });
const error = code => candidate => candidate.code === code;
function answer(challenge, overrides = {}) {
  return {
    Status: 0, TC: false, CD: false, AD: true,
    Question: [{ name: `${challenge.name}.`, type: 16 }],
    Answer: [{ name: `${challenge.name}.`, type: 16, TTL: 300, data: JSON.stringify(challenge.value) }],
    ...overrides,
  };
}
const response = data => new Response(JSON.stringify(data), { headers: { 'content-type': 'application/dns-json' } });

test('domain input becomes explicit canonical ASCII, with IDN and trailing-dot support', () => {
  assert.equal(normalizeDomain(' My-Domain.COM. '), 'my-domain.com');
  assert.equal(normalizeDomain('bücher.de'), 'xn--bcher-kva.de');
  assert.equal(normalizeDomain('مثال.مصر'), 'xn--mgbh0fb.xn--wgbh1c');
  assert.equal(normalizeDomain('my-domain。com'), 'my-domain.com');
});

test('URL, credential, IP, local, reserved and malformed domain inputs fail closed', () => {
  const values = [undefined, null, {}, '', 'https://my-domain.com', 'my-domain.com/path', 'my-domain.com:443',
    'user@my-domain.com', 'my-domain.com?x=1', 'my-domain.com#x', 'my-domain%2ecom', 'my-domain\\com',
    'localhost', '127.0.0.1', '127.1', '0x7f000001', '[::1]', '192.168.1.1', 'office.local', 'office.internal',
    'a.test', 'a.invalid', 'a.example', 'example.com', 'www.example.net', 'example.org', 'a.onion', 'home.arpa',
    'foo..com', '-foo.com', 'foo-.com', 'foo_.com', `${'a'.repeat(64)}.com`, 'foo.com..', '.com',
    'a\u202eb.com', 'a\u200bb.com', 'my domain.com', 'a\nb.com', 'a.123'];
  for (const value of values) assert.throws(() => normalizeDomain(value), error('invalidDomain'), String(value));
});

test('challenge contains fresh 256-bit nonce and is bound to the exact normalized domain', () => {
  const first = createChallenge('MY-DOMAIN.com', { now: NOW });
  const second = fresh();
  assert.match(first.nonce, /^[0-9a-f]{64}$/);
  assert.notEqual(first.nonce, second.nonce);
  assert.equal(first.name, '_tmail-challenge.my-domain.com');
  assert.equal(first.value, `tmail-domain-verification=v1:my-domain.com:${first.nonce}`);
  assert.equal(first.expiresAt - first.createdAt, CHALLENGE_LIFETIME_MS);
  assert.ok(Object.isFrozen(first));
  assert.throws(() => createChallenge('my-domain.com', { cryptoProvider: null }), error('cryptoUnavailable'));
  assert.throws(() => createChallenge('my-domain.com', { now: Number.MAX_SAFE_INTEGER }), error('invalidChallenge'));
});

test('DNS TXT presentation parser handles quoted chunks and safe escaped bytes', () => {
  assert.equal(decodeTxtRecord('"hello" "world"'), 'helloworld');
  assert.equal(decodeTxtRecord('"tmail\\045domain"'), 'tmail-domain');
  assert.equal(decodeTxtRecord('"a\\\"b"'), 'a"b');
  assert.equal(decodeTxtRecord('tmail-domain-verification=v1:a.com:123'), 'tmail-domain-verification=v1:a.com:123');
  for (const value of ['"unfinished', '"a"garbage', '"a""b"', '"a\\999b"', '"a\\1b"', 'a b', ' a', 'a ', '"a\nb"', '', {}, 'a'.repeat(5000)]) {
    assert.equal(decodeTxtRecord(value), null, String(value));
  }
});

test('exact successful TXT yields time-scoped domain evidence independent of membership', () => {
  const challenge = fresh();
  const proof = evaluateDnsResponse(answer(challenge), challenge, { now: NOW + 100 });
  assert.equal(proof.status, 'verified');
  assert.equal(proof.scope, 'domain-control');
  assert.equal(proof.domain, 'my-domain.com');
  assert.equal(proof.checkedAt, NOW + 100);
  assert.equal(proof.expiresAt, NOW + 100 + EVIDENCE_LIFETIME_MS);
  assert.equal(proof.resolverReportedDnssec, true);
  assert.ok(Object.isFrozen(proof));
  assert.equal('plan' in proof, false);
  assert.equal('identity' in proof, false);
});

test('TXT chunking and DNS owner case are supported without changing challenge equality', () => {
  const challenge = fresh(), payload = answer(challenge);
  payload.Answer[0].name = `${challenge.name.toUpperCase()}.`;
  payload.Answer[0].data = `"${challenge.value.slice(0, 40)}" "${challenge.value.slice(40)}"`;
  assert.equal(evaluateDnsResponse(payload, challenge, { now: NOW }).status, 'verified');
});

test('wrong value, owner, type and substring matches cannot grant a proof', () => {
  const challenge = fresh();
  for (const update of [{ data: JSON.stringify(challenge.value + 'x') }, { data: JSON.stringify('x' + challenge.value) },
    { data: JSON.stringify(challenge.value.toUpperCase()) }, { name: '_tmail-challenge.attacker.com.' },
    { name: `extra.${challenge.name}.` }, { type: 5 }, { type: '16' }, { TTL: -1 }, { TTL: '300' }]) {
    const payload = answer(challenge);
    Object.assign(payload.Answer[0], update);
    assert.throws(() => evaluateDnsResponse(payload, challenge, { now: NOW }), error('recordNotFound'));
  }
});

test('query mismatch, truncation, disabled validation and malformed responses fail closed', () => {
  const challenge = fresh();
  for (const change of [{ Question: [] }, { Question: [{ name: 'other.com.', type: 16 }] },
    { Question: [{ name: challenge.name, type: 1 }] }, { TC: true }, { TC: undefined }, { CD: true },
    { Answer: {} }, { Answer: new Array(257).fill(null) }, { Status: '0' }, { error: 'upstream failed' }]) {
    assert.throws(() => evaluateDnsResponse(answer(challenge, change), challenge, { now: NOW }), error('invalidResponse'));
  }
  for (const payload of [null, [], {}, 'not dns']) {
    assert.throws(() => evaluateDnsResponse(payload, challenge, { now: NOW }), error('invalidResponse'));
  }
});

test('DNS failures, absent data and CNAME-only or delegated answers cannot verify', () => {
  const challenge = fresh();
  for (const Status of [2, 3, 5]) assert.throws(() => evaluateDnsResponse(answer(challenge, { Status }), challenge, { now: NOW }), error('dnsError'));
  for (const Answer of [undefined, [], [{ name: `${challenge.name}.`, type: 5, TTL: 300, data: 'other.com.' }]]) {
    assert.throws(() => evaluateDnsResponse(answer(challenge, { Answer }), challenge, { now: NOW }), error('recordNotFound'));
  }
  const delegated = answer(challenge);
  delegated.Answer.push({ name: `${challenge.name}.`, type: 5, TTL: 300, data: 'other.com.' });
  assert.throws(() => evaluateDnsResponse(delegated, challenge, { now: NOW }), error('recordNotFound'));
});

test('expired, future and tampered challenges cannot turn a matching TXT into evidence', () => {
  const challenge = fresh(), payload = answer(challenge);
  assert.throws(() => evaluateDnsResponse(payload, challenge, { now: challenge.expiresAt }), error('expiredChallenge'));
  assert.throws(() => evaluateDnsResponse(payload, challenge, { now: NOW - 1 }), error('invalidChallenge'));
  for (const change of [{ domain: 'other.com' }, { name: 'other.com' }, { value: 'anything' },
    { nonce: '0'.repeat(63) }, { expiresAt: challenge.expiresAt + 1 }, { version: 2 }, { createdAt: -1 }]) {
    assert.throws(() => evaluateDnsResponse(payload, { ...challenge, ...change }, { now: NOW }), error('invalidChallenge'));
  }
  const finalMoment = evaluateDnsResponse(payload, challenge, { now: challenge.expiresAt - 1 });
  assert.equal(finalMoment.expiresAt, challenge.expiresAt);
});

test('network call is fixed to Cloudflare and omits cookies, referrer and redirects', async () => {
  const challenge = fresh(); let calls = 0;
  const proof = await checkDomainControl(challenge, { now: () => NOW,
    fetcher: async (url, options) => {
      calls++;
      const parsed = new URL(url);
      assert.equal(`${parsed.origin}${parsed.pathname}`, DNS_ENDPOINT);
      assert.equal(parsed.searchParams.get('name'), challenge.name);
      assert.equal(parsed.searchParams.get('type'), 'TXT');
      assert.equal(parsed.searchParams.get('cd'), 'false');
      assert.equal(parsed.searchParams.size, 3);
      assert.equal(options.headers.accept, 'application/dns-json');
      assert.equal(options.credentials, 'omit');
      assert.equal(options.cache, 'no-store');
      assert.equal(options.referrerPolicy, 'no-referrer');
      assert.equal(options.redirect, 'error');
      assert.equal(options.method, 'GET');
      assert.equal(options.body, undefined);
      assert.ok(options.signal instanceof AbortSignal);
      return response(answer(challenge));
    } });
  assert.equal(calls, 1);
  assert.equal(proof.scope, 'domain-control');
});

test('invalid challenges never trigger a network request', async () => {
  let calls = 0;
  await assert.rejects(checkDomainControl({ ...fresh(), nonce: 'wrong' }, { now: () => NOW, fetcher: async () => { calls++; } }), error('invalidChallenge'));
  assert.equal(calls, 0);
});

test('HTTP error, malformed JSON, unexpected content type and network failure cannot verify', async () => {
  const challenge = fresh();
  const cases = [
    [() => new Response('no', { status: 503 }), 'httpError'],
    [() => new Response('{', { headers: { 'content-type': 'application/dns-json' } }), 'invalidResponse'],
    [() => new Response('{}', { headers: { 'content-type': 'text/html' } }), 'invalidResponse'],
    [() => { throw new TypeError('network'); }, 'networkError'],
  ];
  for (const [fetcher, code] of cases) await assert.rejects(checkDomainControl(challenge, { now: () => NOW, fetcher }), error(code));
});

test('oversized bodies are rejected with or without a Content-Length header', async () => {
  const challenge = fresh();
  for (const headers of [{ 'content-type': 'application/dns-json', 'content-length': String(RESPONSE_LIMIT_BYTES + 1) }, { 'content-type': 'application/dns-json' }]) {
    await assert.rejects(checkDomainControl(challenge, { now: () => NOW,
      fetcher: async () => new Response(' '.repeat(RESPONSE_LIMIT_BYTES + 1), { headers }) }), error('responseTooLarge'));
  }
});

test('timeout covers a fetch that never resolves, and aborts the request', async () => {
  let signal;
  await assert.rejects(checkDomainControl(fresh(), { now: () => NOW, timeoutMs: 10,
    fetcher: (_url, options) => { signal = options.signal; return new Promise(() => {}); } }), error('timeout'));
  assert.equal(signal.aborted, true);
});

test('challenge expiration is checked again after an in-flight lookup', async () => {
  const challenge = fresh(); let time = NOW;
  await assert.rejects(checkDomainControl(challenge, { now: () => time, fetcher: async () => {
    time = challenge.expiresAt; return response(answer(challenge));
  } }), error('expiredChallenge'));
});
