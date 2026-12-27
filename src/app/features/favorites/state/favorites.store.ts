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

export const FAVORITES_STORAGE_KEY = 'taiwan.favorites.v1';

/**
 * Favorite destinations, stored as slugs (shared by every locale) in `localStorage`.
 * The list is empty during SSR and hydrated in the browser after the first render.
 */
@Injectable({ providedIn: 'root' })
export class FavoritesStore {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly document = inject(DOCUMENT);

  /** Slugs in insertion order (oldest first). */
  private readonly slugs = signal<string[]>([]);

  /** Slugs, most recently added first. */
  readonly favorites = computed(() => [...this.slugs()].reverse());
  readonly count = computed(() => this.slugs().length);

  constructor() {
    if (this.isBrowser) {
      afterNextRender(() => {
        this.load();
        this.document.defaultView?.addEventListener('storage', (event) => {
          if (event.key === null || event.key === FAVORITES_STORAGE_KEY) {
            this.load();
          }
        });
      });
    }
  }

  isFavorite(slug: string): boolean {
    return this.slugs().includes(slug);
  }

  toggle(slug: string): void {
    if (this.isFavorite(slug)) {
      this.remove(slug);
    } else {
      this.add(slug);
    }
  }

  add(slug: string): void {
    if (!slug || this.isFavorite(slug)) {
      return;
    }
    this.slugs.update((list) => [...list, slug]);
    this.save();
  }

  remove(slug: string): void {
    if (!this.isFavorite(slug)) {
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
      const raw = this.document.defaultView?.localStorage.getItem(FAVORITES_STORAGE_KEY);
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
        FAVORITES_STORAGE_KEY,
        JSON.stringify(this.slugs()),
      );
    } catch {
      // Quota exceeded or storage unavailable: favorites stay in memory only.
    }
  }
}
