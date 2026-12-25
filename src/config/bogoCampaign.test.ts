import { isCampaignWindowActive } from './bogoCampaign';

describe('BOGO campaign timing', () => {
  const start = new Date('2026-12-25T00:00:00+05:30');
  const end = new Date('2027-01-04T00:00:00+05:30');
  const window = { enabled: true, startAt: start, endAt: end };

  it('is active from the start instant until, but not including, the end instant', () => {
    expect(isCampaignWindowActive(window, start)).toBe(true);
    expect(isCampaignWindowActive(window, new Date(end.getTime() - 1))).toBe(true);
    expect(isCampaignWindowActive(window, end)).toBe(false);
  });

  it('is inactive for future, expired, disabled, and incomplete configurations', () => {
    expect(isCampaignWindowActive(window, new Date(start.getTime() - 1))).toBe(false);
    expect(isCampaignWindowActive({ ...window, enabled: false }, start)).toBe(false);
    expect(isCampaignWindowActive({ ...window, startAt: null }, start)).toBe(false);
    expect(isCampaignWindowActive({ ...window, endAt: start }, start)).toBe(false);
  });
});
