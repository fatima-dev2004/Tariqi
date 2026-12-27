import { haversine, routeProgress } from '../src/utils/geo';

describe('geo', () => {
  const line = [
    { latitude: 33.5900, longitude: -7.6200 },
    { latitude: 33.5900, longitude: -7.6100 },
    { latitude: 33.5800, longitude: -7.6100 },
  ];

  it('calcule une distance haversine réaliste', () => {
    const d = haversine(line[0], line[1]);
    expect(d).toBeGreaterThan(900);
    expect(d).toBeLessThan(950);
  });

  it('situe la position sur le tracé', () => {
    const p = routeProgress({ latitude: 33.5902, longitude: -7.6150 }, line);
    expect(p.segmentIndex).toBe(0);
    expect(p.offRouteMeters).toBeLessThan(30);
    expect(p.travelledMeters).toBeGreaterThan(400);
    expect(p.remainingMeters).toBeGreaterThan(1500);
  });

  it('détecte une sortie d’itinéraire', () => {
    const p = routeProgress({ latitude: 33.6000, longitude: -7.6150 }, line);
    expect(p.offRouteMeters).toBeGreaterThan(1000);
  });
});
