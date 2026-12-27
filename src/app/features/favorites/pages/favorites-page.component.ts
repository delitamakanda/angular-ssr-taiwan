import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '@app/core/seo/seo.service';
import { DestinationCard } from '@app/features/destinations/components/destination-card/destination-card';
import { DestinationStore } from '@app/features/destinations/state/destination.store';
import { FavoritesStore } from '../state/favorites.store';

@Component({
  selector: 'app-favorites-page',
  imports: [DestinationCard, RouterLink],
  providers: [DestinationStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './favorites-page.component.html',
})
export class FavoritesPageComponent {
  readonly store = inject(DestinationStore);
  private readonly favorites = inject(FavoritesStore);
  private readonly seo = inject(SeoService);

  /** Favorite destinations available in the active language, most recent favorite first. */
  readonly items = computed(() => {
    const bySlug = new Map(this.store.items().map((item) => [item.slug, item]));
    return this.favorites
      .favorites()
      .map((slug) => bySlug.get(slug))
      .filter((item) => item !== undefined);
  });

  constructor() {
    void this.store.loadDestinations();
    this.seo.update({
      title: $localize`:@@seo.favorites.title:My favorites`,
      description: $localize`:@@seo.favorites.description:The destinations you saved to revisit later`,
      path: '/favorites',
      noindex: true,
    });
  }
}
