import { CommonModule } from '@angular/common';
import { Component, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { GameSceneComponent } from './game-scene.component';
import { GameService } from './game.service';
import { SidebarPanelComponent } from './sidebar-panel.component';

@Component({
  selector: 'app-root',
  imports: [CommonModule, SidebarPanelComponent, GameSceneComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit, OnDestroy {
  readonly game = inject(GameService);

  ngOnInit(): void {
    this.game.init();
  }

  ngOnDestroy(): void {
    this.game.destroy();
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
      event.preventDefault();
      this.game.handleAction();
    }
  }
}
