import { afterNextRender, computed, effect, inject, Injectable, signal } from '@angular/core';
import {
  Itinerary,
  ItineraryDay,
  ITINERARY_VERSION,
  MAX_DAYS,
  MIN_DAYS,
} from '../models/itinerary.model';
import { ItineraryStorageService } from '../services/itinerary-storage.service';

const emptyDays = (): ItineraryDay[] => [{ destinationIds: [] }];

@Injectable({ providedIn: 'root' })
export class ItineraryStore {
  private readonly storage = inject(ItineraryStorageService);

  readonly days = signal<ItineraryDay[]>(emptyDays());
  /** Persistence stays off until the stored itinerary was restored (avoids overwriting it). */
  private readonly restored = signal(false);

  readonly totalDestinations = computed(() =>
    this.days().reduce((total, day) => total + day.destinationIds.length, 0),
  );
  readonly plannedIds = computed(() => new Set(this.days().flatMap((day) => day.destinationIds)));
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

  isPlanned(id: number): boolean {
    return this.plannedIds().has(id);
  }

  addDay(): boolean {
    if (!this.canAddDay()) return false;
    this.days.update((days) => [...days, { destinationIds: [] }]);
    return true;
  }

  removeDay(dayIndex: number): boolean {
    if (!this.canRemoveDay() || !this.days()[dayIndex]) return false;
    this.days.update((days) => days.filter((_, i) => i !== dayIndex));
    return true;
  }

  /** Adds to `dayIndex` (default: last day). Returns false if the day has it already. */
  addDestination(id: number, dayIndex: number = this.days().length - 1): boolean {
    const day = this.days()[dayIndex];
    if (!day || day.destinationIds.includes(id)) return false;
    this.updateDay(dayIndex, [...day.destinationIds, id]);
    return true;
  }

  removeDestination(dayIndex: number, id: number): boolean {
    const day = this.days()[dayIndex];
    if (!day?.destinationIds.includes(id)) return false;
    this.updateDay(
      dayIndex,
      day.destinationIds.filter((value) => value !== id),
    );
    return true;
  }

  /** Moves one step up (-1) or down (+1). Returns false at the edges. */
  moveWithinDay(dayIndex: number, id: number, direction: -1 | 1): boolean {
    const ids = this.days()[dayIndex]?.destinationIds;
    const from = ids?.indexOf(id) ?? -1;
    const to = from + direction;
    if (!ids || from < 0 || to < 0 || to >= ids.length) return false;
    const next = [...ids];
    [next[from], next[to]] = [next[to], next[from]];
    this.updateDay(dayIndex, next);
    return true;
  }

  /** Moves to the end of another day. Returns false if it is already there. */
  moveToDay(fromDay: number, id: number, toDay: number): boolean {
    const days = this.days();
    const source = days[fromDay];
    const target = days[toDay];
    if (!source || !target || fromDay === toDay) return false;
    if (!source.destinationIds.includes(id) || target.destinationIds.includes(id)) return false;
    this.days.set(
      days.map((day, i) => {
        if (i === fromDay) return { destinationIds: day.destinationIds.filter((v) => v !== id) };
        if (i === toDay) return { destinationIds: [...day.destinationIds, id] };
        return day;
      }),
    );
    return true;
  }

  private updateDay(dayIndex: number, destinationIds: number[]): void {
    this.days.update((days) => days.map((day, i) => (i === dayIndex ? { destinationIds } : day)));
  }
}
