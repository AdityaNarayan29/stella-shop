/**
 * Formats an ISO 8601 timestamp as a short UAE date, e.g. "28 Nov 2026". Always in Asia/Dubai time, so server and
 * browser render the same string whatever their own time zone. Whitespace is normalised to plain spaces because
 * some ICU versions emit no-break spaces. An unparsable value is returned unchanged rather than throwing.
 */
const formatter = new Intl.DateTimeFormat('en-AE', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Dubai',
});

const WHITESPACE = /\s+/g;

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return formatter.format(date).replace(WHITESPACE, ' ');
}
