import { expect, it } from 'vitest';
import { pickPhoto, type MapillaryImage } from '../../src/lib/mapillary';

const at = { lat: 60, lon: 10 };
const photo = (id: string, metresNorth: number, angle: number, extra: Partial<MapillaryImage> = {}): MapillaryImage => ({
  id, thumb_1024_url: `https://img.test/${id}`, creator: { username: 'ola' }, captured_at: 1,
  computed_geometry: { coordinates: [10, 60 + metresNorth / 111195] }, computed_compass_angle: angle, ...extra,
});
const pick = (images: MapillaryImage[], heading = 0) => pickPhoto(images, at, heading, 40)?.id;

it('prefers a photo that faces along the route over a slightly nearer one', () =>
  expect(pick([photo('sideways', 2, 70), photo('ahead', 10, 5)])).toBe('ahead'));
it('measures turns across north', () => expect(pick([photo('a', 5, 350)], 10)).toBe('a'));
it('leaves out photos facing back, too far away or in 360 degrees', () =>
  expect(pick([photo('back', 1, 180), photo('far', 60, 0), photo('pano', 1, 0, { is_pano: true })])).toBeUndefined());
it('leaves out photos it cannot credit or show', () =>
  expect(pick([
    photo('anonymous', 1, 0, { creator: undefined }), photo('no-url', 1, 0, { thumb_1024_url: undefined }),
    photo('nowhere', 1, 0, { computed_geometry: undefined }), photo('no-angle', 1, 0, { computed_compass_angle: undefined }),
  ])).toBeUndefined());
it('uses original values when processed ones are missing', () =>
  expect(pick([photo('raw', 1, 0, { computed_geometry: undefined, geometry: { coordinates: [10, 60] }, computed_compass_angle: undefined, compass_angle: 0 })])).toBe('raw'));
