import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { FavoritesStore } from '../../state/favorites.store';
import { FavoriteButton } from './favorite-button';

describe('FavoriteButton', () => {
  beforeEach(() => localStorage.clear());

  it('reflects the state and toggles the store on click', () => {
    const fixture = TestBed.createComponent(FavoriteButton);
    fixture.componentRef.setInput('slug', 'taipei');
    fixture.componentRef.setInput('name', 'Taipei');
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.type).toBe('button');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.getAttribute('aria-label')).toContain('Add Taipei');

    button.click();
    fixture.detectChanges();
    expect(TestBed.inject(FavoritesStore).isFavorite('taipei')).toBe(true);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.getAttribute('aria-label')).toContain('Remove Taipei');
  });
});
