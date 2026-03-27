export type GameState = 'ready' | 'playing' | 'gameover';
export type PickupKind = 'fish' | 'boost';
export type ObstacleKind = 'tank' | 'sign' | 'vent';

export interface Building {
  x: number;
  width: number;
  height: number;
  windows: number;
  color: string;
  passed: boolean;
}

export interface Pickup {
  id: number;
  x: number;
  y: number;
  kind: PickupKind;
  collected: boolean;
  bob: number;
}

export interface Obstacle {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: ObstacleKind;
}
