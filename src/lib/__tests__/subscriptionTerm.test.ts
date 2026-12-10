import { describe, expect, it } from 'vitest';
import { describeTerm, getTermCancelAtUnix } from '../subscriptionTerm';

describe('getTermCancelAtUnix', () => {
  it('converts a term end date to end-of-day UTC unix seconds', () => {
    const now = new Date('2026-01-01T00:00:00Z');
    expect(getTermCancelAtUnix('2026-05-15', now)).toBe(
      Math.floor(new Date('2026-05-15T23:59:59Z').getTime() / 1000)
    );
  });

  it('throws for a term end date in the past', () => {
    const now = new Date('2026-06-01T00:00:00Z');
    expect(() => getTermCancelAtUnix('2026-05-15', now)).toThrow(
      'Term end date must be in the future'
    );
  });

  it('throws for an invalid date string', () => {
    expect(() => getTermCancelAtUnix('not-a-date')).toThrow(
      'Invalid term end date'
    );
  });
});

describe('describeTerm', () => {
  it('combines the term label with start and end dates', () => {
    expect(
      describeTerm({
        termLabel: 'Spring 2027',
        termStartDate: '2027-01-12',
        termEndDate: '2027-05-15',
      })
    ).toBe('Spring 2027 · Jan 12, 2027 – May 15, 2027');
  });

  it('falls back to "through" when there is no start date', () => {
    expect(
      describeTerm({ termLabel: 'Spring 2027', termEndDate: '2027-05-15' })
    ).toBe('Spring 2027 · through May 15, 2027');
  });

  it('works with only a label', () => {
    expect(describeTerm({ termLabel: '  Summer 2027 ' })).toBe('Summer 2027');
  });

  it('returns undefined when there is nothing to show', () => {
    expect(
      describeTerm({ termLabel: '', termStartDate: null })
    ).toBeUndefined();
  });
});
