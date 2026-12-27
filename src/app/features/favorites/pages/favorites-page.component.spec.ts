import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SeoService } from '@app/core/seo/seo.service';
import { Destination } from '@app/features/destinations/models/destination.model';
import { DestinationsApi } from '@app/features/destinations/services/destinations.api';
import { FavoritesStore } from '../state/favorites.store';
import { FavoritesPageComponent } from './favorites-page.component';

const dest = (slug: string): Destination => ({
  id: 1,
  slug,
  name: slug.toUpperCase(),
  excerpt: '',
  description: '',
  gallery: [],
  featured: false,
});

type Result = 'loading' | 'error' | Destination[];

function setup(result: Result, favorites: string[]) {
  const api =
    result === 'loading'
      ? NEVER
      : result === 'error'
        ? throwError(() => new Error('x'))
        : of(result);
  const update = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: SeoService, useValue: { update } },
      { provide: DestinationsApi, useValue: { getAllDestinations: () => api } },
    ],
  });
  const fav = TestBed.inject(FavoritesStore);
  favorites.forEach((s) => fav.add(s));
  const fixture = TestBed.createComponent(FavoritesPageComponent);
  return { fixture, update, el: fixture.nativeElement as HTMLElement };
}

describe('FavoritesPageComponent', () => {
  beforeEach(() => localStorage.clear());

  it('updates the SEO as noindex', () => {
    const { update } = setup([], []);
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/favorites', noindex: true }),
    );
  });

  it('shows the loading state', () => {
    const { fixture, el } = setup('loading', []);
    fixture.detectChanges();
    expect(el.querySelector('[role="status"]')).not.toBeNull();
  });

  it('shows the error state', async () => {
    const { fixture, el } = setup('error', []);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('shows the empty state with a link to destinations', async () => {
    const { fixture, el } = setup([dest('a')], ['gone']);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelector('app-destination-card')).toBeNull();
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/destinations');
  });

  it('lists favorites only, most recent first, ignoring unknown slugs', async () => {
    const { fixture, el } = setup([dest('a'), dest('b'), dest('c')], ['a', 'gone', 'c']);
    await fixture.whenStable();
    fixture.detectChanges();
    const titles = [...el.querySelectorAll('app-destination-card h2')].map((h) =>
      h.textContent?.trim(),
    );
    expect(titles).toEqual(['C', 'A']);
    expect(TestBed.inject(FavoritesStore).count()).toBe(3);
  });
});
