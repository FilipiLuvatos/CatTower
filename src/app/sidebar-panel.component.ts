import { CommonModule } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RankingEntry } from './storage.service';

@Component({
  selector: 'app-sidebar-panel',
  imports: [CommonModule, FormsModule],
  templateUrl: './sidebar-panel.component.html',
  styleUrl: './sidebar-panel.component.scss',
})
export class SidebarPanelComponent {
  score = input.required<number>();
  bestScore = input.required<number>();
  distance = input.required<number>();
  combo = input.required<number>();
  districtLabel = input.required<string>();
  fishCaught = input.required<number>();
  energy = input.required<number>();
  playerName = input.required<string>();
  audioEnabled = input.required<boolean>();
  ranking = input.required<RankingEntry[]>();

  playerNameChange = output<string>();
  saveName = output<void>();
}
