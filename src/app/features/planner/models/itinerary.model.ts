export const ITINERARY_VERSION = 1;
export const MIN_DAYS = 1;
export const MAX_DAYS = 14;

export interface ItineraryDay {
  destinationSlugs: string[];
}

export interface Itinerary {
  version: typeof ITINERARY_VERSION;
  days: ItineraryDay[];
}
