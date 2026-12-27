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
      days: [{ destinationSlugs: ['taipei', 'jiufen'] }, { destinationSlugs: [] }],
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
    ['unknown version', JSON.stringify({ version: 2, days: [{ destinationSlugs: [] }] })],
    ['no days', JSON.stringify({ version: 1, days: [] })],
    [
      'too many days',
      JSON.stringify({ version: 1, days: Array(15).fill({ destinationSlugs: [] }) }),
    ],
    ['legacy numeric ids', JSON.stringify({ version: 1, days: [{ destinationIds: [1] }] })],
    ['numeric slugs', JSON.stringify({ version: 1, days: [{ destinationSlugs: [15] }] })],
    ['empty slug', JSON.stringify({ version: 1, days: [{ destinationSlugs: [''] }] })],
    ['null', 'null'],
  ])('ignores %s', (_label, raw) => {
    localStorage.setItem(ITINERARY_STORAGE_KEY, raw);
    expect(setup().load()).toBeNull();
  });

  it('drops duplicated slugs within a day', () => {
    localStorage.setItem(
      ITINERARY_STORAGE_KEY,
      JSON.stringify({ version: 1, days: [{ destinationSlugs: ['a', 'a', 'b'] }] }),
    );
    expect(setup().load()?.days[0].destinationSlugs).toEqual(['a', 'b']);
  });

  it('swallows storage errors', () => {
    const service = setup();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(() => service.save({ version: 1, days: [{ destinationSlugs: [] }] })).not.toThrow();
    expect(service.load()).toBeNull();
  });

  it('never touches localStorage on the server', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const getItem = vi.spyOn(Storage.prototype, 'getItem');
    const service = setup('server');
    service.save({ version: 1, days: [{ destinationSlugs: [] }] });
    expect(service.load()).toBeNull();
    expect(setItem).not.toHaveBeenCalled();
    expect(getItem).not.toHaveBeenCalled();
  });
});
