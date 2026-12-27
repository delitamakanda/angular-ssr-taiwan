import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ItineraryStorageService } from '../services/itinerary-storage.service';
import { ItineraryStore } from './itinerary.store';

describe('ItineraryStore', () => {
  let store: ItineraryStore;
  const storage = { load: vi.fn(), save: vi.fn() };

  beforeEach(() => {
    storage.load.mockReset().mockReturnValue(null);
    storage.save.mockReset();
    TestBed.configureTestingModule({
      providers: [{ provide: ItineraryStorageService, useValue: storage }],
    });
    store = TestBed.inject(ItineraryStore);
  });

  it('starts with one empty day', () => {
    expect(store.days()).toEqual([{ destinationSlugs: [] }]);
    expect(store.totalDestinations()).toBe(0);
  });

  it('bounds the number of days between 1 and 14', () => {
    expect(store.removeDay(0)).toBe(false);
    for (let i = 0; i < 13; i++) expect(store.addDay()).toBe(true);
    expect(store.days().length).toBe(14);
    expect(store.addDay()).toBe(false);
    expect(store.removeDay(13)).toBe(true);
    expect(store.days().length).toBe(13);
  });

  it('adds to the last day by default and never twice in the same day', () => {
    store.addDay();
    expect(store.addDestination('taipei')).toBe(true);
    expect(store.addDestination('taipei')).toBe(false);
    expect(store.addDestination('taipei', 0)).toBe(true);
    expect(store.days()).toEqual([
      { destinationSlugs: ['taipei'] },
      { destinationSlugs: ['taipei'] },
    ]);
    expect(store.addDestination('jiufen', 5)).toBe(false);
  });

  it('removes a destination and tracks planned slugs and totals', () => {
    store.addDestination('taipei');
    store.addDestination('jiufen');
    expect(store.isPlanned('jiufen')).toBe(true);
    expect(store.totalDestinations()).toBe(2);
    expect(store.removeDestination(0, 'jiufen')).toBe(true);
    expect(store.removeDestination(0, 'jiufen')).toBe(false);
    expect(store.isPlanned('jiufen')).toBe(false);
    expect(store.totalDestinations()).toBe(1);
  });

  it('reorders within a day, refusing to go past the edges', () => {
    ['a', 'b', 'c'].forEach((slug) => store.addDestination(slug));
    expect(store.moveWithinDay(0, 'a', -1)).toBe(false);
    expect(store.moveWithinDay(0, 'c', 1)).toBe(false);
    expect(store.moveWithinDay(0, 'b', -1)).toBe(true);
    expect(store.days()[0].destinationSlugs).toEqual(['b', 'a', 'c']);
    expect(store.moveWithinDay(0, 'a', 1)).toBe(true);
    expect(store.days()[0].destinationSlugs).toEqual(['b', 'c', 'a']);
    expect(store.moveWithinDay(0, 'unknown', 1)).toBe(false);
  });

  it('moves a destination to another day', () => {
    store.addDay();
    store.addDestination('a', 0);
    store.addDestination('b', 0);
    store.addDestination('b', 1);
    expect(store.moveToDay(0, 'b', 1)).toBe(false); // already in the target day
    expect(store.moveToDay(0, 'a', 0)).toBe(false); // same day
    expect(store.moveToDay(0, 'a', 1)).toBe(true);
    expect(store.days()).toEqual([{ destinationSlugs: ['b'] }, { destinationSlugs: ['b', 'a'] }]);
  });

  it('persists only once the stored itinerary was restored', () => {
    storage.load.mockReturnValue({
      version: 1,
      days: [{ destinationSlugs: ['taipei'] }, { destinationSlugs: [] }],
    });
    TestBed.tick(); // first render: restores, never saves the empty initial state first
    expect(store.days().length).toBe(2);
    expect(storage.save).not.toHaveBeenCalledWith({
      version: 1,
      days: [{ destinationSlugs: [] }],
    });
    store.addDestination('jiufen');
    TestBed.tick();
    expect(storage.save).toHaveBeenLastCalledWith({
      version: 1,
      days: [{ destinationSlugs: ['taipei'] }, { destinationSlugs: ['jiufen'] }],
    });
  });
});
