const places = [
  {id:"zeppelin-museum",name:"Zeppelin Museum Friedrichshafen",city:"Friedrichshafen",category:"museum",categoryLabel:"Museum",icon:"🏛",quality:"Teilweise belegt",description:"Diese Angaben stammen aus den offiziellen Informationen des Zeppelin Museums. ACCESS PULSE hat sie nicht durch einen eigenen Vor-Ort-Test bestätigt. Einzelne Bedingungen können sich ändern; kläre wichtige Anforderungen vor deinem Besuch direkt mit dem Museum.",items:[
    ["Stufenloser Zugang und Türen","Laut Museum ist der Eingang ebenerdig und mit elektrischen Türen und Türöffnern ausgestattet. Das Gebäude sowie die Ausstellungs- und Veranstaltungsräume sind laut Museum mit dem Rollstuhl erreichbar."],
    ["Aufzug und Etagen","Die Ausstellungsräume im 1. und 2. Obergeschoss sind laut Museum über einen Aufzug erreichbar."],
    ["Barrierefreie Toilette","Laut Museum befindet sich im Erdgeschoss hinter der Garderobe eine rollstuhlgeeignete Toilette. Sie ist mit einem Euroschlüssel zugänglich; ein Schlüssel ist an der Kasse oder im Museumsshop erhältlich."],
    ["Parkplätze","Das Museum nennt drei ausgeschilderte Behindertenparkplätze an der Ostseite des Gebäudes."],
    ["Anreise mit Bahn und Bus","Laut Museum liegt der Bahnhof Friedrichshafen-Hafen etwa 100 Meter vom Museumseingang entfernt und ist über einen Aufzug erreichbar. Von der Bushaltestelle Friedrichshafen-Hafenbahnhof sind es etwa 200 Meter."],
    ["Angebote für blinde und sehbehinderte Menschen","Das Museum nennt taktile Objekte, Führungen zum Anfassen sowie digitale Angebote mit ausführlichen Objektbeschreibungen und erweiterter Wegführung. Außerdem gibt es den Podcast „Sag mir, was du siehst“."],
    ["Angebote für gehörlose Menschen","Das Museum bietet Führungen in Deutscher Gebärdensprache an. Im ZeppGuide gibt es außerdem eine DGS-Tour; auf der Website stehen DGS-Videos zu zentralen Inhalten und zur Besuchsplanung bereit."],
    ["Weitere Hilfsmittel","Laut Museum können zwei manuelle Rollstühle, ein Rollator, Gehstöcke und tragbare Klapphocker gegen Pfand ausgeliehen werden. Assistenzhunde sind willkommen."],
    ["Restaurant","Das Restaurant ist laut Museum während der Museumsöffnungszeiten über einen Aufzug erreichbar. Ein separater Restaurantzugang mit Treppe ist nicht barrierefrei."]
  ]}
];
const $ = s => document.querySelector(s);
const list = $("#places-list"), search = $("#search-input"), empty = $("#empty-state");
let activeFilter = "alle";
function renderPlaces(){
  const q = search.value.trim().toLocaleLowerCase("de");
  const matches = places.filter(p => (activeFilter==="alle" || p.category===activeFilter) && `${p.name} ${p.city} ${p.categoryLabel}`.toLocaleLowerCase("de").includes(q));
  list.innerHTML = matches.map(p=>`<button class="place-card" type="button" data-place="${p.id}">
    <span class="place-symbol" aria-hidden="true">${p.icon}</span><span class="place-info"><strong>${p.name}</strong><small>${p.city} · ${p.categoryLabel}</small><small class="quality-mini"><i></i>${p.quality}</small></span><span class="place-arrow" aria-hidden="true">›</span></button>`).join("");
  $("#result-count").textContent = `${matches.length} ${matches.length===1?"Ort":"Orte"}`;
  empty.hidden = matches.length>0;
}
function showProfile(id){
  const p=places.find(x=>x.id===id); if(!p)return;
  $("#profile-name").textContent=p.name; $("#profile-location").textContent=`${p.city} · ${p.categoryLabel}`;
  $(".status-pill").textContent="Angaben teilweise belegt";
  $("#quality-label").textContent=p.quality; $("#quality-description").textContent=p.description;
  $("#accessibility-items").innerHTML=p.items.map(([a,b])=>`<div class="access-item"><div class="access-item-copy"><strong>${a}</strong><small>${b}</small><span class="access-status">Angabe des Museums · nicht vor Ort geprüft</span></div></div>`).join("");
  $(".source-note").innerHTML=`<strong>Quelle und Einordnung:</strong> Angaben laut offizieller Website des Zeppelin Museums. Keine unabhängige Vor-Ort-Prüfung durch ACCESS PULSE. Quellenprüfung: 25.12.2026. <a href="https://www.zeppelin-museum.de/barrierefreiheit" target="_blank" rel="noopener noreferrer">Offizielle Informationen zur Barrierefreiheit</a>.`;
  $("#orte").hidden=true; $("#start").hidden=true; $("#vertrauen").hidden=true; $(".report-section").hidden=true;
  $("#profil").hidden=false; $("#report-form-section").hidden=true;
  window.scrollTo({top:0,behavior:"smooth"});
}
function showMain(){ $("#orte").hidden=false; $("#start").hidden=false; $("#vertrauen").hidden=false; $(".report-section").hidden=false; $("#profil").hidden=true; window.scrollTo({top:0,behavior:"smooth"}); }
list.addEventListener("click",e=>{const b=e.target.closest("[data-place]");if(b)showProfile(b.dataset.place)});
search.addEventListener("input",()=>{$("#clear-search").hidden=!search.value;renderPlaces()});
$("#clear-search").addEventListener("click",()=>{search.value="";$("#clear-search").hidden=true;renderPlaces();search.focus()});
document.querySelectorAll(".filter-chip").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".filter-chip").forEach(x=>x.classList.toggle("active",x===b));activeFilter=b.dataset.filter;renderPlaces()}));
$("#back-to-places").addEventListener("click",showMain);
$("#trust-profile-link").addEventListener("click",e=>{e.preventDefault();showProfile("zeppelin-museum")});
function openReport(place=""){showMain();$("#report-form-section").hidden=false;$("#report-place").value=place;$("#report-result").hidden=true;$("#report-form-section").scrollIntoView({behavior:"smooth"});}
$("#open-report").addEventListener("click",()=>openReport());
$("#report-this-place").addEventListener("click",()=>openReport($("#profile-name").textContent));
$("#close-report").addEventListener("click",()=>$("#report-form-section").hidden=true);
$("#report-form").addEventListener("submit",e=>{
  e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget).entries());
  data.createdAt=new Date().toISOString();data.project="ACCESS PULSE";
  const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="access-pulse-hinweis.json";a.click();URL.revokeObjectURL(url);
  $("#report-result").hidden=false;$("#report-result").textContent="Dein Hinweis wurde als JSON-Datei vorbereitet. Er wurde noch nicht online übermittelt. Für den Live-Betrieb wird später ein Empfangskanal angebunden.";
  e.currentTarget.reset();
});
document.querySelectorAll(".nav-item").forEach(a=>a.addEventListener("click",()=>{document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("active",x===a));if($("#profil").hidden===false)showMain()}));
renderPlaces();
if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./service-worker.js").catch(()=>{});
