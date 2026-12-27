import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { Destination } from '../../models/destination.model';
import { RouterLink } from '@angular/router';
import { StripHtmlPipe } from '../../../../shared/pipes/strip-html.pipe';
import { LazyImageDirective } from '../../../../shared/directives/lazy-image.directive';
import { NgOptimizedImage } from '@angular/common';
import { AddToItineraryButton } from '@app/features/planner/components/add-to-itinerary-button/add-to-itinerary-button';

@Component({
  selector: 'app-destination-card',
  standalone: true,
  imports: [RouterLink, StripHtmlPipe, LazyImageDirective, NgOptimizedImage, AddToItineraryButton],
  templateUrl: './destination-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './destination-card.scss',
})
export class DestinationCard {
  readonly destination = input.required<Destination>();
  readonly priority = input<'high' | 'low'>('low');
}
