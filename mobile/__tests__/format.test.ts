import { formatArrival, formatDistance, formatDuration, initials } from '../src/utils/format';

describe('format', () => {
  it('formate les durées', () => {
    expect(formatDuration(1080)).toBe('18 min');
    expect(formatDuration(3600)).toBe('1 h');
    expect(formatDuration(5400)).toBe('1 h 30');
  });

  it('formate les distances', () => {
    expect(formatDistance(420)).toBe('420 m');
    expect(formatDistance(6800)).toBe('6,8 km');
    expect(formatDistance(23400)).toBe('23 km');
  });

  it("calcule l'heure d'arrivée", () => {
    expect(formatArrival(1080, new Date(2026, 10, 29, 9, 41))).toBe('09:59');
  });

  it('extrait les initiales', () => {
    expect(initials('Fatima El Amrani')).toBe('FE');
  });
});
