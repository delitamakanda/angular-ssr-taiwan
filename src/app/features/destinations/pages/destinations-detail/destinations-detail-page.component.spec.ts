import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { DestinationsApi } from '../../services/destinations.api';
import { Destination } from '../../models/destination.model';
import { DestinationsDetailPageComponent } from './destinations-detail-page.component';

const base: Destination = {
  id: 1,
  slug: 'taipei',
  name: 'Taipei',
  excerpt: 'e',
  description: 'd',
  gallery: [],
  featured: false,
};

async function render(destination: Destination): Promise<HTMLElement> {
  const api = { getBySlug: vi.fn().mockReturnValue(of(destination)) };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: DestinationsApi, useValue: api },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: convertToParamMap({ slug: 'taipei' }) } },
      },
    ],
  });
  const fixture = TestBed.createComponent(DestinationsDetailPageComponent);
  await fixture.whenStable();
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('DestinationsDetailPageComponent transit block', () => {
  it('renders only the provided transit data', async () => {
    const el = await render({
      ...base,
      transit: {
        stationName: 'Taipei Main Station',
        stationType: 'MRT',
        walkingMinutes: 5,
        busLines: ['262', '307'],
        directionsUrl: 'https://maps.example/route',
      },
    });

    const section = el.querySelector('[aria-labelledby="destination-transit-title"]');
    expect(section).not.toBeNull();
    expect(section?.textContent).toContain('Taipei Main Station');
    expect(section?.querySelectorAll('li').length).toBe(2);
    const link = section?.querySelector('a');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('omits the block without transit data', async () => {
    const el = await render(base);

    expect(el.querySelector('[aria-labelledby="destination-transit-title"]')).toBeNull();
  });
});
