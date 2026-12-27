import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SeoService } from '@app/core/seo/seo.service';
import { Destination } from '@app/features/destinations/models/destination.model';
import { DestinationStore } from '@app/features/destinations/state/destination.store';
import { Itinerary } from '../../models/itinerary.model';
import { ItineraryStorageService } from '../../services/itinerary-storage.service';
import { ItineraryStore } from '../../state/itinerary.store';
import { PlannerPageComponent } from './planner-page.component';

// WordPress ids differ per language, the slug does not (e.g. Jiufen: 15 in fr, 215 in zh-TW).
const dest = (id: number, slug: string, name: string): Destination => ({
  id,
  slug,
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
  let saved: Itinerary | null;

  function configure() {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SeoService, useValue: seo },
        { provide: DestinationStore, useValue: destinationStore },
        {
          provide: ItineraryStorageService,
          useValue: { load: () => saved, save: (itinerary: Itinerary) => (saved = itinerary) },
        },
      ],
    });
  }

  function setup() {
    const fixture = TestBed.createComponent(PlannerPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, store: TestBed.inject(ItineraryStore) };
  }

  beforeEach(() => {
    saved = null;
    items.set([dest(1, 'taipei', 'Taipei 101'), dest(2, 'taroko', 'Taroko')]);
    seo.update.mockReset();
    destinationStore.loadDestinations.mockClear();
    configure();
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
    store.addDestination('taipei');
    store.addDestination('taroko');
    fixture.detectChanges();
    expect(el.querySelector('h2')?.textContent).toContain('Day 1');
    const links = Array.from(el.querySelectorAll('li a')).map((a) => a.textContent?.trim());
    expect(links).toEqual(['Taipei 101', 'Taroko']);
    expect(el.textContent).not.toContain('No destination in your itinerary');
  });

  it('flags a destination that is gone from the API', () => {
    const { fixture, el, store } = setup();
    store.addDestination('gone');
    fixture.detectChanges();
    expect(el.textContent).toContain('Unavailable destination');
    el.querySelector<HTMLButtonElement>('li button[aria-label^="Remove"]')!.click();
    fixture.detectChanges();
    expect(store.totalDestinations()).toBe(0);
  });

  it('reorders with the up/down buttons and announces it', () => {
    const { fixture, el, store } = setup();
    store.addDestination('taipei');
    store.addDestination('taroko');
    fixture.detectChanges();
    const first = el.querySelectorAll('li')[0];
    expect(first.querySelector<HTMLButtonElement>('button[id$="-up"]')!.disabled).toBe(true);
    first.querySelector<HTMLButtonElement>('button[id$="-down"]')!.click();
    fixture.detectChanges();
    expect(store.days()[0].destinationSlugs).toEqual(['taroko', 'taipei']);
    expect(el.querySelector('[role="status"][aria-live]')?.textContent).toContain('Taipei 101');
  });

  it('adds a day and moves a destination to it', () => {
    const { fixture, el, store } = setup();
    store.addDestination('taipei');
    el.querySelector<HTMLButtonElement>('button')!.click();
    fixture.detectChanges();
    expect(store.days().length).toBe(2);
    const select = el.querySelector<HTMLSelectElement>('li select')!;
    select.value = '1';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(store.days()).toEqual([{ destinationSlugs: [] }, { destinationSlugs: ['taipei'] }]);
  });

  it('keeps a destination in place when the language changes its WordPress ids', () => {
    // French session: Jiufen has the WordPress id 15, and is placed on day 2.
    items.set([dest(10, 'taipei', 'Taipei'), dest(15, 'jiufen', 'Jiufen')]);
    const french = setup();
    french.store.restore();
    french.store.addDay();
    french.store.addDestination('taipei', 0);
    french.store.addDestination('jiufen', 1);
    TestBed.tick();
    expect(saved).not.toBeNull();

    // Reload in zh-TW: same slugs, other ids (Jiufen is 215), fresh app instance.
    TestBed.resetTestingModule();
    items.set([dest(210, 'taipei', '台北'), dest(215, 'jiufen', '九份')]);
    configure();
    const chinese = setup();
    chinese.store.restore();
    chinese.fixture.detectChanges();

    expect(chinese.store.days()).toEqual([
      { destinationSlugs: ['taipei'] },
      { destinationSlugs: ['jiufen'] },
    ]);
    const days = Array.from(chinese.el.querySelectorAll('section section'));
    expect(days[0].textContent).toContain('台北');
    expect(days[1].textContent).toContain('九份');
    expect(chinese.el.textContent).not.toContain('Unavailable destination');
    const link = days[1].querySelector('li a');
    expect(link?.getAttribute('href')).toBe('/destinations/jiufen');
  });
});
