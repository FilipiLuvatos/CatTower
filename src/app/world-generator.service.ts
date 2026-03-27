import { Injectable } from '@angular/core';
import { Building, Obstacle, ObstacleKind, Pickup, PickupKind } from './game.models';

@Injectable({ providedIn: 'root' })
export class WorldGeneratorService {
  private pickupId = 0;
  private obstacleId = 0;
  private readonly palette = ['#314b77', '#42658f', '#5c7c99', '#7f5977', '#5b4d7a'];

  reset(): void {
    this.pickupId = 0;
    this.obstacleId = 0;
  }

  createStartingBuildings(): Building[] {
    const base = [
      { x: 80, width: 220, height: 118, windows: 8, color: '#314b77' },
      { x: 380, width: 180, height: 168, windows: 10, color: '#5c7c99' },
      { x: 640, width: 210, height: 142, windows: 8, color: '#7f5977' },
      { x: 930, width: 200, height: 194, windows: 12, color: '#42658f' },
      { x: 1200, width: 220, height: 162, windows: 10, color: '#5b4d7a' },
    ];

    return base.map((building) => ({ ...building, passed: false }));
  }

  createSeedPickups(buildings: Building[]): Pickup[] {
    return [this.createPickup(buildings[1], 'fish'), this.createPickup(buildings[3], 'boost')];
  }

  createSeedObstacles(buildings: Building[]): Obstacle[] {
    return [this.createObstacle(buildings[2], 'vent', 0.26), this.createObstacle(buildings[4], 'tank', 0.62)];
  }

  extendBuildings(lastBuilding: Building, cameraX: number, sceneWidth: number, score: number): Building[] {
    const created: Building[] = [];
    let current = lastBuilding;

    while (current.x + current.width < cameraX + sceneWidth + 460) {
      const pressure = Math.min(1, score / 40);
      const width = this.randomBetween(150 - Math.round(pressure * 18), 240 - Math.round(pressure * 24));
      const gap = this.randomBetween(72 + Math.round(pressure * 12), 152 + Math.round(pressure * 42));
      const heightShift = this.randomBetween(-54, 58);
      const height = this.clamp(current.height + heightShift, 110, 276);

      current = {
        x: current.x + current.width + gap,
        width,
        height,
        windows: Math.max(6, Math.floor(width / 22)),
        color: this.palette[this.randomBetween(0, this.palette.length - 1)],
        passed: false,
      };

      created.push(current);
    }

    return created;
  }

  maybeCreatePickups(building: Building, score: number): Pickup[] {
    const created: Pickup[] = [];
    const pressure = Math.min(1, score / 40);

    if (Math.random() < 0.55) {
      created.push(this.createPickup(building, 'fish'));
    }

    if (Math.random() < 0.15 + pressure * 0.2) {
      created.push(this.createPickup(building, 'boost'));
    }

    return created;
  }

  maybeCreateObstacle(building: Building, score: number): Obstacle[] {
    const pressure = Math.min(1, score / 40);
    if (Math.random() < 0.26 + pressure * 0.26) {
      return [this.createRandomObstacle(building)];
    }

    return [];
  }

  private createPickup(building: Building, kind: PickupKind): Pickup {
    const xOffset = kind === 'fish' ? building.width * 0.5 - 12 : building.width * 0.72 - 12;
    const yOffset = kind === 'fish' ? 34 : 48;

    return {
      id: ++this.pickupId,
      x: building.x + xOffset,
      y: building.height + yOffset,
      kind,
      collected: false,
      bob: Math.random() * Math.PI * 2,
    };
  }

  private createRandomObstacle(building: Building): Obstacle {
    const kinds: ObstacleKind[] = ['tank', 'sign', 'vent'];
    const kind = kinds[this.randomBetween(0, kinds.length - 1)];
    const position = this.randomBetween(24, 72) / 100;
    return this.createObstacle(building, kind, position);
  }

  private createObstacle(building: Building, kind: ObstacleKind, position: number): Obstacle {
    const width = kind === 'tank' ? 42 : kind === 'sign' ? 28 : 34;
    const height = kind === 'tank' ? 42 : kind === 'sign' ? 46 : 24;
    const clampedPosition = this.clamp(position, 0.18, 0.78);

    return {
      id: ++this.obstacleId,
      x: building.x + building.width * clampedPosition - width / 2,
      y: building.height,
      width,
      height,
      kind,
    };
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
  }

  private randomBetween(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
}
