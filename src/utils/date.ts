/**
 * Formats a Date into Day/Month/Year (DD/MM/YYYY) format.
 * Example: 2026-09-09 -> "09/09/2026"
 */
export const formatDateDDMMYYYY = (dateInput: string | Date | undefined | null): string => {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return "";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

/**
 * Formats a date range into "DD/MM/YYYY - DD/MM/YYYY" format.
 */
export const formatPeriodDDMMYYYY = (
  startInput: string | Date | undefined | null,
  endInput: string | Date | undefined | null
): string => {
  const start = formatDateDDMMYYYY(startInput);
  const end = formatDateDDMMYYYY(endInput);
  if (!start && !end) return "";
  if (!end) return start;
  if (!start) return end;
  return `${start} - ${end}`;
};
