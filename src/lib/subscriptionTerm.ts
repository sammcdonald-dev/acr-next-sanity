/**
 * Converts a term end date (YYYY-MM-DD) into the Unix timestamp used for the
 * subscription's `cancel_at` (applied via subscriptions.update() once the
 * subscription exists — Checkout Session's subscription_data doesn't accept
 * cancel_at), so the subscription's final billing cycle still falls within
 * the term before it auto-cancels.
 */
export function getTermCancelAtUnix(
  termEndDate: string,
  now: Date = new Date()
): number {
  const cancelAt = new Date(`${termEndDate}T23:59:59Z`);

  if (Number.isNaN(cancelAt.getTime())) {
    throw new Error(`Invalid term end date: ${termEndDate}`);
  }

  if (cancelAt.getTime() <= now.getTime()) {
    throw new Error(`Term end date must be in the future: ${termEndDate}`);
  }

  return Math.floor(cancelAt.getTime() / 1000);
}

/** Formats a YYYY-MM-DD date as e.g. "Jan 12, 2027" (no time zone shift). */
export function formatTermDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Builds the line families see on the Stripe Checkout page, e.g.
 * "Spring 2027 · Jan 12, 2027 – May 15, 2027". Returns undefined when the product
 * has no term label and no end date, so Checkout shows nothing extra.
 */
export function describeTerm(term: {
  termLabel?: string | null;
  termStartDate?: string | null;
  termEndDate?: string | null;
}): string | undefined {
  const label = term.termLabel?.trim();
  const { termStartDate, termEndDate } = term;

  let dates: string | undefined;
  if (termStartDate && termEndDate) {
    dates = `${formatTermDate(termStartDate)} – ${formatTermDate(termEndDate)}`;
  } else if (termEndDate) {
    dates = `through ${formatTermDate(termEndDate)}`;
  }

  const parts = [label, dates].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : undefined;
}
