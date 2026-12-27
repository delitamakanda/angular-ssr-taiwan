import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DestinationDetailStore } from '../../state/destination-detail.store';
import { StripHtmlPipe } from '../../../../shared/pipes/strip-html.pipe';
import { SeoService } from '../../../../core/seo/seo.service';
import { stripHtml } from '../../../../shared/utils/strip-html.util';
import { NgOptimizedImage } from '@angular/common';
import { AddToItineraryButton } from '@app/features/planner/components/add-to-itinerary-button/add-to-itinerary-button';
import { LazyImageDirective } from '@app/shared/directives/lazy-image.directive';

@Component({
  selector: 'app-destinations-detail-page',
  imports: [RouterLink, StripHtmlPipe, NgOptimizedImage, LazyImageDirective, AddToItineraryButton],
  providers: [DestinationDetailStore],
  standalone: true,
  templateUrl: './destinations-detail-page.component.html',
  styleUrls: ['./destinations-detail-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DestinationsDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);
  readonly store = inject(DestinationDetailStore);

  readonly destination = computed(() => this.store.item());

  readonly priority = input<'high' | 'low'>('low');

  constructor() {
    const slug = this.route.snapshot.paramMap.get('slug');
    if (!slug) {
      this.store.error.set($localize`:@@error.destination.noSlug:No destination slug provided`);
      return;
    }
    void this.store.loadDestination(slug!);

    effect(() => {
      const item = this.store.item();
      if (!item) return;

      const description = stripHtml(item.excerpt || item.description);
      this.seo.update({
        title: item.name,
        description: description,
        image: item.cover_image_url,
        path: `/destinations/${slug}`,
      });
    });
  }
}
