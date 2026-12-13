import { getBadgeState } from "./badges.js";
import { applyTranslations, getLocale, localeOptions, setLocale, t } from "./i18n.js";
import { buildDemoDraft, insertTextAtSelection } from "./text.js";

// Fictional data only. No browser storage, requests, account system, or mail transport.
const messages = [
  {
    id: "welcome", sender: "The Open Verified team", address: "hello@openverified.example", initials: "ov",
    subject: "A quieter inbox starts here.", date: "10:42", category: "THE FIRST CHAPTER", color: "",
    verified: true, plan: "plus", starred: true, folder: "inbox",
    snippet: "A small beginning for a more thoughtful email experience.",
    paragraphs: [
      "Hello Alex,",
      "Welcome to a small beginning. We’re exploring what email could feel like when privacy, clarity, and a little breathing room come first.",
      "The idea is simple: a gray badge for a verified identity, and an optional blue glow for members who support the service. The identity standard stays the same. Payment never substitutes for verification.",
      "This is a local concept, so everything you see is fictional. Try the badge playground, search the inbox, or write a demo draft. Nothing is sent, and refreshing starts fresh.",
      "Your feedback will help shape what comes next.",
      "A calmer inbox, together.\nThe Open Verified Mail team",
    ],
  },
  {
    id: "design", sender: "Maya Chen", address: "maya@example.test", initials: "M", color: "avatar-mint",
    subject: "Same trust. A different shade.", date: "09:18", category: "THE BADGE IDEA",
    verified: true, plan: "free", starred: true, folder: "inbox", snippet: "A badge should tell you exactly what it means.",
    paragraphs: [
      "Hi Alex,",
      "Here’s the proposed distinction: gray means an identity check was completed. Blue means the same identity check was completed and the person has a Plus membership.",
      "Click a badge to see identity status and membership separately. Neither color promises that someone is honest or that an email is safe.",
      "In this prototype, all of those checks are simulated. A real verification method, review process, and appeal system still need to be designed and independently evaluated.",
      "What would make this easier to understand?\nMaya",
    ],
  },
  {
    id: "privacy", sender: "Privacy workshop", address: "workshop@example.test", initials: "P", color: "avatar-lavender",
    subject: "Good privacy starts with less data.", date: "Yesterday", category: "PRIVACY, IN PRACTICE",
    verified: true, plan: "free", starred: false, folder: "inbox", snippet: "Making commitments we can explain and inspect.",
    paragraphs: [
      "Hello Alex,",
      "This demo contains no trackers, remote fonts, third-party scripts, or persistent message storage. It keeps its fictional messages and your demo drafts in this tab’s memory.",
      "That is a useful starting point, not evidence that a future email service is secure. Account protection, encryption design, minimal logging, backups, deletion, and abuse handling need separate implementation and review.",
      "The local server still receives requests for the demo’s static files and may log them. No message content is intentionally sent anywhere by this demo code.",
      "We want privacy claims to stay specific and testable. Please keep real personal information out of the demo.",
      "The privacy workshop",
    ],
  },
  {
    id: "roadmap", sender: "Community notebook", address: "community@example.test", initials: "C", color: "avatar-peach",
    subject: "Help shape the next chapter.", date: "Yesterday", category: "BUILDING IN THE OPEN",
    verified: false, plan: "free", starred: false, folder: "inbox", snippet: "What would earn a place beside your current inbox?",
    paragraphs: [
      "Hey Alex,",
      "We’re starting with a public repository and a local concept so people can try the idea and tell us where it falls short.",
      "Community interest, including genuine stars and useful feedback, will guide whether we work toward a live beta. Stars alone are not a launch gate or a safety measure.",
      "Before accepting real mail or identities, we need a credible security review, reliable delivery and recovery, a sustainable operating plan, and a clear privacy policy.",
      "For now, what is the single most useful thing we should build next?",
      "The community notebook",
    ],
  },
  {
    id: "membership", sender: "Sam Rivera", address: "sam@example.test", initials: "S", color: "avatar-slate",
    subject: "A membership is not an identity check.", date: "Mon", category: "AN IMPORTANT DISTINCTION",
    verified: false, plan: "plus", starred: false, folder: "inbox", snippet: "Why a paid account can still have no badge.",
    paragraphs: [
      "Hi Alex,",
      "This fictional sender has a Plus membership but no verified identity. Notice that there is no verification badge next to the name.",
      "The proposed rule is straightforward: payment changes style only after verification. If a paid membership expires, a still-valid verified identity would keep its gray badge. If verification is revoked, the badge disappears regardless of membership.",
      "Use the controls on your account to explore each state. The controls only change a local UI preview; they do not prove anyone’s identity.",
      "Sam",
    ],
  },
  {
    id: "languages", sender: "A world of words 🌍", address: "languages@example.test", initials: "🌍", color: "avatar-mint",
    subject: "नमस्ते · হ্যালো · مرحبًا · 你好 👋🏽", date: "Mon", category: "LANGUAGES & EMOJI",
    verified: true, plan: "free", starred: false, folder: "inbox", snippet: "Hello · سلام · Hola · Bonjour · 日本語 · 한국어 ✨",
    paragraphs: [
      "Hello, world! 🌍 Every message can keep its own language, even when you change the interface language.",
      "नमस्ते! अपने शब्दों में लिखें। 💙\nহ্যালো! নিজের ভাষায় লিখুন। ✨",
      "مرحبًا! اكتب بلغتك. 🌿\nسلام! اپنی زبان میں لکھیں۔ ☕️",
      "Hola, mundo. 👋🏽\nBonjour le monde. 🎉\n你好，世界！🌏\nこんにちは。🌸\n안녕하세요. 🚀",
      "Emoji sequences stay together: 👨‍👩‍👧‍👦 · 🏳️‍🌈 · 🇮🇳 · 👍🏽. Your device and fonts determine the exact appearance.",
      "This is a fictional Unicode text sample. Real international email-address delivery is not implemented.",
    ],
  },
];

const state = { folder: "inbox", selected: "welcome", query: "", verified: true, plan: "free", draftCounter: 0 };
const $ = (selector) => document.querySelector(selector);
const list = $("#message-list");
const reader = $("#message-reader");
const badgeDialog = $("#badge-dialog");
const composeDialog = $("#compose-dialog");
const aboutDialog = $("#about-dialog");
const svgNS = "http://www.w3.org/2000/svg";
let currentBadgeDetails = null;
let lastTextTarget = $("#draft-body");
let lastSelection = { start: 0, end: 0 };

function localizedBadge(badgeState) {
  return {
    verification: t(badgeState.visible ? "verifiedSimulated" : "unverifiedSimulated"),
    membership: t(badgeState.membership === "Plus (preview)" ? "plusMembership" : "freeMembership"),
    explanation: t(badgeState.visible ? "badgeExplanationVerified" : "badgeExplanationUnverified"),
  };
}

function svgElement(name, attributes) {
  const element = document.createElementNS(svgNS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

function badgeIcon(variant) {
  const icon = svgElement("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" });
  icon.append(
    svgElement("path", { class: "badge-shape", d: "M12 1.4 15.2 3.1 18.8 3.3 20.5 6.5 22.6 9.4 21.8 13 22 16.5 19 18.5 16.7 21.3 13.1 21.5 9.7 22.6 6.8 20.5 3.5 19 3.2 15.4 1.4 12.3 3 9 3.1 5.4 6.4 3.8 9.3 1.6Z" }),
    svgElement("path", { class: "badge-check", d: "m7.2 12 3.1 3.2 6.5-7" }),
  );
  const wrapper = document.createElement("span");
  wrapper.className = `verification-badge ${variant}`;
  wrapper.setAttribute("aria-hidden", "true");
  wrapper.append(icon);
  return wrapper;
}

function showBadgeDetails(name, badgeState) {
  currentBadgeDetails = { name, badgeState };
  const labels = localizedBadge(badgeState);
  $("#badge-person").textContent = name;
  $("#badge-verification").textContent = labels.verification;
  $("#badge-membership").textContent = labels.membership;
  $("#badge-explanation").textContent = labels.explanation;
  if (!badgeDialog.open) badgeDialog.showModal();
}

function badgeButton(person) {
  const badgeState = getBadgeState(person);
  if (!badgeState.visible) return document.createTextNode("");
  const button = document.createElement("button");
  button.type = "button";
  button.className = `verification-badge ${badgeState.variant}`;
  const labels = localizedBadge(badgeState);
  button.setAttribute("aria-label", `${person.sender || "Alex Morgan"}: ${labels.verification}. ${labels.membership}. ${t("viewBadgeDetails")}.`);
  button.title = `${labels.verification} · ${labels.membership}`;
  button.append(badgeIcon(badgeState.variant).firstChild);
  button.addEventListener("click", () => showBadgeDetails(person.sender || "Alex Morgan", badgeState));
  return button;
}

function updateAccount() {
  const badgeState = getBadgeState(state);
  $("#account-badge").replaceChildren(badgeButton(state));
  const preview = $("#status-preview-badge");
  preview.replaceChildren();
  if (badgeState.visible) preview.append(badgeIcon(badgeState.variant));
  else {
    const empty = document.createElement("span");
    empty.className = "unverified-indicator";
    empty.textContent = "○";
    preview.append(empty);
  }
  $("#status-preview-text").textContent = t(badgeState.visible
    ? (state.plan === "plus" ? "previewVerifiedPlus" : "previewVerifiedFree")
    : "previewUnverified");
  const labels = localizedBadge(badgeState);
  $("#account-status").setAttribute("aria-label", `${t("accountDetails")}: ${labels.verification}, ${labels.membership}`);
}

function visibleMessages() {
  return messages.filter((message) => {
    const inFolder = state.folder === "starred" ? message.starred : message.folder === state.folder;
    const haystack = `${message.sender} ${message.address} ${message.subject} ${message.snippet} ${message.paragraphs.join(" ")}`.normalize("NFC").toLocaleLowerCase(getLocale());
    return inFolder && haystack.includes(state.query.normalize("NFC").toLocaleLowerCase(getLocale()).trim());
  });
}

function renderMessageList() {
  const visible = visibleMessages();
  if (!visible.some((message) => message.id === state.selected)) state.selected = visible[0]?.id || null;
  list.replaceChildren();
  $("#folder-title").textContent = t(state.folder);
  $("#message-count").textContent = t("messageCount", { count: new Intl.NumberFormat(getLocale()).format(visible.length) });
  $("#inbox-count").textContent = messages.filter((message) => message.folder === "inbox").length;
  $("#starred-count").textContent = messages.filter((message) => message.starred).length;
  $("#draft-count").textContent = messages.filter((message) => message.folder === "drafts").length;
  document.querySelectorAll(".folder-button").forEach((button) => {
    const active = button.dataset.folder === state.folder;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  if (!visible.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    const heading = document.createElement("strong");
    heading.textContent = t(state.query.trim() ? "emptySearch" : state.folder === "drafts" ? "emptyDrafts" : "emptyFolder");
    const explanation = document.createElement("span");
    explanation.textContent = t(state.query.trim() ? "emptySearchHelp" : state.folder === "drafts" ? "emptyDraftsHelp" : "emptyStarsHelp");
    empty.append(heading, explanation);
    list.append(empty);
  }
  for (const message of visible) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `message-item${message.id === state.selected ? " selected" : ""}`;
    button.setAttribute("aria-pressed", String(message.id === state.selected));
    button.setAttribute("aria-label", `${message.folder === "drafts" ? t("draftSender") : message.sender}: ${message.subject}${message.starred ? `, ${t("starredSuffix")}` : ""}`);
    const head = document.createElement("span");
    head.className = "message-item-head";
    const sender = document.createElement("span");
    sender.className = "message-item-sender";
    sender.dir = "auto";
    sender.textContent = message.folder === "drafts" ? t("toAddress", { address: message.address }) : message.sender;
    head.append(sender);
    const badgeState = getBadgeState(message);
    if (badgeState.visible && message.folder !== "drafts") {
      const badge = badgeIcon(badgeState.variant);
      badge.classList.add("is-small");
      head.append(badge);
    }
    if (message.starred) {
      const star = document.createElement("span");
      star.className = "message-item-star";
      star.textContent = "★";
      star.setAttribute("aria-hidden", "true");
      head.append(star);
    }
    const date = document.createElement("span");
    date.className = "message-item-date";
    date.textContent = message.folder === "drafts" ? t("justNow") : message.date;
    head.append(date);
    const subject = document.createElement("span");
    subject.className = "message-item-subject";
    subject.dir = "auto";
    subject.textContent = message.subject;
    const snippet = document.createElement("span");
    snippet.className = "message-item-snippet";
    snippet.dir = "auto";
    snippet.textContent = message.snippet;
    button.append(head, subject, snippet);
    button.addEventListener("click", () => {
      state.selected = message.id;
      renderMessageList();
      renderReader();
      list.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
    });
    list.append(button);
  }
}

function renderReader() {
  const message = messages.find((item) => item.id === state.selected);
  const body = $("#message-text");
  body.replaceChildren();
  reader.classList.toggle("empty-reader", !message);
  if (!message) {
    $("#message-subject").textContent = t("emptyReader");
    const p = document.createElement("p");
    p.textContent = t("emptyReaderHelp");
    body.append(p);
    return;
  }
  $("#reader-category").textContent = message.folder === "drafts" ? t("draftCategory") : message.category;
  $("#message-subject").textContent = message.subject;
  $("#sender-avatar").textContent = message.initials;
  $("#sender-avatar").className = `avatar ${message.color}`;
  $("#sender-name").textContent = message.folder === "drafts" ? t("draftSender") : message.sender;
  $("#sender-address").textContent = message.folder === "drafts" ? t("toAddress", { address: message.address }) : message.address;
  $("#sender-badge").replaceChildren(message.folder === "drafts" ? document.createTextNode("") : badgeButton(message));
  $("#message-date").textContent = message.folder === "drafts" ? t("justNow") : message.date;
  $("#star-message").setAttribute("aria-pressed", String(message.starred));
  $("#star-message").setAttribute("aria-label", t(message.starred ? "unstarMessage" : "starMessage"));
  $("#star-message").textContent = message.starred ? "★" : "☆";
  message.paragraphs.forEach((paragraph, index) => {
    const p = document.createElement("p");
    p.dir = "auto";
    p.textContent = paragraph;
    if (index === message.paragraphs.length - 1 && message.folder !== "drafts") p.className = "signature";
    body.append(p);
  });
  const footnote = $("#message-footnote");
  const square = document.createElement("span");
  square.className = "tiny-square";
  square.setAttribute("aria-hidden", "true");
  footnote.replaceChildren(square, document.createTextNode(t(message.folder === "drafts" ? "draftFootnote" : "sampleFootnote")));
}

function render() { renderMessageList(); renderReader(); }
function announce(text) { $("#live-status").textContent = text; }

$("#verification-select").addEventListener("change", (event) => {
  state.verified = event.target.value === "verified";
  updateAccount();
  announce(t(state.verified ? "statusVerified" : "statusUnverified"));
});
$("#plan-select").addEventListener("change", (event) => {
  state.plan = event.target.value;
  updateAccount();
  announce(t(state.verified ? (state.plan === "plus" ? "statusPlus" : "statusFree") : "statusNoBadge"));
});
$("#account-status").addEventListener("click", () => showBadgeDetails(`Alex Morgan · ${t("demoAccount")}`, getBadgeState(state)));
$("#search-input").addEventListener("input", (event) => { state.query = event.target.value; render(); });
document.querySelectorAll(".folder-button").forEach((button) => button.addEventListener("click", () => {
  state.folder = button.dataset.folder;
  state.query = "";
  $("#search-input").value = "";
  render();
}));
$("#star-message").addEventListener("click", () => {
  const message = messages.find((item) => item.id === state.selected);
  if (!message) return;
  message.starred = !message.starred;
  announce(t(message.starred ? "statusStarred" : "statusUnstarred"));
  render();
});
$("#compose-button").addEventListener("click", () => { composeDialog.showModal(); $("#draft-recipient").focus(); });
$("#about-button").addEventListener("click", () => aboutDialog.showModal());
document.querySelectorAll("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => document.getElementById(button.dataset.closeDialog).close()));
$("#compose-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const address = $("#draft-recipient").value;
  const subject = $("#draft-subject").value;
  const content = $("#draft-body").value;
  if (!address.trim() || !subject.trim() || !content.trim()) { announce(t("statusMissing")); return; }
  const id = `draft-${++state.draftCounter}`;
  messages.unshift({
    id, sender: "You · local demo draft", initials: "A", color: "",
    date: "Just now", category: "DRAFT · NOT SENT", verified: false, plan: "free", starred: false,
    folder: "drafts", ...buildDemoDraft({ recipient: address, subject, body: content }),
  });
  state.folder = "drafts";
  state.selected = id;
  state.query = "";
  $("#search-input").value = "";
  form.reset();
  lastTextTarget = $("#draft-body");
  lastSelection = { start: 0, end: 0 };
  $("#emoji-panel").hidden = true;
  $("#emoji-toggle").setAttribute("aria-expanded", "false");
  composeDialog.close();
  render();
  announce(t("statusSaved"));
});

// Each label describes a real Unicode sequence. The picker is entirely local;
// Unicode emoji names are English in this initial preview and marked lang=en.
const emojiChoices = [
  ["😊", "Smiling face"], ["👋🏽", "Waving hand, medium skin tone"], ["💙", "Blue heart"],
  ["✨", "Sparkles"], ["🙏", "Folded hands"], ["👍🏽", "Thumbs up, medium skin tone"],
  ["🎉", "Party popper"], ["🚀", "Rocket"], ["🌍", "Globe showing Europe and Africa"],
  ["❤️", "Red heart"], ["👏🏽", "Clapping hands, medium skin tone"], ["👨‍👩‍👧‍👦", "Family: man, woman, girl, boy"],
  ["🇮🇳", "Flag: India"], ["🏳️‍🌈", "Rainbow flag"], ["☕️", "Hot beverage"],
  ["🌿", "Herb"], ["🐱", "Cat face"], ["🔥", "Fire"], ["✅", "Check mark button"],
  ["🌸", "Cherry blossom"], ["🙂", "Slightly smiling face"], ["🌏", "Globe showing Asia and Australia"],
  ["🤝", "Handshake"], ["💡", "Light bulb"],
];
for (const [emoji, label] of emojiChoices) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "emoji-option";
  button.textContent = emoji;
  button.lang = "en";
  button.setAttribute("aria-label", label);
  button.title = label;
  button.addEventListener("click", () => {
    const inserted = insertTextAtSelection(lastTextTarget.value, emoji, lastSelection.start, lastSelection.end);
    lastTextTarget.value = inserted.text;
    lastTextTarget.focus();
    lastTextTarget.setSelectionRange(inserted.selectionStart, inserted.selectionEnd);
    lastSelection = { start: inserted.selectionStart, end: inserted.selectionEnd };
    announce(t("emojiInserted"));
  });
  $("#emoji-grid").append(button);
}
for (const input of [$("#draft-subject"), $("#draft-body")]) {
  for (const eventName of ["focus", "select", "keyup", "click", "input", "blur"]) {
    input.addEventListener(eventName, () => {
      lastTextTarget = input;
      lastSelection = { start: input.selectionStart ?? input.value.length, end: input.selectionEnd ?? input.value.length };
    });
  }
}
$("#emoji-toggle").addEventListener("click", () => {
  const panel = $("#emoji-panel");
  panel.hidden = !panel.hidden;
  $("#emoji-toggle").setAttribute("aria-expanded", String(!panel.hidden));
  if (!panel.hidden) $("#emoji-grid button").focus();
});

for (const locale of localeOptions) {
  const option = document.createElement("option");
  option.value = locale.code;
  option.textContent = locale.name;
  option.lang = locale.code;
  option.dir = locale.dir;
  $("#language-select").append(option);
}
$("#language-select").addEventListener("change", (event) => {
  setLocale(event.target.value);
  applyTranslations();
  updateAccount();
  render();
  if (badgeDialog.open && currentBadgeDetails) showBadgeDetails(currentBadgeDetails.name, currentBadgeDetails.badgeState);
  announce(t("languageStatus"));
});
setLocale("en");
$("#language-select").value = getLocale();
applyTranslations();
updateAccount();
render();
announce(t("defaultStatus"));
