/**
 * Safely sanitize and escape user input before passing into MongoDB $regex queries.
 * Prevents ReDoS (Regular Expression Denial of Service) and regex pattern injection.
 *
 * @param text The raw search/filter query from user input
 * @param maxLength Optional maximum allowed length (defaults to 100 characters)
 * @returns Clean, escaped string safe for new RegExp or MongoDB { $regex: ... }
 */
export function escapeRegex(text: string | undefined | null, maxLength: number = 100): string {
  if (!text || typeof text !== 'string') return '';
  const trimmed = text.trim().slice(0, maxLength);
  return trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
