import { createLifeUI } from './life.js';
import { createBulgariaUI } from './bulgaria.js';
import { createTimeToUI } from './timeto.js';
import { createBudgetUI } from './budget.js';
import { createBudgetRepository } from './budget-repository.js';
import { createAwsResourcesUI } from './aws-resources.js';
import { signOut, idToken } from './cognito.js';
import { show, setError } from './auth-view.js';
import {
  initStorage,
  resetStorage,
  createBudgetStorage,
  createTimeToStorage,
  createBulgariaStorage,
  createVisitPhotoStorage,
  createLifeStorage,
  listFiles,
  uploadFile,
  downloadUrl,
  shareFile,
  deleteFile,
  listInbox,
  readInbox,
  archiveInbox,
} from './storage.js';

const $ = (id) => document.getElementById(id);

let sessionEpoch = 0;
let authenticated = false;
const budget = createBudgetUI(() => createBudgetRepository(createBudgetStorage()));

const timeto = createTimeToUI(createTimeToStorage);
const bulgaria = createBulgariaUI(createBulgariaStorage,createVisitPhotoStorage);
const life = createLifeUI(createLifeStorage);
const awsResources = createAwsResourcesUI();
const trackers = { 'budget-panel': budget, 'timeto-panel': timeto, 'bulgaria-panel': bulgaria, 'life-panel': life, 'aws-panel': awsResources };
const startedTrackers = new Set();

function selectPanel(id) {
  for (const panel of ['budget-panel', 'files-view', 'inbox-view', 'timeto-panel', 'bulgaria-panel', 'life-panel', 'aws-panel']) $(panel).hidden = panel !== id;
  document.querySelectorAll('[data-panel]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.panel === id)));
}
document.querySelectorAll('[data-panel]').forEach(button => button.addEventListener('click', () => {
  selectPanel(button.dataset.panel);
  if(button.dataset.panel==='bulgaria-panel'&&matchMedia('(max-width:680px)').matches)requestAnimationFrame(()=>$('bulgaria-panel').scrollIntoView({block:'start',behavior:'instant'}));
  if (button.dataset.panel === 'inbox-view') refreshInbox();
  const tracker = trackers[button.dataset.panel];
  if (!authenticated || !tracker) return;
  if (startedTrackers.has(tracker)) {
    if (button.dataset.panel !== 'aws-panel') tracker.refresh();
  }
  else { startedTrackers.add(tracker); tracker.start(); }
}));

function fmtBytes(n) {
  if (n == null) return '';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v.toFixed(v < 10 && i > 0 ? 1 : 0)} ${units[i]}`;
}

function fmtDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleString();
}

// --- enter the authenticated app -------------------------------------------
export async function enterApp(session, email) {
  await initStorage(idToken(session));
  $('user-email').textContent = email || '';
  authenticated = true;
  sessionEpoch++;
  show('workspace');
  startedTrackers.clear();
  selectPanel('files-view');
  await Promise.all([refreshList(), refreshInbox()]);
}

async function openShare(file) {
  const dialog = $('file-share').content.firstElementChild.cloneNode(true);
  const copy = dialog.querySelector('.btn-primary');
  const field = dialog.querySelector('input');
  const expiry = dialog.querySelector('.share-expiry');
  const status = dialog.querySelector('.share-status');
  dialog.querySelector('.share-name').textContent = file.name;
  dialog.querySelector('.btn-ghost').onclick = () => dialog.close();
  let timer;
  dialog.onclose = () => { clearTimeout(timer); dialog.remove(); };
  $('files-view').append(dialog);
  dialog.showModal();
  try {
    const { url, expiresAt } = await shareFile(file.key);
    if (!dialog.open) return;
    const expire = () => {
      copy.disabled = true;
      field.value = '';
      field.hidden = true;
      status.textContent = '';
      expiry.textContent = 'Link expired. Close this window and choose Share again.';
    };
    expiry.textContent = `Expires ${expiresAt.toLocaleString()} (your local time).`;
    timer = setTimeout(expire, expiresAt - Date.now());
    field.value = url;
    field.hidden = false;
    field.onclick = () => field.select();
    copy.disabled = false;
    copy.onclick = async () => {
      if (Date.now() >= expiresAt) return expire();
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = 'Link copied.';
      } catch {
        field.focus();
        field.select();
        status.textContent = 'Copy the selected link manually.';
      }
    };
  } catch {
    expiry.textContent = 'Could not create a link. Check your connection and session, then try again.';
  }
}

let listRequest = 0;
async function refreshList() {
  const request = ++listRequest;
  const generation = sessionEpoch;
  setError($('files-error'), '');
  const list = $('file-list');
  list.innerHTML = '';
  try {
    const files = await listFiles();
    if (request !== listRequest || !authenticated || generation !== sessionEpoch) return;
    $('files-empty').hidden = files.length > 0;
    for (const f of files) {
      const li = document.createElement('li');
      li.className = 'file-row';

      const meta = document.createElement('div');
      meta.className = 'file-meta';
      meta.innerHTML =
        `<span class="file-name"></span>` +
        `<span class="file-sub">${fmtBytes(f.size)} · ${fmtDate(f.lastModified)}</span>`;
      meta.querySelector('.file-name').textContent = f.name;

      const actions = document.createElement('div');
      actions.className = 'file-actions';

      const dl = document.createElement('button');
      dl.className = 'btn-ghost';
      dl.textContent = 'Download';
      dl.addEventListener('click', async () => {
        const url = await downloadUrl(f.key);
        const a = document.createElement('a');
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener';
        a.click();
      });

      const del = document.createElement('button');
      del.className = 'btn-ghost danger';
      del.textContent = 'Delete';
      del.addEventListener('click', async () => {
        if (!confirm(`Delete "${f.name}"?`)) return;
        del.disabled = true;
        try {
          await deleteFile(f.key);
          await refreshList();
        } catch (err) {
          setError($('files-error'), err.message || String(err));
          del.disabled = false;
        }
      });

      const share = document.createElement('button');
      share.className = 'btn-ghost';
      share.textContent = 'Share';
      share.setAttribute('aria-label', `Share ${f.name}`);
      share.addEventListener('click', () => openShare(f));
      actions.append(dl, share, del);
      li.append(meta, actions);
      list.append(li);
    }
  } catch (err) {
    if (request !== listRequest || generation !== sessionEpoch) return;
    setError($('files-error'), err.message || String(err));
  }
}

// --- contact-form notifications (admin only) --------------------------------
function inboxField(label, value) {
  if (!value) return null;
  const row = document.createElement('div');
  row.className = 'inbox-field';
  const l = document.createElement('span');
  l.className = 'inbox-field-label';
  l.textContent = label;
  const v = document.createElement('span');
  v.className = 'inbox-field-value';
  v.textContent = value; // textContent — briefs are untrusted user input
  row.append(l, v);
  return row;
}

let inboxAccess;
let inboxRead = 0;
let inboxTimer;
function scheduleInboxRefresh() {
  clearTimeout(inboxTimer);
  if (authenticated && !document.hidden && inboxAccess !== false) {
    inboxTimer = setTimeout(refreshInbox, 120000);
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && authenticated && inboxAccess !== false) refreshInbox();
  else clearTimeout(inboxTimer);
});

async function refreshInbox() {
  if (!authenticated) return;
  const read = ++inboxRead;
  const generation = sessionEpoch;
  const current = () => authenticated && generation === sessionEpoch && read === inboxRead;
  const section = $('inbox-view');
  if (!section) return;
  const list = $('inbox-list');
  const badge = $('inbox-count');
  const empty = $('inbox-empty');

  let items;
  try {
    items = await listInbox();
  } catch (error) {
    if (!current()) return;
    if (error.name === 'AccessDenied' || error.$metadata?.httpStatusCode === 403) {
      inboxAccess = false;
      $('inbox-tab').hidden = true;
      $('aws-tab').hidden = true;
      if (!section.hidden) selectPanel('files-view');
      list.replaceChildren();
    } else {
      setError($('inbox-error'), 'Could not refresh enquiries. Try Refresh again.');
    }
    scheduleInboxRefresh();
    return;
  }

  if (!current()) return;
  inboxAccess = true;
  scheduleInboxRefresh();
  setError($('inbox-error'), '');
  $('inbox-tab').hidden = false;
  $('aws-tab').hidden = false;
  const count = items.length;
  const dot = $('notification-badge');
  dot.hidden = count === 0;
  dot.textContent = count > 99 ? '99+' : String(count);
  $('inbox-tab').setAttribute('aria-label', count ? `Notifications, ${count} pending` : 'Notifications');
  badge.hidden = count === 0;
  badge.textContent = count ? String(count) : '';
  empty.hidden = count > 0;
  if (section.hidden) return;

  const visible = items.slice(0, 50);
  const rows = new Map(Array.from(list.children, node => [node.dataset.key, node]));
  for (const [index, it] of visible.entries()) {
    if (!current() || section.hidden) return;
    const cached = rows.get(it.key);
    if (cached && cached.dataset.etag === (it.etag || '')) {
      rows.delete(it.key);
      if (list.children[index] !== cached) list.insertBefore(cached, list.children[index] || null);
      continue;
    }
    let brief = {};
    let readError = '';
    try {
      if (it.size > 256 * 1024) throw new Error('Oversize enquiry');
      brief = await readInbox(it.key);
      if (!brief || typeof brief !== 'object') throw new Error('Invalid enquiry');
    } catch {
      brief = {};
      readError = 'Enquiry details could not be loaded. Try Refresh again.';
    }

    if (!current() || section.hidden) return;
    const li = document.createElement('li');
    li.className = 'inbox-row';
    li.dataset.key = it.key;
    if (!readError) li.dataset.etag = it.etag || '';

    const head = document.createElement('div');
    head.className = 'inbox-head';
    const who = document.createElement('span');
    who.className = 'inbox-who';
    who.textContent = readError || brief.name || 'Enquiry';
    const when = document.createElement('span');
    when.className = 'inbox-when';
    when.textContent = fmtDate(brief.submittedAt || it.lastModified);
    head.append(who, when);

    const sub = document.createElement('div');
    sub.className = 'inbox-sub';
    sub.textContent =
      [brief.requestType, brief.serviceName].filter(Boolean).join(' · ') ||
      'Contact brief';

    const details = document.createElement('div');
    details.className = 'inbox-details';
    [
      ['Email', brief.email],
      ['Phone', brief.phone],
      ['Focus', brief.topic],
      ['Budget', brief.budget],
      ['Timeline', brief.timeline],
      ['Message', brief.details],
      ['From page', brief.page],
    ].forEach(([label, value]) => {
      const row = inboxField(label, value);
      if (row) details.append(row);
    });

    const actions = document.createElement('div');
    actions.className = 'inbox-actions';
    if (typeof brief.email === 'string' && /^[^\s@?,;]+@[^\s@?,;]+$/.test(brief.email)) {
      const reply = document.createElement('a');
      reply.className = 'btn-ghost';
      reply.textContent = 'Reply';
      reply.href = `mailto:${encodeURIComponent(brief.email)}?subject=${encodeURIComponent(
        'Re: your inquiry — ThePrivilegedCompany'
      )}`;
      actions.append(reply);
    }
    const done = document.createElement('button');
    done.className = 'btn-ghost danger';
    done.textContent = 'Mark done';
    done.addEventListener('click', async () => {
      done.disabled = true;
      try {
        await archiveInbox(it.key);
        if (generation !== sessionEpoch || !authenticated) return;
        await refreshInbox();
      } catch (err) {
        if (generation !== sessionEpoch || !authenticated) return;
        setError($('inbox-error'), err.message || String(err));
        done.disabled = false;
      }
    });
    actions.append(done);

    li.append(head, sub, details, actions);
    if (cached) { cached.remove(); rows.delete(it.key); }
    list.insertBefore(li, list.children[index] || null);
  }
  for (const stale of rows.values()) stale.remove();
}

$('inbox-refresh')?.addEventListener('click', refreshInbox);

// --- upload -----------------------------------------------------------------
async function handleFiles(fileList) {
  const generation = sessionEpoch;
  const files = Array.from(fileList || []);
  if (!files.length) return;
  setError($('files-error'), '');
  const status = $('upload-status');
  const failed = [];
  for (const file of files) {
    if (!authenticated || generation !== sessionEpoch) return;
    status.textContent = `Uploading ${file.name}…`;
    try {
      await uploadFile(file);
    } catch (err) {
      if (!authenticated || generation !== sessionEpoch) return;
      failed.push(file.name);
    }
  }
  if (!authenticated || generation !== sessionEpoch) return;
  status.textContent = failed.length ? `Could not upload: ${failed.join(', ')}. Please try again.` : '';
  $('file-input').value = '';
  await refreshList();
}

$('file-input').addEventListener('change', (e) => handleFiles(e.target.files));

const dropzone = $('dropzone');
['dragenter', 'dragover'].forEach((ev) =>
  dropzone.addEventListener(ev, (e) => {
    e.preventDefault();
    dropzone.classList.add('dragging');
  })
);
['dragleave', 'drop'].forEach((ev) =>
  dropzone.addEventListener(ev, (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragging');
  })
);
dropzone.addEventListener('drop', (e) => handleFiles(e.dataTransfer.files));
// Guard against the programmatic input.click() bubbling back to the dropzone
// (input is a child), which would re-enter this handler and stop the OS file
// picker from opening.
const fileInput = $('file-input');
dropzone.addEventListener('click', (e) => {
  if (e.target === fileInput) return;
  fileInput.click();
});

dropzone.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); fileInput.click(); }
});

// --- logout -----------------------------------------------------------------
$('logout-btn').addEventListener('click', () => {
  if ((budget.hasUnsaved() || timeto.hasUnsaved() || life.hasUnsaved() || bulgaria.hasUnsaved()) && !confirm('This entry has not been saved. Sign out and discard it?')) return;
  sessionEpoch++;
  authenticated = false;
  clearTimeout(inboxTimer);
  inboxAccess = undefined;
  budget.stop();
  timeto.stop();
  bulgaria.stop();
  life.stop();
  awsResources.stop();
  startedTrackers.clear();
  document.querySelector('.share-dialog[open]')?.close();
  resetStorage();
  signOut();
  $('inbox-tab').hidden = true;
  $('aws-tab').hidden = true;
  $('inbox-list').replaceChildren();
  $('file-list').replaceChildren();
  $('upload-status').textContent = '';
  $('file-input').value = '';
  $('user-email').textContent = '';
  show('login');
  $('password').value = '';
});
