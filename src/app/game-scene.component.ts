import { CommonModule } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { Building, GameState, Obstacle, Pickup, PickupKind } from './game.models';

@Component({
  selector: 'app-game-scene',
  imports: [CommonModule],
  templateUrl: './game-scene.component.html',
  styleUrl: './game-scene.component.scss',
})
export class GameSceneComponent {
  state = input.required<GameState>();
  gameOverReason = input.required<string>();
  currentSpeed = input.required<number>();
  boostSeconds = input.required<number>();
  score = input.required<number>();
  combo = input.required<number>();
  bestScore = input.required<number>();
  playerName = input.required<string>();
  distance = input.required<number>();
  fishCaught = input.required<number>();
  buildings = input.required<Building[]>();
  pickups = input.required<Pickup[]>();
  obstacles = input.required<Obstacle[]>();
  cameraX = input.required<number>();
  catX = input.required<number>();
  catY = input.required<number>();
  now = input.required<number>();
  grounded = input.required<boolean>();
  roofY = input.required<number>();

  action = output<void>();

  trackBuilding(_: number, building: Building): number {
    return building.x;
  }

  trackPickup(_: number, pickup: Pickup): number {
    return pickup.id;
  }

  trackObstacle(_: number, obstacle: Obstacle): number {
    return obstacle.id;
  }

  buildingStyle(building: Building): Record<string, string> {
    return {
      left: `${building.x - this.cameraX()}px`,
      width: `${building.width}px`,
      height: `${building.height}px`,
      background: `linear-gradient(180deg, ${building.color}, #1d263f)`,
    };
  }

  roofStyle(building: Building): Record<string, string> {
    return {
      left: `${building.x - this.cameraX() - 4}px`,
      width: `${building.width + 8}px`,
      bottom: `${building.height - 8}px`,
    };
  }

  pickupStyle(pickup: Pickup): Record<string, string> {
    const bobOffset = Math.sin(this.now() / 180 + pickup.bob) * 8;
    return {
      left: `${pickup.x - this.cameraX()}px`,
      bottom: `${pickup.y + bobOffset}px`,
    };
  }

  obstacleStyle(obstacle: Obstacle): Record<string, string> {
    return {
      left: `${obstacle.x - this.cameraX()}px`,
      bottom: `${obstacle.y}px`,
      width: `${obstacle.width}px`,
      height: `${obstacle.height}px`,
    };
  }

  catStyle(): Record<string, string> {
    return {
      left: `${this.catX() - this.cameraX()}px`,
      bottom: `${this.catY()}px`,
    };
  }

  shadowStyle(): Record<string, string> {
    return {
      left: `${this.catX() - this.cameraX() + 5}px`,
      bottom: `${this.roofY() - 8}px`,
      transform: `scale(${this.grounded() ? 1 : 0.72})`,
      opacity: this.grounded() ? '0.24' : '0.12',
    };
  }

  windowArray(count: number): number[] {
    return Array.from({ length: count }, (_, index) => index);
  }

  pickupIcon(kind: PickupKind): string {
    return kind === 'fish' ? 'F' : 'B';
  }
}
