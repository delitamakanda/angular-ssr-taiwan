import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DestinationStore } from '@app/features/destinations/state/destination.store';
import { Destination } from '@app/features/destinations/models/destination.model';
import { SeoService } from '@app/core/seo/seo.service';
import { ItineraryStore } from '../../state/itinerary.store';

interface PlannerItem {
  slug: string;
  destination: Destination | undefined;
  /** `pending`: destinations not loaded yet; `unavailable`: loaded but no longer in the API. */
  status: 'ready' | 'pending' | 'unavailable';
}

interface PlannerDay {
  index: number;
  number: number;
  items: PlannerItem[];
  /** Destinations that can still be added to this day. */
  addable: Destination[];
}

@Component({
  selector: 'app-planner-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './planner-page.component.html',
})
export class PlannerPageComponent {
  private readonly seo = inject(SeoService);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  protected readonly itinerary = inject(ItineraryStore);
  protected readonly destinations = inject(DestinationStore);

  protected readonly announcement = signal('');

  protected readonly days = computed<PlannerDay[]>(() => {
    const catalog = this.destinations.items();
    const bySlug = new Map(catalog.map((destination) => [destination.slug, destination]));
    const loaded = catalog.length > 0;
    return this.itinerary.days().map((day, index) => ({
      index,
      number: index + 1,
      items: day.destinationSlugs.map((slug) => {
        const destination = bySlug.get(slug);
        const status = destination ? 'ready' : loaded ? 'unavailable' : 'pending';
        return { slug, destination, status };
      }),
      addable: catalog.filter((destination) => !day.destinationSlugs.includes(destination.slug)),
    }));
  });

  constructor() {
    this.seo.update({
      title: $localize`:@@seo.planner.title:Trip planner`,
      description: $localize`:@@seo.planner.description:Plan your stay in Taiwan day by day and keep your itinerary on this device.`,
      path: '/planner',
      noindex: true,
    });
    if (this.destinations.items().length === 0 && !this.destinations.loading()) {
      void this.destinations.loadDestinations();
    }
  }

  protected addDay(): void {
    if (this.itinerary.addDay()) {
      const number = this.itinerary.days().length;
      this.announcement.set($localize`:@@planner.announce.dayAdded:Day ${number}:DAY: added.`);
    }
  }

  protected removeDay(day: PlannerDay): void {
    if (this.itinerary.removeDay(day.index)) {
      this.announcement.set(
        $localize`:@@planner.announce.dayRemoved:Day ${day.number}:DAY: removed.`,
      );
      this.focus('planner-title');
    }
  }

  protected addToDay(day: PlannerDay, value: string, select: HTMLSelectElement): void {
    const slug = value;
    const destination = day.addable.find((item) => item.slug === slug);
    if (!destination || !this.itinerary.addDestination(slug, day.index)) return;
    select.value = '';
    this.announcement.set(
      $localize`:@@planner.announce.added:${destination.name}:NAME: added to day ${day.number}:DAY:.`,
    );
  }

  protected remove(day: PlannerDay, item: PlannerItem): void {
    if (!this.itinerary.removeDestination(day.index, item.slug)) return;
    this.announcement.set(
      $localize`:@@planner.announce.removed:${this.label(item)}:NAME: removed from day ${day.number}:DAY:.`,
    );
    this.focus(`planner-day-${day.index}`);
  }

  protected move(day: PlannerDay, item: PlannerItem, direction: -1 | 1): void {
    if (!this.itinerary.moveWithinDay(day.index, item.slug, direction)) return;
    const position = day.items.findIndex((i) => i.slug === item.slug) + direction + 1;
    this.announcement.set(
      $localize`:@@planner.announce.moved:${this.label(item)}:NAME: is now number ${position}:POSITION: of day ${day.number}:DAY:.`,
    );
    // Reordering moves the DOM node, which drops the focus: restore it.
    this.focus(`planner-${day.index}-${item.slug}-${direction === -1 ? 'up' : 'down'}`, [
      `planner-${day.index}-${item.slug}-${direction === -1 ? 'down' : 'up'}`,
    ]);
  }

  protected moveToDay(day: PlannerDay, item: PlannerItem, value: string): void {
    const target = Number(value);
    if (value === '' || !this.itinerary.moveToDay(day.index, item.slug, target)) {
      return;
    }
    this.announcement.set(
      $localize`:@@planner.announce.movedToDay:${this.label(item)}:NAME: moved to day ${target + 1}:DAY:.`,
    );
    this.focus(`planner-${target}-${item.slug}-move`);
  }

  protected dayRemoveLabel(day: PlannerDay): string {
    return $localize`:@@planner.day.remove.label:Remove day ${day.number}:DAY:`;
  }

  protected pickerLabel(day: PlannerDay): string {
    return $localize`:@@planner.picker.label:Destination to add to day ${day.number}:DAY:`;
  }

  protected pickerAddLabel(day: PlannerDay): string {
    return $localize`:@@planner.picker.add.label:Add to day ${day.number}:DAY:`;
  }

  protected itemLabel(
    action: 'up' | 'down' | 'remove' | 'moveTo',
    day: PlannerDay,
    item: PlannerItem,
  ): string {
    const name = this.label(item);
    switch (action) {
      case 'up':
        return $localize`:@@planner.item.up.label:Move ${name}:NAME: up`;
      case 'down':
        return $localize`:@@planner.item.down.label:Move ${name}:NAME: down`;
      case 'remove':
        return $localize`:@@planner.item.remove.label:Remove ${name}:NAME: from day ${day.number}:DAY:`;
      case 'moveTo':
        return $localize`:@@planner.item.moveTo.label:Move ${name}:NAME: to day…`;
    }
  }

  protected label(item: PlannerItem): string {
    return item.destination?.name ?? $localize`:@@planner.item.unknown:Unavailable destination`;
  }

  private focus(id: string, fallbackIds: string[] = []): void {
    afterNextRender(
      () => {
        for (const candidate of [id, ...fallbackIds]) {
          const el = this.document.getElementById(candidate) as HTMLElement | null;
          if (el && !(el as HTMLButtonElement).disabled) {
            el.focus();
            return;
          }
        }
      },
      { injector: this.injector },
    );
  }
}
