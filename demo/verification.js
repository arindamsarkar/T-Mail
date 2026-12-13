// Real public-DNS evidence, not a person-identity check or an account credential.
// The fixed resolver is contacted only by checkDomainControl, after an explicit click.
export const DNS_PROVIDER = 'Cloudflare 1.1.1.1';
export const DNS_ENDPOINT = 'https://cloudflare-dns.com/dns-query';
export const CHALLENGE_LIFETIME_MS = 24 * 60 * 60_000;
export const EVIDENCE_LIFETIME_MS = 15 * 60_000;
export const RESPONSE_LIMIT_BYTES = 65_536;
const PREFIX = '_tmail-challenge.';
const RESERVED = /(^|\.)(localhost|local|internal|test|example|invalid|onion|home|lan|arpa)$/i;
const EXAMPLE_DOMAINS = /(^|\.)example\.(com|net|org)$/i;
const fail = code => { throw Object.assign(new Error(code), { code }); };
const dnsName = value => typeof value === 'string' ? value.toLowerCase().replace(/\.$/, '') : '';

/** Hostname only. IDNs are displayed and queried in their ASCII/Punycode form. */
export function normalizeDomain(input) {
  if (typeof input !== 'string') fail('invalidDomain');
  const value = input.trim().normalize('NFC');
  if (!value || value.length > 1000 || /[\s\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f:/\\@%?#]/u.test(value)) fail('invalidDomain');
  let domain;
  try {
    const url = new URL(`https://${value}`);
    if (url.username || url.password || url.port || url.pathname !== '/') fail('invalidDomain');
    domain = url.hostname.toLowerCase().replace(/\.$/, '');
  } catch { fail('invalidDomain'); }
  const labels = domain.split('.');
  if (domain.length > 253 - PREFIX.length || labels.length < 2 ||
      labels.some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ||
      !/[a-z]/.test(labels.at(-1)) || RESERVED.test(domain) || EXAMPLE_DOMAINS.test(domain)) fail('invalidDomain');
  return domain;
}

const txtValue = (domain, nonce) => `tmail-domain-verification=v1:${domain}:${nonce}`;

export function createChallenge(input, { now = Date.now(), cryptoProvider = globalThis.crypto } = {}) {
  const domain = normalizeDomain(input);
  if (!Number.isSafeInteger(now) || now < 0 || !Number.isSafeInteger(now + CHALLENGE_LIFETIME_MS)) fail('invalidChallenge');
  if (typeof cryptoProvider?.getRandomValues !== 'function') fail('cryptoUnavailable');
  const random = new Uint8Array(32);
  cryptoProvider.getRandomValues(random);
  const nonce = [...random].map(byte => byte.toString(16).padStart(2, '0')).join('');
  return Object.freeze({ version: 1, domain, nonce, name: `${PREFIX}${domain}`,
    value: txtValue(domain, nonce), createdAt: now, expiresAt: now + CHALLENGE_LIFETIME_MS });
}

function validateChallenge(challenge, now) {
  if (!challenge || challenge.version !== 1 || !Number.isSafeInteger(now) ||
      !Number.isSafeInteger(challenge.createdAt) || !Number.isSafeInteger(challenge.expiresAt) || challenge.createdAt < 0 ||
      challenge.createdAt > now || challenge.expiresAt !== challenge.createdAt + CHALLENGE_LIFETIME_MS ||
      typeof challenge.nonce !== 'string' || !/^[0-9a-f]{64}$/.test(challenge.nonce)) fail('invalidChallenge');
  let domain;
  try { domain = normalizeDomain(challenge.domain); } catch { fail('invalidChallenge'); }
  if (challenge.domain !== domain || challenge.name !== `${PREFIX}${domain}` ||
      challenge.value !== txtValue(domain, challenge.nonce)) fail('invalidChallenge');
  if (now >= challenge.expiresAt) fail('expiredChallenge');
}

/** Decode DNS presentation-format TXT chunks; never interpret HTML or escape sequences as code. */
export function decodeTxtRecord(data) {
  if (typeof data !== 'string' || data.length > 4096) return null;
  const text = data.trim();
  if (!text.startsWith('"')) return data === text && /^[a-zA-Z0-9.:=_-]+$/.test(text) ? text : null;
  let output = '', i = 0;
  while (i < text.length) {
    if (text[i++] !== '"') return null;
    let closed = false;
    while (i < text.length) {
      let char = text[i++];
      if (char === '"') { closed = true; break; }
      if (char === '\\') {
        if (i >= text.length) return null;
        const digits = text.slice(i, i + 3);
        if (/^\d/.test(text[i])) {
          if (!/^\d{3}$/.test(digits) || Number(digits) > 255) return null;
          char = String.fromCharCode(Number(digits)); i += 3;
        } else { char = text[i++]; }
      }
      if (char.charCodeAt(0) < 32 || char.charCodeAt(0) > 126) return null;
      output += char;
    }
    if (!closed) return null;
    if (i < text.length && !/\s/.test(text[i])) return null;
    while (i < text.length && /\s/.test(text[i])) i++;
  }
  return output;
}

/** A positive result binds exact owner, question, type and fresh challenge value. */
export function evaluateDnsResponse(payload, challenge, { now = Date.now() } = {}) {
  validateChallenge(challenge, now);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload) || payload.error ||
      !Number.isInteger(payload.Status)) fail('invalidResponse');
  if (payload.Status !== 0) fail('dnsError');
  if (payload.TC !== false || payload.CD === true || !Array.isArray(payload.Question) ||
      payload.Question.length !== 1 || payload.Question[0]?.type !== 16 ||
      dnsName(payload.Question[0]?.name) !== challenge.name ||
      (payload.Answer !== undefined && (!Array.isArray(payload.Answer) || payload.Answer.length > 256))) fail('invalidResponse');
  const answers = payload.Answer || [];
  // CNAME delegation is intentionally unsupported: require the TXT owner itself.
  if (answers.some(answer => answer?.type === 5 && dnsName(answer.name) === challenge.name)) fail('recordNotFound');
  const match = answers.find(answer => answer?.type === 16 && dnsName(answer.name) === challenge.name &&
    Number.isInteger(answer.TTL) && answer.TTL >= 0 && answer.TTL <= 4_294_967_295 &&
    decodeTxtRecord(answer.data) === challenge.value);
  if (!match) fail('recordNotFound');
  return Object.freeze({ status: 'verified', scope: 'domain-control', domain: challenge.domain,
    recordName: challenge.name, provider: DNS_PROVIDER, checkedAt: now,
    expiresAt: Math.min(challenge.expiresAt, now + EVIDENCE_LIFETIME_MS),
    resolverReportedDnssec: payload.AD === true });
}

async function readJson(response) {
  const length = Number(response.headers.get('content-length'));
  if (length > RESPONSE_LIMIT_BYTES) fail('responseTooLarge');
  if (!/^application\/(dns-json|json)(?:\s*;|$)/i.test(response.headers.get('content-type') || '')) fail('invalidResponse');
  const reader = response.body?.getReader();
  if (!reader) fail('invalidResponse');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0, body = '';
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > RESPONSE_LIMIT_BYTES) { await reader.cancel(); fail('responseTooLarge'); }
      body += decoder.decode(part.value, { stream: true });
    }
    body += decoder.decode();
    return JSON.parse(body);
  } catch (error) {
    if (error.code === 'responseTooLarge' || error.name === 'AbortError') throw error;
    fail('invalidResponse');
  } finally { reader.releaseLock(); }
}

/** Fixed-provider, no-cookie lookup. No request happens at module import or challenge creation. */
export async function checkDomainControl(challenge, {
  fetcher = globalThis.fetch, now = () => Date.now(), timeoutMs = 8000,
} = {}) {
  validateChallenge(challenge, now());
  if (typeof fetcher !== 'function') fail('networkError');
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 15_000) fail('invalidTimeout');
  const url = new URL(DNS_ENDPOINT);
  url.search = new URLSearchParams({ name: challenge.name, type: 'TXT', cd: 'false' }).toString();
  const controller = new AbortController();
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(Object.assign(new Error('timeout'), { code: 'timeout' }));
    }, timeoutMs);
  });
  const lookup = (async () => {
    const response = await fetcher(url.href, { method: 'GET', headers: { accept: 'application/dns-json' },
      credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', redirect: 'error', signal: controller.signal });
    if (!response.ok) fail('httpError');
    return evaluateDnsResponse(await readJson(response), challenge, { now: now() });
  })();
  try { return await Promise.race([lookup, timeout]); }
  catch (error) {
    if (['invalidChallenge', 'expiredChallenge', 'invalidResponse', 'dnsError', 'recordNotFound',
      'responseTooLarge', 'httpError', 'timeout'].includes(error.code)) throw error;
    if (controller.signal.aborted) fail('timeout');
    fail('networkError');
  } finally { clearTimeout(timer); }
}
