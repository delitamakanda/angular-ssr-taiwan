import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ItineraryStore } from '../../state/itinerary.store';

@Component({
  selector: 'app-add-to-itinerary-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div aria-live="polite">
      <button
        type="button"
        class="inline-flex min-h-11 items-center justify-center rounded-md border border-blue-700 px-4 text-sm font-semibold text-blue-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 aria-disabled:cursor-default aria-disabled:border-gray-400 aria-disabled:bg-gray-100 aria-disabled:text-gray-700"
        [attr.aria-disabled]="planned() ? 'true' : null"
        (click)="add()"
      >
        @if (planned()) {
          <span i18n="@@planner.button.planned">Already in the itinerary</span>
        } @else {
          <span i18n="@@planner.button.add">Add to my itinerary</span>
        }
        <span class="sr-only">: {{ name() }}</span>
      </button>
    </div>
  `,
})
export class AddToItineraryButton {
  private readonly itinerary = inject(ItineraryStore);

  readonly destinationSlug = input.required<string>();
  readonly name = input.required<string>();

  protected readonly planned = computed(() => this.itinerary.isPlanned(this.destinationSlug()));

  protected add(): void {
    if (!this.planned()) {
      this.itinerary.addDestination(this.destinationSlug());
    }
  }
}
