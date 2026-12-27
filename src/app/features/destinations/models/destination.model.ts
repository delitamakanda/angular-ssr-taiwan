export type TransitStationType = 'MRT' | 'TRA';

export interface DestinationTransit {
  stationName?: string;
  stationType?: TransitStationType;
  walkingMinutes?: number;
  busLines: string[];
  directionsUrl?: string;
}

export interface Destination {
  id: number;
  slug: string;
  name: string;
  excerpt: string;
  description: string;
  cover_image_url?: string;
  gallery: string[];
  region?: string;
  featured: boolean;
  transit?: DestinationTransit;
  published_at?: string;
}
