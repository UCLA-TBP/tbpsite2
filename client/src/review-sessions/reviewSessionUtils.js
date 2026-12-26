import { useEffect, useState } from 'react';

export const DEFAULT_HEADSHOT =
  'https://res.cloudinary.com/dp7hitkpy/image/upload/f_auto,q_auto/v1/Headshots/bvls0rg0ttfb9bzb7nhi';

export const MATERIALS = [
  { key: 'slides', label: 'Slides' },
  { key: 'solutions', label: 'Solutions' },
  { key: 'recording', label: 'Recording', youtubeOnly: true },
];

export const isYouTubeUrl = (val) =>
  /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test((val || '').trim());

// ---------- Pacific time ----------
// Review sessions happen at UCLA, so every time is entered and shown in
// Pacific time (PST in winter, PDT in summer), whatever time zone the
// visitor's computer is set to.
export const TIME_ZONE = 'America/Los_Angeles';

const pad = (n) => String(n).padStart(2, '0');
const WEEKDAYS = { Sun: 'Su', Mon: 'M', Tue: 'Tu', Wed: 'W', Thu: 'Th', Fri: 'F', Sat: 'Sa' };
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const pacificFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  weekday: 'short',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
  timeZoneName: 'short',
});

// The calendar date and clock time in Pacific time for a moment.
function pacificParts(date) {
  const p = {};
  pacificFormatter.formatToParts(new Date(date)).forEach(({ type, value }) => (p[type] = value));
  return {
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    hour: Number(p.hour) % 24,
    minute: Number(p.minute),
    weekday: p.weekday,
    zone: p.timeZoneName, // "PST" or "PDT"
  };
}

// "2026-10-02" + "18:00" read as Pacific time, turned into an exact moment.
export function pacificToDate(dateStr, timeStr) {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const [h, mi] = timeStr.split(':').map(Number);
  const wallClock = Date.UTC(y, mo - 1, d, h, mi);
  const offsetAt = (ms) => {
    const p = pacificParts(ms);
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - ms;
  };
  // Run twice so dates near a daylight-saving switch get the right offset.
  let ms = wallClock - offsetAt(wallClock);
  ms = wallClock - offsetAt(ms);
  return new Date(ms);
}

// The Pacific date ("2026-10-02") and time ("18:00") of a moment, for forms.
export function toPacificInputs(date) {
  const p = pacificParts(date);
  return {
    date: `${p.year}-${pad(p.month)}-${pad(p.day)}`,
    time: `${pad(p.hour)}:${pad(p.minute)}`,
  };
}

const formatTime = ({ hour, minute }) => `${hour % 12 || 12}:${pad(minute)}${hour < 12 ? 'am' : 'pm'}`;

// e.g. "F, October 2, 2026, 6:00pm-8:30pm PDT"
export function formatSessionDate(startTime, endTime) {
  if (!startTime) return '';
  const start = pacificParts(startTime);
  const datePart = `${WEEKDAYS[start.weekday] || start.weekday}, ${MONTHS[start.month - 1]} ${start.day}, ${start.year}`;
  const timePart = endTime ? `${formatTime(start)}-${formatTime(pacificParts(endTime))}` : formatTime(start);
  return `${datePart}, ${timePart} ${start.zone}`;
}

// ---------- Status ----------
// Worked out from the session's start and end times, so nobody has to flip
// it by hand: upcoming before it starts, live while it runs, past after.
export function getSessionStatus(session, now = Date.now()) {
  if (now < new Date(session.startTime).getTime()) return 'upcoming';
  if (now < new Date(session.endTime).getTime()) return 'live';
  return 'past';
}

// The current time, refreshed every 30 seconds, so a page that is left open
// switches to Live (and then to past) without a reload.
export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export const hostName = (host) =>
  host ? `${host.name?.first ?? ''} ${host.name?.last ?? ''}`.trim() : '';

// Text field styling that matches the rest of the site's dark forms.
export const darkFieldSx = {
  '& .MuiInputLabel-root': { color: 'secondary.main' },
  '& .MuiInputBase-root': { color: 'primary.main' },
  '& .MuiSvgIcon-root': { color: 'primary.main' },
  '& .MuiOutlinedInput-root .MuiOutlinedInput-notchedOutline': {
    borderColor: (theme) => theme.palette.custom2.main,
  },
  '& input': { colorScheme: 'dark' },
};
