import './styles.css';
import { signIn, completeNewPassword, getSession } from './cognito.js';
import { show, setError } from './auth-view.js';

const $ = id => document.getElementById(id);
let challenge;
const requested = new URLSearchParams(location.search).get('lang');
let language = requested;
if (!['en','bg'].includes(requested)) {
  try { language = localStorage.getItem('tpc-language'); } catch { /* Default to English. */ }
}
const bg = language === 'bg';
const text = (en, bulgarian) => bg ? bulgarian : en;
document.documentElement.lang = bg ? 'bg' : 'en';
if (bg) {
  for (const el of document.querySelectorAll('[data-bg]')) el.textContent = el.dataset.bg;
  document.title = 'Клиентски портал · ThePrivilegedCompany';
}
$('login-home').href = '/?lang=' + document.documentElement.lang;
if (bg) {
  $('login-links').setAttribute('aria-label', 'Портал');
  Object.assign($('login-language'), { lang: 'en', hreflang: 'en', href: '?lang=en', textContent: 'English' });
}
$('portal-fonts').media = 'all';

async function enterApp(session, email) {
  const workspace = await import('./main.js');
  await workspace.enterApp(session, email);
}

function authError(error) {
  if (error.code === 'NotAuthorizedException' || error.code === 'UserNotFoundException') {
    return text('Check your email and password.', 'Проверете имейла и паролата си.');
  }
  if (error.code === 'NetworkError' || error.name === 'TypeError' || error.name === 'AbortError') {
    return text('Could not connect. Check your connection and try again.', 'Няма връзка. Проверете интернет връзката си и опитайте отново.');
  }
  return error.message || String(error);
}

// --- show/hide password toggles --------------------------------------------
const EYE_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

document.querySelectorAll('.pw-toggle').forEach((btn) => {
  const input = btn.parentElement.querySelector('input');
  btn.innerHTML = EYE_ICON;
  btn.setAttribute('aria-label', text('Show password', 'Покажи паролата'));
  btn.addEventListener('click', () => {
    const reveal = input.type === 'password';
    input.type = reveal ? 'text' : 'password';
    btn.innerHTML = reveal ? EYE_OFF_ICON : EYE_ICON;
    btn.setAttribute('aria-label', reveal ? text('Hide password', 'Скрий паролата') : text('Show password', 'Покажи паролата'));
    input.focus();
  });
});

// --- login ------------------------------------------------------------------
$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('login-btn');
  if (btn.disabled) return;
  setError($('login-error'), '');
  btn.disabled = true;
  const email = $('email').value.trim();
  try {
    const res = await signIn(email, $('password').value);
    if (res.status === 'NEW_PASSWORD_REQUIRED') {
      challenge = { user: res.user, attrs: res.userAttributes, email };
      show('newpass');
    } else {
      await enterApp(res.session, email);
    }
  } catch (err) {
    setError($('login-error'), authError(err));
  } finally {
    btn.disabled = false;
  }
});

// Mirrors the Cognito password policy in backend/cognito.tf so the user gets a
// friendly message instead of a raw InvalidPasswordException.
function passwordIssues(pw) {
  const rules = [
    [pw.length >= 8, 'at least 8 characters'],
    [/[a-z]/.test(pw), 'a lowercase letter'],
    [/[A-Z]/.test(pw), 'an uppercase letter'],
    [/[0-9]/.test(pw), 'a number'],
    [/[^A-Za-z0-9]/.test(pw), 'a symbol'],
  ];
  return rules.filter(([ok]) => !ok).map(([, label]) => label);
}

// --- first-login: set a permanent password ----------------------------------
$('newpass-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  setError($('newpass-error'), '');
  const pw = $('new-password').value;
  const confirmPw = $('new-password-confirm').value;
  if (pw !== confirmPw) {
    setError($('newpass-error'), text('Passwords do not match.', 'Паролите не съвпадат.'));
    return;
  }
  const missing = passwordIssues(pw);
  if (missing.length) {
    setError($('newpass-error'), text(`Password needs ${missing.join(', ')}.`, 'Паролата трябва да отговаря на изброените изисквания.'));
    return;
  }
  const btn = $('newpass-btn');
  btn.disabled = true;
  try {
    const res = await completeNewPassword(challenge.user, pw, challenge.attrs);
    await enterApp(res.session, challenge.email);
    challenge = null;
  } catch (err) {
    setError($('newpass-error'), authError(err));
  } finally {
    btn.disabled = false;
  }
});

async function boot() {
  const config = window.__PORTAL_CONFIG__;
  const status = $('boot-status');
  if (!config?.userPoolId || !config.userPoolClientId || !config.identityPoolId || !config.region) {
    status.querySelector('span').textContent = text('Sign-in configuration could not be loaded.', 'Настройките за вход не бяха заредени.');
    return;
  }
  let timer;
  try {
    const session = await Promise.race([
      getSession(),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Session timed out')), 12000); }),
    ]);
    if (session) await enterApp(session.session, session.session.getIdToken().decodePayload().email || '');
  } catch {
    setError($('login-error'), text('Your workspace could not be reopened. Please sign in again.', 'Не успяхме да възстановим сесията. Влезте отново.'));
  } finally {
    clearTimeout(timer);
    status.hidden = true;
    $('login-btn').disabled = false;
  }
}

boot();
