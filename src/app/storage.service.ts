import { Injectable } from '@angular/core';

export interface RankingEntry {
  name: string;
  score: number;
  distance: number;
  fish: number;
}

@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly bestScoreKey = 'cat-tower-best-score';
  private readonly playerNameKey = 'cat-tower-player-name';
  private readonly rankingKey = 'cat-tower-ranking';

  getBestScore(): number {
    return Number(localStorage.getItem(this.bestScoreKey) ?? '0');
  }

  setBestScore(score: number): void {
    localStorage.setItem(this.bestScoreKey, String(score));
  }

  getPlayerName(): string {
    return localStorage.getItem(this.playerNameKey) ?? 'Player';
  }

  setPlayerName(name: string): void {
    localStorage.setItem(this.playerNameKey, name);
  }

  getRanking(): RankingEntry[] {
    try {
      const raw = localStorage.getItem(this.rankingKey);
      if (!raw) {
        return [];
      }

      const parsed = JSON.parse(raw) as RankingEntry[];
      return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
    } catch {
      return [];
    }
  }

  pushRanking(entry: RankingEntry): RankingEntry[] {
    const ranking = [...this.getRanking(), entry]
      .sort((left, right) => right.score - left.score || right.distance - left.distance)
      .slice(0, 5);

    localStorage.setItem(this.rankingKey, JSON.stringify(ranking));
    return ranking;
  }
}
