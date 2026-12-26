const SUPABASE_URL = "https://xkvvypgmplucaabiyujg.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_P5L8KSpzzi-SRrRyFDWW7w_s1IHmZKL";
const AUTH = `${SUPABASE_URL}/auth/v1`;
const ROLE_KEY = "access_pulse_role";
const OWNER_ROLE = "owner";
const SESSION_KEYS = {
  verifier: "access-pulse-admin-pkce-verifier",
  access: "access-pulse-admin-access-token",
  refresh: "access-pulse-admin-refresh-token",
  expires: "access-pulse-admin-expires-at"
};

const form = document.querySelector("#admin-login-form");
const emailInput = document.querySelector("#admin-email");
const submitButton = document.querySelector("#admin-submit");
const statusText = document.querySelector("#admin-status");
const confirmedPanel = document.querySelector("#admin-confirmed");
const signoutButton = document.querySelector("#admin-signout");

function setStatus(message, type = "info") {
  statusText.textContent = message;
  statusText.dataset.type = type;
}

function setBusy(busy) {
  submitButton.disabled = busy;
  submitButton.textContent = busy ? "Bitte warten …" : "Anmeldelink anfordern →";
}

function base64Url(bytes) {
  let binary = "";
  bytes.forEach(byte => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function createPkcePair() {
  const random = new Uint8Array(64);
  crypto.getRandomValues(random);
  const verifier = base64Url(random);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return { verifier, challenge: base64Url(new Uint8Array(digest)) };
}

async function authRequest(path, body, accessToken = "") {
  const response = await fetch(`${AUTH}/${path}`, {
    method: "POST",
    cache: "no-store",
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {})
    },
    body: JSON.stringify(body)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.msg || result.message || "Die Anmeldung konnte nicht abgeschlossen werden.");
    error.status = response.status;
    throw error;
  }
  return result;
}

async function getCurrentUser(accessToken) {
  const response = await fetch(`${AUTH}/user`, {
    cache: "no-store",
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${accessToken}`
    }
  });
  if (!response.ok) throw new Error("Die Sitzung konnte nicht überprüft werden.");
  return response.json();
}

function clearSession() {
  localStorage.removeItem(SESSION_KEYS.verifier);
  [SESSION_KEYS.access, SESSION_KEYS.refresh, SESSION_KEYS.expires].forEach(key => sessionStorage.removeItem(key));
  confirmedPanel.hidden = true;
  form.hidden = false;
  setBusy(false);
}

function storeSession(session) {
  sessionStorage.setItem(SESSION_KEYS.access, session.access_token);
  if (session.refresh_token) sessionStorage.setItem(SESSION_KEYS.refresh, session.refresh_token);
  const expiresAt = Date.now() + (Number(session.expires_in || 3600) * 1000);
  sessionStorage.setItem(SESSION_KEYS.expires, String(expiresAt));
}

async function getFreshAccessToken() {
  let accessToken = sessionStorage.getItem(SESSION_KEYS.access);
  const expiresAt = Number(sessionStorage.getItem(SESSION_KEYS.expires) || 0);
  if (!accessToken) return null;
  if (expiresAt > Date.now() + 60000) return accessToken;

  const refreshToken = sessionStorage.getItem(SESSION_KEYS.refresh);
  if (!refreshToken) {
    clearSession();
    return null;
  }
  const refreshed = await authRequest("token?grant_type=refresh_token", { refresh_token: refreshToken });
  storeSession(refreshed);
  return refreshed.access_token;
}

async function verifyOwner(accessToken) {
  const user = await getCurrentUser(accessToken);
  const role = user?.app_metadata?.[ROLE_KEY];
  if (role !== OWNER_ROLE) {
    try { await authRequest("logout", {}, accessToken); } catch (_) {}
    clearSession();
    setStatus("Das Konto wurde erkannt, besitzt aber noch keine ausdrücklich zugewiesene ACCESS-PULSE-Administratorrolle. Der Zugang bleibt deshalb gesperrt.", "warning");
    return false;
  }

  form.hidden = true;
  confirmedPanel.hidden = false;
  setStatus("Deine Identität und Administratorrolle wurden bestätigt.", "success");
  return true;
}

async function handleCallback() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  if (!code) return false;

  const verifier = localStorage.getItem(SESSION_KEYS.verifier);
  if (!verifier) {
    setStatus("Der Anmeldelink passt nicht mehr zu dieser Browsersitzung. Bitte fordere einen neuen Link an.", "warning");
    return true;
  }

  setBusy(true);
  setStatus("Anmeldung wird sicher überprüft …");
  try {
    const session = await authRequest("token?grant_type=pkce", {
      auth_code: code,
      code_verifier: verifier
    });
    localStorage.removeItem(SESSION_KEYS.verifier);
    storeSession(session);
    window.history.replaceState({}, document.title, window.location.pathname);
    await verifyOwner(session.access_token);
  } catch (_) {
    setStatus("Der Anmeldelink ist ungültig oder abgelaufen. Bitte fordere einen neuen Link an.", "warning");
  } finally {
    setBusy(false);
  }
  return true;
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const email = emailInput.value.trim();
  if (!email) return;

  if (!window.isSecureContext || !crypto?.subtle) {
    setStatus("Für die sichere Anmeldung benötigst du eine HTTPS-Verbindung.", "warning");
    return;
  }

  setBusy(true);
  setStatus("Der einmalige Anmeldelink wird angefordert …");
  try {
    const { verifier, challenge } = await createPkcePair();
    localStorage.setItem(SESSION_KEYS.verifier, verifier);
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    await authRequest(`otp?redirect_to=${encodeURIComponent(redirectTo)}`, {
      email,
      create_user: false,
      code_challenge: challenge,
      code_challenge_method: "s256"
    });
    setStatus("Wenn für diese Adresse bereits ein Konto besteht, wurde ein Anmeldelink versendet. Öffne den Link auf demselben Gerät und im selben Browser. Es wird kein neues Konto angelegt.");
  } catch (_) {
    sessionStorage.removeItem(SESSION_KEYS.verifier);
    setStatus("Der Anmeldelink konnte nicht angefordert werden. Prüfe später die Supabase-E-Mail- und Weiterleitungs-Einstellungen.", "warning");
  } finally {
    setBusy(false);
  }
});

signoutButton.addEventListener("click", async () => {
  const accessToken = sessionStorage.getItem(SESSION_KEYS.access);
  if (accessToken) {
    try { await authRequest("logout", {}, accessToken); } catch (_) {}
  }
  clearSession();
  setStatus("Du wurdest abgemeldet.");
});

(async function initAdminLogin() {
  if (!window.isSecureContext || !crypto?.subtle) {
    setStatus("Die sichere Anmeldung funktioniert nur über HTTPS.", "warning");
    return;
  }
  if (await handleCallback()) return;
  try {
    const accessToken = await getFreshAccessToken();
    if (accessToken) await verifyOwner(accessToken);
  } catch (_) {
    clearSession();
    setStatus("Es besteht keine gültige Anmeldung. Du kannst einen neuen Anmeldelink anfordern.");
  }
})();
