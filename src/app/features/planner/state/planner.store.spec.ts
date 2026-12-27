import { LOCALE_ID, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLANNER_STORAGE_KEY, PlannerStore } from './planner.store';

function create(platform = 'browser', locale = 'fr-FR'): PlannerStore {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      { provide: PLATFORM_ID, useValue: platform },
      { provide: LOCALE_ID, useValue: locale },
    ],
  });
  const store = TestBed.inject(PlannerStore);
  TestBed.tick();
  return store;
}

describe('PlannerStore', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('adds and removes slugs keeping the order and ignoring duplicates', () => {
    const store = create();
    store.add('taipei');
    store.add('tainan');
    store.add('taipei');
    store.add('');
    expect(store.itinerary()).toEqual(['taipei', 'tainan']);
    store.add('hualien');
    store.remove('taipei');
    store.remove('unknown');
    expect(store.itinerary()).toEqual(['tainan', 'hualien']);
    expect(store.count()).toBe(2);
  });

  it('persists a plain array of slugs under a locale-free versioned key', () => {
    expect(PLANNER_STORAGE_KEY).toBe('taiwan.planner.v1');
    create().add('taipei');
    expect(JSON.parse(localStorage.getItem(PLANNER_STORAGE_KEY)!)).toEqual(['taipei']);
  });

  it('keeps the same itinerary across locales and reloads', () => {
    const fr = create('browser', 'fr-FR');
    fr.add('taipei');
    fr.add('alishan');
    fr.add('kenting');
    for (const locale of ['en-US', 'zh-TW', 'fr-FR']) {
      expect(create('browser', locale).itinerary()).toEqual(['taipei', 'alishan', 'kenting']);
    }
    expect(Object.keys(localStorage)).toEqual([PLANNER_STORAGE_KEY]);
  });

  it('deduplicates stored values on load, keeping the first order', () => {
    localStorage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(['b', 'a', 'b', 1, '', 'c', 'a']));
    expect(create().itinerary()).toEqual(['b', 'a', 'c']);
  });

  it('ignores corrupted stored values', () => {
    localStorage.setItem(PLANNER_STORAGE_KEY, '{not json');
    expect(create().count()).toBe(0);
    localStorage.setItem(PLANNER_STORAGE_KEY, '{"a":1}');
    expect(create().count()).toBe(0);
  });

  it('keeps the in-memory itinerary when a reload reads corrupted data', () => {
    const store = create();
    store.add('taipei');
    localStorage.setItem(PLANNER_STORAGE_KEY, '{not json');
    store.load();
    expect(store.itinerary()).toEqual(['taipei']);
  });

  it('does not throw and keeps the state when localStorage fails', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    const store = create();
    expect(() => store.add('taipei')).not.toThrow();
    expect(store.itinerary()).toEqual(['taipei']);
  });

  it('never touches the storage on the server', () => {
    const get = vi.spyOn(Storage.prototype, 'getItem');
    const set = vi.spyOn(Storage.prototype, 'setItem');
    const store = create('server');
    store.add('taipei');
    store.load();
    expect(get).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
  });
});
