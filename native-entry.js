import "./app.js";
import { SpeechRecognition } from "@capacitor-community/speech-recognition";
import { TextToSpeech } from "@capacitor-community/text-to-speech";

const localeBase = (locale) => String(locale || "de-DE").toLowerCase().split("-")[0];

window.AccessPulseNativeSpeech = {
  async prepare() {
    const availability = await SpeechRecognition.available();
    if (!availability.available) throw new Error("Die Spracherkennung ist auf diesem Gerät nicht verfügbar.");
    let permission = await SpeechRecognition.checkPermissions();
    if (permission.speechRecognition !== "granted") {
      permission = await SpeechRecognition.requestPermissions();
    }
    if (permission.speechRecognition !== "granted") {
      throw new Error("Die Mikrofon- bzw. Spracherkennungsberechtigung wurde nicht erteilt.");
    }
    return true;
  },
  async listen(language) {
    const result = await SpeechRecognition.start({
      language,
      maxResults: 1,
      prompt: "ACCESS PULSE – Bitte sprich jetzt.",
      partialResults: false,
      popup: true
    });
    return result.matches?.[0] || "";
  },
  async stopListening() {
    try { await SpeechRecognition.stop(); } catch (_) {}
  },
  async speak({ text, lang, rate = 0.96, pitch = 1.0 }) {
    await this.stopListening();
    try { await TextToSpeech.stop(); } catch (_) {}
    let voice;
    let resolvedLang = lang;
    try {
      const supported = (await TextToSpeech.getSupportedLanguages()).languages || [];
      const exactLanguage = supported.find(value => String(value).toLowerCase() === String(lang || "").toLowerCase());
      const baseLanguage = supported.find(value => localeBase(value) === localeBase(lang));
      const voicesResult = await TextToSpeech.getSupportedVoices();
      const voices = voicesResult.voices || [];
      const exact = voices.findIndex(v => String(v.lang || "").toLowerCase() === String(lang || "").toLowerCase());
      const base = voices.findIndex(v => localeBase(v.lang) === localeBase(lang));
      const fallback = voices.findIndex(v => v.default);
      const selected = exact >= 0 ? exact : base >= 0 ? base : fallback;
      if (selected >= 0) {
        voice = selected;
        resolvedLang = voices[selected].lang || resolvedLang;
      } else if (exactLanguage || baseLanguage) {
        resolvedLang = exactLanguage || baseLanguage;
      } else if (supported.length) {
        resolvedLang = supported[0];
      }
    } catch (_) {}
    const options = { text, lang: resolvedLang, rate, pitch, volume: 1, queueStrategy: 0 };
    if (voice !== undefined) options.voice = voice;
    await TextToSpeech.speak(options);
  },
  async stopSpeech() {
    try { await TextToSpeech.stop(); } catch (_) {}
  }
};
