const $ = id => document.getElementById(id);
const views = {
  login: $('login-view'),
  newpass: $('newpass-view'),
  workspace: $('workspace-view'),
};

export function show(name) {
  document.querySelector('.shell').classList.toggle('authenticated', name === 'workspace');
  Object.entries(views).forEach(([key, el]) => {
    el.hidden = key !== name;
  });
}

export function setError(el, msg) {
  el.textContent = msg || '';
  el.hidden = !msg;
}
