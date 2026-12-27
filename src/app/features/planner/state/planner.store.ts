import {
  afterNextRender,
  computed,
  DOCUMENT,
  inject,
  Injectable,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/** Versioned key, deliberately independent of the active locale. */
export const PLANNER_STORAGE_KEY = 'taiwan.planner.v1';

/**
 * Trip itinerary: an ordered list of destination slugs (shared by every locale),
 * persisted in `localStorage` so it survives a language switch (full navigation)
 * and a reload. Slugs are never removed because of a missing translation.
 * The list is empty during SSR and hydrated in the browser after the first render.
 */
@Injectable({ providedIn: 'root' })
export class PlannerStore {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly document = inject(DOCUMENT);

  private readonly slugs = signal<string[]>([]);

  /** Slugs in itinerary order. */
  readonly itinerary = computed(() => this.slugs());
  readonly count = computed(() => this.slugs().length);

  constructor() {
    if (this.isBrowser) {
      afterNextRender(() => {
        this.load();
        this.document.defaultView?.addEventListener('storage', (event) => {
          if (event.key === null || event.key === PLANNER_STORAGE_KEY) {
            this.load();
          }
        });
      });
    }
  }

  has(slug: string): boolean {
    return this.slugs().includes(slug);
  }

  add(slug: string): void {
    if (!slug || this.has(slug)) {
      return;
    }
    this.slugs.update((list) => [...list, slug]);
    this.save();
  }

  remove(slug: string): void {
    if (!this.has(slug)) {
      return;
    }
    this.slugs.update((list) => list.filter((s) => s !== slug));
    this.save();
  }

  /** Reads the stored list. Corrupted or unavailable storage is ignored. */
  load(): void {
    if (!this.isBrowser) {
      return;
    }
    try {
      const raw = this.document.defaultView?.localStorage.getItem(PLANNER_STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return;
      }
      const valid = parsed.filter((s): s is string => typeof s === 'string' && s !== '');
      this.slugs.set([...new Set(valid)]);
    } catch {
      // Corrupted JSON or storage unavailable: keep the in-memory list.
    }
  }

  private save(): void {
    if (!this.isBrowser) {
      return;
    }
    try {
      this.document.defaultView?.localStorage.setItem(
        PLANNER_STORAGE_KEY,
        JSON.stringify(this.slugs()),
      );
    } catch {
      // Quota exceeded or storage unavailable: the itinerary stays in memory only.
    }
  }
}
