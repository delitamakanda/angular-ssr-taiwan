import { DOCUMENT, inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Itinerary, ITINERARY_VERSION, MAX_DAYS, MIN_DAYS } from '../models/itinerary.model';

export const ITINERARY_STORAGE_KEY = 'taiwan.itinerary.v1';

/** Reads/writes the itinerary in `localStorage`; a no-op outside the browser. */
@Injectable({ providedIn: 'root' })
export class ItineraryStorageService {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Returns the stored itinerary, or `null` if absent, corrupted or of an unknown schema. */
  load(): Itinerary | null {
    const storage = this.storage();
    if (!storage) return null;
    try {
      const raw = storage.getItem(ITINERARY_STORAGE_KEY);
      return raw === null ? null : parseItinerary(JSON.parse(raw));
    } catch {
      return null;
    }
  }

  save(itinerary: Itinerary): void {
    const storage = this.storage();
    if (!storage) return;
    try {
      storage.setItem(ITINERARY_STORAGE_KEY, JSON.stringify(itinerary));
    } catch {
      // Quota exceeded or private mode: the itinerary simply stays in memory.
    }
  }

  private storage(): Storage | null {
    if (!this.isBrowser) return null;
    try {
      return this.document.defaultView?.localStorage ?? null;
    } catch {
      return null;
    }
  }
}

function parseItinerary(value: unknown): Itinerary | null {
  if (typeof value !== 'object' || value === null) return null;
  const { version, days } = value as { version?: unknown; days?: unknown };
  if (version !== ITINERARY_VERSION || !Array.isArray(days)) return null;
  if (days.length < MIN_DAYS || days.length > MAX_DAYS) return null;

  const parsedDays: Itinerary['days'] = [];
  for (const day of days) {
    const slugs = (day as { destinationSlugs?: unknown } | null)?.destinationSlugs;
    if (!Array.isArray(slugs) || !slugs.every((s) => typeof s === 'string' && s.length > 0)) {
      return null;
    }
    parsedDays.push({ destinationSlugs: [...new Set(slugs as string[])] });
  }
  return { version: ITINERARY_VERSION, days: parsedDays };
}
