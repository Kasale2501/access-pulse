import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const html = read("../index.html");
const i18n = read("../i18n.js");
const serviceWorker = read("../service-worker.js");
const manifest = JSON.parse(read("../manifest.webmanifest"));

// Sprachstatus muss vor dem Laden gespeicherter Bedienpräferenzen initialisiert sein.
const app = read("../app.js");
assert.ok(app.indexOf("const voiceStatus =") < app.indexOf("function setVoiceStatus"), "Voice DOM references must be initialized before voice status handlers");
assert.ok(app.indexOf("const voiceStatus =") < app.indexOf("function setupPersonalPreferences"), "Voice status must exist before saved preferences are applied");
assert.equal((app.match(/const voiceStatus\s*=/g) ?? []).length, 1, "Voice status must be declared exactly once");

// JavaScript files must remain syntactically valid.
for (const file of ["app.js", "i18n.js", "service-worker.js", "native-entry.js", "matching.js"]) {
  execFileSync(process.execPath, ["--check", new URL("../" + file, import.meta.url).pathname]);
}

// Every language offered in the UI must have a matching translation dictionary.
const selector = html.match(/<select id="language-select"[\s\S]*?<\/select>/)?.[0] ?? "";
const offered = [...selector.matchAll(/<option value="([a-z]{2})"/g)].map((match) => match[1]);
const dictionaries = [...i18n.matchAll(/^\s{4}([a-z]{2}):\s*\{/gm)].map((match) => match[1]);
assert.equal(offered.length, 9, "Expected exactly nine European start languages");
assert.deepEqual([...offered].sort(), ["cs","da","de","en","fr","it","lb","nl","pl"].sort(), "Language selector must contain the agreed nine start languages");
assert.ok(i18n.includes('const supported = ["de","en","fr","nl","pl","cs","da","lb","it"]'), "Central language manager must expose the nine agreed languages");
assert.ok(i18n.includes("completeLanguages:complete"), "Translation completeness must be exposed separately from language availability");
assert.ok(i18n.includes("getLanguage:() => current"), "Current language must be available to speech features");
assert.ok(i18n.includes("localStorage.setItem(\"access-pulse-language\", lang)"), "Language choice must be stored locally");
assert.ok(i18n.includes("navigator.languages"), "First launch must consider the device language list");
assert.ok(i18n.includes("hasTranslation:"), "Translation completeness must be testable per key");
assert.ok(html.includes('id="language-coverage-status"'), "Translation coverage must be visible to users");
assert.ok(i18n.includes('coveragePartial:"Translation in progress'), "Partial languages must not be presented as complete");
// Every translation key used by the static HTML must exist in the translation file.
const keys = new Set([
  ...[...html.matchAll(/data-i18n="([^"]+)"/g)].map((match) => match[1]),
  ...[...html.matchAll(/data-i18n-placeholder="([^"]+)"/g)].map((match) => match[1]),
  ...[...html.matchAll(/data-i18n-aria="([^"]+)"/g)].map((match) => match[1]),
  ...[...html.matchAll(/data-i18n-content="([^"]+)"/g)].map((match) => match[1]),
]);
for (const key of keys) {
  assert.ok(i18n.includes(key + ":"), "Missing translation key: " + key);
}

// Duplicate IDs break labels, controls and navigation.
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
assert.deepEqual([...new Set(duplicates)], [], "Duplicate HTML IDs found");

// PWA shell must cache the files needed to start offline.
for (const file of ["./index.html", "./styles.css", "./app.js", "./i18n.js", "./manifest.webmanifest"]) {
  assert.ok(serviceWorker.includes(file), "Missing from service-worker cache: " + file);
}
assert.equal(manifest.short_name, "Puls", "PWA short name should remain Puls");
assert.equal(manifest.display, "standalone", "PWA should remain installable");

console.log("ACCESS PULSE checks passed: syntax, nine language options, central translation keys, unique IDs and PWA shell.");


// Capacitor foundation must remain aligned and keep the original static app as source.
const packageJson = JSON.parse(read("../package.json"));
const capacitorConfig = JSON.parse(read("../capacitor.config.json"));
assert.equal(packageJson.dependencies["@capacitor/core"], "8.7.2");
assert.equal(packageJson.dependencies["@capacitor/android"], packageJson.dependencies["@capacitor/core"]);
assert.equal(packageJson.dependencies["@capacitor/ios"], packageJson.dependencies["@capacitor/core"]);
assert.equal(packageJson.devDependencies["@capacitor/cli"], packageJson.dependencies["@capacitor/core"]);
assert.equal(packageJson.dependencies["@capacitor-community/speech-recognition"], "8.0.0");
assert.equal(packageJson.dependencies["@capacitor-community/text-to-speech"], "8.0.2");
assert.equal(packageJson.devDependencies.esbuild, "0.28.2");
const nativeEntry = read("../native-entry.js");
assert.ok(nativeEntry.includes("@capacitor-community/speech-recognition"));
assert.ok(nativeEntry.includes("@capacitor-community/text-to-speech"));
assert.ok(nativeEntry.includes("window.ACCESS_PULSE_I18N.t"), "Native speech prompts and permission errors must use the selected UI language");
assert.ok(app.includes("window.AccessPulseNativeSpeech"), "App must use the native speech bridge when available");
assert.ok(app.includes("function setupPersonalNeeds"), "Personal needs must load and persist locally");
assert.ok(app.includes("access-pulse-need-"), "Personal needs must use device-local storage");
assert.ok(app.includes("function getPlaceAccessibilityFacts"), "Place facts must be derived by the matching adapter");
assert.ok(read("../scripts/prepare-web.mjs").includes("native-entry.js"), "Native build must bundle the Capacitor speech entry point");
assert.equal(capacitorConfig.appName, "ACCESS PULSE");
assert.equal(capacitorConfig.webDir, "www");
assert.equal(capacitorConfig.appId, "org.accesspulse.app");
execFileSync(process.execPath, ["--check", new URL("../scripts/prepare-web.mjs", import.meta.url).pathname]);


// Personal matching must distinguish supported, contradicted and unknown information.
const vm = await import("node:vm");
const matchingContext = { window: {} };
vm.runInNewContext(read("../matching.js"), matchingContext);
const matcher = matchingContext.window.AccessPulseMatching;
assert.ok(matcher, "Matching module must expose its API");
const sample = matcher.evaluate({stepFree:true,quietSpace:true,tactileInfo:true}, {stepFree:true,quietSpace:null,tactileInfo:false});
assert.equal(sample.total, 3);
assert.deepEqual(Array.from(sample.matched), ["stepFree"]);
assert.deepEqual(Array.from(sample.unknown), ["quietSpace"]);
assert.deepEqual(Array.from(sample.notMet), ["tactileInfo"]);
const noProfile = matcher.evaluate({}, {stepFree:true});
assert.equal(noProfile.total, 0, "No personal requirements must produce no ranking");
console.log("ACCESS PULSE matching checks passed: matched, unknown, not-met and empty profile.");


// Abschnittsweises Vorlesen und native TTS-Fallback müssen vorhanden bleiben.
assert.ok(app.includes("function readAloudText"), "Section reader must extract readable section text");
assert.ok(app.includes(String.raw`replace(/\s+/g," ")`), "Section reader must normalize whitespace correctly");
assert.ok(app.includes("[aria-hidden='true'],[hidden]"), "Section reader must exclude hidden and decorative content");
assert.ok(app.includes("function setupSectionReading"), "Static content sections must get individual read buttons");
assert.ok(app.includes("addReadAloudButton(node"), "Dynamic place profile sections must get individual read buttons");
assert.ok(app.includes("speakInBrowser"), "Native TTS failures must fall back to browser speech synthesis");
assert.ok(app.includes('t("readSection")'), "Section reading label must come from the central translation manager");
console.log("ACCESS PULSE speech checks passed: section controls and browser TTS fallback.");

// Verify that every translated static HTML label has an explicit German and English value.
const vmI18n = await import("node:vm");
const translationNode = {dataset:{i18n:"languageLabel"},textContent:""};
const languagePicker = {value:"de",addEventListener:()=>{}};
const coverageNode = {textContent:"",dataset:{}};
const savedLanguage = {value:null};
const i18nContext = {
  document:{documentElement:{},querySelectorAll:(selector)=>selector==="[data-i18n]"?[translationNode]:[],getElementById:(id)=>id==="language-select"?languagePicker:id==="language-coverage-status"?coverageNode:null,dispatchEvent:()=>{}},
  navigator:{languages:["de-DE"],language:"de-DE"},
  localStorage:{getItem:()=>savedLanguage.value,setItem:(key,value)=>{savedLanguage.value=value;}},
  window:{},CustomEvent:class { constructor(type,options){this.type=type;this.detail=options?.detail;} }
};
vmI18n.runInNewContext(i18n,i18nContext);
const languageManager = i18nContext.window.ACCESS_PULSE_I18N;
assert.ok(languageManager, "Central language manager must initialize");
for (const key of keys) {
  assert.ok(languageManager.hasTranslation(key,"de"), "German translation missing: " + key);
  assert.ok(languageManager.hasTranslation(key,"en"), "English translation missing: " + key);
}
const runtimeKeys = new Set([
  ...[...app.matchAll(/ACCESS_PULSE_I18N\.t\("([^"]+)"/g)].map((match) => match[1]),
  ...[...app.matchAll(/\bt\("([^"]+)"/g)].map((match) => match[1]),
  ...[...nativeEntry.matchAll(/ACCESS_PULSE_I18N\.t\("([^"]+)"/g)].map((match) => match[1]),
]);
for (const key of runtimeKeys) {
  assert.ok(languageManager.hasTranslation(key,"de"), "German runtime translation missing: " + key);
  assert.ok(languageManager.hasTranslation(key,"en"), "English runtime translation missing: " + key);
}
assert.deepEqual(Array.from(languageManager.completeLanguages), ["de","en"], "Only German and English may be marked complete");
assert.deepEqual(Array.from(languageManager.processingLanguages), ["de","en"], "Only German and English may be used for initial content processing");
const germanPlan = languageManager.planTextProcessing("de-DE");
assert.equal(germanPlan.status,"ready");
assert.equal(germanPlan.processingLanguage,"de");
assert.equal(germanPlan.canProcess,true);
const englishPlan = languageManager.planTextProcessing("en-GB");
assert.equal(englishPlan.status,"ready");
assert.equal(englishPlan.processingLanguage,"en");
const frenchPlan = languageManager.planTextProcessing("fr-FR");
assert.equal(frenchPlan.status,"translation_required");
assert.equal(frenchPlan.canProcess,false,"Non-DE/EN content must not be processed as if already translated");
assert.equal(frenchPlan.preferredTranslationLanguage,"en");
assert.equal(frenchPlan.translationPerformed,false,"The language policy must not claim an unavailable translation has occurred");
assert.equal(frenchPlan.originalMustBePreserved,true);
assert.equal(frenchPlan.verificationStatusChangeAllowed,false,"Translation must never change verification status");
const unknownPlan = languageManager.planTextProcessing("");
assert.equal(unknownPlan.status,"source_language_unknown");
assert.equal(unknownPlan.canProcess,false,"Unknown source language must be held for language identification");

assert.equal(languageManager.getLanguage(),"de", "Device language should be selected on first launch");
assert.equal(languageManager.hasTranslation("languageLabel","fr"),true,"Explicit partial-language keys must be detectable");
assert.equal(languageManager.hasTranslation("heroCopy","fr"),false,"English fallback must not count as a completed French translation");
languageManager.applyLanguage("fr");
assert.equal(i18nContext.document.documentElement.lang,"fr", "Language switching must update the document language");
assert.equal(translationNode.textContent,"Langue", "Language switching must update translated interface text");
assert.equal(coverageNode.dataset.coverage,"partial", "Partially translated languages must remain visibly marked as partial");
assert.equal(savedLanguage.value,"fr", "Language switching must persist the selection locally");
languageManager.applyLanguage("en");
assert.equal(coverageNode.dataset.coverage,"complete", "English must be marked complete for core functions");
assert.equal(languagePicker.value,"en", "Language picker must reflect the selected language");
assert.ok(app.includes('fr:"fr-FR",nl:"nl-NL",pl:"pl-PL",cs:"cs-CZ",da:"da-DK",lb:"lb-LU",it:"it-IT"'), "Speech locale must include all agreed languages");
assert.ok(app.includes('p.description') && app.includes('p.sourceUrl'), "Original place descriptions and source URLs must remain available without UI translation");
console.log("ACCESS PULSE language checks passed: nine languages, German/English key coverage, local preference and speech locale.");


// Report translation must be opt-in, admin-triggered and separate from the original report.
const translationMigration = read("../supabase/migrations/20261231100000_report_translation_workflow.sql");
const translationFunction = read("../supabase/functions/translate-report/index.ts");
assert.ok(html.includes('name="translation_consent"'), "Report translation requires an explicit opt-in checkbox");
assert.ok(html.includes('name="source_language"'), "Report source language must be declared, not guessed");
assert.ok(app.includes('translation_consent:data.translation_consent === "on"'), "Only an explicit checkbox may enable translation consent");
assert.ok(app.includes('functions/v1/translate-report'), "Translation must be an explicit admin action");
assert.ok(app.includes('report_translations(target_language,translated_text,provider,created_at)'), "Admin must display separately stored translations");
assert.ok(app.includes('description:message'), "Promotion must continue to use the original report message");
assert.ok(translationMigration.toLowerCase().includes("original reports.message remains unchanged"), "Migration must document original-text preservation");
assert.ok(translationMigration.includes("translation_consent boolean not null default false"), "Consent must default to false");
assert.ok(translationMigration.includes("verification status"), "Translation must not alter verification status");
assert.ok(translationFunction.includes('report.translation_consent !== true'), "Edge function must independently enforce explicit consent");
assert.ok(translationFunction.includes('user?.app_metadata?.role !== "admin"'), "Only authenticated admins may request translation");
assert.ok(translationFunction.includes('endpoint.protocol !== "https:"'), "Translation provider must use HTTPS");
assert.ok(translationFunction.includes('Deno.env.get("TRANSLATION_API_URL")'), "Provider endpoint must be configured server-side");
assert.ok(!translationFunction.includes("SERVICE_ROLE_KEY"), "Translation function must not use a service-role key");
assert.ok(translationFunction.includes('verificationStatusChanged: false'), "Translation response must explicitly preserve verification status");
for (const key of ["reportSourceLanguage","reportConsent","reportConsentHelp","adminTranslateReport","adminTranslationLabel","adminTranslationNotVerified","translationInProgress","translationSuccess","translationFailure"]) {
  assert.ok(i18n.includes(key + ":"), "Missing translation workflow UI key: " + key);
}
console.log("ACCESS PULSE translation checks passed: opt-in, admin gate, separate original/translation and unchanged verification.");
