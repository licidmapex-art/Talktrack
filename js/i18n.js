const STRINGS = {
  en: {
    appTitle: 'TalkTrack!',
    setupSubtitle: "Who gets to talk? Let's find out!",
    howManyPlayers: 'How many players?',
    nameYourPlayers: 'Name your players',
    oopsButtons: 'Oops buttons',
    oopsLegend: 'Oops legend',
    oopsHint: 'Tap the symbol when a player breaks a rule!',
    oopsHintSetup: 'Each rule gets a symbol — every player has these buttons.',
    addRule: '+ Add rule',
    newRule: 'New rule',
    removeRule: 'Remove rule',
    startTalking: 'Let\'s go!',
    playerName: 'Player {n}',
    defaultTransgressions: [
      'Talked without registering',
      'Interrupted',
      'Talked too long',
    ],
    whosTalking: "Who's talking?",
    totalTalkTime: 'Total talk time',
    settings: 'Settings',
    saveSettings: 'Save settings',
    oopsZone: 'Oops zone!',
    talkZoo: 'Talk zoo!',
    talkZooHint: 'Bigger animal = more talk time!',
    overTalkWarning: 'Talking much more than average!',
    pieChart: 'Talk pie',
    noTalkYet: 'Nobody has talked yet — the zoo is napping!',
    animalNicknames: ['Elephant!', 'Giraffe!', 'Bear!', 'Bunny!', 'Cat!', 'Mouse!', 'Ant!', 'Fly!'],
    noOops: 'No oops yet — great job!',
    language: 'Language',
    langEn: 'English',
    langNl: 'Nederlands',
    langFr: 'Français',
    metaDescription: 'Track speaking time for up to 8 participants — fun and kid-friendly!',
  },
  nl: {
    appTitle: 'TalkTrack!',
    setupSubtitle: 'Wie mag er praten? Laten we het uitvinden!',
    howManyPlayers: 'Hoeveel spelers?',
    nameYourPlayers: 'Geef je spelers een naam',
    oopsButtons: 'Oeps-knoppen',
    oopsLegend: 'Oeps-legend',
    oopsHint: 'Tik op het symbool als een speler de regels breekt!',
    oopsHintSetup: 'Elke regel krijgt een symbool — elke speler heeft deze knoppen.',
    addRule: '+ Regel toevoegen',
    newRule: 'Nieuwe regel',
    removeRule: 'Regel verwijderen',
    startTalking: 'Daar gaan we!',
    playerName: 'Speler {n}',
    defaultTransgressions: [
      'Gepraat zonder aan te melden',
      'Onderbroken',
      'Te lang gepraat',
    ],
    whosTalking: 'Wie is aan het praten?',
    totalTalkTime: 'Totale spreektijd',
    settings: 'Instellingen',
    saveSettings: 'Instellingen opslaan',
    oopsZone: 'Oeps-zone!',
    talkZoo: 'Praat-dierentuin!',
    talkZooHint: 'Groter dier = meer gepraat!',
    overTalkWarning: 'Veel meer gepraat dan gemiddeld!',
    pieChart: 'Praat-taart',
    noTalkYet: 'Nog niemand heeft gepraat — de dieren slapen!',
    animalNicknames: ['Olifant!', 'Giraffe!', 'Beer!', 'Konijn!', 'Kat!', 'Muis!', 'Mier!', 'Vlieg!'],
    noOops: 'Nog geen oeps — goed bezig!',
    language: 'Taal',
    langEn: 'English',
    langNl: 'Nederlands',
    langFr: 'Français',
    metaDescription: 'Houd spreektijd bij voor maximaal 8 deelnemers — leuk en kindvriendelijk!',
  },
  fr: {
    appTitle: 'TalkTrack!',
    setupSubtitle: 'Qui a le droit de parler ? On va voir !',
    howManyPlayers: 'Combien de joueurs ?',
    nameYourPlayers: 'Nomme tes joueurs',
    oopsButtons: 'Boutons Oups',
    oopsLegend: 'Légende oups',
    oopsHint: 'Appuie sur le symbole quand un joueur enfreint une règle !',
    oopsHintSetup: 'Chaque règle a un symbole — chaque joueur a ces boutons.',
    addRule: '+ Ajouter une règle',
    newRule: 'Nouvelle règle',
    removeRule: 'Supprimer la règle',
    startTalking: 'C\'est parti !',
    playerName: 'Joueur {n}',
    defaultTransgressions: [
      'A parlé sans s\'inscrire',
      'A coupé la parole',
      'A parlé trop longtemps',
    ],
    whosTalking: 'Qui parle ?',
    totalTalkTime: 'Temps total de parole',
    settings: 'Réglages',
    saveSettings: 'Enregistrer',
    oopsZone: 'Zone Oups !',
    talkZoo: 'Zoo des parleurs !',
    talkZooHint: 'Plus gros animal = plus de parole !',
    overTalkWarning: 'Beaucoup plus parlé que la moyenne !',
    pieChart: 'Camembert',
    noTalkYet: 'Personne n\'a encore parlé — le zoo dort !',
    animalNicknames: ['Éléphant !', 'Girafe !', 'Ours !', 'Lapin !', 'Chat !', 'Souris !', 'Fourmi !', 'Mouche !'],
    noOops: 'Pas encore de oups — bravo !',
    language: 'Langue',
    langEn: 'English',
    langNl: 'Nederlands',
    langFr: 'Français',
    metaDescription: 'Suivez le temps de parole de jusqu\'à 8 participants — amusant et adapté aux enfants !',
  },
};

export const LANGUAGES = [
  { code: 'en', labelKey: 'langEn' },
  { code: 'nl', labelKey: 'langNl' },
  { code: 'fr', labelKey: 'langFr' },
];

let currentLang = 'en';

export function setLanguage(lang) {
  if (STRINGS[lang]) currentLang = lang;
}

export function getLanguage() {
  return currentLang;
}

export function t(key, params = {}) {
  const str = STRINGS[currentLang]?.[key] ?? STRINGS.en[key] ?? key;
  return str.replace(/\{(\w+)\}/g, (_, k) => params[k] ?? `{${k}}`);
}

export function getDefaultTransgressions(lang = currentLang) {
  return [...(STRINGS[lang]?.defaultTransgressions ?? STRINGS.en.defaultTransgressions)];
}

export function defaultPlayerName(index, lang = currentLang) {
  const template = STRINGS[lang]?.playerName ?? STRINGS.en.playerName;
  return template.replace('{n}', index + 1);
}

export function applyLanguageChange(prefs, newLang) {
  const oldLang = prefs.language || 'en';
  if (oldLang === newLang) return prefs;

  const oldDefaults = getDefaultTransgressions(oldLang);
  const transgressionsMatchDefaults =
    prefs.transgressions.length === oldDefaults.length
    && prefs.transgressions.every((label, i) => label === oldDefaults[i]);

  if (transgressionsMatchDefaults) {
    prefs.transgressions = getDefaultTransgressions(newLang);
  }

  prefs.names = prefs.names.map((name, i) => {
    const oldDefault = defaultPlayerName(i, oldLang);
    return name === oldDefault ? defaultPlayerName(i, newLang) : name;
  });

  prefs.language = newLang;
  setLanguage(newLang);
  return prefs;
}

export function initLanguage(lang) {
  setLanguage(STRINGS[lang] ? lang : 'en');
}

export function updateDocumentLanguage(lang = currentLang) {
  document.documentElement.lang = lang;
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.content = t('metaDescription');
  document.title = t('appTitle');
}
