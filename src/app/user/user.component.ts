import { Component } from '@angular/core';
import { UserService } from './user.service';
import { CommonModule } from '@angular/common';
import { STORE_ITEMS } from '../store/store.catalog';

@Component({
  selector: 'app-user',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './user.component.html',
  styleUrls: ['./user.component.scss']
})
export class UserComponent {
  readonly user$: UserService['currentUser$'];
  readonly loading$: UserService['loading$'];
  readonly error$: UserService['error$'];

  constructor(private readonly userService: UserService) {
    this.user$ = this.userService.currentUser$;
    this.loading$ = this.userService.loading$;
    this.error$ = this.userService.error$;
  }

  getStoreItemName(id: string): string {
    return STORE_ITEMS.find(item => item.id === id)?.name ?? id;
  }

  getStoreItemPreview(id: string): string {
    return STORE_ITEMS.find(item => item.id === id)?.previewClass ?? '';
  }

  getWinRate(wins: number, gamesPlayed: number): number {
    return gamesPlayed === 0 ? 0 : wins / gamesPlayed * 100;
  }

  getInitial(name: string): string {
    return name.trim().charAt(0).toLocaleUpperCase('hu-HU') || 'J';
  }
}
