import { mapWpDestinationWithMedia } from './wp-destination.mapper';
import { Media } from './wp-media.mapper';
import { WpAcf, WpDestination } from './wp-api.client';

const media: Media = { id: 3, url: 'https://cdn/cover.jpg', alt: 'Cover' };

function wpDestination(acf: WpAcf = {}): WpDestination {
  return {
    id: 1,
    slug: 'taipei',
    title: { rendered: 'Taipei' },
    excerpt: { rendered: '<p>Capital</p>' },
    content: { rendered: '<p>Long description</p>' },
    featured_media: 0,
    acf,
  };
}

describe('mapWpDestinationWithMedia', () => {
  it('maps a nominal destination', () => {
    const result = mapWpDestinationWithMedia(
      wpDestination({ gallery: ['a.jpg', 'b.jpg'], region: 'North', featured: true }),
      media,
    );

    expect(result).toEqual({
      id: 1,
      slug: 'taipei',
      name: 'Taipei',
      excerpt: '<p>Capital</p>',
      description: '<p>Long description</p>',
      cover_image_url: 'https://cdn/cover.jpg',
      gallery: ['a.jpg', 'b.jpg'],
      region: 'North',
      featured: true,
    });
  });

  it('leaves cover_image_url undefined without media', () => {
    expect(mapWpDestinationWithMedia(wpDestination()).cover_image_url).toBeUndefined();
  });

  it('applies defaults when acf fields are missing', () => {
    const result = mapWpDestinationWithMedia(wpDestination(), media);

    expect(result.gallery).toEqual([]);
    expect(result.region).toBeUndefined();
    expect(result.featured).toBe(false);
  });
});

describe('mapWpDestinationWithMedia transit', () => {
  it('maps complete transit data', () => {
    const { transit } = mapWpDestinationWithMedia(
      wpDestination({
        nearest_station_name: 'Taipei Main Station',
        nearest_station_type: 'MRT',
        walking_minutes: 5,
        bus_lines: ['262', '307'],
        directions_url: 'https://maps.example/route',
      }),
    );

    expect(transit).toEqual({
      stationName: 'Taipei Main Station',
      stationType: 'MRT',
      walkingMinutes: 5,
      busLines: ['262', '307'],
      directionsUrl: 'https://maps.example/route',
    });
  });

  it('maps partial transit data', () => {
    const { transit } = mapWpDestinationWithMedia(wpDestination({ bus_lines: ['5'] }));

    expect(transit).toEqual({
      stationName: undefined,
      stationType: undefined,
      walkingMinutes: undefined,
      busLines: ['5'],
      directionsUrl: undefined,
    });
  });

  it('leaves transit undefined without transit fields', () => {
    expect(mapWpDestinationWithMedia(wpDestination()).transit).toBeUndefined();
    expect('transit' in mapWpDestinationWithMedia(wpDestination())).toBe(false);
  });

  it('ignores invalid values', () => {
    expect(
      mapWpDestinationWithMedia(
        wpDestination({
          nearest_station_type: 'BUS',
          walking_minutes: -3,
          directions_url: 'javascript:alert(1)',
          bus_lines: [],
        }),
      ).transit,
    ).toBeUndefined();
    expect(
      mapWpDestinationWithMedia(wpDestination({ walking_minutes: Number.NaN, bus_lines: ['1'] }))
        .transit?.walkingMinutes,
    ).toBeUndefined();
    expect(
      mapWpDestinationWithMedia(wpDestination({ walking_minutes: 'abc' })).transit,
    ).toBeUndefined();
  });
});
