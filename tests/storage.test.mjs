import test from 'node:test';
import assert from 'node:assert/strict';
import { STORAGE_KEY, MAX_STORAGE_CHARS, loadDemoState, saveDemoState, clearDemoState } from '../demo/storage.js';
import { createMailbox, applyMailboxAction, processDueMessages } from '../demo/mailbox.js';
import { copyStatus, RECALL_MS } from '../demo/plus.js';

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  };
}
const snapshot = mailbox => ({ mailbox, settings: { theme: 'dark', density: 'compact', hold: 60,
  fullScreen: true, shortcuts: false, spellcheck: false, signature: 'धन्यवाद 👋🏽', focusMode: true },
state: { folder: 'drafts', selected: 'draft', query: '', category: 'all', plan: 'plus',
  verified: true, verificationKind: 'simulated', focusMode: false, checked: new Set(['draft']) }, locale: 'ur' });
const draft = () => applyMailboxAction(createMailbox([], {
  folders: [{ id: 'custom-work', name: 'کام' }], labels: [{ id: 'label-one', name: '備註' }],
}), { type: 'upsert-draft', draft: { id: 'draft', to: 'maya@tmail.example', bcc: 'alex@tmail.example',
  subject: 'नमस्ते 👨‍👩‍👧‍👦', body: 'Urdu: سلام — 中文繁體 — नमस्ते 🌍', labels: ['label-one'],
  attachments: [{ id: 'file1', name: '備註.txt', size: 3, type: 'text/plain' }],
  formatting: { marks: [{ type: 'bold', start: 0, end: 4 }], font: 'serif' }, plainText: false,
} }, 1_000);

test('round-trip retains Unicode drafts, organization and preferences without Undo history or transient selection', () => {
  const storage = memoryStorage();
  const original = draft();
  assert.ok(original.history.length);
  const saved = saveDemoState(storage, snapshot(original), { expectedRevision: null, now: 2_000 });
  assert.equal(saved.status, 'saved');
  const restored = loadDemoState(storage);
  assert.equal(restored.status, 'loaded');
  assert.equal(restored.revision, saved.revision);
  assert.equal(restored.savedAt, 2_000);
  assert.equal(restored.data.mailbox.messages[0].body, original.messages[0].body);
  assert.equal(restored.data.mailbox.messages[0].subject, original.messages[0].subject);
  assert.deepEqual(restored.data.mailbox.messages[0].formatting.marks, original.messages[0].formatting.marks);
  assert.deepEqual(restored.data.mailbox.folders, original.folders);
  assert.deepEqual(restored.data.mailbox.labels, original.labels);
  assert.deepEqual(restored.data.mailbox.history, []);
  assert.equal(restored.data.settings.theme, 'dark');
  assert.equal(restored.data.settings.signature, 'धन्यवाद 👋🏽');
  assert.equal(restored.data.settings.spellcheck, false);
  assert.equal(restored.data.state.plan, 'plus');
  assert.equal(restored.data.state.focusMode, false);
  assert.equal(restored.data.state.checked, undefined);
  assert.equal(restored.data.locale, 'ur');
  const raw = JSON.parse(storage.getItem(STORAGE_KEY));
  assert.equal(raw.data.mailbox.history, undefined);
  assert.equal(raw.data.mailbox.messages[0].paragraphs, undefined);
  assert.equal(raw.data.mailbox.messages[0].snippet, undefined);
});

test('unfinished recipient input survives refresh without forcing a valid deliverable address', () => {
  const storage = memoryStorage();
  const mailbox = applyMailboxAction(draft(), { type: 'upsert-draft', draft: { id: 'draft',
    to: 'unfinished <', cc: 'name@', bcc: '私たち', body: 'work in progress' } }, 2_000);
  assert.equal(saveDemoState(storage, snapshot(mailbox)).status, 'saved');
  assert.deepEqual(loadDemoState(storage).data.mailbox.messages[0].recipientInput,
    { to: 'unfinished <', cc: 'name@', bcc: '私たち' });
});

test('saved pending sends retain original deadlines and expire recall while the page is closed', () => {
  for (const kind of ['send', 'schedule']) {
    const storage = memoryStorage();
    const queued = applyMailboxAction(draft(), { type: kind, ids: ['draft'], plan: 'plus',
      delayMs: 30_000, at: 32_000 }, 2_000);
    assert.equal(saveDemoState(storage, snapshot(queued), { now: 3_000 }).status, 'saved');
    const restored = loadDemoState(storage).data.mailbox;
    const sent = processDueMessages(restored, 32_000 + RECALL_MS + 100);
    assert.equal(sent.messages[0].sentAt, 32_000);
    assert.equal(sent.messages[0].folder, 'sent');
    assert.equal(copyStatus(sent.messages[0], sent.messages[0].copies[0], 32_000 + RECALL_MS), 'expired');
  }
});

test('recall outcomes and hidden Bcc recipient identity persist without creating a second body copy', () => {
  const storage = memoryStorage();
  const queued = applyMailboxAction(draft(), { type: 'send', ids: ['draft'], plan: 'plus' }, 2_000);
  const sent = processDueMessages(queued, 12_000);
  const opened = applyMailboxAction(sent, { type: 'open-copy', ids: ['draft'], plan: 'plus',
    addresses: ['maya@tmail.example'] }, 12_001);
  const recalled = applyMailboxAction(opened, { type: 'recall', ids: ['draft'], plan: 'plus',
    addresses: ['alex@tmail.example'] }, 12_002);
  const trashed = applyMailboxAction(recalled, { type: 'move', ids: ['draft'], folder: 'trash' }, 12_003);
  assert.equal(saveDemoState(storage, snapshot(trashed)).status, 'saved');
  const restored = loadDemoState(storage).data.mailbox;
  assert.deepEqual(restored.messages[0].copies, [
    { field: 'to', address: 'maya@tmail.example', status: 'opened' },
    { field: 'bcc', address: 'alex@tmail.example', status: 'recalled' },
  ]);
  assert.equal(restored.messages[0].copies[0].body, undefined);
  const returned = applyMailboxAction(restored, { type: 'restore', ids: ['draft'] }, 12_004);
  assert.equal(returned.messages[0].folder, 'sent');
  assert.equal(returned.messages[0].copies[1].status, 'recalled');
});

test('snoozed mail resumes into its saved folder and stale draft timer fields are stripped', () => {
  const storage = memoryStorage();
  const box = createMailbox([{ id: 'sample', folder: 'custom', body: 'hello', to: [], createdAt: 0 }],
    { folders: [{ id: 'custom', name: 'Work' }] });
  const snoozed = applyMailboxAction(box, { type: 'snooze', ids: ['sample'], at: 100_000 }, 1_000);
  assert.equal(saveDemoState(storage, snapshot(snoozed)).status, 'saved');
  assert.equal(processDueMessages(loadDemoState(storage).data.mailbox, 100_000).messages[0].folder, 'custom');
  const data = snapshot(draft());
  Object.assign(data.mailbox.messages[0], { scheduledAt: 10, pendingUntil: 20, plusSend: true, copies: [] });
  assert.equal(saveDemoState(storage, data).status, 'saved');
  const result = loadDemoState(storage).data.mailbox.messages[0];
  for (const key of ['scheduledAt', 'pendingUntil', 'plusSend', 'copies']) assert.equal(result[key], undefined);
});

test('storage never restores real verification claims or attachment bytes; sample status is explicitly simulated', () => {
  const storage = memoryStorage();
  const data = snapshot(draft());
  Object.assign(data.mailbox.messages[0], { verified: true, provider: 'DigiLocker', identityProof: 'PRIVATE',
    domainVerified: true, verificationKind: 'domain', verification: { token: 'PRIVATE' }, claims: ['PRIVATE'] });
  Object.assign(data.mailbox.messages[0].attachments[0], { bytes: [1, 2, 3], data: 'PRIVATE', url: 'data:PRIVATE' });
  data.state.verificationKind = 'domain';
  data.state.domainProof = 'PRIVATE';
  assert.equal(saveDemoState(storage, data).status, 'saved');
  const restored = loadDemoState(storage).data;
  assert.equal(restored.mailbox.messages[0].verified, false);
  assert.equal(restored.state.verified, false);
  assert.ok(!storage.getItem(STORAGE_KEY).includes('PRIVATE'));
  data.mailbox.messages[0].verificationKind = 'simulated';
  data.state.verificationKind = 'simulated';
  assert.equal(saveDemoState(storage, data).status, 'saved');
  assert.equal(loadDemoState(storage).data.mailbox.messages[0].verified, true);
  assert.equal(loadDemoState(storage).data.state.verified, true);
});

test('malformed JSON and unsupported versions fall back without silent overwrites', () => {
  const storage = memoryStorage({ [STORAGE_KEY]: '{broken' });
  assert.equal(loadDemoState(storage).status, 'invalid');
  assert.equal(saveDemoState(storage, snapshot(draft()), { expectedRevision: null }).status, 'conflict');
  assert.equal(storage.getItem(STORAGE_KEY), '{broken');
  assert.equal(saveDemoState(storage, snapshot(draft())).status, 'saved');
  const raw = JSON.parse(storage.getItem(STORAGE_KEY));
  raw.version = 999;
  storage.setItem(STORAGE_KEY, JSON.stringify(raw));
  assert.equal(loadDemoState(storage).status, 'unsupported');
  assert.equal(saveDemoState(storage, snapshot(draft()), { expectedRevision: null }).status, 'conflict');
});

test('duplicate IDs, malformed pending timers and impossible external recall claims reject the snapshot', () => {
  const source = snapshot(draft());
  const cases = [
    data => data.mailbox.messages.push(structuredClone(data.mailbox.messages[0])),
    data => Object.assign(data.mailbox.messages[0], { folder: 'outbox', pendingUntil: 'tomorrow' }),
    data => Object.assign(data.mailbox.messages[0], { folder: 'scheduled', scheduledAt: -1 }),
    data => Object.assign(data.mailbox.messages[0], { folder: 'unknown-folder' }),
    data => Object.assign(data.mailbox.messages[0], { folder: 'sent', simulated: true, sentAt: 2_000,
      to: ['someone@example.test'], cc: [], bcc: [], copies: [{ field: 'to', address: 'someone@example.test', status: 'recalled' }] }),
    data => { data.mailbox = {}; },
  ];
  for (const corrupt of cases) {
    const storage = memoryStorage();
    assert.equal(saveDemoState(storage, source).status, 'saved');
    const raw = JSON.parse(storage.getItem(STORAGE_KEY));
    corrupt(raw.data);
    storage.setItem(STORAGE_KEY, JSON.stringify(raw));
    assert.equal(loadDemoState(storage).status, 'invalid');
  }
});

test('unknown object fields cannot pollute prototypes, revive HTML links or retain arbitrary claims', () => {
  const storage = memoryStorage();
  const data = snapshot(draft());
  Object.assign(data.mailbox.messages[0], JSON.parse('{"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}}}'));
  data.mailbox.messages[0].formatting.marks.push({ start: 0, end: 4, type: 'link', value: 'javascript:alert(1)' });
  assert.equal(saveDemoState(storage, data).status, 'saved');
  assert.equal({}.polluted, undefined);
  assert.ok(!storage.getItem(STORAGE_KEY).includes('polluted'));
  assert.ok(!storage.getItem(STORAGE_KEY).includes('javascript:'));
});

test('stale-tab autosave detects another revision and does not discard the newer snapshot', () => {
  const storage = memoryStorage();
  const initial = saveDemoState(storage, snapshot(draft()), { expectedRevision: null, now: 1 });
  const tabA = loadDemoState(storage);
  const tabB = loadDemoState(storage);
  tabA.data.mailbox.messages[0].body = 'Saved by A';
  const savedA = saveDemoState(storage, tabA.data, { expectedRevision: tabA.revision, now: 2 });
  assert.equal(savedA.status, 'saved');
  assert.notEqual(savedA.revision, initial.revision);
  tabB.data.mailbox.messages[0].body = 'Unsaved by B';
  assert.equal(saveDemoState(storage, tabB.data, { expectedRevision: tabB.revision, now: 3 }).status, 'conflict');
  assert.equal(loadDemoState(storage).data.mailbox.messages[0].body, 'Saved by A');
  assert.equal(clearDemoState(storage, { expectedRevision: tabB.revision }).status, 'conflict');
  // Omitting the comparison models the user's explicit "Keep this tab" choice.
  assert.equal(saveDemoState(storage, tabB.data, { now: 4 }).status, 'saved');
  assert.equal(loadDemoState(storage).data.mailbox.messages[0].body, 'Unsaved by B');
});

test('quota and unavailable-storage errors return a status while the in-memory mailbox remains usable', () => {
  const data = snapshot(draft());
  const storage = memoryStorage();
  storage.setItem = () => { throw Object.assign(new Error('Full'), { name: 'QuotaExceededError' }); };
  assert.equal(saveDemoState(storage, data).status, 'quota');
  assert.equal(data.mailbox.messages[0].body, draft().messages[0].body);
  const unavailable = { getItem() { throw new Error('Denied'); }, setItem() {}, removeItem() { throw new Error('Denied'); } };
  assert.equal(loadDemoState(unavailable).status, 'unavailable');
  assert.equal(saveDemoState(unavailable, data, { expectedRevision: null }).status, 'unavailable');
  assert.equal(clearDemoState(unavailable).status, 'unavailable');
  assert.equal(loadDemoState(null).status, 'unavailable');
  assert.equal(saveDemoState(null, data).status, 'unavailable');
});

test('size and collection bounds prevent unbounded hydration and never silently truncate user text', () => {
  const storage = memoryStorage({ [STORAGE_KEY]: 'x'.repeat(MAX_STORAGE_CHARS + 1) });
  assert.equal(loadDemoState(storage).status, 'invalid');
  const oversized = snapshot(draft());
  oversized.mailbox.messages[0].body = 'x'.repeat(100_001);
  assert.equal(saveDemoState(storage, oversized).status, 'invalid');
  const escaped = snapshot(createMailbox(Array.from({ length: 4 }, (_, index) =>
    ({ id: `size-${index}`, body: '\0'.repeat(100_000), to: [] }))));
  assert.equal(saveDemoState(storage, escaped).status, 'too-large');
  assert.equal(storage.getItem(STORAGE_KEY).length, MAX_STORAGE_CHARS + 1);
});

test('clear removes exactly the app key and keeps unrelated GitHub Pages origin data', () => {
  const storage = memoryStorage({ unrelated: 'keep me' });
  const result = saveDemoState(storage, snapshot(draft()));
  assert.equal(clearDemoState(storage, { expectedRevision: result.revision }).status, 'cleared');
  assert.equal(loadDemoState(storage).status, 'empty');
  assert.equal(storage.getItem('unrelated'), 'keep me');
});
