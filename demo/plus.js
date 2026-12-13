// All recipients are fictional. No tracking, network lookups or real entitlement checks.
export const RECALL_MS = 15 * 60_000;
export const PLUS_DELAYS = Object.freeze([10, 30, 60, 120]);
const fields = ["to", "cc", "bcc"];
const domainOf = address => address.slice(address.lastIndexOf("@") + 1).toLowerCase();
const internal = address => domainOf(address) === "tmail.example";

function requirePlus(plan) {
  if (plan !== "plus") throw Object.assign(new Error("plusRequired"), { code: "plusRequired" });
}

// Called after ordinary recipient validation. Keep hidden addresses out of visible fields.
export function recipientReview(recipients) {
  const visible = [...recipients.to, ...recipients.cc];
  const all = [...visible, ...recipients.bcc];
  return {
    visible: visible.length,
    externalDomains: [...new Set(all.filter(address => !internal(address)).map(domainOf))],
    internalCount: all.filter(internal).length,
  };
}

export function privateRecipients(recipients, plan) {
  requirePlus(plan);
  return { to: "", cc: "", bcc: fields.flatMap(field => recipients[field]).join(", ") };
}

// A state per recipient models access to the single local body. No second copy is stored.
export function deliveryCopies(message) {
  return fields.flatMap(field => message[field].map(address => ({
    address, field, status: internal(address) ? "unread" : "external",
  })));
}

export function copyStatus(message, copy, now) {
  return copy.status === "unread" && now >= message.sentAt + RECALL_MS ? "expired" : copy.status;
}

export function changeCopies(message, action, now) {
  requirePlus(action.plan);
  const addresses = new Set(action.addresses);
  const opening = action.type === "open-copy";
  const selected = message.copies.filter(copy => addresses.has(copy.address));
  if (!addresses.size || selected.length !== addresses.size || (opening && selected.length !== 1) ||
      selected.some(copy => copy.status !== "unread" || (!opening && copyStatus(message, copy, now) !== "unread"))) {
    throw Object.assign(new Error("copyUnavailable"), { code: "copyUnavailable" });
  }
  return message.copies.map(copy => addresses.has(copy.address)
    ? { ...copy, status: opening ? "opened" : "recalled" }
    : copy);
}

export function replacementDraft(message, plan) {
  requirePlus(plan);
  const recalled = message.copies.filter(copy => copy.status === "recalled");
  if (!recalled.length) throw Object.assign(new Error("copyUnavailable"), { code: "copyUnavailable" });
  return {
    ...Object.fromEntries(fields.map(field => [field, recalled.filter(copy => copy.field === field).map(copy => copy.address)])),
    subject: message.subject, body: message.body, plainText: message.plainText,
    formatting: structuredClone(message.formatting), attachments: structuredClone(message.attachments),
  };
}
