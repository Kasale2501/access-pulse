const SUPABASE_URL = "https://xkvvypgmplucaabiyujg.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_P5L8KSpzzi-SRrRyFDWW7w_s1IHmZKL";
const API = `${SUPABASE_URL}/rest/v1`;

const $ = selector => document.querySelector(selector);
const list = $("#places-list");
const search = $("#search-input");
const empty = $("#empty-state");
let places = [];
let activeFilter = "alle";

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API}/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  if (!response.ok) {
    const details = await response.text().catch(() => "");
    throw new Error(`Supabase antwortet mit ${response.status}. ${details}`);
  }
  if (response.status === 204) return null;
  return response.json();
}

function showMessage(message, type = "info") {
  let notice = $("#connection-notice");
  if (!notice) {
    notice = document.createElement("p");
    notice.id = "connection-notice";
    notice.className = "form-help";
    list.before(notice);
  }
  notice.dataset.type = type;
  notice.textContent = message;
  notice.hidden = false;
}

function hideMessage() {
  const notice = $("#connection-notice");
  if (notice) notice.hidden = true;
}

async function loadPlaces() {
  showMessage("Ortsdaten werden geladen …");
  try {
    const rows = await apiRequest(
      "places?select=id,name,city,category,category_label,summary,source_url,source_checked_at,data_quality&order=name.asc"
    );
    const itemRows = await apiRequest(
      "accessibility_items?select=id,place_id,title,description,source_label,independently_verified,sort_order&order=sort_order.asc"
    );

    places = rows.map(place => ({
      ...place,
      icon: place.category === "museum" ? "🏛" : "📍",
      quality: place.data_quality,
      description: place.summary,
      items: itemRows
        .filter(item => item.place_id === place.id)
        .map(item => ({
          title: item.title,
          description: item.description,
          sourceLabel: item.source_label,
          independentlyVerified: item.independently_verified
        }))
    }));

    hideMessage();
    renderPlaces();
    if (places.length === 0) {
      showMessage("In der Datenbank sind derzeit noch keine Orte eingetragen.");
    }
  } catch (error) {
    console.error("ACCESS PULSE: Ortsdaten konnten nicht geladen werden.", error);
    places = [];
    renderPlaces();
    showMessage("Die Ortsdaten konnten gerade nicht geladen werden. Bitte prüfe deine Internetverbindung und versuche es später erneut.", "error");
  }
}

function renderPlaces() {
  const query = search.value.trim().toLocaleLowerCase("de");
  const matches = places.filter(place =>
    (activeFilter === "alle" || place.category === activeFilter) &&
    `${place.name} ${place.city} ${place.category_label}`.toLocaleLowerCase("de").includes(query)
  );

  list.innerHTML = matches.map(place => `
    <button class="place-card" type="button" data-place="${escapeHtml(place.id)}">
      <span class="place-symbol" aria-hidden="true">${escapeHtml(place.icon)}</span>
      <span class="place-info">
        <strong>${escapeHtml(place.name)}</strong>
        <small>${escapeHtml(place.city)} · ${escapeHtml(place.category_label)}</small>
        <small class="quality-mini"><i></i>${escapeHtml(place.quality)}</small>
      </span>
      <span class="place-arrow" aria-hidden="true">›</span>
    </button>
  `).join("");

  $("#result-count").textContent = `${matches.length} ${matches.length === 1 ? "Ort" : "Orte"}`;
  empty.hidden = matches.length > 0;
}

function showProfile(id) {
  const place = places.find(entry => entry.id === id);
  if (!place) return;

  $("#profile-name").textContent = place.name;
  $("#profile-location").textContent = `${place.city} · ${place.category_label}`;
  $(".status-pill").textContent = place.data_quality || "Informationsqualität offen";
  $("#quality-label").textContent = place.quality || "Noch offen";
  $("#quality-description").textContent = place.description || "Für diesen Ort liegt noch keine Beschreibung vor.";

  $("#accessibility-items").innerHTML = place.items.map(item => `
    <div class="access-item">
      <div class="access-item-copy">
        <strong>${escapeHtml(item.title)}</strong>
        <small>${escapeHtml(item.description)}</small>
        <span class="access-status">${escapeHtml(item.sourceLabel || "Quelle nicht angegeben")}</span>
      </div>
    </div>
  `).join("");

  const sourceNote = $(".source-note");
  sourceNote.replaceChildren();
  const heading = document.createElement("strong");
  heading.textContent = "Quelle und Einordnung: ";
  sourceNote.append(heading);
  sourceNote.append(document.createTextNode(
    place.source_checked_at
      ? ` Quellenprüfung: ${new Date(`${place.source_checked_at}T12:00:00`).toLocaleDateString("de-DE")}. `
      : " Für diese Angaben ist noch kein Prüfdatum hinterlegt. "
  ));
  if (place.source_url) {
    const link = document.createElement("a");
    link.href = place.source_url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Quelle öffnen";
    sourceNote.append(link);
  } else {
    sourceNote.append(document.createTextNode("Keine externe Quelle hinterlegt."));
  }

  $("#orte").hidden = true;
  $("#start").hidden = true;
  $("#vertrauen").hidden = true;
  $(".report-section").hidden = true;
  $("#profil").hidden = false;
  $("#report-form-section").hidden = true;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showMain() {
  $("#orte").hidden = false;
  $("#start").hidden = false;
  $("#vertrauen").hidden = false;
  $(".report-section").hidden = false;
  $("#profil").hidden = true;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

list.addEventListener("click", event => {
  const button = event.target.closest("[data-place]");
  if (button) showProfile(button.dataset.place);
});

search.addEventListener("input", () => {
  $("#clear-search").hidden = !search.value;
  renderPlaces();
});

$("#clear-search").addEventListener("click", () => {
  search.value = "";
  $("#clear-search").hidden = true;
  renderPlaces();
  search.focus();
});

document.querySelectorAll(".filter-chip").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter-chip").forEach(chip => {
      chip.classList.toggle("active", chip === button);
    });
    activeFilter = button.dataset.filter;
    renderPlaces();
  });
});

$("#back-to-places").addEventListener("click", showMain);
$("#trust-profile-link").addEventListener("click", event => {
  event.preventDefault();
  const samplePlace = places[0];
  if (samplePlace) showProfile(samplePlace.id);
});

function openReport(placeName = "") {
  showMain();
  $("#report-form-section").hidden = false;
  $("#report-place").value = placeName;
  $("#report-result").hidden = true;
  $("#report-form-section").scrollIntoView({ behavior: "smooth" });
}

$("#open-report").addEventListener("click", () => openReport());
$("#report-this-place").addEventListener("click", () => {
  openReport($("#profile-name").textContent);
});
$("#close-report").addEventListener("click", () => {
  $("#report-form-section").hidden = true;
});

$("#report-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const submitButton = form.querySelector('button[type="submit"]');
  const data = Object.fromEntries(new FormData(form).entries());

  submitButton.disabled = true;
  submitButton.textContent = "Wird gesendet …";
  $("#report-result").hidden = true;

  try {
    await apiRequest("reports", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        place_name: data.place.trim(),
        report_type: data.type,
        message: data.message.trim()
      })
    });
    $("#report-result").hidden = false;
    $("#report-result").textContent = "Vielen Dank! Dein Hinweis wurde erfolgreich an ACCESS PULSE übermittelt.";
    form.reset();
  } catch (error) {
    console.error("ACCESS PULSE: Hinweis konnte nicht gesendet werden.", error);
    $("#report-result").hidden = false;
    $("#report-result").textContent = "Dein Hinweis konnte nicht übermittelt werden. Bitte versuche es später erneut. Deine Eingaben sind noch vorhanden.";
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = 'Hinweis senden <span aria-hidden="true">→</span>';
  }
});

document.querySelectorAll(".nav-item").forEach(link => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(item => {
      item.classList.toggle("active", item === link);
    });
    if (!$("#profil").hidden) showMain();
  });
});

renderPlaces();
loadPlaces();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("./service-worker.js").catch(error => {
    console.warn("ACCESS PULSE: Offline-Funktion konnte nicht registriert werden.", error);
  });
}
