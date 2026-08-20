const DURATION_MINS_REGEX = /(\d+)/;

export const parseDuration = (duration) => {
  if (typeof duration === 'number') return duration;
  const match = String(duration).match(DURATION_MINS_REGEX);
  return match ? parseInt(match[1], 10) : 45;
};

export const toDateTime = (date, hhMM) => {
  const [h, m] = hhMM.split(':').map(Number);
  const dt = new Date(date);
  dt.setUTCHours(h, m, 0, 0);
  return dt;
};

export const calcDurationMinutes = (startHHMM, endHHMM) => {
  const [sh, sm] = startHHMM.split(':').map(Number);
  const [eh, em] = endHHMM.split(':').map(Number);
  return Math.max(0, eh * 60 + em - (sh * 60 + sm));
};

export const toHHMM = (dt) => {
  if (!dt) return null;
  const d = new Date(dt);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};
