const SUPABASE_URL = "https://xkvvypgmplucaabiyujg.supabase.co";
const SUPABASE_KEY = "sb_publishable_P5L8KSpzzi-SRrRyFDWW7w_s1IHmZKL";
const $ = s => document.querySelector(s);
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

let places = [{
  id:"zeppelin-museum", name:"Zeppelin Museum Friedrichshafen", city:"Friedrichshafen",
  category:"museum", categoryLabel:"Museum", icon:"🏛", quality:"Teilweise belegt",
  description:"Diese Angaben stammen aus den offiziellen Informationen des Zeppelin Museums. ACCESS PULSE hat sie nicht durch einen eigenen Vor-Ort-Test bestätigt. Einzelne Bedingungen können sich ändern; kläre wichtige Anforderungen vor deinem Besuch direkt mit dem Museum.",
  sourceUrl:"https://www.zeppelin-museum.de/barrierefreiheit", sourceCheckedAt:"2026-12-25",
  items:[
    ["Stufenloser Zugang und Türen","Laut Museum ist der Eingang ebenerdig und mit elektrischen Türen und Türöffnern ausgestattet. Das Gebäude sowie die Ausstellungs- und Veranstaltungsräume sind laut Museum mit dem Rollstuhl erreichbar."],
    ["Aufzug und Etagen","Die Ausstellungsräume im 1. und 2. Obergeschoss sind laut Museum über einen Aufzug erreichbar."],
    ["Barrierefreie Toilette","Laut Museum befindet sich im Erdgeschoss hinter der Garderobe eine rollstuhlgeeignete Toilette. Sie ist mit einem Euroschlüssel zugänglich; ein Schlüssel ist an der Kasse oder im Museumsshop erhältlich."],
    ["Parkplätze","Das Museum nennt drei ausgeschilderte Behindertenparkplätze an der Ostseite des Gebäudes."],
    ["Anreise mit Bahn und Bus","Laut Museum liegt der Bahnhof Friedrichshafen-Hafen etwa 100 Meter vom Museumseingang entfernt und ist über einen Aufzug erreichbar. Von der Bushaltestelle Friedrichshafen-Hafenbahnhof sind es etwa 200 Meter."],
    ["Angebote für blinde und sehbehinderte Menschen","Das Museum nennt taktile Objekte, Führungen zum Anfassen sowie digitale Angebote mit ausführlichen Objektbeschreibungen und erweiterter Wegführung. Außerdem gibt es den Podcast „Sag mir, was du siehst“."],
    ["Angebote für gehörlose Menschen","Das Museum bietet Führungen in Deutscher Gebärdensprache an. Im ZeppGuide gibt es außerdem eine DGS-Tour; auf der Website stehen DGS-Videos zu zentralen Inhalten und zur Besuchsplanung bereit."],
    ["Weitere Hilfsmittel","Laut Museum können zwei manuelle Rollstühle, ein Rollator, Gehstöcke und tragbare Klapphocker gegen Pfand ausgeliehen werden. Assistenzhunde sind willkommen."],
    ["Restaurant","Das Restaurant ist laut Museum während der Museumsöffnungszeiten über einen Aufzug erreichbar. Ein separater Restaurantzugang mit Treppe ist nicht barrierefrei."]
  ]
}];

async function supabaseRequest(path, options = {}) {
  const response = await fetch(SUPABASE_URL + "/rest/v1/" + path, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: "Bearer " + SUPABASE_KEY,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error("Supabase " + response.status + ": " + detail.slice(0, 240));
  }

  // Supabase may return 201/204 with an intentionally empty body (return=minimal).
  // Read as text first so an empty successful response is not mistaken for an error.
  const responseBody = await response.text();
  return responseBody ? JSON.parse(responseBody) : null;
}

async function loadPlaces() {
  const query = "places?select=id,name,city,category,category_label,summary,source_url,source_checked_at,data_quality,accessibility_items(title,description,source_label,independently_verified,sort_order)&order=name.asc";
  const rows = await supabaseRequest(query);
  places = rows.map(row => ({
    id:row.id, name:row.name, city:row.city, category:row.category,
    categoryLabel:row.category_label || row.category,
    icon:row.category === "museum" ? "🏛" : "📍",
    quality:row.data_quality || "Noch offen", description:row.summary || "",
    sourceUrl:row.source_url, sourceCheckedAt:row.source_checked_at,
    items:(row.accessibility_items || []).sort((a,b) => a.sort_order-b.sort_order).map(item => ({
      title:item.title, description:item.description,
      sourceLabel:item.source_label || "Noch nicht belegt",
      independentlyVerified:item.independently_verified
    }))
  }));
  renderPlaces();
}

const list = $("#places-list"), search = $("#search-input"), empty = $("#empty-state");
let activeFilter = "alle";
function renderPlaces() {
  const q = search.value.trim().toLocaleLowerCase("de");
  const matches = places.filter(p => (activeFilter === "alle" || p.category === activeFilter) &&
    (p.name + " " + p.city + " " + p.categoryLabel).toLocaleLowerCase("de").includes(q));
  list.innerHTML = matches.map(p => '<button class="place-card" type="button" data-place="' + escapeHtml(p.id) + '">' +
    '<span class="place-symbol" aria-hidden="true">' + escapeHtml(p.icon) + '</span><span class="place-info"><strong>' +
    escapeHtml(p.name) + '</strong><small>' + escapeHtml(p.city) + ' · ' + escapeHtml(p.categoryLabel) +
    '</small><small class="quality-mini"><i></i>' + escapeHtml(p.quality) +
    '</small></span><span class="place-arrow" aria-hidden="true">›</span></button>').join("");
  $("#result-count").textContent = matches.length + " " + (matches.length === 1 ? "Ort" : "Orte");
  empty.hidden = matches.length > 0;
}

function showProfile(id) {
  const p = places.find(x => x.id === id);
  if (!p) return;
  $("#profile-name").textContent = p.name;
  $("#profile-location").textContent = p.city + " · " + p.categoryLabel;
  const status = $("#profile-status");
  status.textContent = p.quality || "Noch offen";
  status.classList.remove("status-open", "status-partial", "status-verified");
  const qualityText = String(p.quality || "").toLocaleLowerCase("de");
  status.classList.add(qualityText.includes("geprüft") ? "status-verified" :
    qualityText.includes("teilweise") ? "status-partial" : "status-open");
  $("#quality-label").textContent = p.quality;
  $("#quality-description").textContent = p.description;
  $("#accessibility-items").innerHTML = p.items.map(item => {
    const title = Array.isArray(item) ? item[0] : item.title;
    const description = Array.isArray(item) ? item[1] : item.description;
    const sourceLabel = Array.isArray(item) ? "Angabe des Museums · nicht vor Ort geprüft" : item.sourceLabel;
    return '<div class="access-item"><div class="access-item-copy"><strong>' + escapeHtml(title) +
      '</strong><small>' + escapeHtml(description) + '</small><span class="access-status">' +
      escapeHtml(sourceLabel) + '</span></div></div>';
  }).join("");
  const checked = p.sourceCheckedAt ? new Date(p.sourceCheckedAt + "T00:00:00").toLocaleDateString("de-DE") : "nicht angegeben";
  const source = p.sourceUrl ? '<a href="' + escapeHtml(p.sourceUrl) + '" target="_blank" rel="noopener noreferrer">Quelle öffnen</a>' : "Keine externe Quelle hinterlegt";
  $(".source-note").innerHTML = "<strong>Quelle und Einordnung:</strong> " + escapeHtml(p.description) +
    " Quellenprüfung: " + checked + ". " + source + ".";
  $("#orte").hidden = true; $("#start").hidden = true; $("#vertrauen").hidden = true; $(".report-section").hidden = true;
  $("#profil").hidden = false; $("#report-form-section").hidden = true;
  window.scrollTo({top:0, behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
  $("#profile-name").focus({preventScroll:true});
}
function showMain({focusSearch = false, scroll = true} = {}) {
  $("#orte").hidden = false; $("#start").hidden = false; $("#vertrauen").hidden = false;
  $(".report-section").hidden = false; $("#profil").hidden = true;
  if (scroll) {
    window.scrollTo({top:0, behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
  }
  if (focusSearch) $("#search-input").focus({preventScroll:true});
}
list.addEventListener("click", e => { const b = e.target.closest("[data-place]"); if (b) showProfile(b.dataset.place); });
search.addEventListener("input", () => { $("#clear-search").hidden = !search.value; renderPlaces(); });
$("#clear-search").addEventListener("click", () => { search.value = ""; $("#clear-search").hidden = true; renderPlaces(); search.focus(); });
document.querySelectorAll(".filter-chip").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".filter-chip").forEach(x => x.classList.toggle("active", x === b));
  activeFilter = b.dataset.filter; renderPlaces();
}));
$("#back-to-places").addEventListener("click", () => showMain({focusSearch:true}));
$("#trust-profile-link").addEventListener("click", e => { e.preventDefault(); showProfile("zeppelin-museum"); });
function openReport(place = "") {
  showMain({scroll:false}); $("#report-form-section").hidden = false; $("#report-place").value = place;
  $("#report-result").hidden = true;
  $("#report-form-section").scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
  $("#report-place").focus({preventScroll:true});
}
$("#open-report").addEventListener("click", () => openReport());
$("#report-this-place").addEventListener("click", () => openReport($("#profile-name").textContent));
$("#close-report").addEventListener("click", () => {
  $("#report-form-section").hidden = true;
  $("#open-report").focus();
});

$("#report-form").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.currentTarget, button = form.querySelector('button[type="submit"]');
  const data = Object.fromEntries(new FormData(form).entries());
  if (data.place.trim().length < 2 || data.message.trim().length < 10) {
    $("#report-result").hidden = false;
    $("#report-result").textContent = "Bitte nenne einen Ort und beschreibe deinen Hinweis mit mindestens 10 Zeichen.";
    return;
  }
  button.disabled = true; button.textContent = "Wird gesendet …";
  try {
    await supabaseRequest("reports", {
      method:"POST", headers:{"Prefer":"return=minimal"},
      body:JSON.stringify({place_name:data.place.trim(), report_type:data.type, message:data.message.trim()})
    });
    $("#report-result").hidden = false;
    $("#report-result").textContent = "Vielen Dank! Dein Hinweis wurde zur Prüfung übermittelt. Er ist noch nicht öffentlich sichtbar.";
    form.reset();
  } catch (error) {
    $("#report-result").hidden = false;
    $("#report-result").textContent = "Der Hinweis konnte gerade nicht online übermittelt werden. Bitte prüfe deine Internetverbindung und versuche es erneut.";
    console.error("ACCESS PULSE report submission failed:", error);
  } finally {
    button.disabled = false;
    button.innerHTML = 'Hinweis senden <span aria-hidden="true">→</span>';
  }
});

document.querySelectorAll(".nav-item").forEach(a => a.addEventListener("click", () => {
  document.querySelectorAll(".nav-item").forEach(x => x.classList.toggle("active", x === a));
  if ($("#profil").hidden === false) showMain();
}));

let adminAccessToken = "";

function showAdmin() {
  $("#start").hidden = true; $("#orte").hidden = true; $("#vertrauen").hidden = true;
  $(".report-section").hidden = true; $("#profil").hidden = true; $("#report-form-section").hidden = true;
  $("#verwaltung").hidden = false;
  window.scrollTo({top:0, behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
  $("#admin-title").focus({preventScroll:true});
}

function showPublicApp() {
  $("#verwaltung").hidden = true;
  showMain({scroll:true});
}

function setAdminMessage(message, isError = false) {
  const node = $("#admin-login-result");
  node.textContent = message;
  node.classList.toggle("is-error", isError);
}

async function adminLoadReports() {
  const target = $("#admin-reports");
  $("#admin-reports-result").textContent = "Meldungen werden geladen …";
  const rows = await supabaseRequest(
    "reports?select=id,place_name,report_type,message,status,created_at&order=created_at.desc",
    {headers:{Authorization:"Bearer " + adminAccessToken}}
  );
  if (!rows.length) {
    target.innerHTML = '<p class="muted">Noch keine Meldungen vorhanden.</p>';
  } else {
    target.innerHTML = rows.map(report => {
      const created = new Date(report.created_at).toLocaleString("de-DE");
      return '<article class="admin-report" data-report-id="' + escapeHtml(report.id) + '">' +
        '<div class="admin-report-head"><strong>' + escapeHtml(report.place_name) + '</strong><span>' + escapeHtml(created) + '</span></div>' +
        '<p class="admin-report-type">' + escapeHtml(report.report_type) + '</p>' +
        '<p class="admin-report-message">' + escapeHtml(report.message) + '</p>' +
        '<label>Status<select class="admin-status" aria-label="Status der Meldung">' +
        '<option value="pending"' + (report.status === "pending" ? " selected" : "") + '>Wartet auf Prüfung</option>' +
        '<option value="reviewed"' + (report.status === "reviewed" ? " selected" : "") + '>Geprüft</option>' +
        '<option value="resolved"' + (report.status === "resolved" ? " selected" : "") + '>Erledigt</option>' +
        '<option value="rejected"' + (report.status === "rejected" ? " selected" : "") + '>Abgelehnt</option>' +
        '</select></label><button class="secondary-button admin-save" type="button">Status speichern</button>' +
        (report.report_type === "Neue Information zur Zugänglichkeit" && report.status === "pending" ?
          '<button class="secondary-button admin-promote" type="button">Als Ortsinfo übernehmen</button>' : '') +
        '</article>';
    }).join("");
  }
  $("#admin-reports-result").textContent = rows.length + " Meldung(en) geladen.";
}

$("#admin-login-form").addEventListener("submit", async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button[type="submit"]');
  const email = $("#admin-email").value.trim();
  const password = $("#admin-password").value;
  button.disabled = true;
  setAdminMessage("Anmeldung wird geprüft …");
  try {
    const response = await fetch(SUPABASE_URL + "/auth/v1/token?grant_type=password", {
      method:"POST",
      headers:{"apikey":SUPABASE_KEY,"Content-Type":"application/json"},
      body:JSON.stringify({email,password})
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.msg || result.message || result.error_description || "Anmeldung fehlgeschlagen.");
    if (result.user?.app_metadata?.role !== "admin") throw new Error("Dieses Konto hat keine Admin-Berechtigung.");
    adminAccessToken = result.access_token;
    $("#admin-password").value = "";
    $("#admin-login-form").hidden = true;
    $("#admin-dashboard").hidden = false;
    $("#admin-account-label").textContent = "Angemeldet als " + (result.user.email || "Administrator");
    await adminLoadReports();
    $("#admin-reports-result").textContent += " Du bist im geschützten Verwaltungsbereich.";
  } catch (error) {
    adminAccessToken = "";
    $("#admin-dashboard").hidden = true;
    $("#admin-login-form").hidden = false;
    setAdminMessage(error.message || "Anmeldung nicht möglich.", true);
  } finally {
    button.disabled = false;
  }
});

$("#admin-refresh").addEventListener("click", async () => {
  try { await adminLoadReports(); }
  catch (error) { $("#admin-reports-result").textContent = "Meldungen konnten nicht geladen werden. Bitte erneut anmelden."; }
});

$("#admin-logout").addEventListener("click", () => {
  adminAccessToken = "";
  $("#admin-dashboard").hidden = true;
  $("#admin-login-form").hidden = false;
  $("#admin-login-form").reset();
  setAdminMessage("Du wurdest abgemeldet.");
});

$("#admin-reports").addEventListener("click", async event => {
  const promoteButton = event.target.closest(".admin-promote");
  if (promoteButton) {
    const card = promoteButton.closest("[data-report-id]");
    const reportId = card.dataset.reportId;
    const placeName = card.querySelector(".admin-report-head strong").textContent.trim();
    const message = card.querySelector(".admin-report-message").textContent.trim();
    const matchingPlace = places.find(place => place.name.trim().toLocaleLowerCase("de") === placeName.toLocaleLowerCase("de"));
    if (!matchingPlace) {
      $("#admin-reports-result").textContent = "Der Ort ist keinem bestehenden Ortsprofil eindeutig zugeordnet. Es wurde nichts veröffentlicht.";
      return;
    }
    const approved = window.confirm("Diesen Hinweis nach deiner inhaltlichen Prüfung im öffentlichen Ortsprofil von " + matchingPlace.name + " anzeigen?\n\nDer Hinweis wird als Nutzerhinweis gekennzeichnet. Eine unabhängige Vor-Ort-Prüfung wird NICHT behauptet.");
    if (!approved) return;
    promoteButton.disabled = true;
    promoteButton.textContent = "Wird übernommen …";
    try {
      await supabaseRequest("accessibility_items", {
        method:"POST",
        headers:{Authorization:"Bearer " + adminAccessToken,"Prefer":"return=minimal"},
        body:JSON.stringify({
          place_id:matchingPlace.id,
          title:"Hinweis aus der Community",
          description:message,
          source_label:"Nutzerhinweis – redaktionell geprüft, nicht unabhängig vor Ort bestätigt",
          independently_verified:false
        })
      });
      await supabaseRequest("reports?id=eq." + encodeURIComponent(reportId), {
        method:"PATCH",
        headers:{Authorization:"Bearer " + adminAccessToken,"Prefer":"return=minimal"},
        body:JSON.stringify({status:"reviewed"})
      });
      $("#admin-reports-result").textContent = "Hinweis wurde ins Ortsprofil übernommen und als geprüft markiert.";
      await adminLoadReports();
    } catch (error) {
      $("#admin-reports-result").textContent = "Übernahme nicht vollständig möglich. Bitte Ortsprofil und Meldungsstatus prüfen, bevor du es erneut versuchst.";
      console.error("ACCESS PULSE: report promotion failed:", error);
      promoteButton.disabled = false;
      promoteButton.textContent = "Als Ortsinfo übernehmen";
    }
    return;
  }

  const button = event.target.closest(".admin-save");
  if (!button) return;
  const card = button.closest("[data-report-id]");
  const status = card.querySelector(".admin-status").value;
  button.disabled = true;
  button.textContent = "Speichert …";
  try {
    await supabaseRequest("reports?id=eq." + encodeURIComponent(card.dataset.reportId), {
      method:"PATCH",
      headers:{Authorization:"Bearer " + adminAccessToken,"Prefer":"return=minimal"},
      body:JSON.stringify({status})
    });
    $("#admin-reports-result").textContent = "Status wurde gespeichert.";
    await adminLoadReports();
  } catch (error) {
    $("#admin-reports-result").textContent = "Status konnte nicht gespeichert werden. Bitte Anmeldung prüfen.";
    button.disabled = false;
    button.textContent = "Status speichern";
  }
});

$("#admin-back").addEventListener("click", showPublicApp);
$("#admin-return").addEventListener("click", showPublicApp);
document.querySelector(".admin-entry").addEventListener("click", event => {
  event.preventDefault();
  showAdmin();
});

renderPlaces();
loadPlaces().catch(error => {
  console.warn("ACCESS PULSE: Offline-/Demo-Daten werden verwendet.", error);
});
if ("serviceWorker" in navigator && location.protocol.startsWith("http"))
  navigator.serviceWorker.register("./service-worker.js").catch(() => {});


// Sprachbedienung: keine dauerhafte Aufnahme, keine automatische Übermittlung durch ACCESS PULSE.
const voiceStatus = $("#voice-status");
const voiceStartButton = $("#voice-start");
let speechRecognition = null;
let isListening = false;

function announceVoice(message, speak = true) {
  voiceStatus.textContent = message;
  if (speak) speakText(message);
}
function speakText(text) {
  if (!("speechSynthesis" in window)) {
    voiceStatus.textContent = "Die Audioausgabe wird von diesem Browser nicht unterstützt.";
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(String(text));
  utterance.lang = "de-DE";
  utterance.rate = 0.92;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
}
function stopVoice() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  if (speechRecognition && isListening) speechRecognition.stop();
  isListening = false;
  voiceStartButton.textContent = "Sprachsteuerung starten";
  voiceStatus.textContent = "Sprachausgabe und Sprachsteuerung gestoppt.";
}
function readCurrentPage() {
  const profile = $("#profil");
  if (!profile.hidden) {
    const p = places.find(x => x.name === $("#profile-name").textContent);
    if (!p) return speakText("Ortsprofil konnte nicht vorgelesen werden.");
    const parts = [p.name + ". " + p.city + ". Informationsqualität: " + p.quality + ".", p.description];
    p.items.forEach(item => {
      parts.push((Array.isArray(item) ? item[0] : item.title) + ". " +
        (Array.isArray(item) ? item[1] : item.description) + ". " +
        (Array.isArray(item) ? "Angabe des Museums, nicht vor Ort geprüft." : (item.sourceLabel || "Quellenstatus nicht angegeben") + "."));
    });
    parts.push("Die Angaben stammen aus den hinterlegten Quellen und sind nicht automatisch eine unabhängige Prüfung vor Ort.");
    speakText(parts.join(" "));
    return;
  }
  if (!$("#report-form-section").hidden) {
    speakText("Formular für Hinweise. Du kannst einen Ort, die Art des Hinweises und eine Beschreibung eingeben. Zum Absenden ist weiterhin eine bewusste Bestätigung über die Schaltfläche erforderlich.");
    return;
  }
  speakText("ACCESS PULSE. Finde Orte, die zu dir passen. Du kannst Orte suchen, nach Kategorien filtern oder einen Hinweis melden. Sage Hilfe, um Sprachbefehle zu hören.");
}
function runVoiceCommand(raw) {
  const command = raw.toLocaleLowerCase("de").trim();
  if (!command) return;
  if (/(^|\\s)(stopp|stop|abbrechen)(\\s|$)/.test(command)) { stopVoice(); return; }
  if (command.includes("hilfe")) {
    announceVoice("Du kannst sagen: Suche einen Ort. Öffne Zeppelin Museum. Lies die Informationen vor. Zurück. Oder Stopp.");
    return;
  }
  if (command.includes("vorlesen") || command.includes("lies") || command.includes("lese")) {
    readCurrentPage();
    return;
  }
  if (command.includes("zurück") || command.includes("zurueck")) {
    if (!$("#profil").hidden) {
      showMain({focusSearch:true});
      announceVoice("Du bist zurück bei der Ortssuche.");
    } else {
      showMain();
      announceVoice("Du bist auf der Startseite.");
    }
    return;
  }
  if (command.includes("suche") || command.includes("ort suchen") || command.includes("orte finden")) {
    showMain({focusSearch:true});
    announceVoice("Die Ortssuche ist geöffnet. Sprich den Namen eines Ortes oder tippe ihn ein.");
    return;
  }
  if (command.includes("zeppelin") || command.includes("museum öffnen") || command.includes("museum oeffnen")) {
    const museum = places.find(p => p.id === "zeppelin-museum");
    if (museum) {
      showProfile(museum.id);
      announceVoice("Ich öffne das Zeppelin Museum Friedrichshafen.");
    } else announceVoice("Das Ortsprofil ist gerade nicht verfügbar.");
    return;
  }
  if (command.includes("meldung") || command.includes("hinweis melden")) {
    openReport($("#profil").hidden ? "" : $("#profile-name").textContent);
    announceVoice("Das Meldeformular ist geöffnet. Ich werde nichts ohne deine bewusste Bestätigung absenden.");
    return;
  }
  const exactPlace = places.find(p => command.includes(p.name.toLocaleLowerCase("de")) ||
    command.includes(p.city.toLocaleLowerCase("de")));
  if (exactPlace) {
    showProfile(exactPlace.id);
    announceVoice("Ich öffne " + exactPlace.name + ".");
    return;
  }
  announceVoice("Diesen Befehl habe ich nicht sicher verstanden. Sage Hilfe für eine Liste der Sprachbefehle.");
}
function startVoice() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    announceVoice("Die Spracheingabe wird von diesem Browser leider nicht unterstützt. Du kannst die Vorlesefunktion weiterhin nutzen.", false);
    return;
  }
  if (isListening) {
    speechRecognition.stop();
    return;
  }
  speechRecognition = new Recognition();
  speechRecognition.lang = "de-DE";
  speechRecognition.interimResults = false;
  speechRecognition.maxAlternatives = 1;
  speechRecognition.continuous = false;
  speechRecognition.onstart = () => {
    isListening = true;
    voiceStartButton.textContent = "Zuhören beenden";
    announceVoice("Ich höre zu. Sprich jetzt einen Befehl.", false);
  };
  speechRecognition.onresult = event => {
    const transcript = event.results[event.results.length - 1][0].transcript;
    voiceStatus.textContent = "Erkannt: " + transcript;
    runVoiceCommand(transcript);
  };
  speechRecognition.onerror = event => {
    const messages = {
      "not-allowed":"Der Mikrofonzugriff wurde nicht erlaubt. Du kannst ihn in den Browser-Einstellungen freigeben.",
      "service-not-allowed":"Der Sprachdienst ist nicht verfügbar.",
      "no-speech":"Ich habe nichts gehört. Bitte starte die Sprachsteuerung erneut.",
      "network":"Der Sprachdienst benötigt eine Netzwerkverbindung oder ist gerade nicht erreichbar."
    };
    announceVoice(messages[event.error] || "Die Spracheingabe hat nicht funktioniert. Bitte versuche es erneut.", false);
  };
  speechRecognition.onend = () => {
    isListening = false;
    voiceStartButton.textContent = "Sprachsteuerung starten";
  };
  try { speechRecognition.start(); }
  catch (error) {
    announceVoice("Die Sprachsteuerung konnte nicht gestartet werden. Bitte versuche es erneut.", false);
  }
}
voiceStartButton.addEventListener("click", startVoice);
$("#read-page").addEventListener("click", readCurrentPage);
$("#voice-stop").addEventListener("click", stopVoice);
window.addEventListener("pagehide", () => {
  if (speechRecognition && isListening) speechRecognition.stop();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
});
