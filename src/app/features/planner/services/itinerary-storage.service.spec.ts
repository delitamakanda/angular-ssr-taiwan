import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ITINERARY_STORAGE_KEY, ItineraryStorageService } from './itinerary-storage.service';

function setup(platform = 'browser') {
  TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: platform }] });
  return TestBed.inject(ItineraryStorageService);
}

describe('ItineraryStorageService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('saves and restores an itinerary', () => {
    const service = setup();
    const itinerary = {
      version: 1 as const,
      days: [{ destinationIds: [1, 2] }, { destinationIds: [] }],
    };
    service.save(itinerary);
    expect(JSON.parse(localStorage.getItem(ITINERARY_STORAGE_KEY)!)).toEqual(itinerary);
    expect(service.load()).toEqual(itinerary);
  });

  it('returns null when nothing is stored', () => {
    expect(setup().load()).toBeNull();
  });

  it.each([
    ['invalid JSON', '{nope'],
    ['unknown version', JSON.stringify({ version: 2, days: [{ destinationIds: [] }] })],
    ['no days', JSON.stringify({ version: 1, days: [] })],
    ['too many days', JSON.stringify({ version: 1, days: Array(15).fill({ destinationIds: [] }) })],
    ['bad ids', JSON.stringify({ version: 1, days: [{ destinationIds: ['a'] }] })],
    ['null', 'null'],
  ])('ignores %s', (_label, raw) => {
    localStorage.setItem(ITINERARY_STORAGE_KEY, raw);
    expect(setup().load()).toBeNull();
  });

  it('drops duplicated ids within a day', () => {
    localStorage.setItem(
      ITINERARY_STORAGE_KEY,
      JSON.stringify({ version: 1, days: [{ destinationIds: [1, 1, 2] }] }),
    );
    expect(setup().load()?.days[0].destinationIds).toEqual([1, 2]);
  });

  it('swallows storage errors', () => {
    const service = setup();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(() => service.save({ version: 1, days: [{ destinationIds: [] }] })).not.toThrow();
    expect(service.load()).toBeNull();
  });

  it('never touches localStorage on the server', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const getItem = vi.spyOn(Storage.prototype, 'getItem');
    const service = setup('server');
    service.save({ version: 1, days: [{ destinationIds: [] }] });
    expect(service.load()).toBeNull();
    expect(setItem).not.toHaveBeenCalled();
    expect(getItem).not.toHaveBeenCalled();
  });
});
