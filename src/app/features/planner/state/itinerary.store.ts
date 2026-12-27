import { afterNextRender, computed, effect, inject, Injectable, signal } from '@angular/core';
import {
  Itinerary,
  ItineraryDay,
  ITINERARY_VERSION,
  MAX_DAYS,
  MIN_DAYS,
} from '../models/itinerary.model';
import { ItineraryStorageService } from '../services/itinerary-storage.service';

const emptyDays = (): ItineraryDay[] => [{ destinationSlugs: [] }];

@Injectable({ providedIn: 'root' })
export class ItineraryStore {
  private readonly storage = inject(ItineraryStorageService);

  readonly days = signal<ItineraryDay[]>(emptyDays());
  /** Persistence stays off until the stored itinerary was restored (avoids overwriting it). */
  private readonly restored = signal(false);

  readonly totalDestinations = computed(() =>
    this.days().reduce((total, day) => total + day.destinationSlugs.length, 0),
  );
  readonly plannedSlugs = computed(
    () => new Set(this.days().flatMap((day) => day.destinationSlugs)),
  );
  readonly canAddDay = computed(() => this.days().length < MAX_DAYS);
  readonly canRemoveDay = computed(() => this.days().length > MIN_DAYS);

  constructor() {
    // The initial state is always empty so that SSR and hydration render the same markup.
    afterNextRender(() => this.restore());
    effect(() => {
      const days = this.days();
      if (this.restored()) {
        const itinerary: Itinerary = { version: ITINERARY_VERSION, days };
        this.storage.save(itinerary);
      }
    });
  }

  restore(): void {
    const stored = this.storage.load();
    if (stored) this.days.set(stored.days);
    this.restored.set(true);
  }

  isPlanned(slug: string): boolean {
    return this.plannedSlugs().has(slug);
  }

  addDay(): boolean {
    if (!this.canAddDay()) return false;
    this.days.update((days) => [...days, { destinationSlugs: [] }]);
    return true;
  }

  removeDay(dayIndex: number): boolean {
    if (!this.canRemoveDay() || !this.days()[dayIndex]) return false;
    this.days.update((days) => days.filter((_, i) => i !== dayIndex));
    return true;
  }

  /** Adds to `dayIndex` (default: last day). Returns false if the day has it already. */
  addDestination(slug: string, dayIndex: number = this.days().length - 1): boolean {
    const day = this.days()[dayIndex];
    if (!day || day.destinationSlugs.includes(slug)) return false;
    this.updateDay(dayIndex, [...day.destinationSlugs, slug]);
    return true;
  }

  removeDestination(dayIndex: number, slug: string): boolean {
    const day = this.days()[dayIndex];
    if (!day?.destinationSlugs.includes(slug)) return false;
    this.updateDay(
      dayIndex,
      day.destinationSlugs.filter((value) => value !== slug),
    );
    return true;
  }

  /** Moves one step up (-1) or down (+1). Returns false at the edges. */
  moveWithinDay(dayIndex: number, slug: string, direction: -1 | 1): boolean {
    const slugs = this.days()[dayIndex]?.destinationSlugs;
    const from = slugs?.indexOf(slug) ?? -1;
    const to = from + direction;
    if (!slugs || from < 0 || to < 0 || to >= slugs.length) return false;
    const next = [...slugs];
    [next[from], next[to]] = [next[to], next[from]];
    this.updateDay(dayIndex, next);
    return true;
  }

  /** Moves to the end of another day. Returns false if it is already there. */
  moveToDay(fromDay: number, slug: string, toDay: number): boolean {
    const days = this.days();
    const source = days[fromDay];
    const target = days[toDay];
    if (!source || !target || fromDay === toDay) return false;
    if (!source.destinationSlugs.includes(slug) || target.destinationSlugs.includes(slug)) {
      return false;
    }
    this.days.set(
      days.map((day, i) => {
        if (i === fromDay) {
          return { destinationSlugs: day.destinationSlugs.filter((v) => v !== slug) };
        }
        if (i === toDay) return { destinationSlugs: [...day.destinationSlugs, slug] };
        return day;
      }),
    );
    return true;
  }

  private updateDay(dayIndex: number, destinationSlugs: string[]): void {
    this.days.update((days) =>
      days.map((day, i) => (i === dayIndex ? { destinationSlugs } : day)),
    );
  }
}
