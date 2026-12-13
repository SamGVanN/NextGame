/*
 * Backup formats
 * How the date and the size of a backup are shown.
 */

const KILOBYTE = 1024;
const MEGABYTE = KILOBYTE * 1024;

/**
 * A date and time as YYYY-MM-DD HH:mm, in local time: what the names of the backups use
 * @param date The date
 */
function formatDateTime(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * A file size in bytes, KB or MB, with one decimal above a kilobyte
 * @param bytes The size
 */
function formatFileSize(bytes: number): string {
  if (bytes < KILOBYTE) return `${bytes} B`;
  if (bytes < MEGABYTE) return `${(bytes / KILOBYTE).toFixed(1)} KB`;
  return `${(bytes / MEGABYTE).toFixed(1)} MB`;
}

export { formatDateTime, formatFileSize };
