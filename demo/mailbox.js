/**
 * T-Mail's in-memory mailbox simulation. No persistence, network or mail transport.
 * All exported actions return new data and never mutate the supplied mailbox.
 */
import { changeCopies, deliveryCopies, recipientReview, PLUS_DELAYS } from "./plus.js";

export const PHYSICAL_FOLDERS = Object.freeze([
  "inbox", "sent", "drafts", "outbox", "scheduled", "snoozed", "archive", "spam", "trash",
]);
export const VIRTUAL_FOLDERS = Object.freeze(["unread", "starred", "important", "all", "purchases"]);
export const UNDO_LIMIT = 20;
export const SEND_DELAY_MS = 10_000;
const excluded = new Set(["spam", "trash"]);
const pending = new Set(["drafts", "outbox", "scheduled"]);
const strings = (value) => Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
const unique = (values) => [...new Set(values)];
const clone = (value) => structuredClone(value);
const plain = (value) => typeof value === "string" ? value : "";

function fail(code) {
  const error = new Error(code);
  error.code = code;
  throw error;
}

function assertTime(now) {
  if (!Number.isFinite(now) || now < 0 || now > 8_640_000_000_000_000) fail("invalidTime");
}

/** Bare addresses only: this is a composition hint, not an RFC or delivery check. */
export function parseRecipients(value) {
  if (Array.isArray(value)) return value.flatMap((part) => parseRecipients(part));
  if (typeof value !== "string") return [];
  return value.split(/[,;]/u).map((part) => part.trim()).filter(Boolean);
}

function addressKey(address) {
  const at = address.lastIndexOf("@");
  // Do not equate distinct case-sensitive local parts or normalize users' text.
  return address.slice(0, at) + "@" + address.slice(at + 1).normalize("NFC").toLowerCase();
}

function addressShape(address) {
  if (/[\s\p{C}<>(),;:"\\]/u.test(address)) return false;
  const parts = address.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || !domain || local.startsWith(".") || local.endsWith(".") || local.includes("..")) return false;
  const labels = domain.split(".");
  return labels.length > 1 && labels.every((label) =>
    label.length && !label.startsWith("-") && !label.endsWith("-") && /^[\p{L}\p{N}\p{M}-]+$/u.test(label));
}

export function validateDraft(draft = {}) {
  const recipients = {
    to: parseRecipients(draft.to ?? draft.recipient),
    cc: parseRecipients(draft.cc),
    bcc: parseRecipients(draft.bcc),
  };
  const all = [...recipients.to, ...recipients.cc, ...recipients.bcc];
  const errors = [];
  const warnings = [];
  if (!all.length) errors.push("recipientMissing");
  if (all.some((address) => !addressShape(address))) errors.push("recipientInvalid");
  if (new Set(all.map(addressKey)).size !== all.length) errors.push("recipientDuplicate");
  const subject = plain(draft.subject);
  const body = typeof draft.body === "string" ? draft.body : strings(draft.paragraphs).join("\n\n");
  if (!subject.trim()) warnings.push("subjectEmpty");
  if (!body.trim()) warnings.push("bodyEmpty");
  if (/\battach(?:ed|ment|ments|ing)?\b/iu.test(subject + "\n" + body) && !draft.attachments?.length) {
    warnings.push("attachmentMissing");
  }
  if (recipients.to.length + recipients.cc.length > 5) warnings.push("manyVisibleRecipients");
  return { errors, warnings, recipients };
}

function attachmentMetadata(items) {
  return Array.isArray(items) ? items.map((item, index) => ({
    id: plain(item?.id) || "attachment-" + index,
    name: plain(item?.name),
    size: Number.isFinite(item?.size) && item.size >= 0 ? item.size : 0,
    type: plain(item?.type),
  })) : [];
}

function normalizeMessage(input) {
  if (!input || typeof input.id !== "string" || !input.id) fail("messageIdMissing");
  const message = clone(input);
  const body = typeof message.body === "string" ? message.body : strings(message.paragraphs).join("\n\n");
  return {
    ...message,
    body,
    subject: plain(message.subject),
    snippet: typeof message.snippet === "string" ? message.snippet : body,
    paragraphs: Array.isArray(message.paragraphs) ? strings(message.paragraphs) : [body],
    folder: plain(message.folder) || "inbox",
    read: typeof message.read === "boolean" ? message.read : message.unread === false,
    starred: message.starred === true,
    important: message.important === true,
    category: plain(message.category) || "primary",
    to: parseRecipients(message.to),
    cc: parseRecipients(message.cc),
    bcc: parseRecipients(message.bcc),
    labels: unique(strings(message.labels)),
    attachments: attachmentMetadata(message.attachments),
    restoreTrail: strings(message.restoreTrail),
  };
}

function namedItems(items, kind) {
  const result = [];
  for (const item of items) {
    const id = plain(item?.id);
    const name = plain(item?.name).trim();
    if (!id || !name || id.startsWith("label:") ||
        (kind === "folder" && [...PHYSICAL_FOLDERS, ...VIRTUAL_FOLDERS].includes(id))) fail("invalidName");
    if (result.some((other) => other.id === id || other.name.normalize("NFC") === name.normalize("NFC"))) fail("duplicateName");
    result.push({ id, name });
  }
  return result;
}

export function createMailbox(seed = [], { folders = [], labels = [] } = {}) {
  const messages = seed.map(normalizeMessage);
  if (new Set(messages.map(({ id }) => id)).size !== messages.length) fail("duplicateMessage");
  const box = { messages, folders: namedItems(folders, "folder"), labels: namedItems(labels, "label"), history: [] };
  if (messages.some((message) => !validFolder(box, message.folder))) fail("invalidFolder");
  return box;
}

function validFolder(box, folder) {
  return PHYSICAL_FOLDERS.includes(folder) || box.folders.some(({ id }) => id === folder);
}

function searchable(message) {
  const fields = [
    message.sender, message.address, message.subject, message.body,
    ...message.to, ...message.cc, ...message.attachments.map(({ name }) => name),
  ];
  // Hidden recipients are sender-side draft metadata, never received-message text.
  if (pending.has(message.folder) || message.folder === "sent") fields.push(...message.bcc);
  return fields.filter((field) => typeof field === "string").join(" ");
}

function fold(value, locale) {
  try { return value.normalize("NFC").toLocaleLowerCase(locale); }
  catch { return value.normalize("NFC").toLowerCase(); }
}

export function selectMessages(box, { folder = "inbox", query = "", category = "all", locale = "en" } = {}) {
  const needle = fold(plain(query).trim(), locale);
  return box.messages.filter((message) => {
    let inFolder = message.folder === folder;
    if (VIRTUAL_FOLDERS.includes(folder) || folder.startsWith("label:")) {
      if (excluded.has(message.folder)) return false;
      if (folder === "all") inFolder = true;
      else if (folder === "unread") inFolder = !message.read && !pending.has(message.folder);
      else if (folder === "starred") inFolder = message.starred;
      else if (folder === "important") inFolder = message.important;
      else if (folder === "purchases") inFolder = message.category === "purchases";
      else inFolder = message.labels.includes(folder.slice(6));
    }
    return inFolder && (category === "all" || message.category === category) &&
      (!needle || fold(searchable(message), locale).includes(needle));
  });
}

function snapshot(box) {
  return clone({ messages: box.messages, folders: box.folders, labels: box.labels });
}

function commit(box, next, record = true) {
  if (JSON.stringify(snapshot(box)) === JSON.stringify(snapshot(next))) return box;
  const history = record ? [...box.history, snapshot(box)].slice(-UNDO_LIMIT) : box.history;
  return { ...next, history };
}

function cleanTimers(message) {
  const next = { ...message };
  delete next.plusSend;
  delete next.pendingUntil;
  delete next.scheduledAt;
  delete next.snoozeUntil;
  delete next.snoozeFolder;
  return next;
}

function safeReturn(box, folder) {
  return validFolder(box, folder) && !["outbox", "scheduled", "snoozed", "spam", "trash"].includes(folder) ? folder : "inbox";
}

function moveMessage(box, message, folder) {
  if (message.folder === folder) return message;
  const from = pending.has(message.folder) ? "drafts" : message.folder === "snoozed" ? safeReturn(box, message.snoozeFolder) : message.folder;
  const restoreTrail = excluded.has(folder) ? [...message.restoreTrail, from].slice(-UNDO_LIMIT) : [];
  return { ...cleanTimers(message), folder, restoreTrail };
}

export function draftToMessage(draft, { id = draft?.id, now = Date.now() } = {}) {
  assertTime(now);
  if (!draft || typeof id !== "string" || !id) fail("messageIdMissing");
  const body = plain(draft.body);
  const recipientInput = {};
  for (const key of ["to", "cc", "bcc"]) {
    const value = key === "to" ? draft.to ?? draft.recipient : draft[key];
    recipientInput[key] = Array.isArray(value) ? value.join(", ") : plain(value);
  }
  const cleanDraft = cleanTimers(draft);
  for (const key of ["copies", "simulated", "sentAt"]) delete cleanDraft[key];
  return normalizeMessage({
    sender: "You · local demo",
    address: "you@tmail.example",
    initials: "A",
    date: "Just now",
    createdAt: now,
    ...clone(cleanDraft),
    id,
    updatedAt: now,
    body,
    paragraphs: [body],
    snippet: body,
    folder: "drafts",
    read: true,
    verified: false,
    plan: "free",
    recipientInput,
    to: recipientInput.to,
    cc: recipientInput.cc,
    bcc: recipientInput.bcc,
    restoreTrail: [],
  });
}

function replaceDraft(snapshotValue, message) {
  const next = clone(snapshotValue);
  const knownLabels = new Set(next.labels.map(({ id }) => id));
  const copy = { ...clone(message), labels: message.labels.filter((id) => knownLabels.has(id)) };
  const index = next.messages.findIndex(({ id }) => id === message.id);
  if (index < 0) next.messages.unshift(copy);
  else next.messages[index] = copy;
  return next;
}

export function applyMailboxAction(box, action, now = Date.now()) {
  assertTime(now);
  if (!action || typeof action.type !== "string") fail("invalidAction");
  const current = processDueMessages(box, now);
  const next = snapshot(current);
  const ids = new Set(strings(action.ids));
  const selected = current.messages.filter(({ id }) => ids.has(id));
  const update = (callback) => { next.messages = next.messages.map((message) => ids.has(message.id) ? callback(message) : message); };
  const requireFuture = () => {
    if (!Number.isFinite(action.at) || action.at <= now || action.at > 8_640_000_000_000_000) fail("futureTimeRequired");
  };
  const requireDrafts = () => {
    if (selected.some((message) => message.folder !== "drafts")) fail("draftRequired");
    if (selected.some((message) => validateDraft(message).errors.length)) fail("invalidRecipients");
    if (action.plan === "plus" && action.externalReviewed !== true &&
        selected.some(message => recipientReview(message).externalDomains.length)) fail("externalReviewRequired");
  };

  switch (action.type) {
    case "read":
    case "star":
    case "important": {
      if (typeof action.value !== "boolean") fail("invalidValue");
      const field = { read: "read", star: "starred", important: "important" }[action.type];
      update((message) => ({ ...message, [field]: action.value }));
      break;
    }
    case "category":
      if (!["primary", "updates", "promotions", "social", "purchases"].includes(action.value)) fail("invalidCategory");
      update((message) => ({ ...message, category: action.value }));
      break;
    case "move":
      if (!validFolder(current, action.folder) || ["sent", "drafts", "outbox", "scheduled", "snoozed"].includes(action.folder)) fail("invalidFolder");
      // Keep unfinished mail editable; generic folder moves are not send/cancel.
      if (!excluded.has(action.folder) && selected.some((message) => pending.has(message.folder))) fail("cannotMoveDraft");
      update((message) => moveMessage(current, message, action.folder));
      break;
    case "restore":
      update((message) => {
        if (!excluded.has(message.folder)) return message;
        const trail = [...message.restoreTrail];
        const previous = trail.pop() || "inbox";
        const folder = previous === "spam" ? "spam" : safeReturn(current, previous);
        return { ...cleanTimers(message), folder, restoreTrail: folder === "spam" ? trail : [] };
      });
      break;
    case "label":
      if (!current.labels.some(({ id }) => id === action.labelId)) fail("invalidLabel");
      if (typeof action.value !== "boolean") fail("invalidValue");
      update((message) => ({
        ...message,
        labels: action.value ? unique([...message.labels, action.labelId]) : message.labels.filter((id) => id !== action.labelId),
      }));
      break;
    case "create-folder":
    case "create-label": {
      const field = action.type === "create-folder" ? "folders" : "labels";
      next[field] = namedItems([...next[field], { id: action.id, name: action.name }], field === "folders" ? "folder" : "label");
      break;
    }
    case "delete-folder":
      if (!current.folders.some(({ id }) => id === action.id)) fail("invalidFolder");
      next.folders = next.folders.filter(({ id }) => id !== action.id);
      next.messages = next.messages.map((message) => ({
        ...message,
        folder: message.folder === action.id ? "inbox" : message.folder,
        restoreTrail: message.restoreTrail.map((folder) => folder === action.id ? "inbox" : folder),
        ...(message.snoozeFolder === action.id ? { snoozeFolder: "inbox" } : {}),
      }));
      break;
    case "delete-label":
      if (!current.labels.some(({ id }) => id === action.id)) fail("invalidLabel");
      next.labels = next.labels.filter(({ id }) => id !== action.id);
      next.messages = next.messages.map((message) => ({ ...message, labels: message.labels.filter((id) => id !== action.id) }));
      break;
    case "upsert-draft": {
      const id = action.id || action.draft?.id;
      const existing = current.messages.find((message) => message.id === id);
      if (existing && existing.folder !== "drafts") fail("draftRequired");
      const message = draftToMessage({ ...existing, ...action.draft }, { id, now });
      next.messages = replaceDraft(next, message).messages;
      if (action.history === false) {
        // Autosave is not an undo step and must not be lost by unrelated mailbox undo.
        const changed = commit(current, next, false);
        if (changed === current) return current;
        return { ...changed, history: current.history.map((entry) => replaceDraft(entry, message)) };
      }
      break;
    }
    case "send": {
      requireDrafts();
      const delayMs = action.delayMs ?? SEND_DELAY_MS;
      if (!Number.isFinite(delayMs) || delayMs < 1 || delayMs > 120_000) fail("invalidSendDelay");
      if (action.plan !== "plus" && delayMs > SEND_DELAY_MS) fail("plusRequired");
      if (action.plan === "plus" && !PLUS_DELAYS.includes(delayMs / 1000)) fail("invalidSendDelay");
      update((message) => ({ ...cleanTimers(message), plusSend: action.plan === "plus", folder: "outbox", pendingUntil: now + delayMs, read: true }));
      break;
    }
    case "schedule":
      requireFuture();
      requireDrafts();
      update((message) => ({ ...cleanTimers(message), plusSend: action.plan === "plus", folder: "scheduled", scheduledAt: action.at, read: true }));
      break;
    case "recall":
    case "open-copy": {
      const [message] = selected;
      if (selected.length !== 1 || ids.size !== 1 || message.folder !== "sent" ||
          !message.simulated || !message.copies || !Number.isFinite(message.sentAt)) fail("copyUnavailable");
      const copies = changeCopies(message, action, now);
      update(item => ({ ...item, copies }));
      // Undo must never reopen a withdrawn copy or rewind a recipient opening it.
      return { ...next, history: [] };
    }
    case "cancel-send":
      if (selected.some((message) => message.folder !== "outbox")) fail("sendWindowClosed");
      update((message) => ({ ...cleanTimers(message), folder: "drafts" }));
      break;
    case "cancel-schedule":
      if (selected.some((message) => message.folder !== "scheduled")) fail("scheduleNotPending");
      update((message) => ({ ...cleanTimers(message), folder: "drafts" }));
      break;
    case "snooze":
      requireFuture();
      if (selected.some((message) => pending.has(message.folder) || ["sent", "spam", "trash"].includes(message.folder))) fail("cannotSnooze");
      update((message) => ({
        ...cleanTimers(message),
        folder: "snoozed",
        snoozeUntil: action.at,
        snoozeFolder: message.folder === "snoozed" ? safeReturn(current, message.snoozeFolder) : message.folder,
      }));
      break;
    case "unsnooze":
      update((message) => message.folder === "snoozed" ?
        { ...cleanTimers(message), folder: safeReturn(current, message.snoozeFolder) } : message);
      break;
    case "delete-permanently":
      if (selected.some((message) => message.folder !== "trash")) fail("trashRequired");
      if (!selected.length) return current;
      next.messages = next.messages.filter((message) => !ids.has(message.id));
      // Explicit erasure also removes the in-memory undo copies of these messages.
      return { ...next, history: [] };
    default:
      fail("invalidAction");
  }
  return commit(current, next);
}

/** Call while the page is open; refresh/closing the page erases all schedules. */
export function processDueMessages(box, now = Date.now()) {
  assertTime(now);
  let changed = false;
  const messages = box.messages.map((message) => {
    if ((message.folder === "outbox" && Number.isFinite(message.pendingUntil) && message.pendingUntil <= now) ||
        (message.folder === "scheduled" && Number.isFinite(message.scheduledAt) && message.scheduledAt <= now)) {
      changed = true;
      // A suspended tab must not grant a fresh recall window on wake.
      const sentAt = message.folder === "scheduled" ? message.scheduledAt : message.pendingUntil;
      return { ...cleanTimers(message), folder: "sent", read: true, sentAt, simulated: true,
        ...(message.plusSend ? { copies: deliveryCopies(message) } : {}) };
    }
    if (message.folder === "snoozed" && Number.isFinite(message.snoozeUntil) && message.snoozeUntil <= now) {
      changed = true;
      return { ...cleanTimers(message), folder: safeReturn(box, message.snoozeFolder) };
    }
    return message;
  });
  // Undo cannot rewind delivery. Plus recall only changes simulated recipient access.
  return changed ? { ...box, messages, history: [] } : box;
}

export function undoMailbox(box, now = Date.now()) {
  const current = processDueMessages(box, now);
  if (!current.history.length) return current;
  const restored = clone(current.history.at(-1));
  const active = new Map(current.messages.map(message => [message.id, message.folder]));
  restored.messages = restored.messages.map((message) => {
    // Undo can restore draft text, but must never restart a cancelled send.
    if ((message.folder === "outbox" && (message.pendingUntil <= now || active.get(message.id) !== "outbox")) ||
        (message.folder === "scheduled" && (message.scheduledAt <= now || active.get(message.id) !== "scheduled"))) {
      return { ...cleanTimers(message), folder: "drafts" };
    }
    if (message.folder === "snoozed" && message.snoozeUntil <= now) {
      return { ...cleanTimers(message), folder: safeReturn(restored, message.snoozeFolder) };
    }
    return message;
  });
  return { ...restored, history: current.history.slice(0, -1) };
}

/** Reply recipients intentionally exclude hidden Bcc recipients in every mode. */
export function replyDraft(message, { mode = "reply", selfAddress = "you@tmail.example" } = {}) {
  if (!["reply", "reply-all", "forward"].includes(mode)) fail("invalidReplyMode");
  const subject = plain(message.subject);
  const body = typeof message.body === "string" ? message.body : strings(message.paragraphs).join("\n\n");
  const self = addressKey(selfAddress);
  const seen = new Set([self]);
  const dedupe = (values) => values.filter((address) => {
    if (!address || seen.has(addressKey(address))) return false;
    seen.add(addressKey(address));
    return true;
  });
  let to = [];
  let cc = [];
  if (mode !== "forward") {
    const sender = plain(message.replyTo) || plain(message.address);
    to = dedupe(addressKey(sender) === self ? parseRecipients(message.to) : [sender]);
    if (mode === "reply-all") {
      to.push(...dedupe(parseRecipients(message.to)));
      cc = dedupe(parseRecipients(message.cc));
    }
  }
  const prefix = mode === "forward" ? "Fwd: " : "Re: ";
  const alreadyPrefixed = mode === "forward" ? /^(?:fwd?|fw):/iu.test(subject) : /^re:/iu.test(subject);
  const quote = body.split("\n").map((line) => "> " + line).join("\n");
  return {
    to: to.join(", "),
    cc: cc.join(", "),
    bcc: "",
    subject: alreadyPrefixed ? subject : prefix + subject,
    body: "\n\n" + quote,
    attachments: [],
    labels: [],
  };
}
