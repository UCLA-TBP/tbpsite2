export const DEFAULT_HEADSHOT =
  'https://res.cloudinary.com/dp7hitkpy/image/upload/f_auto,q_auto/v1/Headshots/bvls0rg0ttfb9bzb7nhi';

export const STATUS_OPTIONS = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'live', label: 'Live' },
  { value: 'past', label: 'Happened' },
];

export const MATERIALS = [
  { key: 'slides', label: 'Slides' },
  { key: 'solutions', label: 'Solutions' },
  { key: 'recording', label: 'Recording', youtubeOnly: true },
];

export const isYouTubeUrl = (val) =>
  /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test((val || '').trim());

const WEEKDAYS = ['Su', 'M', 'Tu', 'W', 'Th', 'F', 'Sa'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatTime(date) {
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const suffix = hours >= 12 ? 'pm' : 'am';
  return `${hours % 12 || 12}:${minutes}${suffix}`;
}

// e.g. "Th, October 2, 2026, 6:00pm-8:30pm"
export function formatSessionDate(startTime, endTime) {
  if (!startTime) return '';
  const start = new Date(startTime);
  const datePart = `${WEEKDAYS[start.getDay()]}, ${MONTHS[start.getMonth()]} ${start.getDate()}, ${start.getFullYear()}`;
  const timePart = endTime
    ? `${formatTime(start)}-${formatTime(new Date(endTime))}`
    : formatTime(start);
  return `${datePart}, ${timePart}`;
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
