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
    expect(store.days()).toEqual([{ destinationIds: [] }]);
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
    expect(store.addDestination(1)).toBe(true);
    expect(store.addDestination(1)).toBe(false);
    expect(store.addDestination(1, 0)).toBe(true);
    expect(store.days()).toEqual([{ destinationIds: [1] }, { destinationIds: [1] }]);
    expect(store.addDestination(2, 5)).toBe(false);
  });

  it('removes a destination and tracks planned ids and totals', () => {
    store.addDestination(1);
    store.addDestination(2);
    expect(store.isPlanned(2)).toBe(true);
    expect(store.totalDestinations()).toBe(2);
    expect(store.removeDestination(0, 2)).toBe(true);
    expect(store.removeDestination(0, 2)).toBe(false);
    expect(store.isPlanned(2)).toBe(false);
    expect(store.totalDestinations()).toBe(1);
  });

  it('reorders within a day, refusing to go past the edges', () => {
    [1, 2, 3].forEach((id) => store.addDestination(id));
    expect(store.moveWithinDay(0, 1, -1)).toBe(false);
    expect(store.moveWithinDay(0, 3, 1)).toBe(false);
    expect(store.moveWithinDay(0, 2, -1)).toBe(true);
    expect(store.days()[0].destinationIds).toEqual([2, 1, 3]);
    expect(store.moveWithinDay(0, 1, 1)).toBe(true);
    expect(store.days()[0].destinationIds).toEqual([2, 3, 1]);
    expect(store.moveWithinDay(0, 99, 1)).toBe(false);
  });

  it('moves a destination to another day', () => {
    store.addDay();
    store.addDestination(1, 0);
    store.addDestination(2, 0);
    store.addDestination(2, 1);
    expect(store.moveToDay(0, 2, 1)).toBe(false); // already in the target day
    expect(store.moveToDay(0, 1, 0)).toBe(false); // same day
    expect(store.moveToDay(0, 1, 1)).toBe(true);
    expect(store.days()).toEqual([{ destinationIds: [2] }, { destinationIds: [2, 1] }]);
  });

  it('persists only once the stored itinerary was restored', () => {
    storage.load.mockReturnValue({
      version: 1,
      days: [{ destinationIds: [7] }, { destinationIds: [] }],
    });
    TestBed.tick(); // first render: restores, never saves the empty initial state first
    expect(store.days().length).toBe(2);
    expect(storage.save).not.toHaveBeenCalledWith({
      version: 1,
      days: [{ destinationIds: [] }],
    });
    store.addDestination(8);
    TestBed.tick();
    expect(storage.save).toHaveBeenLastCalledWith({
      version: 1,
      days: [{ destinationIds: [7] }, { destinationIds: [8] }],
    });
  });
});
