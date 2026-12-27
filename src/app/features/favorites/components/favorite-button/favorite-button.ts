import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { FavoritesStore } from '../../state/favorites.store';

@Component({
  selector: 'app-favorite-button',
  templateUrl: './favorite-button.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FavoriteButton {
  private readonly store = inject(FavoritesStore);

  readonly slug = input.required<string>();
  readonly name = input.required<string>();

  protected readonly active = computed(() => this.store.isFavorite(this.slug()));
  protected readonly label = computed(() =>
    this.active()
      ? $localize`:@@favorites.button.remove:Remove ${this.name()}:name: from favorites`
      : $localize`:@@favorites.button.add:Add ${this.name()}:name: to favorites`,
  );

  protected toggle(): void {
    this.store.toggle(this.slug());
  }
}
