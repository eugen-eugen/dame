/*  The i18n module: loads the locale files, translates the texts by
    sweeping the `data-i18n` and `data-i18n-title` attributes, and keeps
    the chosen language under the `checkers.lang` key of the local
    storage ([[FV.app-shell]], [[FR.switch-language]]).  */

import de from "../i18n/de.json";
import en from "../i18n/en.json";

const LOCALES = { en, de };
const LANG_KEY = "checkers.lang";

let language = "en";
let messages = en;
const listeners = new Set();

/*  Substitutes the `{name}` placeholders of a message.  */
function interpolate(text, params) {
   if (!params) return text;
   return Object.entries(params).reduce((acc, [name, value]) => acc.replaceAll(`{${name}}`, value), text);
}

/*  The message of the given key in the current language, or the key
    itself when no message exists.  */
export function t(key, params) {
   return interpolate(messages[key] ?? key, params);
}

export function currentLanguage() {
   return language;
}

/*  Translates every element carrying a `data-i18n` or `data-i18n-title`
    attribute, then notifies the language listeners.  */
export function applyTranslations() {
   for (const element of document.querySelectorAll("[data-i18n]")) {
      element.textContent = t(element.dataset.i18n);
   }
   for (const element of document.querySelectorAll("[data-i18n-title]")) {
      element.title = t(element.dataset.i18nTitle);
   }
   for (const listener of listeners) listener();
}

/*  Switches to the given language -- falling back to English for
    unsupported ones -- and keeps the choice in the local storage.  */
export function setLanguage(lang) {
   language = LOCALES[lang] ? lang : "en";
   messages = LOCALES[language];
   localStorage.setItem(LANG_KEY, language);
   document.documentElement.lang = language;
   applyTranslations();
}

/*  Registers a listener notified after every translation sweep, so
    dynamically rendered texts can re-render in the new language.  */
export function onLanguageChange(listener) {
   listeners.add(listener);
}

/*  Sets up the language: the given one wins, else the stored choice,
    else the browser language when supported, else English.  */
export function initI18n(lang) {
   const saved = localStorage.getItem(LANG_KEY);
   const browser = (navigator.language || "").slice(0, 2).toLowerCase();
   setLanguage(lang ?? saved ?? (LOCALES[browser] ? browser : "en"));
}
