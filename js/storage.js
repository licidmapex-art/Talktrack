import { getDefaultTransgressions, defaultPlayerName, initLanguage } from './i18n.js';
import { createSession } from './timer.js';
import {
  createEmptyTransgressions,
  ensureTransgressionsShape,
  isLegacyTransgressions,
} from './transgressions.js';

const PREFS_KEY = 'talktrack-prefs';
const SESSION_KEY = 'talktrack-session';

const PARTICIPANT_COLORS = [
  '#FF6B6B', '#4ECDC4', '#FFE66D', '#A78BFA',
  '#FB923C', '#F472B6', '#34D399', '#60A5FA',
];

const PARTICIPANT_EMOJIS = ['🦁', '🐸', '🦊', '🐼', '🐙', '🦄', '🐯', '🐨'];

export function getDefaultPrefs(lang = 'en') {
  initLanguage(lang);
  return {
    language: lang,
    configured: false,
    participantCount: 4,
    names: Array.from({ length: 4 }, (_, i) => defaultPlayerName(i, lang)),
    transgressions: getDefaultTransgressions(lang),
  };
}

export function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return getDefaultPrefs('en');
    const parsed = JSON.parse(raw);
    const lang = parsed.language || 'en';
    initLanguage(lang);
    const defaults = getDefaultPrefs(lang);
    return {
      ...defaults,
      ...parsed,
      language: lang,
      transgressions: parsed.transgressions?.length
        ? parsed.transgressions
        : getDefaultTransgressions(lang),
    };
  } catch {
    return getDefaultPrefs('en');
  }
}

export function savePrefs(prefs) {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

export function getParticipantColor(index) {
  return PARTICIPANT_COLORS[index % PARTICIPANT_COLORS.length];
}

export function getParticipantEmoji(index) {
  return PARTICIPANT_EMOJIS[index % PARTICIPANT_EMOJIS.length];
}

export function buildParticipantsFromPrefs(prefs) {
  return Array.from({ length: prefs.participantCount }, (_, i) => ({
    id: i,
    name: prefs.names[i] || defaultPlayerName(i, prefs.language || 'en'),
    color: getParticipantColor(i),
    emoji: getParticipantEmoji(i),
  }));
}

function serializeSession(session) {
  return {
    participants: session.participants.map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      emoji: p.emoji,
      totalMs: p.totalMs,
      startedAt: p.startedAt,
    })),
    activeId: session.activeId,
    transgressions: session.transgressions,
  };
}

export function saveSession(session) {
  if (!session) return;
  localStorage.setItem(SESSION_KEY, JSON.stringify(serializeSession(session)));
}

export function loadSession(prefs) {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    const template = buildParticipantsFromPrefs(prefs);
    const byId = new Map((data.participants || []).map((p) => [p.id, p]));

    const participants = template.map((t) => {
      const saved = byId.get(t.id);
      if (!saved) {
        return { ...t, totalMs: 0, startedAt: null };
      }
      return {
        ...t,
        name: saved.name || t.name,
        totalMs: saved.totalMs || 0,
        startedAt: saved.startedAt,
      };
    });

    const session = {
      participants,
      activeId: data.activeId ?? null,
      transgressions: data.transgressions || {},
    };

    if (isLegacyTransgressions(session.transgressions)) {
      session.transgressions = createEmptyTransgressions(
        participants.map((p) => p.id),
        prefs.transgressions.length,
      );
    } else {
      ensureTransgressionsShape(session, prefs.transgressions.length);
    }

    return session;
  } catch {
    return null;
  }
}

export function createFreshSession(prefs) {
  const participants = buildParticipantsFromPrefs(prefs);
  const session = createSession(participants);
  session.transgressions = createEmptyTransgressions(
    participants.map((p) => p.id),
    prefs.transgressions.length,
  );
  return session;
}

export function syncSessionFromPrefs(session, prefs) {
  const template = buildParticipantsFromPrefs(prefs);
  const byId = new Map(session.participants.map((p) => [p.id, p]));

  session.participants = template.map((t) => {
    const existing = byId.get(t.id);
    if (existing) {
      return { ...t, totalMs: existing.totalMs, startedAt: existing.startedAt };
    }
    return { ...t, totalMs: 0, startedAt: null };
  });

  if (session.activeId != null && !session.participants.some((p) => p.id === session.activeId)) {
    session.activeId = null;
  }

  ensureTransgressionsShape(session, prefs.transgressions.length);
  return session;
}
