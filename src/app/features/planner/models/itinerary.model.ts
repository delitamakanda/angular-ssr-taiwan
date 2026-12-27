export const ITINERARY_VERSION = 1;
export const MIN_DAYS = 1;
export const MAX_DAYS = 14;

export interface ItineraryDay {
  destinationIds: number[];
}

export interface Itinerary {
  version: typeof ITINERARY_VERSION;
  days: ItineraryDay[];
}
