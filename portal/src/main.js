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

async function refreshList() {
  const generation = sessionEpoch;
  setError($('files-error'), '');
  const list = $('file-list');
  list.innerHTML = '';
  try {
    const files = await listFiles();
    if (!authenticated || generation !== sessionEpoch) return;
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

      actions.append(dl, del);
      li.append(meta, actions);
      list.append(li);
    }
  } catch (err) {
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

async function refreshInbox() {
  const generation = sessionEpoch;
  const section = $('inbox-view');
  if (!section) return;
  const list = $('inbox-list');
  const badge = $('inbox-count');
  const empty = $('inbox-empty');

  let items;
  try {
    items = await listInbox();
  } catch {
    if (!authenticated || generation !== sessionEpoch) return;
    $('inbox-tab').hidden = true;
    $('aws-tab').hidden = true;
    section.hidden = true;
    return;
  }

  if (!authenticated || generation !== sessionEpoch) return;
  $('inbox-tab').hidden = false;
  $('aws-tab').hidden = false;
  list.innerHTML = '';
  $('notification-badge').hidden = items.length === 0;
  $('inbox-tab').setAttribute('aria-label', items.length ? `Notifications, ${items.length} unread` : 'Notifications');
  badge.hidden = items.length === 0;
  badge.textContent = items.length ? String(items.length) : '';
  empty.hidden = items.length > 0;

  for (const it of items.slice(0, 50)) {
    let brief = {};
    try {
      brief = await readInbox(it.key);
    } catch {
      brief = {};
    }

    if (!authenticated || generation !== sessionEpoch) return;
    const li = document.createElement('li');
    li.className = 'inbox-row';

    const head = document.createElement('div');
    head.className = 'inbox-head';
    const who = document.createElement('span');
    who.className = 'inbox-who';
    who.textContent = brief.name || 'Anonymous';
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
    if (brief.email) {
      const reply = document.createElement('a');
      reply.className = 'btn-ghost';
      reply.textContent = 'Reply';
      reply.href = `mailto:${brief.email}?subject=${encodeURIComponent(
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
        li.remove();
        const remaining = list.querySelectorAll('.inbox-row').length;
        $('notification-badge').hidden = remaining === 0;
        $('inbox-tab').setAttribute('aria-label', remaining ? `Notifications, ${remaining} unread` : 'Notifications');
        badge.hidden = remaining === 0;
        badge.textContent = remaining ? String(remaining) : '';
        empty.hidden = remaining > 0;
      } catch (err) {
        setError($('files-error'), err.message || String(err));
        done.disabled = false;
      }
    });
    actions.append(done);

    li.append(head, sub, details, actions);
    list.append(li);
  }
}

$('inbox-refresh')?.addEventListener('click', refreshInbox);

// --- upload -----------------------------------------------------------------
async function handleFiles(fileList) {
  const generation = sessionEpoch;
  const files = Array.from(fileList || []);
  if (!files.length) return;
  setError($('files-error'), '');
  const status = $('upload-status');
  for (const file of files) {
    if (!authenticated || generation !== sessionEpoch) return;
    status.textContent = `Uploading ${file.name}…`;
    try {
      await uploadFile(file);
    } catch (err) {
      if (!authenticated || generation !== sessionEpoch) return;
      console.error('[portal] upload failed', err);
      setError($('files-error'), `Upload failed for ${file.name}: ${err.message || err}`);
    }
  }
  if (!authenticated || generation !== sessionEpoch) return;
  status.textContent = '';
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
  budget.stop();
  timeto.stop();
  bulgaria.stop();
  life.stop();
  awsResources.stop();
  startedTrackers.clear();
  resetStorage();
  signOut();
  $('inbox-tab').hidden = true;
  $('aws-tab').hidden = true;
  $('inbox-list').replaceChildren();
  $('file-list').replaceChildren();
  $('user-email').textContent = '';
  show('login');
  $('password').value = '';
});
