import {STORAGE_KEY, loadDemoState, saveDemoState, clearDemoState} from './storage.js';
import {PLUS_DELAYS, RECALL_MS, copyStatus, privateRecipients, recipientReview, replacementDraft} from './plus.js';
import {getBadgeState} from './badges.js';
import {applyTranslations,getLocale,localeOptions,setLocale,t} from './i18n.js';
import {insertTextAtSelection} from './text.js';
import {createMailbox,selectMessages,applyMailboxAction,undoMailbox,processDueMessages,validateDraft,replyDraft,SEND_DELAY_MS} from './mailbox.js';
import {normalizeFormatting,addFormatMark,rebaseFormatting,formattedSegments,safeLink} from './formatting.js';

// Fictional samples only. Text/metadata persist in this browser; no mail transport or tracking.
const SELF='you@tmail.example';
const created=Date.now();
const sample=(id,sender,address,subject,body,extra={})=>({id,sender,address,subject,body,to:[SELF],cc:[],bcc:[],initials:sender.slice(0,1),folder:'inbox',category:'primary',read:false,starred:false,important:false,verified:false,verificationKind:'simulated',plan:'free',createdAt:created-60_000,...extra});
const seed=[
  sample('welcome','The T-Mail team','hello@tmail.example','A quieter inbox starts here.', 'Hello Alex,\n\nWelcome to T-Mail — Trust Email. We’re exploring an email service with useful everyday tools, clear identity information and less data collection.\n\nTry search, folders, labels, bulk actions or a demo draft. Demo text is saved in this browser until you reset it. Send only simulates delivery; no email leaves your device. Refreshing restores your mailbox, including pending demo deadlines.\n\nAll sample badges have the same appearance on every plan. Verification is free; Plus adds tools only. Use Verify a domain for a real DNS control check, which does not prove personal identity.\n\nYour feedback will help shape what comes next.\n\nThe T-Mail team', {verified:true,plan:'plus',starred:true,important:true,read:true}),
  sample('design','Maya Chen','maya@example.test','Same verification. Every plan.', 'Hi Alex,\n\nA badge should explain exactly what it means. Click the sample badge to understand its limited meaning; Plus cannot change it.\n\nA badge never guarantees that a sender is honest or an email is safe. A real identity-check method, costs and appeals process still need to be designed.\n\nCan you understand both states without guessing?\n\nMaya', {verified:true,starred:true,color:'avatar-mint',labels:['label-project']}),
  sample('privacy','Privacy workshop','workshop@example.test','Good privacy starts with less data.', 'Hello Alex,\n\nThis demo has no trackers, remote images or third-party scripts. Drafts, attachment metadata and settings are saved as readable data in browser localStorage. Use fictional information and Reset demo data on shared devices. The separate domain check contacts Cloudflare only when you request it.\n\nA future service still needs account security, encryption design, logging limits, backup recovery, safe mail rendering and independent review. Those features are not implemented here.\n\nBrowser spelling services and keyboard apps have their own privacy settings. Spelling assistance is off by default in this demo.\n\nPlease use fictional information while exploring.',{verified:true,category:'updates',color:'avatar-lavender',labels:['label-project']}),
  sample('receipt','Corner Studio','receipts@example.test','Your fictional stationery receipt 🧾','Hello Alex,\n\nHere is a made-up receipt for a notebook and pen. This message helps demonstrate the Purchases view and attachment manager.\n\nThe attached filename and size are sample metadata; no actual file exists or can be downloaded.\n\nCorner Studio',{category:'purchases',attachments:[{id:'sample-receipt',name:'sample-receipt.pdf',size:24576,type:'application/pdf'}],color:'avatar-peach'}),
  sample('newsletter','Community notebook','community@example.test','What should an inbox do better?','Hey Alex,\n\nA community email concept grows through useful feedback, contributions and honest testing.\n\nStars help show interest. A live beta also needs security, reliable delivery, abuse handling and a sustainable operating plan.\n\nThis fictional newsletter lets you try the local subscription organizer. Archiving it here does not unsubscribe from an external mailing list.',{category:'updates',subscription:true,color:'avatar-slate'}),
  sample('languages','A world of words 🌍','languages@example.test','नमस्ते · হ্যালো · مرحبًا · 你好 👋🏽','Hello, world! 🌍\n\nनमस्ते! अपने शब्दों में लिखें। 💙\nহ্যালো! নিজের ভাষায় লিখুন। ✨\nمرحبًا! اكتب بلغتك. 🌿\nسلام! اپنی زبان میں لکھیں۔ ☕️\nHola, mundo. 👋🏽\nBonjour le monde. 🎉\n你好，世界！🌏\nこんにちは。🌸\n안녕하세요. 🚀\n\nEmoji sequences: 👨‍👩‍👧‍👦 · 🏳️‍🌈 · 🇮🇳 · 👍🏽. Exact appearance depends on your device.\n\nUnicode content support is separate from translation coverage or real international-address delivery.',{verified:true,color:'avatar-mint'}),
  sample('membership','Sam Rivera','sam@example.test','A membership is not an identity check.','Hi Alex,\n\nThis fictional sender has a Plus membership but no verified identity. There is no verification badge.\n\nPayment never changes verification or badge styling. Identity checks in this demo are simulated; no identity documents or payments are accepted.',{plan:'plus',read:true,color:'avatar-slate'}),
  sample('archive-sample','Project notes','notes@example.test','A thought worth keeping','This sample starts in Archive. Move it to a custom folder, apply a label, or send it to Trash and restore it. The model remembers the previous folder.',{folder:'archive',read:true,labels:['label-personal']}),
  sample('spam-sample','Unknown sample sender','unknown@example.test','A fictional unwanted message','A harmless sample for the Spam view. Spam and Trash stay out of All Mail, Starred, label and search views outside those folders. Use Restore to return it to Inbox.',{folder:'spam',read:true}),
];
let mailbox=createMailbox(seed,{folders:[],labels:[{id:'label-project',name:'Project'},{id:'label-personal',name:'Personal'}]});
const state={folder:'inbox',selected:'welcome',query:'',category:'all',checked:new Set(),verified:true,verificationKind:'simulated',plan:'free'};
const settings={hold:10,theme:'system',density:'comfortable',fullScreen:false,shortcuts:true,spellcheck:false,signature:'Best,\nAlex'};
const restored = loadDemoState();
let storageRevision = restored.revision;
let persistencePaused = ['invalid', 'unsupported'].includes(restored.status);
let persistenceStatus = restored.status;
let lastSavedSignature = '';
const restoredLocale = restored.data?.locale || 'en';
if (restored.data) {
  mailbox = processDueMessages(restored.data.mailbox);
  Object.assign(settings, restored.data.settings);
  Object.assign(state, restored.data.state, {checked: new Set()});
}
let counter=0,composeId=null,composeAttachments=[],composeLabels=[],formatting=normalizeFormatting(),plainMode=true,previousBody='',lastTextTarget=null,lastSelection={start:0,end:0},currentBadgeDetails=null;
const $=selector=>document.querySelector(selector);
const composeDialog=$('#compose-dialog'),utilityDialog=$('#utility-dialog'),badgeDialog=$('#badge-dialog');
const element=(tag,text='',className='')=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
const button=(label,callback,className='secondary-button')=>{const node=element('button',label,className);node.type='button';node.addEventListener('click',callback);return node;};
const eng=text=>{const p=element('p',text);p.lang='en';return p;};
const uid=prefix=>`${prefix}-${++counter}-${Date.now().toString(36)}`;
const number=value=>new Intl.NumberFormat(getLocale()).format(value);
const bytes=value=>{const size=Number(value)||0;return size>=1024*1024?`${(size/1024/1024).toFixed(1)} MB`:size>=1024?`${(size/1024).toFixed(1)} KB`:`${size} B`;};
const dateText=value=>{try{return new Intl.DateTimeFormat(getLocale(),{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(value);}catch{return '';}};
const messageById=id=>mailbox.messages.find(message=>message.id===id);
const ownMessage=message=>['drafts','outbox','scheduled','sent'].includes(message.folder)||message.address===SELF;
function announce(text, english = false) {
  $('#live-status').textContent = text;
  $('#live-status').lang = english ? 'en' : getLocale();
}

function syncLocaleLinks() {
  $('#verify-domain').href = `./verify.html?lang=${encodeURIComponent(getLocale())}`;
}

function setMobileNavigation(open) {
  $('#mail-sidebar').classList.toggle('mobile-open', open);
  $('#mobile-navigation').setAttribute('aria-expanded', String(open));
}

function updateStorageNotice() {
  const notice = $('#persistence-status');
  if (!notice) return;
  const saved = ['saved', 'loaded', 'empty'].includes(persistenceStatus) && !persistencePaused;
  notice.textContent = t(saved ? 'savedLocal' : persistencePaused ? 'storagePaused' : 'storageFailed');
  if (composeId) {
    $('#draft-save-status').textContent = t(saved ? 'draftAutosaved' : persistencePaused ? 'storagePaused' : 'storageFailed');
    $('#draft-save-status').lang = getLocale();
  }
  $('#storage-notice').classList.toggle('storage-warning', !saved);
  $('#storage-conflict').hidden = !persistencePaused;
  if (persistencePaused) {
    $('#storage-conflict-text').textContent = persistenceStatus === 'conflict'
      ? 'Another tab changed or reset this demo. Saving is paused to avoid silently overwriting it. Load that version, or explicitly replace it with this tab.'
      : 'The saved demo is invalid or uses a different version. It has not been overwritten. Reset demo data, or explicitly replace it with this tab.';
  }
}

function saveBrowserState(force = false) {
  if (persistencePaused && !force) { updateStorageNotice(); return; }
  const data = {mailbox, settings, state: {...state, checked: undefined}, locale: getLocale()};
  const signature = JSON.stringify({...data, mailbox: {...mailbox, history: []}});
  if (!force && signature === lastSavedSignature) { updateStorageNotice(); return; }
  const result = saveDemoState(undefined, data, force ? {} : {expectedRevision: storageRevision});
  persistenceStatus = result.status;
  if (result.status === 'saved') {
    storageRevision = result.revision;
    lastSavedSignature = signature;
    persistencePaused = false;
  } else if (result.status === 'conflict') persistencePaused = true;
  updateStorageNotice();
}

function resetDemo() {
  const confirm = button(t('resetDemo'), () => {
    const result = clearDemoState();
    if (result.status === 'cleared' || result.status === 'empty') {
      // Do not save this tab's old content during navigation after an explicit reset.
      persistencePaused = true;
      location.reload();
    } else {
      persistenceStatus = result.status;
      updateStorageNotice();
      panel(t('resetDemo'), [eng('Browser storage could not be cleared. Remove this site’s data in browser settings to finish resetting the saved demo.'), button(t('close'), closePanel)]);
    }
  }, 'primary-button');
  confirm.id = 'confirm-reset-demo';
  panel(t('resetDemo'), [eng('Remove saved demo messages, drafts and settings from this browser, then restart with fictional samples? This affects other open T-Mail demo tabs. It does not clear other sites or prove secure erasure.'), confirm, button(t('cancel'), closePanel)]);
}

function tryRecall() {
  if (composeDialog.open && !saveCurrentDraft()) return;
  selectPlan('plus');
  const id = uid('recall-demo');
  const then = Date.now() - SEND_DELAY_MS - 50;
  mailbox = applyMailboxAction(mailbox, {type: 'upsert-draft', id, draft: {
    to: 'maya@tmail.example, alex@tmail.example', cc: 'sam@example.test',
    subject: 'Demo: the meeting moved to 3 pm',
    body: 'This is a fictional delivery for trying recall. Select an unread T-Mail copy below, or simulate opening it to see why recall becomes unavailable. Nothing was sent.',
  }}, then);
  mailbox = applyMailboxAction(mailbox, {type: 'send', ids: [id], plan: 'plus', delayMs: SEND_DELAY_MS, externalReviewed: true}, then);
  mailbox = processDueMessages(mailbox);
  state.selected = id;
  navigate('sent');
  showCopies(id, null, t('guidedRecallNotice'));
}

function panel(title, nodes = []) {
  $('#utility-title').textContent = title;
  $('#utility-title').lang = getLocale();
  const content = $('#utility-content');
  content.replaceChildren(...nodes);
  content.lang = getLocale();
  if (!utilityDialog.open) utilityDialog.showModal();
  return content;
}

const closePanel = () => utilityDialog.close();
utilityDialog.addEventListener('close', () => {
  if (!utilityDialog.open) $('#utility-content').replaceChildren();
});

function errorMessage(error) {
  const messages = {
    recipientMissing: 'Add at least one recipient in To, Cc or Bcc.',
    recipientInvalid: 'Use bare email addresses, separated by commas. Display names and full RFC address syntax are not supported by this local preview.',
    recipientDuplicate: 'A recipient appears more than once across To, Cc and Bcc. Remove duplicates before continuing.',
    futureTimeRequired: 'Choose a future time.',
    invalidTime: 'Choose a valid date and time.',
    duplicateName: 'That name is already in use.',
    invalidName: 'Enter a unique, non-empty name.',
    sendWindowClosed: 'The send window closed. Check Sent for Plus recall eligibility.',
    plusRequired: 'Enable the Plus preview first.',
    copyUnavailable: 'This copy is no longer eligible. Check its status in Sent.',
    externalReviewRequired: 'Review outside domains before continuing.',
    cannotSnooze: 'This message cannot be snoozed in its current folder.',
    messageNotDraft: 'Open this message as a draft first.',
    draftRequired: 'This message is no longer a draft. Open it from its current folder.',
    invalidRecipients: 'Review the recipient addresses before simulating this action.',
    scheduleNotPending: 'This schedule has already completed or been cancelled.',
    trashRequired: 'Move the selected messages to Trash before erasing them.',
    invalidFolder: 'Choose an existing folder.',
    cannotMoveDraft: 'Keep unfinished messages in Drafts; use labels, or move them to Trash or Spam. Cancel a pending send or schedule before editing.',
    selectionMissing: 'Select at least one message.',
  };
  return messages[error.code] || `This local action could not be completed (${error.code || 'invalid action'}).`;
}

function act(action, {quiet = false} = {}) {
  try {
    mailbox = applyMailboxAction(mailbox, action);
    render();
    if (!quiet) announce(t('actionApplied'));
    return true;
  } catch (error) {
    mailbox = processDueMessages(mailbox);
    render();
    panel(t('review'), [eng(errorMessage(error)), button(t('close'), closePanel)]);
    return false;
  }
}

function selectedIds() {
  return [...state.checked];
}

function visibleMessages() {
  return selectMessages(mailbox, {
    folder: state.folder,
    query: state.query,
    category: state.category,
    locale: getLocale(),
  });
}

function folderName(id) {
  if (id.startsWith('label:')) {
    return mailbox.labels.find(item => item.id === id.slice(6))?.name || t('labels');
  }
  return mailbox.folders.find(item => item.id === id)?.name || t(id);
}

function navigate(folder) {
  state.folder = folder;
  state.query = '';
  state.category = 'all';
  state.checked.clear();
  $('#search-input').value = '';
  document.querySelector('.mail-app').dataset.mobileView = 'list';
  setMobileNavigation(false);
  render();
  if (matchMedia('(max-width: 620px)').matches && !document.querySelector('dialog[open]')) {
    ($('#message-list .message-item') || $('#folder-title')).focus({preventScroll: true});
  }
}

function openMessage(id) {
  state.selected = id;
  mailbox = applyMailboxAction(mailbox, {type: 'read', ids: [id], value: true});
  // Reading removes a message from Unread, but must not replace its open reader.
  render({keepSelection: true});
  document.querySelector('.mail-app').dataset.mobileView = 'reader';
  $('#message-reader').focus({preventScroll: !matchMedia('(max-width: 620px)').matches});
}

function badgeIcon(variant) {
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const paths = [
    ['badge-shape', 'M12 1.4 15.2 3.1 18.8 3.3 20.5 6.5 22.6 9.4 21.8 13 22 16.5 19 18.5 16.7 21.3 13.1 21.5 9.7 22.6 6.8 20.5 3.5 19 3.2 15.4 1.4 12.3 3 9 3.1 5.4 6.4 3.8 9.3 1.6Z'],
    ['badge-check', 'm7.2 12 3.1 3.2 6.5-7'],
  ];
  for (const [className, d] of paths) {
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('class', className);
    path.setAttribute('d', d);
    svg.append(path);
  }
  const span = element('span', '', `verification-badge ${variant}`);
  span.setAttribute('aria-hidden', 'true');
  span.append(svg);
  return span;
}

function showBadgeDetails(name, badge) {
  currentBadgeDetails = {name, badge};
  $('#badge-person').textContent = name;
  $('#badge-verification').textContent = t(badge.visible ? 'verifiedSimulated' : 'unverifiedSimulated');
  $('#badge-cost').textContent = t('freeForEveryone');
  $('#badge-explanation').textContent = t(badge.visible ? 'badgeExplanationVerified' : 'badgeExplanationUnverified');
  if (!badgeDialog.open) badgeDialog.showModal();
}

function badgeButton(person) {
  const badge = getBadgeState(person);
  if (!badge.visible) return document.createTextNode('');
  const node = button('', () => showBadgeDetails(person.sender || 'Alex Morgan', badge), `verification-badge ${badge.variant}`);
  node.append(badgeIcon(badge.variant).firstChild);
  node.setAttribute('aria-label', `${person.sender || 'Alex Morgan'}: ${t('verifiedSimulated')}. ${t('viewBadgeDetails')}.`);
  return node;
}

function updateAccount() {
  const badge = getBadgeState(state);
  $('#account-badge').replaceChildren(badgeButton(state));
  const preview = badge.visible ? badgeIcon(badge.variant) : element('span', '○', 'unverified-indicator');
  $('#status-preview-badge').replaceChildren(preview);
  $('#status-preview-text').textContent = t(badge.visible ? 'previewVerifiedFree' : 'previewUnverified');
  $('#account-status').setAttribute('aria-label', t('accountDetails'));
}

const folderDefinitions = [
  ['inbox', '▣'], ['unread', '●'], ['starred', '☆'], ['important', '◇'],
  ['snoozed', '◷'], ['sent', '↗'], ['drafts', '▤'], ['outbox', '↑'],
  ['scheduled', '◴'], ['all', '▥'], ['purchases', '▱'], ['archive', '▧'],
  ['spam', '!'], ['trash', '⌫'],
];

function folderButton(id, symbol, label) {
  const node = button('', () => navigate(id), `folder-button${state.folder === id ? ' active' : ''}`);
  node.dataset.folder = id;
  if (state.folder === id) node.setAttribute('aria-current', 'page');
  const icon = element('span', symbol, 'folder-symbol');
  icon.setAttribute('aria-hidden', 'true');
  const title = element('span', label);
  title.dir = 'auto';
  const count = number(selectMessages(mailbox, {folder: id}).length);
  node.append(icon, title, element('span', count, 'folder-count'));
  return node;
}

function renderNavigation() {
  const primary = new Set(['inbox', 'drafts', 'outbox', 'sent']);
  $('#folder-nav').replaceChildren(...folderDefinitions.filter(([id]) => primary.has(id)).map(([id, symbol]) => folderButton(id, symbol, t(id))));
  $('#more-folder-nav').replaceChildren(...folderDefinitions.filter(([id]) => !primary.has(id)).map(([id, symbol]) => folderButton(id, symbol, t(id))));
  $('#custom-folders').replaceChildren(...mailbox.folders.map(item => folderButton(item.id, '▱', item.name)));
  $('#custom-labels').replaceChildren(...mailbox.labels.map(item => folderButton(`label:${item.id}`, '#', item.name)));
}

function renderList(keepSelection = false) {
  const visible = visibleMessages();
  const ids = new Set(visible.map(message => message.id));
  state.checked = new Set([...state.checked].filter(id => ids.has(id)));
  if (!keepSelection && !ids.has(state.selected)) state.selected = visible[0]?.id || null;
  $('#folder-title').textContent = folderName(state.folder);
  $('#message-count').textContent = t('messageCount', {count: number(visible.length)});
  $('#selected-count').textContent = state.checked.size ? t('selectionCount', {count: number(state.checked.size)}) : '';
  const all = $('#select-all');
  all.checked = visible.length > 0 && state.checked.size === visible.length;
  all.indeterminate = state.checked.size > 0 && state.checked.size < visible.length;
  all.disabled = !visible.length;
  document.querySelectorAll('[data-bulk],#organize-button').forEach(node => node.disabled = !state.checked.size);
  $('#undo-button').disabled = !mailbox.history.length;
  document.querySelectorAll('[data-category]').forEach(node => node.setAttribute('aria-pressed', String(node.dataset.category === state.category)));
  const list = $('#message-list');
  const focusedId = document.activeElement?.closest?.('.message-row')?.querySelector('.message-item')?.dataset.messageId;
  const wasCheckbox = document.activeElement?.matches?.('.message-checkbox');
  list.replaceChildren();
  if (!visible.length) {
    const empty = element('div', '', 'empty-state');
    empty.append(element('strong', t(state.query ? 'emptySearch' : 'emptyFolder')), element('span', t(state.query ? 'emptySearchHelp' : 'emptyReaderHelp')));
    list.append(empty);
    return;
  }
  for (const message of visible) {
    const row = element('div', '', `message-row${message.id === state.selected ? ' selected' : ''}${!message.read ? ' unread' : ''}`);
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = state.checked.has(message.id);
    check.className = 'message-checkbox';
    check.setAttribute('aria-label', `${t('select')}: ${message.subject || t('noSubject')}`);
    check.addEventListener('change', () => {
      check.checked ? state.checked.add(message.id) : state.checked.delete(message.id);
      renderList(true);
    });
    const item = button('', () => openMessage(message.id), 'message-item');
    item.dataset.messageId = message.id;
    item.tabIndex = message.id === state.selected ? 0 : -1;
    item.setAttribute('aria-pressed', String(message.id === state.selected));
    item.setAttribute('aria-describedby', 'list-keyboard-help');
    const head = element('span', '', 'message-item-head');
    const senderName = ownMessage(message) ? t('toAddress', {address: message.to.join(', ') || '—'}) : message.sender;
    const sender = element('span', senderName, 'message-item-sender');
    sender.dir = 'auto';
    head.append(sender);
    const badge = getBadgeState(message);
    if (badge.visible && !ownMessage(message)) {
      const icon = badgeIcon(badge.variant);
      icon.classList.add('is-small');
      head.append(icon);
    }
    if (message.starred) head.append(element('span', '★', 'message-item-star'));
    if (message.important) head.append(element('span', '◆', 'message-item-star'));
    head.append(element('span', dateText(message.sentAt || message.createdAt), 'message-item-date'));
    const subject = element('span', message.subject || t('noSubject'), 'message-item-subject');
    subject.dir = 'auto';
    const snippet = element('span', `${message.attachments.length ? '⌕ ' : ''}${message.body.replace(/\s+/gu, ' ')}`, 'message-item-snippet');
    snippet.dir = 'auto';
    item.append(head, subject, snippet);
    row.append(check, item);
    list.append(row);
  }
  if (focusedId) {
    const item = [...list.querySelectorAll('.message-item')].find(node => node.dataset.messageId === focusedId);
    (wasCheckbox ? item?.closest('.message-row').querySelector('.message-checkbox') : item)?.focus({preventScroll: true});
  }
}

function renderFormatted(container, text, format) {
  const fmt = normalizeFormatting(format);
  container.replaceChildren();
  container.className = `formatted-body fmt-font-${fmt.font} fmt-size-${fmt.size} fmt-color-${fmt.color} fmt-align-${fmt.alignment} fmt-indent-${fmt.indent}`;
  container.dir = 'auto';
  const segments = formattedSegments(text, fmt);
  const lines = text.split('\n');
  let offset = 0;
  const parent = fmt.list === 'none' ? container : element(fmt.list === 'number' ? 'ol' : 'ul');
  if (parent !== container) container.append(parent);
  for (const line of lines) {
    const paragraph = element(fmt.list === 'none' ? 'p' : 'li');
    paragraph.dir = 'auto';
    for (const segment of segments) {
      const start = Math.max(offset, segment.start);
      const end = Math.min(offset + line.length, segment.end);
      if (end <= start) continue;
      let span = element('span', text.slice(start, end));
      for (const mark of segment.marks) {
        if (mark.type === 'link') {
          const link = element('a');
          link.href = safeLink(mark.value);
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.append(span);
          span = link;
        } else {
          const wrapper = element('span', '', `fmt-${mark.type}`);
          wrapper.append(span);
          span = wrapper;
        }
      }
      paragraph.append(span);
    }
    if (!line.length) paragraph.append(document.createTextNode('\u200b'));
    parent.append(paragraph);
    offset += line.length + 1;
  }
}

function renderAttachmentRows(container, attachments, onRemove = null) {
  container.replaceChildren();
  for (const item of attachments) {
    const row = element('div', '', 'attachment-row');
    const icon = element('span', '⌕');
    icon.setAttribute('aria-hidden', 'true');
    const info = element('div');
    const name = element('strong', item.name || 'unnamed');
    name.dir = 'auto';
    const detail = element('small', `${bytes(item.size)} · ${t('metadataOnly')}`);
    info.append(name, detail);
    row.append(icon, info);
    if (onRemove) row.append(button(t('remove'), () => onRemove(item.id), ''));
    container.append(row);
  }
}

function selectPlan(plan) {
  state.plan = plan;
  $('#plan-select').value = plan;
  updateAccount();
  render();
  announce(t(state.verified ? (plan === 'plus' ? 'statusPlus' : 'statusFree') : 'statusNoBadge'));
}

function showPlus() {
  const active = state.plan === 'plus';
  const content = element('div', '', 'utility-stack plus-stack');
  content.append(eng('Local preview only. No account, payment, real mail or read tracking. Switching plans never changes your verification level.'));
  const features = [
    ['undoWindow', 'Free gives you 10 seconds. Plus lets you hold a new send for up to two minutes. Scheduled mail uses its chosen time.'],
    ['recall', 'Withdraw selected unread @tmail.example copies for 15 minutes after simulated delivery. Opened and external copies stay out of reach.'],
    ['replacement', 'Correct the original draft and address it only to people whose copies you withdrew. You review it again before sending.'],
    ['recipientCheck', 'Check outside domains, including Bcc, and move a visible list to Bcc before sending.'],
  ];
  for (const [key, description] of features) {
    const row = element('div', '', 'plus-feature');
    row.append(element('strong', t(key)), eng(description));
    content.append(row);
  }
  if (active) {
    const label = element('label', t('undoWindow'));
    const select = element('select');
    select.id = 'plus-delay';
    for (const seconds of PLUS_DELAYS) select.add(new Option(t('seconds', {count: number(seconds)}), String(seconds)));
    select.value = String(settings.hold);
    select.onchange = () => { settings.hold = Number(select.value); saveBrowserState(); };
    label.append(select);
    content.append(label);
    content.append(button(t('sampleDraft'), () => {
      closePanel();
      openCompose(null, {
        to: 'maya@tmail.example, alex@tmail.example', cc: 'sam@example.test',
        subject: 'Change of meeting time', body: 'Hi team, our meeting starts at 3 pm. See you there! 👋',
      });
    }, 'primary-button'));
  }
  content.append(button(t(active ? 'backFree' : 'tryPlus'), () => {
    selectPlan(active ? 'free' : 'plus');
    if (active) closePanel();
    else {
      showPlus();
      $('#plus-delay').focus();
    }
  }, active ? 'secondary-button' : 'primary-button'));
  panel(t('plusTools'), [content]);
}

function showCopies(id, selected = null, notice = '') {
  const message = messageById(id);
  if (state.plan !== 'plus' || message?.folder !== 'sent' || !message.copies) return closePanel();
  const content = element('div', '', 'utility-stack plus-stack');
  const now = Date.now();
  const deadline = message.sentAt + RECALL_MS;
  const title = element('strong', message.subject || t('noSubject'));
  title.dir = 'auto';
  content.append(title, eng('Sender view · simulated copies only. Select unread T-Mail recipients to recall. External mail, opened copies and saved copies cannot be withdrawn. No real read receipts are collected.'));
  if (notice) {
    const result = element('div', notice, 'notice');
    result.setAttribute('role', 'status');
    content.append(result);
  }
  const checks = [];
  const recall = button('', () => {
    const addresses = checks.filter(input => input.checked).map(input => input.value);
    if (act({type: 'recall', ids: [id], addresses, plan: state.plan}, {quiet: true})) {
      showCopies(id, null, t('recalledCount', {count: number(addresses.length)}));
    }
  }, 'primary-button');
  const sync = () => {
    const count = checks.filter(input => input.checked).length;
    recall.disabled = !count;
    recall.textContent = t('recallCount', {count: number(count)});
  };
  const chosen = () => new Set(checks.filter(input => input.checked).map(input => input.value));
  for (const copy of message.copies) {
    const status = copyStatus(message, copy, now);
    const row = element('div', '', 'copy-row');
    const label = element('label', '', 'check-label');
    if (status === 'unread') {
      const input = element('input');
      input.type = 'checkbox';
      input.checked = selected ? selected.has(copy.address) : true;
      input.value = copy.address;
      input.onchange = sync;
      checks.push(input);
      label.append(input);
    }
    const address = element('bdi', copy.field.toUpperCase() + ' · ' + copy.address);
    address.dir = 'ltr';
    label.append(address);
    row.append(label, element('span', t('copy_' + status), 'copy-status'));
    if (status === 'unread') {
      row.append(button(t('simulateOpen'), () => {
        if (act({type: 'open-copy', ids: [id], addresses: [copy.address], plan: state.plan}, {quiet: true})) {
          showCopies(id, chosen());
        }
      }, 'small-button'));
    }
    content.append(row);
  }
  if (checks.length) {
    const timer = element('span', '', 'hold-time');
    timer.id = 'recall-timer';
    timer.dataset.id = id;
    timer.dataset.until = String(deadline);
    timer.textContent = remaining(deadline);
    sync();
    content.append(timer, recall);
  }
  if (message.copies.some(copy => copy.status === 'recalled')) {
    content.append(eng('A replacement keeps the text and attachment details. Only recalled addresses are included, in their original To, Cc or Bcc fields. Review before sending.'));
    content.append(button(t('replacement'), () => {
      const draft = replacementDraft(messageById(id), state.plan);
      closePanel();
      openCompose(null, draft);
    }));
  }
  content.append(button(t('close'), closePanel));
  panel(t('recall'), [content]);
  title.tabIndex = -1;
  title.focus();
}

function remaining(until) {
  return t('timeLeft', {count: number(Math.max(0, Math.ceil((until - Date.now()) / 1000)))});
}

function renderSendStatus(message) {
  const status = $('#send-status');
  status.replaceChildren();
  status.hidden = true;
  if (message?.folder === 'outbox') {
    const timer = element('strong', remaining(message.pendingUntil), 'hold-time');
    timer.id = 'hold-timer';
    timer.dataset.until = String(message.pendingUntil);
    status.append(timer, button(t('cancelEdit'), () => {
      if (act({type: 'cancel-send', ids: [message.id]})) {
        state.selected = message.id;
        navigate('drafts');
        openCompose(messageById(message.id));
      }
    }, 'primary-button'));
  } else if (message?.folder === 'sent' && message.copies) {
    const count = message.copies.filter(copy => copy.status === 'recalled').length;
    status.append(element('strong', count ? t('recalledCount', {count: number(count)}) : t('plusTools')));
    status.append(button(t('recall'), () => state.plan === 'plus' ? showCopies(message.id) : showPlus(), 'secondary-button'));
  }
  status.hidden = !status.childElementCount;
}

function addRecipientReview(content, recipients, proceed) {
  const {visible, externalDomains, internalCount} = recipientReview(recipients);
  const summary = element('div', '', 'plus-feature');
  summary.append(element('strong', t('recipientCheck')));
  summary.append(eng(`${internalCount} T-Mail address(es). Only unread @tmail.example copies can be recalled within 15 minutes after simulated delivery.`));
  if (externalDomains.length) {
    const domains = element('bdi', externalDomains.join(', '));
    domains.dir = 'ltr';
    summary.append(eng('Outside domains including Bcc · no recall'), domains);
    const confirm = element('label', '', 'check-label');
    const check = element('input');
    check.type = 'checkbox';
    proceed.disabled = true;
    check.onchange = () => { proceed.disabled = !check.checked; };
    confirm.append(check, element('span', t('reviewExternal')));
    summary.append(confirm);
  }
  if (visible > 1) {
    summary.append(eng('Keep addresses private from each other by moving all To and Cc recipients to Bcc. This returns you to the draft for review.'));
    summary.append(button(t('moveBcc'), () => {
      const hidden = privateRecipients(recipients, state.plan);
      $('#draft-recipient').value = hidden.to;
      $('#draft-cc').value = hidden.cc;
      $('#draft-bcc').value = hidden.bcc;
      $('#extra-recipients').hidden = false;
      $('#cc-toggle').setAttribute('aria-expanded', 'true');
      closePanel();
      saveCurrentDraft();
      $('#draft-bcc').focus();
    }));
  }
  content.append(summary);
}

function renderReader() {
  const message = messageById(state.selected);
  const reader = $('#message-reader');
  renderSendStatus(message);
  reader.classList.toggle('empty-reader', !message);
  for (const selector of ['#message-text', '#reader-attachments', '#reader-labels', '#reader-actions', '#recipient-content']) {
    $(selector).replaceChildren();
  }
  $('#reader-time').hidden = true;
  if (!message) {
    $('#message-subject').textContent = t('emptyReader');
    $('#message-text').append(element('p', t('emptyReaderHelp')));
    return;
  }
  $('#reader-category').textContent = `${folderName(message.folder)} · ${t(message.category)}`;
  $('#message-subject').textContent = message.subject || t('noSubject');
  $('#sender-avatar').textContent = message.initials || 'A';
  $('#sender-avatar').className = `avatar ${message.color || ''}`;
  $('#sender-name').textContent = ownMessage(message) ? t('you') : message.sender;
  $('#sender-address').textContent = message.address || SELF;
  $('#sender-badge').replaceChildren(ownMessage(message) ? document.createTextNode('') : badgeButton(message));
  $('#message-date').textContent = dateText(message.sentAt || message.createdAt);
  for (const [type, field] of [['To', 'to'], ['Cc', 'cc'], ['Bcc', 'bcc']]) {
    if (field === 'bcc' && !ownMessage(message)) continue;
    if (message[field].length) {
      const line = element('p', `${type}: ${message[field].join(', ')}`);
      line.dir = 'auto';
      $('#recipient-content').append(line);
    }
  }
  $('#recipient-details').hidden = !$('#recipient-content').childNodes.length;
  $('#star-message').textContent = message.starred ? '★' : '☆';
  $('#star-message').setAttribute('aria-pressed', String(message.starred));
  $('#star-message').setAttribute('aria-label', t(message.starred ? 'unstarMessage' : 'starMessage'));
  $('#important-message').textContent = message.important ? '◆' : '◇';
  $('#important-message').setAttribute('aria-pressed', String(message.important));
  $('#important-message').setAttribute('aria-label', t('important'));
  for (const id of message.labels) {
    const label = mailbox.labels.find(item => item.id === id);
    if (label) $('#reader-labels').append(element('span', label.name, 'chip'));
  }
  renderFormatted($('#message-text'), message.body, message.formatting);
  $('#message-text').classList.add('message-text');
  renderAttachmentRows($('#reader-attachments'), message.attachments);
  const actions = $('#reader-actions');
  const add = (label, callback) => actions.append(button(t(label), callback, ''));
  if (message.folder === 'drafts') {
    add('editDraft', () => openCompose(message));
  } else if (message.folder === 'outbox') {
    add('cancelSend', () => {
      if (act({type: 'cancel-send', ids: [message.id]})) {
        state.selected = message.id;
        navigate('drafts');
      }
    });
  } else if (message.folder === 'scheduled') {
    add('editSchedule', () => {
      if (act({type: 'cancel-schedule', ids: [message.id]})) openCompose(messageById(message.id));
    });
  } else if (message.folder === 'trash') {
    add('restore', () => act({type: 'restore', ids: [message.id]}));
    add('deleteForever', () => confirmErase([message.id]));
  } else {
    for (const [label, mode] of [['reply', 'reply'], ['replyAll', 'reply-all'], ['forward', 'forward']]) {
      add(label, () => openCompose(null, replyDraft(message, {mode, selfAddress: SELF})));
    }
    if (message.folder === 'snoozed') add('unsnooze', () => act({type: 'unsnooze', ids: [message.id]}));
    else if (!['spam', 'sent'].includes(message.folder)) add('snooze', () => timePanel('snooze', [message.id]));
    if (message.folder === 'spam') add('restore', () => act({type: 'restore', ids: [message.id]}));
  }
  add('print', () => printMessage(message));
  const at = message.pendingUntil || message.scheduledAt || message.snoozeUntil;
  if (at) {
    $('#reader-time').hidden = false;
    $('#reader-time').lang = 'en';
    $('#reader-time').textContent = message.folder === 'outbox'
      ? 'Use the countdown above to cancel before simulated delivery. No email will leave this tab.'
      : `${message.folder === 'snoozed' ? 'Returns to its previous folder' : 'Simulates sending'} at ${dateText(at)}. The original deadline is saved. Overdue demo actions run when this page is open again; no background mail service exists.`;
  }
  $('#message-footnote').textContent = t(ownMessage(message) ? 'localMessageFootnote' : 'sampleFootnote');
}

function render({keepSelection = false} = {}) {
  const focusedFolder = document.activeElement?.dataset.folder;
  $('#plus-tools').textContent = t(state.plan === 'plus' ? 'plusTools' : 'tryPlus');
  renderNavigation();
  renderList(keepSelection);
  renderReader();
  if (focusedFolder) [...document.querySelectorAll('.folder-button')].find(node => node.dataset.folder === focusedFolder)?.focus({preventScroll: true});
  saveBrowserState();
}

function readComposer() {
  return {
    id: composeId,
    to: $('#draft-recipient').value,
    cc: $('#draft-cc').value,
    bcc: $('#draft-bcc').value,
    subject: $('#draft-subject').value,
    body: $('#draft-body').value,
    attachments: composeAttachments,
    labels: composeLabels,
    formatting: plainMode ? normalizeFormatting() : formatting,
    plainText: plainMode,
    category: messageById(composeId)?.category || 'primary',
  };
}

function saveCurrentDraft() {
  if (!composeId) return false;
  try {
    mailbox = applyMailboxAction(mailbox, {
      type: 'upsert-draft', id: composeId, draft: readComposer(), history: false,
    });
    $('#draft-save-status').textContent = t('draftAutosaved');
    $('#draft-save-status').lang = getLocale();
    render();
    return true;
  } catch (error) {
    $('#draft-save-status').textContent = errorMessage(error);
    $('#draft-save-status').lang = 'en';
    return false;
  }
}

function syncFormatUI() {
  for (const key of ['font', 'size', 'color', 'alignment', 'list']) $(`#format-${key}`).value = formatting[key];
  $('#plain-mode').checked = plainMode;
  $('#format-toolbar').hidden = plainMode;
  $('#format-hint').hidden = plainMode;
  $('#preview-panel').hidden = plainMode;
  if (!plainMode) renderFormatted($('#draft-preview'), $('#draft-body').value, formatting);
}

function renderComposeAttachments() {
  renderAttachmentRows($('#compose-attachments'), composeAttachments, id => {
    composeAttachments = composeAttachments.filter(item => item.id !== id);
    renderComposeAttachments();
    saveCurrentDraft();
  });
  if (composeAttachments.length) {
    const note = eng('Only filenames, sizes and types are kept. File contents are not read, uploaded, scanned or attached to real mail. Photos are metadata only; inline photo preview is planned.');
    note.className = 'muted';
    $('#compose-attachments').append(note);
  }
  $('#compose-labels').replaceChildren(...composeLabels.flatMap(id => {
    const label = mailbox.labels.find(item => item.id === id);
    return label ? [element('span', label.name, 'chip')] : [];
  }));
}

function openCompose(existing = null, prefill = {}) {
  if (composeId && composeDialog.open && !saveCurrentDraft()) return;
  const draft = existing || prefill;
  composeId = existing?.id || uid('draft');
  const recipientText = key => draft.recipientInput?.[key] ?? (Array.isArray(draft[key]) ? draft[key].join(', ') : draft[key] || '');
  $('#draft-recipient').value = recipientText('to');
  $('#draft-cc').value = recipientText('cc');
  $('#draft-bcc').value = recipientText('bcc');
  $('#draft-subject').value = draft.subject || '';
  $('#draft-body').value = draft.body || '';
  $('#compose-plus').hidden = state.plan !== 'plus';
  $('#compose-plus').textContent = t('plusHold', {count: number(settings.hold)});
  previousBody = $('#draft-body').value;
  composeAttachments = structuredClone(draft.attachments || []);
  composeLabels = [...(draft.labels || [])];
  formatting = normalizeFormatting(draft.formatting);
  plainMode = draft.plainText !== false;
  $('#extra-recipients').hidden = !($('#draft-cc').value || $('#draft-bcc').value);
  $('#cc-toggle').setAttribute('aria-expanded', String(!$('#extra-recipients').hidden));
  $('#emoji-panel').hidden = true;
  $('#emoji-toggle').setAttribute('aria-expanded', 'false');
  composeDialog.classList.toggle('is-fullscreen', settings.fullScreen);
  $('#expand-compose').setAttribute('aria-pressed', String(settings.fullScreen));
  $('#resume-draft').hidden = true;
  $('#draft-body').spellcheck = settings.spellcheck;
  $('#draft-subject').spellcheck = settings.spellcheck;
  syncFormatUI();
  renderComposeAttachments();
  lastTextTarget = $('#draft-body');
  lastSelection = {start: previousBody.length, end: previousBody.length};
  saveCurrentDraft();
  if (!composeDialog.open) composeDialog.showModal();
  $('#draft-recipient').focus();
}

function clearComposerBuffer() {
  // The saved draft lives in the mailbox model. Release redundant editor copies
  // when closing it, and never retain a minimized draft after explicit erasure.
  composeId = null;
  composeAttachments = [];
  composeLabels = [];
  formatting = normalizeFormatting();
  plainMode = true;
  previousBody = '';
  lastTextTarget = null;
  lastSelection = {start: 0, end: 0};
  for (const id of ['draft-recipient', 'draft-cc', 'draft-bcc', 'draft-subject', 'draft-body']) {
    document.getElementById(id).value = '';
  }
  for (const id of ['compose-attachments', 'compose-labels', 'draft-preview']) {
    document.getElementById(id).replaceChildren();
  }
  $('#resume-draft').hidden = true;
  $('#draft-save-status').textContent = t('sessionOnly');
}

function closeComposer(minimize = false) {
  if (!composeId || !saveCurrentDraft()) return;
  composeDialog.close();
  $('#resume-draft').hidden = !minimize;
  if (!minimize) {
    const id = composeId;
    clearComposerBuffer();
    navigate('drafts');
    state.selected = id;
    render();
    [...$('#message-list').querySelectorAll('.message-item')].find(node => node.dataset.messageId === id)?.focus({preventScroll: true});
    announce(t(['saved', 'loaded'].includes(persistenceStatus) && !persistencePaused ? 'draftAutosaved' : persistencePaused ? 'storagePaused' : 'storageFailed'));
  }
}

function discardDraft() {
  const id = composeId;
  if (!id) return;
  panel(t('discard'), [
    eng('Move this local draft to Trash? You can restore it or use Undo before refreshing.'),
    button(t('discard'), () => {
      closePanel();
      if (act({type: 'move', ids: [id], folder: 'trash'})) {
        composeDialog.close();
        clearComposerBuffer();
        navigate('trash');
      }
    }),
    button(t('cancel'), closePanel),
  ]);
}

const warningText = {
  subjectEmpty: 'The subject is empty.',
  bodyEmpty: 'The message body is empty.',
  attachmentMissing: 'The message mentions an attachment, but none is selected. This reminder checks common English attachment words only.',
  manyVisibleRecipients: 'More than five visible recipients. Consider Bcc if their addresses should remain private.',
};

function reviewDraft(onContinue) {
  if (!saveCurrentDraft()) return;
  const validation = validateDraft(readComposer());
  if (validation.errors.length) {
    panel(t('review'), [
      ...validation.errors.map(code => eng(errorMessage({code}))),
      button(t('backToDraft'), closePanel),
    ]);
    return;
  }
  const content = element('div', '', 'utility-stack');
  content.append(eng('Review the recipients before simulating this action. Nothing is delivered to a real mailbox.'));
  for (const field of ['to', 'cc', 'bcc']) {
    if (!validation.recipients[field].length) continue;
    const paragraph = eng(`${field.toUpperCase()}: ${validation.recipients[field].join(', ')}`);
    paragraph.dir = 'auto';
    content.append(paragraph);
  }
  for (const code of validation.warnings) {
    const paragraph = eng(warningText[code] || code);
    paragraph.className = 'notice';
    content.append(paragraph);
  }
  const proceed = button(t('continueDemo'), () => {
    closePanel();
    onContinue({plan: state.plan, externalReviewed: state.plan === 'plus' && !proceed.disabled});
  }, 'primary-button');
  if (state.plan === 'plus') addRecipientReview(content, validation.recipients, proceed);
  content.append(proceed, button(t('backToDraft'), closePanel));
  panel(t('review'), [content]);
}

function sendDraft() {
  reviewDraft(options => {
    const id = composeId;
    const delayMs = options.plan === 'plus' ? settings.hold * 1000 : SEND_DELAY_MS;
    if (!act({type: 'send', ids: [id], delayMs, ...options})) return;
    composeDialog.close();
    clearComposerBuffer();
    navigate('outbox');
    document.querySelector('.mail-app').dataset.mobileView = 'reader';
    if (matchMedia('(max-width: 620px)').matches) $('#message-reader').focus();
    state.selected = id;
    render();
    announce(t('sendQueued', {count: number(delayMs / 1000)}));
    $('#send-status button').focus();
  });
}

function dateInputValue(time) {
  const date = new Date(time);
  const pad = value => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function timePanel(mode, ids, options = {}) {
  const form = element('form', '', 'utility-stack');
  form.append(eng(mode === 'schedule'
    ? 'Choose when to simulate sending. The deadline is saved in this browser and processed when the demo is open again. No real background scheduling service exists.'
    : 'Choose when this message returns to its previous folder. The saved deadline is processed when the demo is open again.'));
  const label = element('label', t('localTime'));
  const input = document.createElement('input');
  input.type = 'datetime-local';
  input.required = true;
  input.value = dateInputValue(Date.now() + 60 * 60_000);
  input.min = dateInputValue(Date.now() + 60_000);
  label.append(input);
  const error = element('p', '', 'error-text');
  error.lang = 'en';
  const submit = element('button', t(mode === 'schedule' ? 'schedule' : 'snooze'), 'primary-button');
  submit.type = 'submit';
  form.append(label, eng(`Time zone: ${Intl.DateTimeFormat().resolvedOptions().timeZone || 'device local time'}.`), error, submit);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const at = new Date(input.value).getTime();
    if (!Number.isFinite(at) || at <= Date.now()) {
      error.textContent = 'Choose a valid future time.';
      return;
    }
    try {
      mailbox = applyMailboxAction(mailbox, {type: mode, ids, at, ...options});
      closePanel();
      if (mode === 'schedule') {
        composeDialog.close();
        clearComposerBuffer();
      }
      navigate(mode === 'schedule' ? 'scheduled' : 'snoozed');
      state.selected = ids[0];
      render();
      announce(t('actionApplied'));
    } catch (err) {
      error.textContent = errorMessage(err);
    }
  });
  panel(t(mode === 'schedule' ? 'schedule' : 'snooze'), [form]);
}

function confirmErase(ids) {
  panel(t('deleteForever'), [
    eng('Erase these local messages and clear the current undo history? This cannot be undone in this session.'),
    button(t('deleteForever'), () => {
      closePanel();
      if (act({type: 'delete-permanently', ids}) && ids.includes(composeId)) {
        clearComposerBuffer();
      }
    }, 'danger-button'),
    button(t('cancel'), closePanel),
  ]);
}

function organize(ids, composeOnly = false) {
  if (!ids.length) return;
  const stack = element('div', '', 'utility-stack');
  if (!composeOnly) {
    const label = element('label', t('moveTo'));
    const select = document.createElement('select');
    const options = [
      {id: 'inbox', name: t('inbox')}, {id: 'archive', name: t('archive')},
      {id: 'spam', name: t('spam')}, {id: 'trash', name: t('trash')}, ...mailbox.folders,
    ];
    for (const item of options) {
      const option = element('option', item.name);
      option.value = item.id;
      select.append(option);
    }
    label.append(select);
    stack.append(label, button(t('moveTo'), () => {
      if (act({type: 'move', ids, folder: select.value})) closePanel();
    }));
  }
  stack.append(element('h3', t('labels')));
  for (const label of mailbox.labels) {
    const row = element('label', '', 'check-label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = composeOnly ? composeLabels.includes(label.id) : ids.every(id => messageById(id)?.labels.includes(label.id));
    input.addEventListener('change', () => {
      if (composeOnly) {
        composeLabels = input.checked ? [...new Set([...composeLabels, label.id])] : composeLabels.filter(id => id !== label.id);
        renderComposeAttachments();
        saveCurrentDraft();
      } else {
        act({type: 'label', ids, labelId: label.id, value: input.checked});
      }
    });
    row.append(input, document.createTextNode(label.name));
    stack.append(row);
  }
  if (!mailbox.labels.length) stack.append(eng('Create a label in the sidebar first.'));
  if (!composeOnly) {
    stack.append(element('h3', t('more')));
    const categoryLabel = element('label', t('category'));
    const categorySelect = document.createElement('select');
    for (const category of ['primary', 'updates', 'purchases']) {
      const option = element('option', t(category));
      option.value = category;
      categorySelect.append(option);
    }
    categoryLabel.append(categorySelect);
    stack.append(
      categoryLabel,
      button(t('applyCategory'), () => {
        if (act({type: 'category', ids, value: categorySelect.value})) closePanel();
      }),
      button(t('starred'), () => {
        if (act({type: 'star', ids, value: true})) closePanel();
      }),
      button(t('important'), () => {
        if (act({type: 'important', ids, value: true})) closePanel();
      }),
    );
  }
  stack.append(button(t('close'), closePanel));
  panel(t(composeOnly ? 'labels' : 'organize'), [stack]);
}

function newNamedItem(kind) {
  const form = element('form', '', 'utility-stack');
  const label = element('label', t('name'));
  const input = document.createElement('input');
  input.type = 'text';
  input.required = true;
  input.maxLength = 60;
  input.dir = 'auto';
  input.autocomplete = 'off';
  label.append(input);
  const error = element('p', '', 'error-text');
  error.lang = 'en';
  const submit = element('button', t('create'), 'primary-button');
  submit.type = 'submit';
  form.append(label, error, submit);
  form.addEventListener('submit', event => {
    event.preventDefault();
    try {
      mailbox = applyMailboxAction(mailbox, {type: `create-${kind}`, id: uid(kind), name: input.value});
      closePanel();
      render();
      announce(t('actionApplied'));
    } catch (err) {
      error.textContent = errorMessage(err);
    }
  });
  panel(t(kind === 'folder' ? 'newFolder' : 'newLabel'), [form]);
  input.focus();
}

function manageNamedItems() {
  const nodes = [eng('Folders hold messages in one location. Labels can be applied to many messages without moving them. Deleting a custom folder moves its messages to Inbox; deleting a label keeps its messages.')];
  for (const [kind, items] of [['folder', mailbox.folders], ['label', mailbox.labels]]) {
    nodes.push(element('h3', t(kind === 'folder' ? 'folders' : 'labels')));
    for (const item of items) {
      const row = element('div', '', 'utility-row');
      row.append(element('span', item.name), button(t('remove'), () => {
        if (!act({type: `delete-${kind}`, id: item.id})) return;
        if (state.folder === item.id || state.folder === `label:${item.id}`) navigate('inbox');
        manageNamedItems();
      }, ''));
      nodes.push(row);
    }
  }
  nodes.push(button(t('newFolder'), () => newNamedItem('folder')), button(t('newLabel'), () => newNamedItem('label')));
  panel(t('manageLabels'), nodes);
}

function printMessage(message) {
  const area = $('#print-area');
  area.replaceChildren();
  area.append(element('h1', message.subject || t('noSubject')));
  const metadata = `T-Mail — Trust Email · LOCAL DEMO\n${message.address || SELF}\nTo: ${(message.to || []).join(', ')}${message.cc?.length ? '\nCc: ' + message.cc.join(', ') : ''}`;
  const meta = element('p', metadata, 'print-meta');
  meta.dir = 'auto';
  area.append(meta);
  const body = element('div');
  renderFormatted(body, message.body, message.formatting);
  area.append(body);
  if (message.attachments?.length) {
    area.append(eng(`Attachment metadata only: ${message.attachments.map(item => `${item.name} (${bytes(item.size)})`).join(', ')}`));
  }
  area.append(eng('Local simulation. No real email has been sent.'));
  window.print();
}

function showSettings() {
  const form = element('div', '', 'utility-stack');
  form.append(eng('Settings and demo messages are saved in this browser as readable localStorage data. They are not encrypted or synced to an account. Use fictional information; Reset demo data removes this demo’s saved state.'));
  function selectSetting(key, labelKey, choices, onChange) {
    const label = element('label', t(labelKey));
    const select = document.createElement('select');
    for (const [value, textKey] of choices) {
      const option = element('option', t(textKey));
      option.value = value;
      select.append(option);
    }
    select.value = settings[key];
    select.addEventListener('change', () => {
      settings[key] = select.value;
      onChange(select.value);
      saveBrowserState();
    });
    label.append(select);
    form.append(label);
  }
  function toggleSetting(key, labelKey, onChange = () => {}) {
    const label = element('label', '', 'check-label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = settings[key];
    input.addEventListener('change', () => {
      settings[key] = input.checked;
      onChange(input.checked);
      saveBrowserState();
    });
    label.append(input, document.createTextNode(t(labelKey)));
    form.append(label);
  }
  selectSetting('theme', 'theme', [['system', 'system'], ['light', 'light'], ['dark', 'dark']], value => document.body.dataset.theme = value);
  selectSetting('density', 'density', [['comfortable', 'comfortable'], ['compact', 'compact']], value => document.body.dataset.density = value);
  toggleSetting('fullScreen', 'defaultFullscreen');
  toggleSetting('shortcuts', 'enableShortcuts');
  toggleSetting('spellcheck', 'spellcheck', value => {
    $('#draft-body').spellcheck = value;
    $('#draft-subject').spellcheck = value;
  });
  const spelling = eng("Spelling assistance is off by default. It uses your browser’s spelling settings; enhanced services may send text to its provider. Browser extensions and keyboard apps have separate settings.");
  spelling.className = 'notice';
  form.append(spelling);
  const signatureLabel = element('label', t('signature'));
  const signature = document.createElement('textarea');
  signature.value = settings.signature;
  signature.rows = 3;
  signature.spellcheck = false;
  signature.dir = 'auto';
  signature.addEventListener('input', () => { settings.signature = signature.value; saveBrowserState(); });
  signatureLabel.append(signature);
  form.append(signatureLabel, button(t('close'), closePanel));
  panel(t('settings'), [form]);
}

function showAttachments() {
  const nodes = [eng('Browse sample and selected file metadata. No file bytes are read, stored, scanned, uploaded or available for download. This view also includes metadata in Spam and Trash until erased.')];
  for (const message of mailbox.messages) {
    if (!message.attachments.length) continue;
    const header = button(message.subject || t('noSubject'), () => {
      closePanel();
      navigate(message.folder);
      state.selected = message.id;
      render();
    }, 'text-button');
    const rows = element('div', '', 'attachment-list');
    renderAttachmentRows(rows, message.attachments);
    nodes.push(header, rows);
  }
  if (nodes.length === 1) nodes.push(eng('No attachment metadata in this session.'));
  panel(t('attachments'), nodes);
}

function showStorage() {
  const serialized = JSON.stringify({messages: mailbox.messages, folders: mailbox.folders, labels: mailbox.labels});
  const textBytes = new TextEncoder().encode(serialized).length;
  const references = mailbox.messages.flatMap(message => message.attachments);
  const referencedBytes = references.reduce((sum, file) => sum + file.size, 0);
  const nodes = [
    eng(`Current mailbox data: approximately ${bytes(textBytes)} of UTF-8 serialized text and metadata.`),
    eng(`Selected or sample file sizes: ${bytes(referencedBytes)} across ${references.length} metadata entries. These file bytes are not loaded or stored by T-Mail.`),
    eng('This estimates saved mailbox text and metadata, not an account quota or total memory. It excludes UI and browser overhead. Refresh restores saved state; Reset demo data clears it. localStorage is readable by code on the same web origin and by someone using your browser profile.'),
    eng('Use Trash to restore or erase local messages. A production quota, encrypted storage and retention controls require the future email service.'),
    button(t('trash'), () => { closePanel(); navigate('trash'); }),
  ];
  panel(t('storage'), nodes);
}

function showSubscriptions() {
  const nodes = [eng('A local organizer for fictional newsletters. Archive moves existing sample messages only. It does not unsubscribe, contact senders or create a real mail filtering rule. Standards-based unsubscribe and persistent rules are planned.')];
  const senders = [...new Set(mailbox.messages.filter(message => message.subscription).map(message => message.address))];
  for (const address of senders) {
    const row = element('div', '', 'utility-row');
    const ids = mailbox.messages.filter(message => message.address === address && !['spam', 'trash', 'archive'].includes(message.folder)).map(message => message.id);
    const archive = button(t('archive'), () => {
      if (act({type: 'move', ids, folder: 'archive'})) showSubscriptions();
    }, '');
    archive.disabled = !ids.length;
    row.append(element('span', address), archive);
    nodes.push(row);
  }
  panel(t('subscriptions'), nodes);
}

function showPlanned() {
  const list = element('ul');
  list.lang = 'en';
  for (const text of [
    'Current focus: reliable controlled recall and free, evidence-based domain verification.',
    'Cloud Drive and calendar integrations are outside the current focus.',
    'Protected or confidential delivery: no encryption or expiring secure-link service is implemented. Expiry cannot prevent a recipient copying content.',
    'Meeting availability: calendar permissions, event creation and time-zone conflict handling are planned.',
    'Inline photos: the current picker retains metadata only. Safe image rendering and real attachment delivery are planned.',
    'Real send/receive, background scheduling, unsubscribe requests, mail import, recovery and identity checks require a reviewed backend.',
  ]) list.append(element('li', text));
  panel(t('plannedFeatures'), [eng('These broader mailbox ideas are parked while we validate recall and free domain verification. They are not promised or active services.'), list, button(t('settings'), showSettings)]);
}

function showHelp() {
  const list = element('ul');
  list.lang = 'en';
  for (const text of [
    'Compose a fictional message, save it, reopen it from Drafts, then simulate sending. Free offers 10 seconds to cancel. Try Plus for up to 120 seconds, recipient checks and selective 15-minute recall of unread @tmail.example copies in Sent.',
    'Select messages for bulk read/unread, archive, spam, trash, folder and label actions. Undo reverses the most recent eligible action. Permanent erasure clears undo history.',
    'Pending deadlines survive reload. Due demo actions run when the page is open again, not in the background. Completed delivery remains a local simulation.',
    'Rich mode uses a plain text editor plus a safe formatting preview. Select words for text marks; font, size, color, alignment and lists affect the entire body.',
    'Unicode text and emoji are supported. Nine language previews cover core labels; detailed new help and some status explanations remain in English. Message content is not translated.',
    'No private email, phone numbers, passwords or identity documents are needed. Please keep feedback and GitHub issues free of personal data.',
  ]) list.append(element('li', text));
  const shortcuts = element('ul');
  shortcuts.lang = 'en';
  for (const [key, text] of [['C', 'Compose a new demo draft'], ['/', 'Focus search'], ['?', 'Open help'], ['S', 'Star or unstar the selected message'], ['↑ / ↓', 'Move focus through messages; Enter opens one'], ['Esc', 'Close a dialog or return to the mobile message list; closing the composer saves its draft']]) {
    const item = element('li');
    item.append(element('kbd', key), document.createTextNode(` — ${text}`));
    shortcuts.append(item);
  }
  panel(t('help'), [list, element('h3', t('keyboardShortcuts')), eng('Character shortcuts can be turned off in Settings. They do not run while typing, using an input method or interacting with a dialog.'), shortcuts, button(t('plannedFeatures'), showPlanned)]);
}

function showAbout() {
  const nodes = [
    eng('T-Mail — Trust Email is an early open-source email concept. This demo focuses on controlled recall and free domain verification. Extra mailbox tools are secondary experiments.'),
    eng('All sample senders and messages are fictional. No accounts, real email delivery, identity checks, payments or audited encryption are implemented.'),
    eng('The mailbox sends no outbound content requests. Demo text is saved in browser localStorage. The separate domain check sends the domain lookup to Cloudflare only after you press Check DNS. GitHub Pages serves the public static files and sees normal hosting requests. Clicking the GitHub feedback link or a link you add opens that external site; browser and operating-system services have their own privacy settings.'),
    eng('Public source makes the work inspectable. A live service also needs security, privacy, deliverability, abuse handling and operating readiness. Stars and feedback show interest; they are not safety evidence.'),
    button(t('plannedFeatures'), showPlanned),
  ];
  panel(t('about'), nodes);
}

function addFiles(input) {
  const metadata = Array.from(input.files || []).map(file => ({id: uid('attachment'), name: file.name, size: file.size, type: file.type}));
  input.value = ''; // Release FileList handles; the demo retains metadata only.
  composeAttachments.push(...metadata);
  renderComposeAttachments();
  saveCurrentDraft();
}

function insertAtCursor(text) {
  const target = lastTextTarget || $('#draft-body');
  const before = target.value;
  const result = insertTextAtSelection(before, text, lastSelection.start, lastSelection.end);
  target.value = result.text;
  if (target.id === 'draft-body') {
    formatting = rebaseFormatting(before, result.text, formatting);
    previousBody = result.text;
  }
  target.focus();
  target.setSelectionRange(result.selectionStart, result.selectionEnd);
  lastSelection = {start: result.selectionStart, end: result.selectionEnd};
  syncFormatUI();
  saveCurrentDraft();
}

function insertLink() {
  if (lastTextTarget?.id !== 'draft-body' || lastSelection.start === lastSelection.end) {
    panel(t('link'), [eng('Select words in the message body, then choose Link.'), button(t('close'), closePanel)]);
    return;
  }
  const selection = {...lastSelection};
  const form = element('form', '', 'utility-stack');
  const label = element('label', 'URL (https:// or http://)');
  label.lang = 'en';
  const input = document.createElement('input');
  input.type = 'url';
  input.placeholder = 'https://example.test';
  input.required = true;
  input.spellcheck = false;
  label.append(input);
  const error = element('p', '', 'error-text');
  error.lang = 'en';
  const submit = element('button', t('add'), 'primary-button');
  submit.type = 'submit';
  form.append(label, error, submit);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!safeLink(input.value)) {
      error.textContent = 'Use an HTTP or HTTPS URL without embedded credentials. Other URL schemes are not supported.';
      return;
    }
    formatting = addFormatMark($('#draft-body').value, formatting, {...selection, type: 'link', value: input.value});
    closePanel();
    syncFormatUI();
    saveCurrentDraft();
  });
  panel(t('link'), [form]);
  input.focus();
}

$('#verification-select').addEventListener('change', event => {
  state.verified = event.target.value === 'verified';
  updateAccount();
  saveBrowserState();
  announce(t(state.verified ? 'statusVerified' : 'statusUnverified'));
});
$('#plan-select').addEventListener('change', event => selectPlan(event.target.value));
$('#plus-tools').addEventListener('click', showPlus);
$('#account-status').addEventListener('click', () => showBadgeDetails(`Alex Morgan · ${t('demoAccount')}`, getBadgeState(state)));
$('#search-input').addEventListener('input', event => {
  state.query = event.target.value;
  state.checked.clear();
  render();
});
document.querySelectorAll('[data-category]').forEach(node => node.addEventListener('click', () => {
  state.category = node.dataset.category;
  state.checked.clear();
  render();
}));
$('#select-all').addEventListener('change', event => {
  state.checked = new Set(event.target.checked ? visibleMessages().map(message => message.id) : []);
  renderList(true);
});
document.querySelectorAll('[data-bulk]').forEach(node => node.addEventListener('click', () => {
  const action = node.dataset.bulk;
  const ids = selectedIds();
  if (action === 'read' || action === 'unread') act({type: 'read', ids, value: action === 'read'});
  else if (action === 'restore') act({type: 'restore', ids});
  else act({type: 'move', ids, folder: action});
}));
$('#organize-button').addEventListener('click', () => organize(selectedIds()));
$('#undo-button').addEventListener('click', () => {
  const now = Date.now();
  mailbox = processDueMessages(mailbox, now);
  const canUndo = mailbox.history.length > 0;
  if (canUndo) mailbox = undoMailbox(mailbox, now);
  render();
  if (canUndo) announce(t('undone'));
  else announce('No eligible action remains to undo. Check Sent for Plus recall options.', true);
});
$('#refresh-button').addEventListener('click', () => {
  mailbox = processDueMessages(mailbox);
  render();
  announce(t('viewRefreshed'));
});
$('#star-message').addEventListener('click', () => {
  const message = messageById(state.selected);
  if (message) act({type: 'star', ids: [message.id], value: !message.starred});
});
$('#important-message').addEventListener('click', () => {
  const message = messageById(state.selected);
  if (message) act({type: 'important', ids: [message.id], value: !message.important});
});
$('#new-folder').addEventListener('click', () => newNamedItem('folder'));
$('#new-label').addEventListener('click', () => newNamedItem('label'));
$('#manage-labels').addEventListener('click', manageNamedItems);
$('#settings-button').addEventListener('click', showSettings);
$('#about-button').addEventListener('click', showAbout);
$('#attachments-button').addEventListener('click', showAttachments);
$('#subscriptions-button').addEventListener('click', showSubscriptions);
$('#storage-button').addEventListener('click', showStorage);
$('#help-button').addEventListener('click', showHelp);
document.querySelectorAll('[data-close-dialog]').forEach(node => node.addEventListener('click', () => document.getElementById(node.dataset.closeDialog).close()));

$('#compose-button').addEventListener('click', () => openCompose());
$('#minimize-compose').addEventListener('click', () => closeComposer(true));
$('#close-compose').addEventListener('click', () => closeComposer());
$('#save-draft').addEventListener('click', () => closeComposer());
composeDialog.addEventListener('cancel', event => {
  event.preventDefault();
  closeComposer();
});
$('#expand-compose').addEventListener('click', () => {
  const expanded = composeDialog.classList.toggle('is-fullscreen');
  $('#expand-compose').setAttribute('aria-pressed', String(expanded));
});
$('#resume-draft').addEventListener('click', () => {
  const draft = messageById(composeId);
  if (draft?.folder === 'drafts') openCompose(draft);
  else {
    clearComposerBuffer();
    announce('This draft was moved or erased. Find it in its current folder.', true);
  }
});
$('#discard-draft').addEventListener('click', discardDraft);
$('#cc-toggle').addEventListener('click', () => {
  $('#extra-recipients').hidden = !$('#extra-recipients').hidden;
  $('#cc-toggle').setAttribute('aria-expanded', String(!$('#extra-recipients').hidden));
});
$('#compose-form').addEventListener('submit', event => {
  event.preventDefault();
  sendDraft();
});
$('#schedule-draft').addEventListener('click', () => reviewDraft(options => timePanel('schedule', [composeId], options)));
$('#compose-label').addEventListener('click', () => {
  saveCurrentDraft();
  organize([composeId], true);
});
$('#print-draft').addEventListener('click', () => {
  if (saveCurrentDraft()) printMessage(messageById(composeId));
});
$('#compose-more').addEventListener('click', showPlanned);
$('#attachment-input').addEventListener('change', event => addFiles(event.target));
$('#photo-input').addEventListener('change', event => addFiles(event.target));
$('#insert-signature').addEventListener('click', () => {
  lastTextTarget = $('#draft-body');
  lastSelection = {start: lastTextTarget.value.length, end: lastTextTarget.value.length};
  insertAtCursor(`\n\n${settings.signature}`);
});
for (const input of [$('#draft-recipient'), $('#draft-cc'), $('#draft-bcc'), $('#draft-subject'), $('#draft-body')]) {
  input.addEventListener('input', () => {
    if (input.id === 'draft-body') {
      formatting = rebaseFormatting(previousBody, input.value, formatting);
      previousBody = input.value;
      syncFormatUI();
    }
    saveCurrentDraft();
  });
}
for (const input of [$('#draft-subject'), $('#draft-body')]) {
  for (const event of ['focus', 'select', 'keyup', 'click', 'input', 'blur']) input.addEventListener(event, () => {
    lastTextTarget = input;
    lastSelection = {start: input.selectionStart ?? input.value.length, end: input.selectionEnd ?? input.value.length};
  });
}
$('#plain-mode').addEventListener('change', event => {
  if (event.target.checked && !plainMode) {
    event.target.checked = false;
    panel(t('plainText'), [eng('Switch to plain text and clear the formatting preview? Your words, emoji and attachments stay unchanged.'), button(t('continueDemo'), () => {
      plainMode = true;
      formatting = normalizeFormatting();
      closePanel();
      syncFormatUI();
      saveCurrentDraft();
    }, 'primary-button'), button(t('cancel'), closePanel)]);
  } else {
    plainMode = event.target.checked;
    syncFormatUI();
    saveCurrentDraft();
  }
});
for (const key of ['font', 'size', 'color', 'alignment', 'list']) $(`#format-${key}`).addEventListener('change', event => {
  formatting = normalizeFormatting({...formatting, [key]: event.target.value});
  syncFormatUI();
  saveCurrentDraft();
});
document.querySelectorAll('[data-format-mark]').forEach(node => node.addEventListener('click', () => {
  if (lastTextTarget?.id !== 'draft-body' || lastSelection.start === lastSelection.end) {
    panel(t('review'), [eng('Select the words you want to format in the message body first.'), button(t('close'), closePanel)]);
    return;
  }
  formatting = addFormatMark($('#draft-body').value, formatting, {...lastSelection, type: node.dataset.formatMark});
  syncFormatUI();
  saveCurrentDraft();
}));
$('#insert-link').addEventListener('click', insertLink);
$('#indent-more').addEventListener('click', () => {
  formatting = normalizeFormatting({...formatting, indent: formatting.indent + 1});
  syncFormatUI();
  saveCurrentDraft();
});
$('#indent-less').addEventListener('click', () => {
  formatting = normalizeFormatting({...formatting, indent: formatting.indent - 1});
  syncFormatUI();
  saveCurrentDraft();
});
$('#clear-format').addEventListener('click', () => {
  formatting = normalizeFormatting();
  syncFormatUI();
  saveCurrentDraft();
});

const emojiChoices = [
  ['😊', 'Smiling face'], ['👋🏽', 'Waving hand, medium skin tone'], ['💙', 'Blue heart'],
  ['✨', 'Sparkles'], ['🙏', 'Folded hands'], ['👍🏽', 'Thumbs up, medium skin tone'],
  ['🎉', 'Party popper'], ['🚀', 'Rocket'], ['🌍', 'Globe showing Europe and Africa'],
  ['❤️', 'Red heart'], ['👏🏽', 'Clapping hands, medium skin tone'], ['👨‍👩‍👧‍👦', 'Family: man, woman, girl, boy'],
  ['🇮🇳', 'Flag: India'], ['🏳️‍🌈', 'Rainbow flag'], ['☕️', 'Hot beverage'],
  ['🌿', 'Herb'], ['🐱', 'Cat face'], ['🔥', 'Fire'], ['✅', 'Check mark button'],
  ['🌸', 'Cherry blossom'], ['🙂', 'Slightly smiling face'], ['🌏', 'Globe showing Asia and Australia'],
  ['🤝', 'Handshake'], ['💡', 'Light bulb'],
];
for (const [emoji, label] of emojiChoices) {
  const node = button(emoji, () => { insertAtCursor(emoji); announce(t('emojiInserted')); }, 'emoji-option');
  node.lang = 'en';
  node.title = label;
  node.setAttribute('aria-label', label);
  $('#emoji-grid').append(node);
}
$('#emoji-toggle').addEventListener('click', () => {
  $('#emoji-panel').hidden = !$('#emoji-panel').hidden;
  $('#emoji-toggle').setAttribute('aria-expanded', String(!$('#emoji-panel').hidden));
  if (!$('#emoji-panel').hidden) $('#emoji-grid button').focus();
});
for (const locale of localeOptions) {
  const option = element('option', locale.name);
  option.value = locale.code;
  option.lang = locale.code;
  option.dir = locale.dir;
  $('#language-select').append(option);
}
$('#language-select').addEventListener('change', event => {
  setLocale(event.target.value);
  applyTranslations();
  syncLocaleLinks();
  updateAccount();
  render();
  if (composeId) {
    syncFormatUI();
    renderComposeAttachments();
  }
  if (badgeDialog.open && currentBadgeDetails) showBadgeDetails(currentBadgeDetails.name, currentBadgeDetails.badge);
  announce(t('languageStatus'));
});
document.addEventListener('keydown', event => {
  if (event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented || document.querySelector('dialog[open]')) return;
  const target = event.target;
  if (target.closest?.('input,textarea,select,[contenteditable="true"],[role="textbox"]')) return;
  const focused = target.closest?.('.message-item');
  if (focused && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
    event.preventDefault();
    const items = [...$('#message-list').querySelectorAll('.message-item')];
    let index = items.indexOf(focused);
    index = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : Math.max(0, Math.min(items.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
    for (const item of items) item.tabIndex = -1;
    items[index]?.setAttribute('tabindex', '0');
    items[index]?.focus();
    return;
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    backToList();
    return;
  }
  if (!settings.shortcuts) return;
  const key = event.key.toLowerCase();
  if (key === 'c') { event.preventDefault(); openCompose(); }
  else if (key === '/') { event.preventDefault(); $('#search-input').focus(); }
  else if (key === '?') { event.preventDefault(); showHelp(); }
  else if (key === 's' && state.selected) { event.preventDefault(); $('#star-message').click(); }
});
function backToList() {
  document.querySelector('.mail-app').dataset.mobileView = 'list';
  setMobileNavigation(false);
  const item = [...$('#message-list').querySelectorAll('.message-item')].find(node => node.dataset.messageId === state.selected);
  (item || $('#search-input')).focus();
}
$('#back-to-list').addEventListener('click', backToList);
$('#mobile-navigation').addEventListener('click', () => setMobileNavigation($('#mobile-navigation').getAttribute('aria-expanded') !== 'true'));
$('#try-recall').addEventListener('click', tryRecall);
$('#reset-demo').addEventListener('click', resetDemo);
$('#reload-saved').addEventListener('click', () => { persistencePaused = true; location.reload(); });
$('#keep-this-tab').addEventListener('click', () => saveBrowserState(true));
window.addEventListener('storage', event => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  persistencePaused = true;
  persistenceStatus = 'conflict';
  updateStorageNotice();
});
window.addEventListener('pagehide', () => { if (!persistencePaused) saveBrowserState(); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && !persistencePaused) saveBrowserState();
});

setInterval(() => {
  const timer = $('#hold-timer');
  if (timer) timer.textContent = remaining(Number(timer.dataset.until));
  const recall = $('#recall-timer');
  if (utilityDialog.open && recall) {
    const until = Number(recall.dataset.until);
    if (Date.now() >= until) showCopies(recall.dataset.id);
    else recall.textContent = remaining(until);
  }
  const next = processDueMessages(mailbox);
  if (next === mailbox) return;
  const pendingId = state.folder === 'outbox' && state.selected;
  mailbox = next;
  if (pendingId && messageById(pendingId)?.folder === 'sent' && !state.checked.size && !state.query) {
    navigate('sent');
  } else render();
  announce(t('timersUpdated'));
}, 1000);
window.addEventListener('afterprint', () => $('#print-area').replaceChildren());
setLocale(restoredLocale);
document.body.dataset.theme = settings.theme;
document.body.dataset.density = settings.density;
$('#plan-select').value = state.plan;
$('#verification-select').value = state.verified ? 'verified' : 'unverified';
$('#search-input').value = state.query;
$('#language-select').value = getLocale();
applyTranslations();
syncLocaleLinks();
updateAccount();
render();
announce(t('defaultStatus'));

