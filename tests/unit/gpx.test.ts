// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { bearing, distance } from '../../src/lib/geo';
import { fingerprint, parseGpx, pickStops, stretchAt, stretchBounds, stretchCount, toStops, type Stop } from '../../src/lib/gpx';

const gpx = (body: string) => `<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1">${body}</gpx>`;
const pt = (lat: number, lon: number, tag = 'trkpt') => `<${tag} lat="${lat}" lon="${lon}"/>`;
/** About 1112 m due north. */
const north = { lat: 60.01, lon: 10 };
const start = { lat: 60, lon: 10 };

describe('geometry', () => {
  it('measures one degree of latitude', () => expect(distance({ lat: 0, lon: 0 }, { lat: 1, lon: 0 })).toBeCloseTo(111195, -1));
  it('gives headings from 0 to 360', () => {
    expect(bearing(start, north)).toBeCloseTo(0);
    expect(bearing({ lat: 0, lon: 0 }, { lat: 0, lon: -1 })).toBeCloseTo(270);
  });
});

describe('parseGpx', () => {
  it('reads tracks and prefers the metadata name', () => {
    const route = parseGpx(gpx(`<metadata><name>Race</name></metadata><trk><name>Watch</name><trkseg>${pt(60, 10)}${pt(60.01, 10)}</trkseg></trk>`), 'a.gpx');
    expect(route.name).toBe('Race');
    expect(route.distance).toBeCloseTo(1112, -1);
  });
  it('reads planned routes and prefixed tags', () => {
    expect(parseGpx(gpx(`<rte>${pt(60, 10, 'rtept')}${pt(60.01, 10, 'rtept')}</rte>`), 'Fjord.GPX').name).toBe('Fjord');
    const prefixed = `<g:gpx xmlns:g="http://www.topografix.com/GPX/1/1"><g:trk><g:trkseg><g:trkpt lat="60" lon="10"/><g:trkpt lat="60.01" lon="10"/></g:trkseg></g:trk></g:gpx>`;
    expect(parseGpx(prefixed, 'a.gpx').stops.length).toBeGreaterThan(40);
  });
  it('skips points without a valid position', () => {
    const route = parseGpx(gpx(`<trk><trkseg>${pt(60, 10)}<trkpt/><trkpt lat=" " lon="0xA"/>${pt(999, 10)}${pt(60.01, 10)}</trkseg></trk>`), 'a.gpx');
    expect(route.distance).toBeCloseTo(1112, -1);
  });
  it.each([
    ['not xml', 'hello', /valid GPX/],
    ['another format', '<kml/>', /valid GPX/],
    ['waypoints only', gpx(pt(60, 10, 'wpt')), /no route/],
    ['a standstill', gpx(`<trk><trkseg>${pt(60, 10)}${pt(60, 10)}</trkseg></trk>`), /no length/],
  ])('explains %s', (_name, xml, message) => expect(() => parseGpx(xml, 'a.gpx')).toThrow(message));
});

describe('toStops', () => {
  it('spaces stops evenly between far-apart points and keeps the finish', () => {
    const stops = toStops([[start, north]]);
    expect(stops).toHaveLength(46);
    expect(stops[1][3] - stops[0][3]).toBeCloseTo(25, 0);
    expect(stops.at(-1)!.slice(0, 2)).toEqual([60.01, 10]);
  });
  it('spaces stops evenly along dense recordings', () => {
    const dense = Array.from({ length: 1001 }, (_, i) => ({ lat: 60 + i * 0.00001, lon: 10 }));
    expect(toStops([dense])).toHaveLength(46);
  });
  it('does not walk the gap between segments', () => {
    const far = [{ lat: 61, lon: 10 }, { lat: 61.01, lon: 10 }];
    const stops = toStops([[start, north], far]);
    expect(stops.at(-1)![3]).toBeCloseTo(2224, -1);
    expect(stops.some(([lat]) => lat > 60.011 && lat < 60.999)).toBe(false);
  });
  it('keeps very long routes within the database limit', () => {
    const stops = toStops([[{ lat: 0, lon: 0 }, { lat: 30, lon: 0 }]]);
    expect(stops.length).toBeLessThanOrEqual(5001);
    expect(stops.at(-1)![0]).toBe(30);
  });
  it('keeps stops near the antimeridian instead of crossing through Greenwich', () => {
    const stops = toStops([[{ lat: 0, lon: 179.99 }, { lat: 0, lon: -179.99 }]]);
    expect(stops.every(([, lon]) => Math.abs(lon) >= 179.99)).toBe(true);
  });
  it('keeps many short segments within the database limit', () => {
    const lines = Array.from({ length: 2000 }, (_, i) => [{ lat: i / 100, lon: 0 }, { lat: i / 100 + 0.001, lon: 0 }]);
    expect(toStops(lines).length).toBeLessThanOrEqual(5001);
  });
});

describe('pickStops', () => {
  const stops = toStops([[start, north]]);
  it.each([[25, 46], [50, 24], [100, 13], [500, 4]])('at %i m gives %i stops with start and finish', (metres, count) => {
    const picked = pickStops(stops, metres);
    expect(picked).toHaveLength(count);
    expect([picked[0], picked.at(-1)]).toEqual([0, stops.length - 1]);
  });
});

describe('stretches', () => {
  it.each([[300, 1], [1000, 1], [1999, 1], [21097, 21], [42195, 42], [250000, 250]])('%i m is %i', (metres, count) => {
    expect(stretchCount(metres)).toBe(count);
  });
  it('puts leftover metres in the last one', () => {
    expect([0, 999.9, 1000, 41999, 42195].map((m) => stretchAt(m, 42))).toEqual([0, 0, 1, 41, 41]);
    expect(stretchAt(1000, 1)).toBe(0);
  });
  it('uses both endpoints for a route shorter than a kilometre', () => {
    const stops: Stop[] = [[60, 10, 0, 0], [60.0001, 10, 0, 11.1]];
    expect([...stretchBounds(stops, 1)]).toEqual([[0, [0, 1]]]);
  });
  it('keeps segment boundaries and merges the leftover metres into the last range', () => {
    const far = [{ lat: 61, lon: 10 }, { lat: 61.01, lon: 10 }];
    const stops = toStops([[start, north], far]);
    const next = stops.findIndex((stop) => stop[3] >= 1000);
    expect([...stretchBounds(stops, 2)]).toEqual([[0, [0, next]], [1, [next, stops.length - 1]]]);
  });
  it('keeps bounds sparse when a long route has unsampled kilometres', () => {
    const stops: Stop[] = [[0, 0, 0, 0], [0.03, 0, 0, 3300], [0.06, 0, 0, 6600]];
    expect([...stretchBounds(stops, 2_000_000)]).toEqual([[0, [0, 1]], [3, [1, 2]], [6, [2, 2]]]);
  });
});

it('gives the same fingerprint only for the same route', async () => {
  const [a, b] = [toStops([[start, north]]), toStops([[north, start]])];
  expect(await fingerprint(a)).toBe(await fingerprint(toStops([[start, north]])));
  expect(await fingerprint(a)).not.toBe(await fingerprint(b));
});
