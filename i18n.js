/* ACCESS PULSE international UI foundation. Add translations here; source data keeps its own language and provenance. */
(() => {
  const translations = {
    de: {
      languageLabel:"Sprache", pilotTag:"PILOT · BODENSEE", languageCoverage:"Die Sprachwahl übersetzt derzeit Teile der Oberfläche. Sprachsteuerung und Ortsinhalte sind noch nicht in allen Sprachen verfügbar.",
      heroCopy:"Entdecke Informationen und Unterstützung für deinen Alltag. Der Bodensee ist unser erstes Pilotgebiet – ACCESS PULSE ist für Menschen weltweit gedacht.",
      discoverPlaces:"Orte entdecken →", findPlaces:"Orte finden",
      searchPlaceholder:"Ort, Stadt oder Einrichtung suchen",
      allPlaces:"Alle Orte", museums:"Museen", leisure:"Freizeit", services:"Services",
      trustHeading:"Informationen mit Einordnung.",
      trustCopy:"ACCESS PULSE macht sichtbar, woher Angaben stammen, wann sie geprüft wurden und wie verlässlich sie sind.",
      reportHeading:"Etwas stimmt nicht?", reportCopy:"Hinweise helfen dabei, Ortsinformationen aktuell und nachvollziehbar zu halten.",
      reportButton:"Information melden ＋", sendReport:"Hinweis senden",
      navStart:"Start", navPlaces:"Orte", navTrust:"Vertrauen", navReport:"Melden"
    },
    en: {
      languageLabel:"Language", pilotTag:"PILOT · LAKE CONSTANCE", languageCoverage:"The language selector currently translates parts of the interface. Voice control and place content are not yet available in every language.",
      heroCopy:"Discover information and support for everyday life. Lake Constance is our first pilot region – ACCESS PULSE is designed for people worldwide.",
      discoverPlaces:"Explore places →", findPlaces:"Find places",
      searchPlaceholder:"Search for a place, city or facility",
      allPlaces:"All places", museums:"Museums", leisure:"Leisure", services:"Services",
      trustHeading:"Information with context.",
      trustCopy:"ACCESS PULSE shows where information comes from, when it was checked and how reliable it is.",
      reportHeading:"Something not right?", reportCopy:"Your feedback helps keep place information current and transparent.",
      reportButton:"Report information ＋", sendReport:"Send report",
      navStart:"Home", navPlaces:"Places", navTrust:"Trust", navReport:"Report"
    },
    ja: {
      languageLabel:"言語", pilotTag:"パイロット地域 · ボーデン湖", languageCoverage:"現在、言語選択で翻訳されるのは画面の一部です。音声操作と場所の情報は、まだすべての言語に対応していません。",
      heroCopy:"日常生活に役立つ情報とサポートを見つけましょう。ボーデン湖地域は最初の実証地域です。ACCESS PULSEは世界中の人々のためのプラットフォームを目指しています。",
      discoverPlaces:"場所を探す →", findPlaces:"場所を探す",
      searchPlaceholder:"場所、都市、施設を検索",
      allPlaces:"すべて", museums:"博物館", leisure:"レジャー", services:"サービス",
      trustHeading:"根拠がわかる情報。",
      trustCopy:"情報の出典、確認日、信頼性を表示します。",
      reportHeading:"情報に誤りがありますか？", reportCopy:"ご報告により、場所の情報を最新かつ透明に保つことができます。",
      reportButton:"情報を報告 ＋", sendReport:"報告を送信",
      navStart:"ホーム", navPlaces:"場所", navTrust:"信頼性", navReport:"報告"
    },
    ru: {
      languageLabel:"Язык", pilotTag:"ПИЛОТНЫЙ РЕГИОН · БОДЕНСКОЕ ОЗЕРО", languageCoverage:"Сейчас выбор языка переводит только часть интерфейса. Голосовое управление и сведения о местах пока доступны не на всех языках.",
      heroCopy:"Находите полезную информацию и поддержку для повседневной жизни. Боденский регион — наш первый пилотный проект. ACCESS PULSE создаётся для людей во всём мире.",
      discoverPlaces:"Найти места →", findPlaces:"Поиск мест",
      searchPlaceholder:"Поиск места, города или учреждения",
      allPlaces:"Все места", museums:"Музеи", leisure:"Досуг", services:"Услуги",
      trustHeading:"Информация с указанием источников.",
      trustCopy:"ACCESS PULSE показывает источники информации, дату проверки и степень её достоверности.",
      reportHeading:"Нашли неточность?", reportCopy:"Ваши сообщения помогают поддерживать информацию о местах актуальной и прозрачной.",
      reportButton:"Сообщить об информации ＋", sendReport:"Отправить сообщение",
      navStart:"Главная", navPlaces:"Места", navTrust:"Надёжность", navReport:"Сообщить"
    }
  };
  const supported = Object.keys(translations);
  function applyLanguage(language) {
    const lang = supported.includes(language) ? language : "en";
    const dictionary = translations[lang];
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(node => {
      const value = dictionary[node.dataset.i18n];
      if (value) node.textContent = value;
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(node => {
      const value = dictionary[node.dataset.i18nPlaceholder];
      if (value) node.placeholder = value;
    });
    const picker = document.getElementById("language-select");
    if (picker && picker.value !== lang) picker.value = lang;
    try { localStorage.setItem("access-pulse-language", lang); } catch (_) {}
  }
  const picker = document.getElementById("language-select");
  let initial = "en";
  try {
    const saved = localStorage.getItem("access-pulse-language");
    const browser = (navigator.language || "en").slice(0,2).toLowerCase();
    initial = saved || (supported.includes(browser) ? browser : "en");
  } catch (_) {}
  if (picker) picker.addEventListener("change", () => applyLanguage(picker.value));
  applyLanguage(initial);
  window.ACCESS_PULSE_I18N = { applyLanguage, supportedLanguages:supported };
})();