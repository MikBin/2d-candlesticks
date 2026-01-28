/**
 * Formats a timestamp into a date string based on the visible duration.
 */
export const formatDate = (timestamp: number, visibleDurationMs: number): string => {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  // Duration Logic
  const ONE_DAY = 86400000;
  const ONE_YEAR = 365 * ONE_DAY;

  if (visibleDurationMs > 5 * ONE_YEAR) {
    return `${year}`;
  } else if (visibleDurationMs > 1 * ONE_YEAR) {
    return `${year}-${String(month).padStart(2, '0')}`;
  } else {
    // Show full date if zoomed in
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
};
