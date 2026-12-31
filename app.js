const SUPABASE_URL = "https://xkvvypgmplucaabiyujg.supabase.co";
const SUPABASE_KEY = "sb_publishable_P5L8KSpzzi-SRrRyFDWW7w_s1IHmZKL";
const $ = s => document.querySelector(s);
// Globaler Zustand der Sprachbedienung wird früh initialisiert.
let assistantActive = false;
// DOM-Referenzen früh initialisieren: gespeicherte Einstellungen rufen setVoiceStatus bereits beim Start auf.
const voiceStatus = $("#voice-status"), voiceStartButton = $("#voice-start");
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
function getPlaceAccessibilityFacts(place) {
  const items = (place.items || []).filter(item => {
    if (Array.isArray(item)) return true;
    const source = String(item.sourceLabel || "").toLocaleLowerCase("de");
    return item.independentlyVerified === true || /museum|offiziell|amtlich|quelle/.test(source);
  }).map(item => Array.isArray(item) ? item.join(" ") : (String(item.title || "") + " " + String(item.description || "")));
  const text = items.join(" ").toLocaleLowerCase("de");
  const has = pattern => pattern.test(text);
  // Only explicit statements are positive evidence. Missing details stay unknown.
  return {
    stepFree: has(/ebenerdig/) && has(/mit dem rollstuhl erreichbar/),
    wheelchairToilet: has(/rollstuhlgeeignete toilette/),
    tactileInfo: has(/taktile objekte/) || has(/führungen zum anfassen/),
    signLanguage: has(/führungen in deutscher gebärdensprache/) || has(/dgs-tour/),
    quietSpace: null
  };
}
function getPersonalNeeds() {
  const ids = ["stepFree", "wheelchairToilet", "tactileInfo", "signLanguage", "quietSpace"];
  const profile = {};
  ids.forEach(id => { profile[id] = document.getElementById("need-" + id)?.checked === true; });
  return profile;
}
function getMatchCopy(result) {
  const t = window.ACCESS_PULSE_I18N.t;
  const words = {title:t("matchTitle"),met:t("matchMet"),unknown:t("matchUnknown"),notMet:t("matchNotMet"),none:t("matchNone"),note:t("matchNote")};
  return {words, summary: result.total ? result.matched.length + " " + words.met + " · " + result.unknown.length + " " + words.unknown + (result.notMet.length ? " · " + result.notMet.length + " " + words.notMet : "") : words.none};
}
function renderProfileMatch(place) {
  const target = document.getElementById("profile-match");
  if (!target || !window.AccessPulseMatching) return;
  const profile = getPersonalNeeds();
  const result = window.AccessPulseMatching.evaluate(profile, getPlaceAccessibilityFacts(place));
  if (!result.total) { target.hidden = true; target.innerHTML = ""; return; }
  const copy = getMatchCopy(result);
  target.hidden = false;
  target.innerHTML = '<h3>' + copy.words.title + '</h3><p class="match-summary">' + escapeHtml(copy.summary) + '</p>' +
    '<ul class="match-list">' + result.items.map(item => { const key = ({stepFree:"needStepFree",wheelchairToilet:"needWheelchairToilet",tactileInfo:"needTactileInfo",signLanguage:"needSignLanguage",quietSpace:"needQuietSpace"})[item.id]; return '<li class="match-' + item.status + '"><strong>' + escapeHtml(window.ACCESS_PULSE_I18N.t(key)) + '</strong><span>' +
      (item.status === "met" ? "✓ " + copy.words.met : item.status === "not-met" ? "× " + copy.words.notMet : "? " + copy.words.unknown) +
    '</span></li>'; }).join("") + '</ul><p class="match-note">' + copy.words.note + '</p>';
}
function renderPlaces() {
  const q = search.value.trim().toLocaleLowerCase("de");
  const matches = places.filter(p => (activeFilter === "alle" || p.category === activeFilter) &&
    (p.name + " " + p.city + " " + p.categoryLabel).toLocaleLowerCase("de").includes(q));
  list.innerHTML = matches.map(p => {
    const profile = getPersonalNeeds();
    const result = window.AccessPulseMatching ? window.AccessPulseMatching.evaluate(profile, getPlaceAccessibilityFacts(p)) : {total:0};
    const copy = result.total ? getMatchCopy(result) : null;
    const matchLine = copy ? '<small class="match-mini">' + escapeHtml(copy.summary) + '</small>' : '';
    return '<button class="place-card" type="button" data-place="' + escapeHtml(p.id) + '">' +
    '<span class="place-symbol" aria-hidden="true">' + escapeHtml(p.icon) + '</span><span class="place-info"><strong>' +
    escapeHtml(p.name) + '</strong><small>' + escapeHtml(p.city) + ' · ' + escapeHtml(p.category==="museum"?window.ACCESS_PULSE_I18N.t("categoryMuseum"):p.category==="freizeit"?window.ACCESS_PULSE_I18N.t("categoryLeisure"):window.ACCESS_PULSE_I18N.t("categoryService")) +
    '</small><small class="quality-mini"><i></i>' + escapeHtml(/geprüft/i.test(p.quality||"")?window.ACCESS_PULSE_I18N.t("qualityVerified"):/teilweise/i.test(p.quality||"")?window.ACCESS_PULSE_I18N.t("qualityPartial"):window.ACCESS_PULSE_I18N.t("qualityOpen")) +
    '</small>' + matchLine + '</span><span class="place-arrow" aria-hidden="true">›</span></button>';
  }).join("");
  $("#result-count").textContent = matches.length === 1 ? window.ACCESS_PULSE_I18N.t("resultCountOne") : window.ACCESS_PULSE_I18N.t("resultCountMany",{count:matches.length});
  empty.hidden = matches.length > 0;
}

function showProfile(id) {
  const p = places.find(x => x.id === id);
  if (!p) return;
  $("#profile-name").textContent = p.name;
  renderProfileMatch(p);
  $("#profile-location").textContent = p.city + " · " + (p.category==="museum"?window.ACCESS_PULSE_I18N.t("categoryMuseum"):p.category==="freizeit"?window.ACCESS_PULSE_I18N.t("categoryLeisure"):window.ACCESS_PULSE_I18N.t("categoryService"));
  const status = $("#profile-status");
  const qualityDisplay = /geprüft/i.test(p.quality||"") ? window.ACCESS_PULSE_I18N.t("qualityVerified") : /teilweise/i.test(p.quality||"") ? window.ACCESS_PULSE_I18N.t("qualityPartial") : window.ACCESS_PULSE_I18N.t("qualityOpen");
  status.textContent = qualityDisplay;
  status.classList.remove("status-open", "status-partial", "status-verified");
  const qualityText = String(p.quality || "").toLocaleLowerCase("de");
  status.classList.add(qualityText.includes("geprüft") ? "status-verified" :
    qualityText.includes("teilweise") ? "status-partial" : "status-open");
  $("#quality-label").textContent = qualityDisplay;
  $("#quality-description").textContent = p.description;
  $("#accessibility-items").innerHTML = p.items.map(item => {
    const title = Array.isArray(item) ? item[0] : item.title;
    const description = Array.isArray(item) ? item[1] : item.description;
    const sourceLabel = Array.isArray(item) ? "Angabe des Museums · nicht vor Ort geprüft" : item.sourceLabel;
    return '<div class="access-item"><div class="access-item-copy"><strong>' + escapeHtml(title) +
      '</strong><small>' + escapeHtml(description) + '</small><span class="access-status">' +
      escapeHtml(sourceLabel) + '</span></div></div>';
  }).join("");
  document.querySelectorAll("#profil .profile-top,#profil .quality-card,#profil .access-item,#profil .source-note").forEach((node,index)=>{
    const heading=node.querySelector("h2,h3,strong");
    addReadAloudButton(node,heading?.innerText||window.ACCESS_PULSE_I18N.t("placeInformation",{number:index+1}));
  });
  const checked = p.sourceCheckedAt ? new Date(p.sourceCheckedAt + "T00:00:00").toLocaleDateString(document.documentElement.lang || "de") : window.ACCESS_PULSE_I18N.t("unknown");
  const source = p.sourceUrl ? '<a href="' + escapeHtml(p.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(window.ACCESS_PULSE_I18N.t("openSource")) + '</a>' : escapeHtml(window.ACCESS_PULSE_I18N.t("noSource"));
  $(".source-note").innerHTML = "<strong>" + escapeHtml(window.ACCESS_PULSE_I18N.t("sourceAndContext")) + ":</strong> " + escapeHtml(p.description) +
    " " + escapeHtml(window.ACCESS_PULSE_I18N.t("checkedDate")) + ": " + checked + ". " + source + ".";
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
const trustProfileLink = $("#trust-profile-link");
if (trustProfileLink) trustProfileLink.addEventListener("click", e => { e.preventDefault(); showProfile("zeppelin-museum"); });
function openReport(place = "") {
  showMain({scroll:false}); $("#report-form-section").hidden = false; $("#report-place").value = place;
  $("#report-source-language").value = window.ACCESS_PULSE_I18N.getLanguage();
  $("#report-translation-consent").checked = false;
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
    $("#report-result").textContent = window.ACCESS_PULSE_I18N.t("formValidation");
    return;
  }
  button.disabled = true; button.textContent = window.ACCESS_PULSE_I18N.t("sending");
  try {
    await supabaseRequest("reports", {
      method:"POST", headers:{"Prefer":"return=minimal"},
      body:JSON.stringify({
        place_name:data.place.trim(), report_type:data.type, message:data.message.trim(),
        source_language:data.source_language,
        translation_consent:data.translation_consent === "on" && !["de","en"].includes(data.source_language),
        translation_consent_at:data.translation_consent === "on" && !["de","en"].includes(data.source_language) ? new Date().toISOString() : null,
        translation_status:data.translation_consent === "on" && !["de","en"].includes(data.source_language) ? "pending" : (["de","en"].includes(data.source_language) ? "not_required" : "not_requested")
      })
    });
    $("#report-result").hidden = false;
    $("#report-result").textContent = window.ACCESS_PULSE_I18N.t("reportSuccess");
    form.reset();
  } catch (error) {
    $("#report-result").hidden = false;
    $("#report-result").textContent = window.ACCESS_PULSE_I18N.t("reportFailure");
    console.error("ACCESS PULSE report submission failed:", error);
  } finally {
    button.disabled = false;
    button.innerHTML = escapeHtml(window.ACCESS_PULSE_I18N.t("reportSubmit")) + ' <span aria-hidden="true">→</span>';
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
  $("#admin-reports-result").textContent = window.ACCESS_PULSE_I18N.t("loadingReports");
  const rows = await supabaseRequest(
    "reports?select=id,place_name,report_type,message,status,created_at,source_language,translation_consent,translation_status,report_translations(target_language,translated_text,provider,created_at)&order=created_at.desc",
    {headers:{Authorization:"Bearer " + adminAccessToken}}
  );
  if (!rows.length) {
    target.innerHTML = '<p class="muted">' + escapeHtml(window.ACCESS_PULSE_I18N.t("noReports")) + '</p>';
  } else {
    target.innerHTML = rows.map(report => {
      const created = new Date(report.created_at).toLocaleString(document.documentElement.lang || "de");
      return '<article class="admin-report" data-report-id="' + escapeHtml(report.id) + '">' +
        '<div class="admin-report-head"><strong>' + escapeHtml(report.place_name) + '</strong><span>' + escapeHtml(created) + '</span></div>' +
        '<p class="admin-report-type">' + escapeHtml(report.report_type) + '</p>' +
        '<p class="admin-report-message">' + escapeHtml(report.message) + '</p>' +
        (report.report_translations || []).filter(item => item.target_language === "en").map(item => '<section class="admin-translation"><strong>' + escapeHtml(window.ACCESS_PULSE_I18N.t("adminTranslationLabel")) + '</strong><p>' + escapeHtml(item.translated_text) + '</p><small>' + escapeHtml(window.ACCESS_PULSE_I18N.t("adminTranslationNotVerified")) + '</small></section>').join("") +
        '<label>' + escapeHtml(window.ACCESS_PULSE_I18N.t("statusLabel")) + '<select class="admin-status" aria-label="' + escapeHtml(window.ACCESS_PULSE_I18N.t("statusLabel")) + '">' +
        '<option value="pending"' + (report.status === "pending" ? " selected" : "") + '>' + escapeHtml(window.ACCESS_PULSE_I18N.t("statusPending")) + '</option>' +
        '<option value="reviewed"' + (report.status === "reviewed" ? " selected" : "") + '>' + escapeHtml(window.ACCESS_PULSE_I18N.t("statusReviewed")) + '</option>' +
        '<option value="resolved"' + (report.status === "resolved" ? " selected" : "") + '>' + escapeHtml(window.ACCESS_PULSE_I18N.t("statusResolved")) + '</option>' +
        '<option value="rejected"' + (report.status === "rejected" ? " selected" : "") + '>' + escapeHtml(window.ACCESS_PULSE_I18N.t("statusRejected")) + '</option>' +
        '</select></label><button class="secondary-button admin-save" type="button">' + escapeHtml(window.ACCESS_PULSE_I18N.t("saveStatus")) + '</button>' +
        (report.translation_consent === true && !["de","en"].includes(report.source_language) && report.translation_status !== "translated" ?
          '<button class="secondary-button admin-translate" type="button">' + escapeHtml(window.ACCESS_PULSE_I18N.t("adminTranslateReport")) + '</button>' : '') +
        (report.report_type === "Neue Information zur Zugänglichkeit" && report.status === "pending" ?
          '<button class="secondary-button admin-promote" type="button">' + escapeHtml(window.ACCESS_PULSE_I18N.t("reportPromoteButton")) + '</button>' : '') +
        '</article>';
    }).join("");
  }
  $("#admin-reports-result").textContent = window.ACCESS_PULSE_I18N.t("reportsLoaded",{count:rows.length});
}

$("#admin-login-form").addEventListener("submit", async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button[type="submit"]');
  const email = $("#admin-email").value.trim();
  const password = $("#admin-password").value;
  button.disabled = true;
  setAdminMessage(window.ACCESS_PULSE_I18N.t("adminChecking"));
  try {
    const response = await fetch(SUPABASE_URL + "/auth/v1/token?grant_type=password", {
      method:"POST",
      headers:{"apikey":SUPABASE_KEY,"Content-Type":"application/json"},
      body:JSON.stringify({email,password})
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.msg || result.message || result.error_description || window.ACCESS_PULSE_I18N.t("loginFailed"));
    if (result.user?.app_metadata?.role !== "admin") throw new Error(window.ACCESS_PULSE_I18N.t("noAdmin"));
    adminAccessToken = result.access_token;
    $("#admin-password").value = "";
    $("#admin-login-form").hidden = true;
    $("#admin-dashboard").hidden = false;
    $("#admin-account-label").textContent = window.ACCESS_PULSE_I18N.t("loggedInAs",{email:result.user.email || "Administrator"});
    await adminLoadReports();
    $("#admin-reports-result").textContent += " " + window.ACCESS_PULSE_I18N.t("adminWelcome");
  } catch (error) {
    adminAccessToken = "";
    $("#admin-dashboard").hidden = true;
    $("#admin-login-form").hidden = false;
    setAdminMessage(error.message || window.ACCESS_PULSE_I18N.t("loginFailed"), true);
  } finally {
    button.disabled = false;
  }
});

$("#admin-refresh").addEventListener("click", async () => {
  try { await adminLoadReports(); }
  catch (error) { $("#admin-reports-result").textContent = window.ACCESS_PULSE_I18N.t("adminReportsLoadFailed"); }
});

$("#admin-logout").addEventListener("click", () => {
  adminAccessToken = "";
  $("#admin-dashboard").hidden = true;
  $("#admin-login-form").hidden = false;
  $("#admin-login-form").reset();
  setAdminMessage(window.ACCESS_PULSE_I18N.t("loggedOut"));
});

$("#admin-reports").addEventListener("click", async event => {
  const translateButton = event.target.closest(".admin-translate");
  if (translateButton) {
    const card = translateButton.closest("[data-report-id]");
    translateButton.disabled = true;
    translateButton.textContent = window.ACCESS_PULSE_I18N.t("translationInProgress");
    try {
      const response = await fetch(SUPABASE_URL + "/functions/v1/translate-report", {
        method:"POST",
        headers:{"apikey":SUPABASE_KEY,"Authorization":"Bearer " + adminAccessToken,"Content-Type":"application/json"},
        body:JSON.stringify({reportId:card.dataset.reportId})
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "translation_failed");
      $("#admin-reports-result").textContent = window.ACCESS_PULSE_I18N.t("translationSuccess");
      await adminLoadReports();
    } catch (error) {
      $("#admin-reports-result").textContent = window.ACCESS_PULSE_I18N.t("translationFailure");
      console.error("ACCESS PULSE: report translation failed:", error);
      translateButton.disabled = false;
      translateButton.textContent = window.ACCESS_PULSE_I18N.t("adminTranslateReport");
    }
    return;
  }
  const promoteButton = event.target.closest(".admin-promote");
  if (promoteButton) {
    const card = promoteButton.closest("[data-report-id]");
    const reportId = card.dataset.reportId;
    const placeName = card.querySelector(".admin-report-head strong").textContent.trim();
    const message = card.querySelector(".admin-report-message").textContent.trim();
    const matchingPlace = places.find(place => place.name.trim().toLocaleLowerCase("de") === placeName.toLocaleLowerCase("de"));
    if (!matchingPlace) {
      $("#admin-reports-result").textContent = window.ACCESS_PULSE_I18N.t("reportUnmatched");
      return;
    }
    const approved = window.confirm(window.ACCESS_PULSE_I18N.t("confirmPromote",{place:matchingPlace.name}));
    if (!approved) return;
    promoteButton.disabled = true;
    promoteButton.textContent = window.ACCESS_PULSE_I18N.t("reportPromoting");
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
      $("#admin-reports-result").textContent = window.ACCESS_PULSE_I18N.t("reportPromoted");
      await adminLoadReports();
    } catch (error) {
      $("#admin-reports-result").textContent = window.ACCESS_PULSE_I18N.t("reportPromoteFailed");
      console.error("ACCESS PULSE: report promotion failed:", error);
      promoteButton.disabled = false;
      promoteButton.textContent = window.ACCESS_PULSE_I18N.t("reportPromoteButton");
    }
    return;
  }

  const button = event.target.closest(".admin-save");
  if (!button) return;
  const card = button.closest("[data-report-id]");
  const status = card.querySelector(".admin-status").value;
  button.disabled = true;
  button.textContent = window.ACCESS_PULSE_I18N.t("saving");
  try {
    await supabaseRequest("reports?id=eq." + encodeURIComponent(card.dataset.reportId), {
      method:"PATCH",
      headers:{Authorization:"Bearer " + adminAccessToken,"Prefer":"return=minimal"},
      body:JSON.stringify({status})
    });
    $("#admin-reports-result").textContent = window.ACCESS_PULSE_I18N.t("statusSaved");
    await adminLoadReports();
  } catch (error) {
    $("#admin-reports-result").textContent = window.ACCESS_PULSE_I18N.t("statusSaveFailed");
    button.disabled = false;
    button.textContent = window.ACCESS_PULSE_I18N.t("saveStatus");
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


// Dialogfähige Sprachbedienung: Mikrofon nur nach bewusster Aktivierung.
let speechRecognition=null, isListening=false, listeningPaused=false, lastSpokenText="", lastSearchResults=[];
function setVoiceStatus(t){if(voiceStatus)voiceStatus.textContent=t;}
function speechLocale(){const code=window.ACCESS_PULSE_I18N?.getLanguage?.()||"de";return ({de:"de-DE",en:"en-US",fr:"fr-FR",nl:"nl-NL",pl:"pl-PL",cs:"cs-CZ",da:"da-DK",lb:"lb-LU",it:"it-IT"})[code]||"en-US";}
function matchingSpeechVoice(locale=speechLocale()){
  if(!("speechSynthesis" in window))return null;
  const voices=window.speechSynthesis.getVoices();
  const wanted=String(locale).toLowerCase();
  const exact=voices.find(v=>String(v.lang||"").toLowerCase()===wanted);
  if(exact)return exact;
  const base=wanted.split("-")[0];
  return voices.find(v=>String(v.lang||"").toLowerCase().split("-")[0]===base)||null;
}
function speakText(t,keep=assistantActive){
  const msg=String(t||"").trim(); if(!msg)return; lastSpokenText=msg;
  const locale=speechLocale();
  const speakInBrowser=()=>{
    if(!("speechSynthesis" in window)||typeof SpeechSynthesisUtterance==="undefined"){
      setVoiceStatus(window.ACCESS_PULSE_I18N.t("audioUnavailable"));
      return;
    }
    try{
      window.speechSynthesis.cancel();
      if(speechRecognition&&isListening){try{speechRecognition.abort();}catch(_){} isListening=false;}
      const u=new SpeechSynthesisUtterance(msg);u.lang=locale;u.rate=.96;u.pitch=1.0;
      const voice=matchingSpeechVoice(locale);
      if(voice)u.voice=voice;
      u.onstart=()=>setVoiceStatus(window.ACCESS_PULSE_I18N.t("reading"));
      u.onerror=e=>setVoiceStatus(window.ACCESS_PULSE_I18N.t("speechStartError",{error:e.error||"unknown error"}));
      u.onend=()=>{setVoiceStatus(window.ACCESS_PULSE_I18N.t("readingFinished"));if(keep&&assistantActive)listenForNextTurn();};
      window.speechSynthesis.speak(u);
      setVoiceStatus(window.ACCESS_PULSE_I18N.t("speechStarting"));
    }catch(error){setVoiceStatus(window.ACCESS_PULSE_I18N.t("speechStartError",{error:error.message||"device error"}));}
  };
  if(window.AccessPulseNativeSpeech){
    setVoiceStatus(window.ACCESS_PULSE_I18N.t("nativeStarting"));
    window.AccessPulseNativeSpeech.speak({text:msg,lang:locale,rate:.96,pitch:1.0})
      .then(()=>{setVoiceStatus(window.ACCESS_PULSE_I18N.t("readingFinished"));if(keep&&assistantActive)listenForNextTurn();})
      .catch(error=>{
        setVoiceStatus(window.ACCESS_PULSE_I18N.t("nativeUnavailable"));
        speakInBrowser();
      });
    return;
  }
  speakInBrowser();
}

function announceVoice(t,speak=true){setVoiceStatus(t);if(speak)speakText(t);}
function stopVoice(){
  assistantActive=false;listeningPaused=false;if("speechSynthesis"in window)window.speechSynthesis.cancel();
  if(window.AccessPulseNativeSpeech){window.AccessPulseNativeSpeech.stopSpeech();window.AccessPulseNativeSpeech.stopListening();}
  if(speechRecognition&&isListening){try{speechRecognition.abort();}catch(_){}}
  isListening=false;voiceStartButton.textContent=window.ACCESS_PULSE_I18N.t("voiceStartButton");
  setVoiceStatus(window.ACCESS_PULSE_I18N.t("voiceEnded"));
}
function pauseVoice(){
  if(window.AccessPulseNativeSpeech){window.AccessPulseNativeSpeech.stopSpeech();setVoiceStatus(window.ACCESS_PULSE_I18N.t("readingPausedNative"));return;}
  if("speechSynthesis"in window&&window.speechSynthesis.speaking){window.speechSynthesis.pause();setVoiceStatus(window.ACCESS_PULSE_I18N.t("readingPaused"));}else setVoiceStatus(window.ACCESS_PULSE_I18N.t("nothingReading"));
}
function resumeVoice(){if(window.AccessPulseNativeSpeech&&lastSpokenText)speakText(lastSpokenText);else if("speechSynthesis"in window&&window.speechSynthesis.paused)window.speechSynthesis.resume();else if(lastSpokenText)speakText(lastSpokenText);else announceVoice(window.ACCESS_PULSE_I18N.t("noTextResume"));}
function currentProfile(){return $("#profil").hidden?null:places.find(p=>p.name===$("#profile-name").textContent)||null;}
function norm(t){return String(t||"").toLocaleLowerCase("de-DE").replace(/[.,!?;:]/g," ").replace(/\s+/g," ").trim();}
function itemText(x){return (Array.isArray(x)?x[0]:x.title)+". "+(Array.isArray(x)?x[1]:x.description)+". "+(Array.isArray(x)?"Angabe des Museums, nicht unabhängig vor Ort geprüft.":(x.sourceLabel||"Quellenstatus nicht angegeben")+".");}
function readAloudText(element){
 const clone=element.cloneNode(true);
 clone.querySelectorAll("button,input,select,textarea,nav,footer,.read-section-button,[aria-hidden='true'],[hidden]").forEach(node=>node.remove());
 return String(clone.innerText||clone.textContent||"").replace(/\s+/g," ").trim();
}
function readSection(element,label){
 const text=readAloudText(element);
 if(!text){setVoiceStatus(window.ACCESS_PULSE_I18N.t("noSectionText"));return;}
 setVoiceStatus(window.ACCESS_PULSE_I18N.t("sectionReading"));
 speakText((label?label+". ":"")+text,false);
}
function addReadAloudButton(element,label){
 if(!element||element.querySelector(":scope > .read-section-button"))return;
 const button=document.createElement("button");
 button.type="button";button.className="read-section-button secondary-button";
 button.textContent=window.ACCESS_PULSE_I18N.t("readSection");
 button.setAttribute("aria-label",button.textContent+": "+label);
 button.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();readSection(element,label);});
 element.insertBefore(button,element.firstChild);
}
function setupSectionReading(){
 document.querySelectorAll(".hero,.principles-section,.search-section,.trust-section,.report-section").forEach((section,index)=>{
  const heading=section.querySelector("h1,h2");
  addReadAloudButton(section,heading?.innerText||window.ACCESS_PULSE_I18N.t("sectionLabel",{number:index+1}));
 });
 document.querySelectorAll(".principle-card").forEach(card=>addReadAloudButton(card,card.querySelector("h3")?.innerText||"Information"));
}
function readCurrentPage(){
 const visibleSections=[...document.querySelectorAll("#app > section")].filter(section=>!section.hidden);
 const content=visibleSections.map(section=>readAloudText(section)).filter(Boolean).join(". ");
 if(content){speakText(content,false);return;}
 setVoiceStatus(window.ACCESS_PULSE_I18N.t("noPageText"));
}
function answerProfile(p,q){
 const aliases=[
  {t:["toilette","wc","sanitär","sanitaer"],k:["toilette","wc","sanitär","sanitaer"]},
  {t:["anreise","bahn","bus","anfahrt"],k:["anreise","bahn","bus","bahnhof","anfahrt"]},
  {t:["parken","parkplatz"],k:["parkplatz","parken"]},
  {t:["rollstuhl","stufenlos","rampe","aufzug","lift"],k:["rollstuhl","stufenlos","rampe","aufzug","lift","türen","tueren"]},
  {t:["blind","sehbehindert","taktil"],k:["blind","seh","taktil","tast"]},
  {t:["gehörlos","gehoerlos","gebärde","gebaerde"],k:["gehör","gehoer","gebärde","gebaerde","dgs"]},
  {t:["hilfsmittel","rollator","gehstock","hocker"],k:["hilfsmittel","rollator","rollstuhl","gehstock","hocker"]},
  {t:["restaurant","essen"],k:["restaurant","essen"]}
 ];
 if(/bestätigt|bestaetigt|vor ort geprüft|vor ort geprueft/.test(q)){
  const v=p.items.filter(x=>!Array.isArray(x)&&x.independentlyVerified===true);
  speakText(v.length?"Unabhängig bestätigt sind: "+v.map(itemText).join(" "):"Für dieses Ortsprofil sind derzeit keine Angaben als unabhängig vor Ort bestätigt gekennzeichnet. Die vorhandenen Angaben tragen jeweils ihren Quellen- oder Prüfstatus.");return true;
 }
 const g=aliases.find(x=>x.t.some(t=>q.includes(t)));
 let found=g?p.items.filter(x=>g.k.some(k=>norm((Array.isArray(x)?x[0]+" "+x[1]:x.title+" "+x.description)).includes(norm(k)))):[];
 if(!found.length&&!g){const words=q.split(" ").filter(x=>x.length>3&&!["bitte","kannst","können","koennen","gibt","dazu","etwas","information","informationen","erzähle","erzaehle","lies","vor","mir","über","ueber","museum","zeppelin"].includes(x));found=p.items.filter(x=>words.some(k=>norm(Array.isArray(x)?x[0]+" "+x[1]:x.title+" "+x.description).includes(k)));}
 if(found.length){speakText(found.map(itemText).join(" "));return true;}return false;
}
function showVoiceSearch(q){
 showMain({focusSearch:false});search.value=q;$("#clear-search").hidden=!q;activeFilter="alle";
 document.querySelectorAll(".filter-chip").forEach(b=>b.classList.toggle("active",b.dataset.filter==="alle"));renderPlaces();
 lastSearchResults=places.filter(p=>(p.name+" "+p.city+" "+p.categoryLabel).toLocaleLowerCase("de").includes(q.toLocaleLowerCase("de")));
 announceVoice(lastSearchResults.length?window.ACCESS_PULSE_I18N.t("voiceSearchFound",{count:lastSearchResults.length,places:lastSearchResults.map((p,i)=>(i+1)+". "+p.name+" in "+p.city).join(". ")}):window.ACCESS_PULSE_I18N.t("voiceSearchNone"));
}
function openVoiceResult(i){const p=lastSearchResults[i];if(!p){announceVoice(window.ACCESS_PULSE_I18N.t("voiceNoResult"));return;}showProfile(p.id);announceVoice(window.ACCESS_PULSE_I18N.t("voiceOpening",{name:p.name,city:p.city}));}
function runVoiceCommand(raw){
 let q=norm(raw);const lang=window.ACCESS_PULSE_I18N.getLanguage();if(lang==="en"){q=q.replace(/\b(stop|stop assistant)\b/g,"stopp").replace(/\b(pause)\b/g,"pause").replace(/\b(resume|continue|keep going)\b/g,"weiter").replace(/\b(repeat|say that again)\b/g,"wiederhole").replace(/\b(help|what can I ask)\b/g,"hilfe").replace(/\b(go back|back|home)\b/g,"zurück").replace(/\b(read current page|read the page|read everything)\b/g,"lies die seite").replace(/\b(open the first place|open first result)\b/g,"öffne den ersten ort").replace(/\b(find|search for|search)\b/g,"suche").replace(/\b(report|send feedback)\b/g,"melde").replace(/\b(toilet)\b/g,"toilette").replace(/\b(wheelchair)\b/g,"rollstuhl").replace(/\b(parking)\b/g,"parkplatz").replace(/\b(verified|confirmed)\b/g,"bestätigt");}if(!q){announceVoice(window.ACCESS_PULSE_I18N.t("voiceNotUnderstood"));return;}
 if(/\b(stopp|stop|assistent beenden|sprachassistent beenden|abbrechen)\b/.test(q)){stopVoice();return;}
 if(/\b(pause|pausieren|halt an)\b/.test(q)){pauseVoice();return;}
 if(/\b(weiter|fortsetzen|weiterlesen)\b/.test(q)){resumeVoice();return;}
 if(/\b(wiederhole|noch einmal|nochmal|wiederholen)\b/.test(q)){speakText(lastSpokenText||window.ACCESS_PULSE_I18N.t("voiceQuestionNoRepeat"));return;}
 if(q.includes("hilfe")||q.includes("was kann ich fragen")){speakText(window.ACCESS_PULSE_I18N.t("voiceHelp"));return;}
 if(/\b(zurück|zurueck|zur startseite|zur ortssuche)\b/.test(q)){showMain({focusSearch:false});lastSearchResults=[];announceVoice(window.ACCESS_PULSE_I18N.t("voiceBack"));return;}
 if(/\b(öffne|oeffne|zeige)\s+(den\s+)?(ersten|erster|eins|1)\s+(ort|treffer|eintrag)\b/.test(q)){openVoiceResult(0);return;}
 if(/\b(öffne|oeffne|zeige)\s+(den\s+)?(zweiten|zweiter|zwei|2)\s+(ort|treffer|eintrag)\b/.test(q)){openVoiceResult(1);return;}
 if(/\b(vorlesen|lies alles|lies die seite|lese alles)\b/.test(q)){readCurrentPage();return;}
 const p=currentProfile();if(p&&answerProfile(p,q))return;
 if(/\b(suche|such|finde|finden)\b/.test(q)){
  let term=q.replace(/\b(suche|such|finde|finden|nach|mir|bitte|einen|eine|ein|a|the|for|in der nähe|in der naehe|in)\b/g," ").replace(/\s+/g," ").trim();
  if(/\b(museum|museums|muse(en)?)\b/.test(term)){showMain({focusSearch:false});search.value=term.replace(/\b(museum|museums|muse(en)?)\b/g,"").trim();$("#clear-search").hidden=!search.value;activeFilter="museum";document.querySelectorAll(".filter-chip").forEach(b=>b.classList.toggle("active",b.dataset.filter==="museum"));renderPlaces();lastSearchResults=places.filter(x=>x.category==="museum"&&(!search.value||(x.name+" "+x.city).toLocaleLowerCase("de").includes(search.value.toLocaleLowerCase("de"))));announceVoice(lastSearchResults.length?window.ACCESS_PULSE_I18N.t("voiceMuseumFound",{count:lastSearchResults.length,places:lastSearchResults.map((x,i)=>(i+1)+". "+x.name+" in "+x.city).join(". ")}):window.ACCESS_PULSE_I18N.t("voiceNoMuseums"));return;}
  showVoiceSearch(term);return;
 }
 if(/\b(melde|melden|hinweis|meldung)\b/.test(q)){openReport(p?p.name:"");announceVoice(window.ACCESS_PULSE_I18N.t("reportOpenedVoice"));return;}
 if(/\b(zeppelin|museum öffnen|museum oeffnen)\b/.test(q)){const m=places.find(x=>x.id==="zeppelin-museum");if(m){showProfile(m.id);announceVoice(window.ACCESS_PULSE_I18N.t("voiceOpening",{name:"Zeppelin Museum Friedrichshafen",city:"Friedrichshafen"}));}return;}
 const exact=places.find(x=>q.includes(norm(x.name)));if(exact){showProfile(exact.id);announceVoice(window.ACCESS_PULSE_I18N.t("voiceOpening",{name:exact.name,city:exact.city}));return;}
 if(p)announceVoice(window.ACCESS_PULSE_I18N.t("voiceNoMatch"));
 else announceVoice(window.ACCESS_PULSE_I18N.t("voiceInitialNoMatch"));
}
function listenForNextTurn(){
 if(!assistantActive||listeningPaused||isListening||("speechSynthesis"in window&&window.speechSynthesis.speaking))return;
 if(window.AccessPulseNativeSpeech){
  isListening=true;setVoiceStatus(window.ACCESS_PULSE_I18N.t("voiceListening"));
  window.AccessPulseNativeSpeech.listen(speechLocale()).then(text=>{
   isListening=false;
   if(!assistantActive)return;
   if(text){setVoiceStatus(window.ACCESS_PULSE_I18N.t("voiceRecognized",{text}));runVoiceCommand(text);}
   else setVoiceStatus(window.ACCESS_PULSE_I18N.t("voiceNoSpeechResult"));
   if(assistantActive&&!listeningPaused)window.setTimeout(listenForNextTurn,800);
  }).catch(error=>{
   isListening=false;assistantActive=false;voiceStartButton.textContent=window.ACCESS_PULSE_I18N.t("voiceStartButton");
   setVoiceStatus(window.ACCESS_PULSE_I18N.t("voicePrepareError",{error:error.message||window.ACCESS_PULSE_I18N.t("deviceSettings")}));
  });
  return;
 }
 const R=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!window.isSecureContext){assistantActive=false;voiceStartButton.textContent=window.ACCESS_PULSE_I18N.t("voiceStartButton");setVoiceStatus(window.ACCESS_PULSE_I18N.t("micHttps"));return;}
 if(!R){assistantActive=false;voiceStartButton.textContent=window.ACCESS_PULSE_I18N.t("voiceStartButton");setVoiceStatus(window.ACCESS_PULSE_I18N.t("noRecognition"));return;}
 try{
  speechRecognition=new R();speechRecognition.lang=speechLocale();speechRecognition.interimResults=false;speechRecognition.maxAlternatives=1;speechRecognition.continuous=false;
  speechRecognition.onstart=()=>{isListening=true;setVoiceStatus(window.ACCESS_PULSE_I18N.t("micActive"));};
  speechRecognition.onresult=e=>{const t=e.results[e.results.length-1][0].transcript;setVoiceStatus(window.ACCESS_PULSE_I18N.t("voiceRecognized",{text:t}));runVoiceCommand(t);};
  speechRecognition.onerror=e=>{
   const m={"not-allowed":window.ACCESS_PULSE_I18N.t("micDenied"),"service-not-allowed":window.ACCESS_PULSE_I18N.t("speechServiceUnavailable"),"no-speech":window.ACCESS_PULSE_I18N.t("noSpeech"),"network":window.ACCESS_PULSE_I18N.t("networkProblem"),"audio-capture":window.ACCESS_PULSE_I18N.t("noMicrophone"),"language-not-supported":window.ACCESS_PULSE_I18N.t("unsupportedLanguage")};
   setVoiceStatus(m[e.error]||window.ACCESS_PULSE_I18N.t("recognitionFailed",{error:e.error}));
   if(["not-allowed","service-not-allowed","audio-capture","language-not-supported","network"].includes(e.error)){assistantActive=false;voiceStartButton.textContent=window.ACCESS_PULSE_I18N.t("voiceStartButton");}
  };
  speechRecognition.onend=()=>{isListening=false;if(assistantActive&&!listeningPaused&&!(window.speechSynthesis&&window.speechSynthesis.speaking))window.setTimeout(listenForNextTurn,700);};
  setVoiceStatus(window.ACCESS_PULSE_I18N.t("micStarting"));
  speechRecognition.start();
 }catch(error){isListening=false;setVoiceStatus(window.ACCESS_PULSE_I18N.t("voiceStartError",{error:error.name||"error"}));}
}
async function startVoice(){
 if(assistantActive){
  if(!listeningPaused){listeningPaused=true;voiceStartButton.textContent=window.ACCESS_PULSE_I18N.t("voiceContinueButton");if(isListening&&speechRecognition){try{speechRecognition.stop();}catch(_){}}setVoiceStatus(window.ACCESS_PULSE_I18N.t("voicePaused"));}
  else{listeningPaused=false;voiceStartButton.textContent=window.ACCESS_PULSE_I18N.t("voicePauseButton");listenForNextTurn();}
  return;
 }
 if(window.AccessPulseNativeSpeech){
  assistantActive=true;listeningPaused=false;voiceStartButton.textContent=window.ACCESS_PULSE_I18N.t("voicePauseButton");
  setVoiceStatus(window.ACCESS_PULSE_I18N.t("nativeVoicePreparing"));
  try{await window.AccessPulseNativeSpeech.prepare();listenForNextTurn();}
  catch(error){assistantActive=false;voiceStartButton.textContent=window.ACCESS_PULSE_I18N.t("voiceStartButton");setVoiceStatus(window.ACCESS_PULSE_I18N.t("voicePrepareError",{error:error.message||window.ACCESS_PULSE_I18N.t("deviceSettings")}));}
  return;
 }
 if(!window.isSecureContext){setVoiceStatus(window.ACCESS_PULSE_I18N.t("micHttps"));return;}
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Recognition){setVoiceStatus(window.ACCESS_PULSE_I18N.t("noRecognition"));return;}
 // SpeechRecognition muss möglichst direkt aus der Nutzeraktion starten.
 // Chrome fordert die Mikrofonfreigabe selbst an; ein vorgeschaltetes
 // getUserMedia-await kann die Browser-Aktivierung verlieren.
 assistantActive=true;listeningPaused=false;
 voiceStartButton.textContent=window.ACCESS_PULSE_I18N.t("voicePauseButton");
 setVoiceStatus(window.ACCESS_PULSE_I18N.t("voiceStartPrompt"));
 listenForNextTurn();
}
// Explizit für den Startbutton in index.html bereitstellen.
window.startVoice = startVoice;

// Start wird über den direkten Inline-Einstieg in index.html ausgelöst.
setupSectionReading();
$("#read-page").addEventListener("click",readCurrentPage);
$("#voice-pause").addEventListener("click",pauseVoice);
$("#voice-resume").addEventListener("click",resumeVoice);
$("#voice-stop").addEventListener("click",stopVoice);
window.addEventListener("pagehide",()=>{assistantActive=false;if(speechRecognition&&isListening){try{speechRecognition.abort();}catch(_){}}if("speechSynthesis"in window)window.speechSynthesis.cancel();});

/* Freiwillige Bedienpräferenzen: nur lokal auf diesem Gerät, keine Diagnoseprofile. */
(function setupPersonalPreferences(){
 const ids=["voice-first","read-aloud","large-controls","reduced-motion"];
 const controls=Object.fromEntries(ids.map(id=>[id,document.getElementById("pref-"+id)]));
 const status=document.getElementById("preference-status");
 function apply(id,value){
  document.body.classList.toggle("ap-"+id,value);
  if(id==="voice-first"){
   const panel=document.querySelector(".voice-panel");
   if(panel) panel.classList.toggle("voice-ready",value);
   if(value && typeof setVoiceStatus==="function")
    setVoiceStatus(window.ACCESS_PULSE_I18N.t("voiceFirstSaved"));
  }
  if(id==="read-aloud"){
   const readButton=document.getElementById("read-page");
   if(readButton) readButton.setAttribute("aria-pressed",String(value));
  }
 }
 ids.forEach(id=>{
  let value=false;
  try{value=localStorage.getItem("access-pulse-pref-"+id)==="true";}catch(_){}
  if(controls[id]){
   controls[id].checked=value;apply(id,value);
   controls[id].addEventListener("change",()=>{
    const next=controls[id].checked;
    try{localStorage.setItem("access-pulse-pref-"+id,String(next));}catch(_){}
    apply(id,next);
    if(status) status.textContent=window.ACCESS_PULSE_I18N.t("preferenceSaved");
   });
  }
 });
})();

/* Persönliche Anforderungen für den Ortsabgleich: lokale Speicherung, jederzeit änderbar. */
(function setupPersonalNeeds(){
  const ids = ["stepFree","wheelchairToilet","tactileInfo","signLanguage","quietSpace"];
  const status = document.getElementById("needs-profile-status");
  ids.forEach(id => {
    const control = document.getElementById("need-" + id);
    if (!control) return;
    try { control.checked = localStorage.getItem("access-pulse-need-" + id) === "true"; } catch (_) {}
    control.addEventListener("change", () => {
      try { localStorage.setItem("access-pulse-need-" + id, String(control.checked)); } catch (_) {}
      if (status) status.textContent = document.documentElement.lang === "de"
        ? "Gespeichert – nur auf diesem Gerät. Du kannst deine Auswahl jederzeit ändern."
        : "Saved on this device only. You can change your choices at any time.";
      renderPlaces();
      const profileName = document.getElementById("profile-name");
      if (profileName && !document.getElementById("profil").hidden) {
        const current = places.find(place => place.name === profileName.textContent);
        if (current) renderProfileMatch(current);
      }
    });
  });
})();

/* Startpunkte für Android-PWA-App-Verknüpfungen.
   Die Mikrofonaktivierung bleibt immer eine bewusste Nutzerhandlung. */
(function handleLaunchMode(){
 const params=new URLSearchParams(location.search);
 const mode=params.get("mode");
 let voiceFirst=false,readAloud=false;
 try{
  voiceFirst=localStorage.getItem("access-pulse-pref-voice-first")==="true";
  readAloud=localStorage.getItem("access-pulse-pref-read-aloud")==="true";
 }catch(_){}
 if(!mode&&!voiceFirst&&!readAloud)return;
 window.addEventListener("load",()=>{
  if(mode==="settings"){
   const settings=document.getElementById("support-settings");
   if(settings){settings.open=true;settings.scrollIntoView({behavior:"smooth",block:"center"});}
   return;
  }
  if(mode==="voice"||(!mode&&voiceFirst)){
   const button=document.getElementById("voice-start");
   if(button){button.scrollIntoView({behavior:"smooth",block:"center"});button.focus({preventScroll:true});}
   const status=document.getElementById("voice-status");
   if(status) status.textContent=window.ACCESS_PULSE_I18N.t("voiceReady");
   return;
  }
  if(!mode&&readAloud){
   const readButton=document.getElementById("read-page");
   const panel=document.querySelector(".voice-panel");
   if(panel) panel.scrollIntoView({behavior:"smooth",block:"center"});
   if(readButton) readButton.focus({preventScroll:true});
   const status=document.getElementById("voice-status");
   if(status) status.textContent=window.ACCESS_PULSE_I18N.t("readAloudPreferred");
  }
 },{once:true});
})();

// Re-render interface labels after a language change; original place data stays untouched.
document.addEventListener("accesspulse:languagechange", () => {
  document.querySelectorAll(".read-section-button").forEach(button => {
    button.textContent = window.ACCESS_PULSE_I18N.t("readSection");
    const label = button.getAttribute("aria-label") || "";
    if (label.includes(":")) button.setAttribute("aria-label", window.ACCESS_PULSE_I18N.t("readSection") + label.slice(label.indexOf(":")));
  });
  if (typeof renderPlaces === "function") renderPlaces();
  const profile = currentProfile();
  if (profile) showProfile(profile.id);
});
