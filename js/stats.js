/** Corner/side slot per participant count (index → CSS class). */
const PARTICIPANT_SLOTS = {
  1: ['slot-tl'],
  2: ['slot-tl', 'slot-tr'],
  3: ['slot-tl', 'slot-tr', 'slot-br'],
  4: ['slot-tl', 'slot-tr', 'slot-bl', 'slot-br'],
  5: ['slot-tl', 'slot-tr', 'slot-bl', 'slot-br', 'slot-tc'],
  6: ['slot-tl', 'slot-tr', 'slot-bl', 'slot-br', 'slot-tc', 'slot-bc'],
  7: ['slot-tl', 'slot-tr', 'slot-bl', 'slot-br', 'slot-tc', 'slot-bc', 'slot-lc'],
  8: ['slot-tl', 'slot-tr', 'slot-bl', 'slot-br', 'slot-tc', 'slot-bc', 'slot-lc', 'slot-rc'],
};

export function getParticipantSlot(index, count) {
  const slots = PARTICIPANT_SLOTS[count] || PARTICIPANT_SLOTS[8];
  return slots[index] || 'slot-tl';
}

/** Oops combo sits left or right of the big button (toward screen center). */
const OOPS_SIDE = {
  'slot-tl': 'right',
  'slot-tr': 'left',
  'slot-bl': 'right',
  'slot-br': 'left',
  'slot-tc': 'right',
  'slot-bc': 'right',
  'slot-lc': 'right',
  'slot-rc': 'left',
};

export function getOopsSide(participantSlot) {
  return OOPS_SIDE[participantSlot] || 'right';
}

export const OVER_TALK_FACTOR = 1.5;

/** Participants whose time exceeds factor × average speaking time. */
export function getOverTalkerIds(participants, getMsFn, factor = OVER_TALK_FACTOR) {
  if (participants.length === 0) return new Set();

  const times = participants.map((p) => getMsFn(p));
  const total = times.reduce((sum, ms) => sum + ms, 0);
  if (total === 0) return new Set();

  const average = total / participants.length;
  const threshold = average * factor;

  return new Set(
    participants.filter((p) => getMsFn(p) > threshold).map((p) => p.id),
  );
}

export function getPieStats(participants, getMsFn) {
  const withMs = participants.map((p) => ({ ...p, ms: getMsFn(p) }));
  const total = withMs.reduce((sum, p) => sum + p.ms, 0);
  const equalShare = participants.length > 0 ? 100 / participants.length : 0;

  return withMs.map((p) => ({
    id: p.id,
    name: p.name,
    color: p.color,
    ms: p.ms,
    percent: total > 0 ? (p.ms / total) * 100 : equalShare,
  }));
}

export function buildPieGradient(stats) {
  if (!stats.length) return 'conic-gradient(#DFE6E9 0deg 360deg)';

  let angle = 0;
  const stops = stats.map((s) => {
    const start = angle;
    angle += (s.percent / 100) * 360;
    return `${s.color} ${start}deg ${angle}deg`;
  });
  return `conic-gradient(${stops.join(', ')})`;
}

export function formatPercent(n) {
  if (n < 1 && n > 0) return '<1%';
  return `${Math.round(n)}%`;
}
