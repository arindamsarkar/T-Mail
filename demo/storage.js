/**
 * Versioned browser persistence for the fictional demo, not an account or trust store.
 * localStorage is plaintext and shared with scripts on the same web origin.
 * Persisted verification results, file bytes and Undo snapshots are never accepted.
 */
import { createMailbox, PHYSICAL_FOLDERS, VIRTUAL_FOLDERS, validateDraft } from './mailbox.js';
import { normalizeFormatting } from './formatting.js';
import { resolveLocale } from './i18n.js';

export const STORAGE_KEY = 'tmail-demo:state:v1';
export const STORAGE_VERSION = 1;
export const MAX_STORAGE_CHARS = 2_000_000;
const FORMAT = 'tmail-local-demo';
const MAX_TEXT_CHARS = 1_000_000;
const categories = ['primary', 'updates', 'promotions', 'social', 'purchases'];
const colors = ['avatar-self', 'avatar-mint', 'avatar-lavender', 'avatar-peach', 'avatar-slate'];
const pendingFolders = new Set(['drafts', 'outbox', 'scheduled']);
const maximumTime = 8_640_000_000_000_000;

function invalid() { throw new TypeError('Invalid demo state'); }
function object(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid();
  return value;
}
function list(value, maximum, fallback = []) {
  if (value === undefined) return fallback;
  if (!Array.isArray(value) || value.length > maximum) invalid();
  return value;
}
function time(value) {
  if (!Number.isFinite(value) || value < 0 || value > maximumTime) invalid();
  return value;
}
function enumValue(value, allowed, fallback) { return allowed.includes(value) ? value : fallback; }

/** Only documented fields cross the persistence boundary. Unknown fields are dropped. */
function cleanData(input) {
  const data = object(input);
  const source = object(data.mailbox);
  if (!Array.isArray(source.messages)) invalid();
  let budget = 0;
  const text = (value, maximum = 512, fallback = '') => {
    if (value === undefined) return fallback;
    if (typeof value !== 'string' || value.length > maximum) invalid();
    budget += value.length;
    if (budget > MAX_TEXT_CHARS) invalid();
    return value;
  };
  const names = (value) => list(value, 100).map(item => {
    object(item);
    return { id: text(item.id, 128), name: text(item.name, 120) };
  });
  const folders = names(source.folders);
  const labels = names(source.labels);
  const folderIds = new Set([...PHYSICAL_FOLDERS, ...folders.map(item => item.id)]);
  const labelIds = new Set(labels.map(item => item.id));
  const stringList = (value, maximum = 250, length = 512) => list(value, maximum).map(item => text(item, length));
  const messages = list(source.messages, 1_000).map(value => {
    const original = object(value);
    const id = text(original.id, 128);
    if (!id) invalid();
    const body = text(original.body, 100_000);
    const folder = text(original.folder, 128, 'inbox');
    if (!folderIds.has(folder)) invalid();
    const simulatedVerification = original.verificationKind === 'simulated';
    const message = {
      id, body, folder,
      sender: text(original.sender, 256),
      address: text(original.address, 512),
      subject: text(original.subject, 2_000),
      initials: text(original.initials, 32),
      color: enumValue(original.color, colors, ''),
      category: enumValue(original.category, categories, 'primary'),
      to: stringList(original.to), cc: stringList(original.cc), bcc: stringList(original.bcc),
      labels: [...new Set(stringList(original.labels, 100, 128))].filter(label => labelIds.has(label)),
      restoreTrail: stringList(original.restoreTrail, 20, 128).filter(item => folderIds.has(item)),
      read: original.read === true,
      starred: original.starred === true,
      important: original.important === true,
      subscription: original.subscription === true,
      plainText: original.plainText !== false,
      plan: original.plan === 'plus' ? 'plus' : 'free',
      // This marker is presentation data. It is never proof of a real identity check.
      verified: simulatedVerification && original.verified === true,
      ...(simulatedVerification ? { verificationKind: 'simulated' } : {}),
      attachments: list(original.attachments, 100).map((item, index) => {
        object(item);
        if (item.size !== undefined && (!Number.isSafeInteger(item.size) || item.size < 0)) invalid();
        return {
          id: text(item.id, 128, `attachment-${index}`), name: text(item.name, 1_024),
          size: item.size ?? 0, type: text(item.type, 256),
        };
      }),
    };
    if (original.replyTo !== undefined) message.replyTo = text(original.replyTo, 512);
    for (const key of ['createdAt', 'updatedAt', 'sentAt']) {
      if (original[key] !== undefined) message[key] = time(original[key]);
    }
    if (original.recipientInput !== undefined) {
      const recipientInput = object(original.recipientInput);
      message.recipientInput = Object.fromEntries(['to', 'cc', 'bcc'].map(key => [key, text(recipientInput[key], 20_000)]));
    }
    const format = original.formatting === undefined ? {} : object(original.formatting);
    const marks = list(format.marks, 1_000).map(mark => {
      object(mark);
      return {
        start: mark.start, end: mark.end, type: text(mark.type, 16),
        ...(mark.value !== undefined ? { value: text(mark.value, 4_096) } : {}),
      };
    });
    message.formatting = normalizeFormatting({
      marks, font: format.font, size: format.size, color: format.color,
      alignment: format.alignment, list: format.list, indent: format.indent,
    });
    message.formatting.marks = message.formatting.marks.filter(mark => mark.end <= body.length);
    if (folder === 'outbox' || folder === 'scheduled') {
      const timer = folder === 'outbox' ? 'pendingUntil' : 'scheduledAt';
      message[timer] = time(original[timer]);
      message.plusSend = original.plusSend === true;
      if (validateDraft(message).errors.length) invalid();
    }
    if (folder === 'snoozed') {
      message.snoozeUntil = time(original.snoozeUntil);
      const destination = text(original.snoozeFolder, 128, 'inbox');
      message.snoozeFolder = folderIds.has(destination) &&
        !['outbox', 'scheduled', 'snoozed', 'spam', 'trash'].includes(destination) ? destination : 'inbox';
    }
    if (original.simulated === true && !pendingFolders.has(folder)) message.simulated = true;
    if (original.copies !== undefined && !pendingFolders.has(folder)) {
      if (!message.simulated || message.sentAt === undefined) invalid();
      const expected = ['to', 'cc', 'bcc'].flatMap(field => message[field].map(address => ({ field, address })));
      const copies = list(original.copies, 750);
      if (copies.length !== expected.length) invalid();
      const seen = new Set();
      message.copies = copies.map(value => {
        const copy = object(value);
        const field = text(copy.field, 3);
        const address = text(copy.address, 512);
        const key = `${field}:${address}`;
        if (seen.has(key) || !expected.some(item => item.field === field && item.address === address)) invalid();
        seen.add(key);
        const internal = address.slice(address.lastIndexOf('@') + 1).toLowerCase() === 'tmail.example';
        if (!['unread', 'opened', 'recalled', 'external'].includes(copy.status) ||
            (!internal && copy.status !== 'external') || (internal && copy.status === 'external')) invalid();
        return { field, address, status: copy.status };
      });
    }
    return message;
  });
  // The model checks duplicate IDs, invalid folder names and duplicate folder/label names.
  // Its fresh constructor deliberately produces an empty Undo history.
  const mailbox = createMailbox(messages, { folders, labels });
  const settingsInput = data.settings === undefined ? {} : object(data.settings);
  const stateInput = data.state === undefined ? {} : object(data.state);
  const validViews = new Set([...folderIds, ...VIRTUAL_FOLDERS, ...labels.map(item => `label:${item.id}`)]);
  const selected = stateInput.selected === null ? null : text(stateInput.selected, 128);
  const simulatedState = stateInput.verificationKind === 'simulated';
  return {
    mailbox,
    settings: {
      hold: enumValue(settingsInput.hold, [10, 30, 60, 120], 10),
      theme: enumValue(settingsInput.theme, ['system', 'light', 'dark'], 'system'),
      density: enumValue(settingsInput.density, ['comfortable', 'compact'], 'comfortable'),
      fullScreen: settingsInput.fullScreen === true,
      shortcuts: settingsInput.shortcuts !== false,
      spellcheck: settingsInput.spellcheck === true,
      signature: text(settingsInput.signature, 10_000, 'Best,\nAlex'),
      ...(typeof settingsInput.focusMode === 'boolean' ? { focusMode: settingsInput.focusMode } : {}),
    },
    state: {
      folder: validViews.has(stateInput.folder) ? stateInput.folder : 'inbox',
      selected: mailbox.messages.some(message => message.id === selected) ? selected : null,
      query: text(stateInput.query, 2_000),
      category: enumValue(stateInput.category, ['all', ...categories], 'all'),
      plan: stateInput.plan === 'plus' ? 'plus' : 'free',
      verified: simulatedState && stateInput.verified === true,
      ...(simulatedState ? { verificationKind: 'simulated' } : {}),
      focusMode: stateInput.focusMode !== false,
    },
    locale: resolveLocale(data.locale),
  };
}

function getStorage(storage) {
  // Accessing localStorage itself can throw, for example under browser privacy restrictions.
  const selected = storage === undefined ? globalThis.localStorage : storage;
  if (!selected || typeof selected.getItem !== 'function' || typeof selected.setItem !== 'function' ||
      typeof selected.removeItem !== 'function') throw new Error('Storage unavailable');
  return selected;
}

function readEnvelope(raw) {
  if (raw === null) return { status: 'empty', data: null, revision: null };
  if (typeof raw !== 'string' || raw.length > MAX_STORAGE_CHARS) return { status: 'invalid', data: null, revision: null };
  try {
    const envelope = object(JSON.parse(raw));
    if (envelope.format !== FORMAT) invalid();
    if (envelope.version !== STORAGE_VERSION) return { status: 'unsupported', data: null, revision: null };
    if (typeof envelope.revision !== 'string' || !/^[a-zA-Z0-9._:-]{1,128}$/.test(envelope.revision)) invalid();
    const savedAt = time(envelope.savedAt);
    return { status: 'loaded', data: cleanData(envelope.data), revision: envelope.revision, savedAt };
  } catch {
    return { status: 'invalid', data: null, revision: null };
  }
}

/** Never throws; an invalid snapshot stays untouched until the user explicitly replaces it. */
export function loadDemoState(storage) {
  try { return readEnvelope(getStorage(storage).getItem(STORAGE_KEY)); }
  catch { return { status: 'unavailable', data: null, revision: null }; }
}

let revisionCounter = 0;
function nextRevision(now) {
  // Revisions detect stale tabs; they are not credentials or security tokens.
  const random = globalThis.crypto?.randomUUID?.() ?? `${Math.random().toString(36).slice(2)}-${++revisionCounter}`;
  return `${now.toString(36)}-${random}`;
}

function storageError(error) {
  return { status: error?.name === 'QuotaExceededError' || error?.code === 22 ? 'quota' : 'unavailable', revision: null };
}

/**
 * Supply expectedRevision (including null for an empty store) for ordinary autosave.
 * A mismatch returns conflict without writing. Omit it only after explicit user choice.
 * localStorage has no atomic compare-and-swap: a storage event must pause other tabs'
 * autosave. This is conflict detection for a local demo, not collaborative editing.
 */
export function saveDemoState(storage, data, { expectedRevision, now = Date.now() } = {}) {
  let cleaned;
  try { time(now); cleaned = cleanData(data); }
  catch { return { status: 'invalid', revision: null }; }
  const revision = nextRevision(now);
  // Omit duplicate body representations and history from the wire format.
  const wireMailbox = {
    messages: cleaned.mailbox.messages.map(({ snippet, paragraphs, ...message }) => message),
    folders: cleaned.mailbox.folders, labels: cleaned.mailbox.labels,
  };
  const serialized = JSON.stringify({ format: FORMAT, version: STORAGE_VERSION, revision, savedAt: now,
    data: { ...cleaned, mailbox: wireMailbox } });
  if (serialized.length > MAX_STORAGE_CHARS) return { status: 'too-large', revision: null };
  try {
    const target = getStorage(storage);
    if (expectedRevision !== undefined) {
      const current = readEnvelope(target.getItem(STORAGE_KEY));
      if (!['loaded', 'empty'].includes(current.status) || current.revision !== expectedRevision) {
        return { status: 'conflict', revision: current.revision };
      }
    }
    target.setItem(STORAGE_KEY, serialized);
    return { status: 'saved', revision, savedAt: now };
  } catch (error) { return storageError(error); }
}

/** Clear only this demo's state, leaving all other applications' origin storage alone. */
export function clearDemoState(storage, { expectedRevision } = {}) {
  try {
    const target = getStorage(storage);
    if (expectedRevision !== undefined) {
      const current = readEnvelope(target.getItem(STORAGE_KEY));
      if (!['loaded', 'empty'].includes(current.status) || current.revision !== expectedRevision) {
        return { status: 'conflict', revision: current.revision };
      }
    }
    target.removeItem(STORAGE_KEY);
    return { status: 'cleared', revision: null };
  } catch (error) { return storageError(error); }
}
