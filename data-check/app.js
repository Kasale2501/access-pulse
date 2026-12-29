import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.0';
import { applyLanguage, DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES, translations } from './i18n.js';

const SUPABASE_URL = 'https://xkvvypgmplucaabiyujg.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_P5L8KSpzzi-SRrRyFDWW7w_s1IHmZKL';
const API_URL = SUPABASE_URL + '/functions/v1/data-check-api';
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = (id) => document.getElementById(id);
let mode = 'login';
let session = null;
let selectedOrg = null;
let currentLanguage = DEFAULT_LANGUAGE;
let ui = applyLanguage(currentLanguage);

function message(id, text, error = false) {
  const el = $(id); el.textContent = text; el.classList.toggle('error', error);
}
function showAuth() {
  $('auth-view').classList.remove('hidden'); $('app-view').classList.add('hidden');
  $('signout').classList.add('hidden');
}
function showApp() {
  $('auth-view').classList.add('hidden'); $('app-view').classList.remove('hidden');
  $('signout').classList.remove('hidden');
}
function setLanguage(language) {
  currentLanguage = SUPPORTED_LANGUAGES.includes(language) ? language : DEFAULT_LANGUAGE;
  try { localStorage.setItem('access-pulse-data-check-language', currentLanguage); } catch (_) {}
  ui = applyLanguage(currentLanguage);
  $('language-select').value = currentLanguage;
  $('auth-submit').textContent = mode === 'login' ? ui.login : ui.signup;
  if (selectedOrg) $('selected-org-role').textContent = ui.role + ': ' + selectedOrg.member_role;
  renderOrganizationTypeOptions();
}
function renderOrganizationTypeOptions() {
  const select = $('org-type');
  const keys = ['business','venue','organizer','public','school','workplace','nonprofit','other'];
  [...select.options].forEach((option, index) => {
    const key = keys[index]; if (ui[key]) option.textContent = ui[key];
  });
}
function setMode(next) {
  mode = next;
  $('login-tab').classList.toggle('active', mode === 'login');
  $('signup-tab').classList.toggle('active', mode === 'signup');
  $('auth-submit').textContent = mode === 'login' ? ui.login : ui.signup;
  $('password').autocomplete = mode === 'login' ? 'current-password' : 'new-password';
  message('auth-message', mode === 'login' ? '' : 'Nach der Registrierung kann eine E-Mail-Bestätigung erforderlich sein.');
}
async function api(path, options = {}) {
  const token = session?.access_token;
  if (!token) throw new Error('Bitte melde dich erneut an.');
  const response = await fetch(API_URL + path, {
    method: options.method || 'GET',
    headers: {'Authorization': 'Bearer ' + token, 'apikey': SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json'},
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Die Anfrage ist fehlgeschlagen.');
  return result;
}
async function loadOrganizations() {
  const result = await api('/organizations');
  const list = $('org-list'); list.replaceChildren();
  if (!result.organizations?.length) {
    const empty = document.createElement('div'); empty.className = 'empty'; empty.textContent = ui.emptyOrg; list.append(empty);
    return;
  }
  for (const org of result.organizations) {
    const button = document.createElement('button'); button.className = 'org-card'; button.type = 'button';
    const title = document.createElement('strong'); title.textContent = org.name;
    const meta = document.createElement('span'); meta.textContent = ui.role + ': ' + org.member_role + ' · ' + (currentLanguage === 'de' ? 'Arbeitsbereich öffnen' : 'Open workspace');
    button.append(title, meta); button.addEventListener('click', () => openOrganization(org));
    list.append(button);
  }
}
async function openOrganization(org) {
  selectedOrg = org;
  $('selected-org-name').textContent = org.name;
  $('selected-org-role').textContent = ui.role + ': ' + org.member_role;
  $('workspace').classList.remove('hidden');
  await loadSubmissions();
  $('workspace').scrollIntoView({behavior:'smooth', block:'start'});
}
async function loadSubmissions() {
  const result = await api('/submissions?organization_id=' + encodeURIComponent(selectedOrg.id));
  const list = $('submission-list'); list.replaceChildren();
  $('submission-count').textContent = String(result.submissions?.length || 0);
  if (!result.submissions?.length) {
    const empty = document.createElement('div'); empty.className = 'empty'; empty.textContent = ui.emptyRecords; list.append(empty);
    return;
  }
  for (const item of result.submissions) {
    const card = document.createElement('article'); card.className = 'submission';
    const info = document.createElement('div');
    const title = document.createElement('strong'); title.textContent = item.title;
    const detail = document.createElement('p'); detail.textContent = [item.place_name, item.address_text, item.category].filter(Boolean).join(' · ');
    const status = document.createElement('span'); status.className = 'status'; status.textContent = item.status || (currentLanguage === 'de' ? 'Entwurf' : 'Draft');
    info.append(title, detail); card.append(info, status); list.append(card);
  }
}
$('language-select').addEventListener('change', event => setLanguage(event.target.value));
$('password-toggle').addEventListener('click', () => {
  const password = $('password');
  const visible = password.type === 'password';
  password.type = visible ? 'text' : 'password';
  $('password-toggle').setAttribute('aria-pressed', String(visible));
  $('password-toggle').setAttribute('aria-label', visible ? ui.hidePassword : ui.showPassword);
  $('password-toggle').textContent = visible ? '◉' : '◎';
});
$('login-tab').addEventListener('click', () => setMode('login'));
$('signup-tab').addEventListener('click', () => setMode('signup'));
$('auth-form').addEventListener('submit', async (event) => {
  event.preventDefault(); const email = $('email').value.trim(); const password = $('password').value;
  $('auth-submit').disabled = true; message('auth-message', '…');
  try {
    const result = mode === 'login'
      ? await supabase.auth.signInWithPassword({email, password})
      : await supabase.auth.signUp({email, password});
    if (result.error) throw result.error;
    if (!result.data.session) {
      message('auth-message', 'Konto angelegt. Bitte bestätige gegebenenfalls den Link in deiner E-Mail und melde dich danach an.');
      setMode('login'); return;
    }
    session = result.data.session; showApp(); await loadOrganizations();
  } catch (error) { message('auth-message', error.message || 'Anmeldung fehlgeschlagen.', true); }
  finally { $('auth-submit').disabled = false; }
});
$('org-form').addEventListener('submit', async (event) => {
  event.preventDefault(); const button = event.submitter; button.disabled = true;
  try {
    const result = await api('/organizations', {method:'POST', body:{name:$('org-name').value.trim(), organization_type:$('org-type').value}});
    $('org-name').value = ''; message('org-message', currentLanguage === 'de' ? 'Organisation wurde angelegt.' : 'Organisation created.');
    await loadOrganizations(); await openOrganization(result.organization);
  } catch (error) { message('org-message', error.message, true); }
  finally { button.disabled = false; }
});
$('submission-form').addEventListener('submit', async (event) => {
  event.preventDefault(); const button = event.submitter; button.disabled = true;
  try {
    await api('/submissions', {method:'POST', body:{
      organization_id:selectedOrg.id, title:$('submission-title').value.trim(),
      place_name:$('place-name').value.trim(), address_text:$('place-address').value.trim(),
      category:$('place-category').value
    }});
    $('submission-form').reset(); message('submission-message', currentLanguage === 'de' ? 'Prüfobjekt wurde gespeichert.' : 'Record saved.');
    await loadSubmissions();
  } catch (error) { message('submission-message', error.message, true); }
  finally { button.disabled = false; }
});
$('back-orgs').addEventListener('click', () => { $('workspace').classList.add('hidden'); selectedOrg = null; });
$('signout').addEventListener('click', async () => { await supabase.auth.signOut(); session = null; selectedOrg = null; showAuth(); });
supabase.auth.onAuthStateChange((_event, nextSession) => {
  session = nextSession;
  if (!session) showAuth();
});
try {
  const savedLanguage = localStorage.getItem('access-pulse-data-check-language');
  if (savedLanguage && SUPPORTED_LANGUAGES.includes(savedLanguage)) setLanguage(savedLanguage);
} catch (_) {}
const {data:{session:initialSession}} = await supabase.auth.getSession();
session = initialSession;
if (session) { showApp(); try { await loadOrganizations(); } catch (error) { showAuth(); message('auth-message', error.message, true); } }
else showAuth();
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js').catch(() => {}));
