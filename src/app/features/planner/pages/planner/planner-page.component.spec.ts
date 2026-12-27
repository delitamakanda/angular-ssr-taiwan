import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SeoService } from '@app/core/seo/seo.service';
import { Destination } from '@app/features/destinations/models/destination.model';
import { DestinationStore } from '@app/features/destinations/state/destination.store';
import { ItineraryStorageService } from '../../services/itinerary-storage.service';
import { ItineraryStore } from '../../state/itinerary.store';
import { PlannerPageComponent } from './planner-page.component';

const dest = (id: number, name: string): Destination => ({
  id,
  slug: `d-${id}`,
  name,
  excerpt: '',
  description: '',
  gallery: [],
  featured: false,
});

describe('PlannerPageComponent', () => {
  const items = signal<Destination[]>([]);
  const seo = { update: vi.fn() };
  const destinationStore = {
    items,
    loading: signal(false),
    error: signal<string | null>(null),
    loadDestinations: vi.fn().mockResolvedValue(undefined),
  };

  function setup() {
    const fixture = TestBed.createComponent(PlannerPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, store: TestBed.inject(ItineraryStore) };
  }

  beforeEach(() => {
    items.set([dest(1, 'Taipei 101'), dest(2, 'Taroko')]);
    seo.update.mockReset();
    destinationStore.loadDestinations.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SeoService, useValue: seo },
        { provide: DestinationStore, useValue: destinationStore },
        { provide: ItineraryStorageService, useValue: { load: () => null, save: vi.fn() } },
      ],
    });
  });

  it('updates the SEO data as noindex', () => {
    setup();
    expect(seo.update).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/planner', noindex: true }),
    );
  });

  it('shows the empty state with a link to the destinations', () => {
    const { el } = setup();
    expect(el.textContent).toContain('No destination in your itinerary');
    expect(el.querySelector('a[href="/destinations"]')).not.toBeNull();
  });

  it('loads destinations when the store is empty', () => {
    items.set([]);
    setup();
    expect(destinationStore.loadDestinations).toHaveBeenCalled();
  });

  it('renders a day with its destinations', () => {
    const { fixture, el, store } = setup();
    store.addDestination(1);
    store.addDestination(2);
    fixture.detectChanges();
    expect(el.querySelector('h2')?.textContent).toContain('Day 1');
    const links = Array.from(el.querySelectorAll('li a')).map((a) => a.textContent?.trim());
    expect(links).toEqual(['Taipei 101', 'Taroko']);
    expect(el.textContent).not.toContain('No destination in your itinerary');
  });

  it('flags a destination that is gone from the API', () => {
    const { fixture, el, store } = setup();
    store.addDestination(99);
    fixture.detectChanges();
    expect(el.textContent).toContain('Unavailable destination');
    el.querySelector<HTMLButtonElement>('li button[aria-label^="Remove"]')!.click();
    fixture.detectChanges();
    expect(store.totalDestinations()).toBe(0);
  });

  it('reorders with the up/down buttons and announces it', () => {
    const { fixture, el, store } = setup();
    store.addDestination(1);
    store.addDestination(2);
    fixture.detectChanges();
    const first = el.querySelectorAll('li')[0];
    expect(first.querySelector<HTMLButtonElement>('button[id$="-up"]')!.disabled).toBe(true);
    first.querySelector<HTMLButtonElement>('button[id$="-down"]')!.click();
    fixture.detectChanges();
    expect(store.days()[0].destinationIds).toEqual([2, 1]);
    expect(el.querySelector('[role="status"][aria-live]')?.textContent).toContain('Taipei 101');
  });

  it('adds a day and moves a destination to it', () => {
    const { fixture, el, store } = setup();
    store.addDestination(1);
    el.querySelector<HTMLButtonElement>('button')!.click();
    fixture.detectChanges();
    expect(store.days().length).toBe(2);
    const select = el.querySelector<HTMLSelectElement>('li select')!;
    select.value = '1';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(store.days()).toEqual([{ destinationIds: [] }, { destinationIds: [1] }]);
  });
});
