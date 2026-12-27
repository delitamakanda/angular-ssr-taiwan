import {
  Destination,
  DestinationTransit,
  TransitStationType,
} from '../../features/destinations/models/destination.model';
import { Media } from './wp-media.mapper';
import { WpAcf, WpDestination } from './wp-api.client';

export function mapWpDestinationWithMedia(item: WpDestination, media?: Media): Destination {
  const transit = mapTransit(item.acf);
  return {
    id: item.id,
    slug: item.slug,
    name: item.title.rendered,
    excerpt: item.excerpt.rendered,
    description: item.content.rendered,
    cover_image_url: media?.url,
    gallery: item.acf.gallery ?? [],
    region: item.acf.region,
    featured: item.acf.featured ?? false,
    ...(transit ? { transit } : {}),
  };
}

function mapTransit(acf: WpAcf): DestinationTransit | undefined {
  const stationName = acf.nearest_station_name?.trim() || undefined;
  const stationType: TransitStationType | undefined =
    acf.nearest_station_type === 'MRT' || acf.nearest_station_type === 'TRA'
      ? acf.nearest_station_type
      : undefined;
  const minutes =
    typeof acf.walking_minutes === 'string' && acf.walking_minutes.trim() !== ''
      ? Number(acf.walking_minutes)
      : acf.walking_minutes;
  const walkingMinutes =
    typeof minutes === 'number' && Number.isFinite(minutes) && minutes >= 0
      ? Math.round(minutes)
      : undefined;
  const busLines = Array.isArray(acf.bus_lines)
    ? acf.bus_lines
        .filter((line): line is string => typeof line === 'string')
        .map((line) => line.trim())
        .filter(Boolean)
    : [];
  const directionsUrl = isHttpUrl(acf.directions_url) ? acf.directions_url : undefined;

  if (!stationName && walkingMinutes === undefined && !busLines.length && !directionsUrl) {
    return undefined;
  }
  return { stationName, stationType, walkingMinutes, busLines, directionsUrl };
}

function isHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}
