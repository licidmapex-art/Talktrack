/**
 * Exclusive toggle timer engine.
 * Only one participant can be active at a time.
 */

export function createParticipant(id, name, color, emoji) {
  return {
    id,
    name,
    color,
    emoji,
    totalMs: 0,
    startedAt: null,
  };
}

export function createSession(participants) {
  return {
    participants: participants.map((p) => ({ ...p, totalMs: 0, startedAt: null })),
    activeId: null,
    transgressions: {},
    startedAt: Date.now(),
  };
}

export function getElapsedMs(participant, now = Date.now()) {
  if (participant.startedAt == null) return participant.totalMs;
  return participant.totalMs + (now - participant.startedAt);
}

export function getSessionTotalMs(session, now = Date.now()) {
  return session.participants.reduce((sum, p) => sum + getElapsedMs(p, now), 0);
}

function stopParticipant(participant, now) {
  if (participant.startedAt != null) {
    participant.totalMs += now - participant.startedAt;
    participant.startedAt = null;
  }
}

export function toggleParticipant(session, participantId, now = Date.now()) {
  const participant = session.participants.find((p) => p.id === participantId);
  if (!participant) return session;

  if (session.activeId === participantId) {
    stopParticipant(participant, now);
    session.activeId = null;
  } else {
    if (session.activeId != null) {
      const active = session.participants.find((p) => p.id === session.activeId);
      if (active) stopParticipant(active, now);
    }
    participant.startedAt = now;
    session.activeId = participantId;
  }
  return session;
}

export function stopAll(session, now = Date.now()) {
  session.participants.forEach((p) => stopParticipant(p, now));
  session.activeId = null;
  return session;
}

export function resetSession(session) {
  session.participants.forEach((p) => {
    p.totalMs = 0;
    p.startedAt = null;
  });
  session.activeId = null;
  session.transgressions = {};
  session.startedAt = Date.now();
  return session;
}

export function incrementTransgression(session, participantId, ruleIndex) {
  if (!session.transgressions[participantId]) session.transgressions[participantId] = {};
  const key = ruleIndex;
  session.transgressions[participantId][key] = (session.transgressions[participantId][key] || 0) + 1;
  return session;
}

export function formatMs(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
