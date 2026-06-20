/** Default symbols per rule slot (more added for custom rules). */
export const TRANSGRESSION_SYMBOLS = ['🙊', '✋', '⏰', '⚠️', '💢', '🚫', '❗', '💬'];

export function getTransgressionSymbol(index) {
  return TRANSGRESSION_SYMBOLS[index % TRANSGRESSION_SYMBOLS.length];
}

export function createEmptyTransgressions(participantIds, ruleCount) {
  const transgressions = {};
  participantIds.forEach((id) => {
    transgressions[id] = {};
    for (let r = 0; r < ruleCount; r++) {
      transgressions[id][r] = 0;
    }
  });
  return transgressions;
}

export function isLegacyTransgressions(transgressions) {
  if (!transgressions || typeof transgressions !== 'object') return false;
  return Object.values(transgressions).some((v) => typeof v === 'number');
}

export function getTransgressionCount(session, participantId, ruleIndex) {
  return session.transgressions[participantId]?.[ruleIndex] || 0;
}

export function ensureTransgressionsShape(session, ruleCount) {
  const ids = session.participants.map((p) => p.id);
  if (isLegacyTransgressions(session.transgressions)) {
    session.transgressions = createEmptyTransgressions(ids, ruleCount);
    return;
  }
  ids.forEach((id) => {
    if (!session.transgressions[id]) session.transgressions[id] = {};
    for (let r = 0; r < ruleCount; r++) {
      if (session.transgressions[id][r] == null) session.transgressions[id][r] = 0;
    }
  });
  Object.keys(session.transgressions).forEach((id) => {
    if (!ids.includes(Number(id))) delete session.transgressions[id];
  });
}
