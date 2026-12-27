import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FAVORITES_STORAGE_KEY, FavoritesStore } from './favorites.store';

function create(platform = 'browser'): FavoritesStore {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: platform }] });
  const store = TestBed.inject(FavoritesStore);
  TestBed.tick();
  return store;
}

describe('FavoritesStore', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('adds, removes and toggles, ignoring duplicates', () => {
    const store = create();
    store.add('taipei');
    store.add('taipei');
    store.add('tainan');
    expect(store.count()).toBe(2);
    expect(store.favorites()).toEqual(['tainan', 'taipei']);
    store.toggle('taipei');
    expect(store.isFavorite('taipei')).toBe(false);
    store.toggle('taipei');
    expect(store.isFavorite('taipei')).toBe(true);
    store.remove('unknown');
    expect(store.count()).toBe(2);
  });

  it('persists slugs and reloads them in a new store', () => {
    create().add('taipei');
    expect(JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY)!)).toEqual(['taipei']);
    expect(create().isFavorite('taipei')).toBe(true);
  });

  it('ignores corrupted or invalid stored values', () => {
    localStorage.setItem(FAVORITES_STORAGE_KEY, '{not json');
    expect(create().count()).toBe(0);
    localStorage.setItem(FAVORITES_STORAGE_KEY, '{"a":1}');
    expect(create().count()).toBe(0);
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(['a', 1, '', 'a', 'b']));
    expect(create().favorites()).toEqual(['b', 'a']);
  });

  it('does not throw when localStorage fails', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    const store = create();
    expect(() => store.add('taipei')).not.toThrow();
    expect(store.isFavorite('taipei')).toBe(true);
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
