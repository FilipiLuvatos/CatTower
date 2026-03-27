import { Injectable } from '@angular/core';
import { AudioService } from './audio.service';
import { Building, GameState, Obstacle, ObstacleKind, Pickup, PickupKind } from './game.models';
import { RankingEntry, StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class GameService {
  readonly sceneWidth = 960;
  readonly catWidth = 54;
  readonly catHeight = 54;
  readonly gravity = 1580;
  readonly jumpForce = 690;
  readonly baseSpeed = 246;

  state: GameState = 'ready';
  score = 0;
  bestScore = 0;
  distance = 0;
  combo = 0;
  fishCaught = 0;
  energy = 100;
  gameOverReason = 'Voce caiu entre os predios.';
  playerName = 'Player';
  ranking: RankingEntry[] = [];
  audioEnabled = true;

  catX = 180;
  catY = 0;
  catVelocityY = 0;
  cameraX = 0;
  boostUntil = 0;

  buildings: Building[] = [];
  pickups: Pickup[] = [];
  obstacles: Obstacle[] = [];

  private loopId: ReturnType<typeof setInterval> | null = null;
  private pickupId = 0;
  private obstacleId = 0;
  private buildingsSinceLastPickup = 0;
  private now = 0;
  private readonly palette = ['#314b77', '#42658f', '#5c7c99', '#7f5977', '#5b4d7a'];

  constructor(
    private readonly audio: AudioService,
    private readonly storage: StorageService,
  ) {}

  get currentSpeed(): number {
    const pace = Math.min(140, this.distance * 0.12 + this.score * 2.4);
    const boost = this.isBoostActive() ? 64 : 0;
    return this.baseSpeed + pace + boost;
  }

  get districtLabel(): string {
    if (this.score >= 40) {
      return 'Skyline maximo';
    }
    if (this.score >= 25) {
      return 'Centro vertical';
    }
    if (this.score >= 12) {
      return 'Bairro alto';
    }
    return 'Inicio da rota';
  }

  get boostSeconds(): number {
    return Math.max(0, Math.ceil((this.boostUntil - this.now) / 1000));
  }

  get nowValue(): number {
    return this.now;
  }

  get isGrounded(): boolean {
    return this.isCatGrounded();
  }

  get currentRoofY(): number {
    return this.getCurrentRoofY();
  }

  init(): void {
    this.bestScore = this.storage.getBestScore();
    this.playerName = this.storage.getPlayerName();
    this.ranking = this.storage.getRanking();
    this.audioEnabled = this.audio.isEnabled;
    this.resetGame();
  }

  destroy(): void {
    this.stopLoop();
  }

  handleAction(): void {
    this.audio.unlock();
    this.audioEnabled = this.audio.isEnabled;

    if (this.state === 'ready') {
      this.startGame();
      return;
    }

    if (this.state === 'gameover') {
      this.resetGame();
      this.startGame();
      return;
    }

    if (this.isCatGrounded()) {
      this.catVelocityY = -this.jumpForce;
      this.energy = Math.max(0, this.energy - 4);
      this.audio.playTone(420, 0.06, 'square', 0.02);
      this.audio.playTone(620, 0.08, 'triangle', 0.015, 0.03);
      this.audioEnabled = this.audio.isEnabled;
    }
  }

  savePlayerName(): void {
    const sanitized = this.playerName.trim().slice(0, 14);
    this.playerName = sanitized || 'Player';
    this.storage.setPlayerName(this.playerName);
  }

  setPlayerName(name: string): void {
    this.playerName = name;
  }

  private startGame(): void {
    if (this.state === 'playing') {
      return;
    }

    this.state = 'playing';
    this.stopLoop();
    this.loopId = setInterval(() => this.tick(1 / 60), 1000 / 60);
  }

  private stopLoop(): void {
    if (this.loopId) {
      clearInterval(this.loopId);
      this.loopId = null;
    }
  }

  private resetGame(): void {
    this.stopLoop();
    this.state = 'ready';
    this.score = 0;
    this.distance = 0;
    this.combo = 0;
    this.fishCaught = 0;
    this.energy = 100;
    this.gameOverReason = 'Voce caiu entre os predios.';
    this.cameraX = 0;
    this.catX = 180;
    this.catY = 0;
    this.catVelocityY = 0;
    this.boostUntil = 0;
    this.now = 0;
    this.pickupId = 0;
    this.obstacleId = 0;
    this.buildingsSinceLastPickup = 0;
    this.buildings = this.createStartingBuildings();
    this.pickups = [];
    this.obstacles = [];
    this.seedStartingWorld();
    this.catY = this.getCurrentRoofY();
  }

  private tick(deltaTime: number): void {
    this.now += deltaTime * 1000;
    this.catX += this.currentSpeed * deltaTime;
    this.distance = Math.max(0, Math.floor((this.catX - 180) / 10));
    this.catVelocityY += this.gravity * deltaTime;
    const previousY = this.catY;
    this.catY -= this.catVelocityY * deltaTime;

    const landing = this.findLandingBuilding(previousY);
    if (landing) {
      this.catY = landing.height;
      this.catVelocityY = 0;
      this.energy = Math.min(100, this.energy + 0.4);
    }

    this.collectPickups();

    if (this.hitBuildingWall()) {
      this.gameOver('Voce bateu na lateral de um predio.');
      return;
    }

    if (this.hitObstacle()) {
      this.gameOver('Voce acertou um obstaculo no telhado.');
      return;
    }

    if (this.catY < -120) {
      this.gameOver('Voce caiu entre os predios.');
      return;
    }

    this.cameraX = Math.max(0, this.catX - 220);
    this.markPassedBuildings();
    this.extendBuildings();
    this.trimWorld();
  }

  private createStartingBuildings(): Building[] {
    const base = [
      { x: 80, width: 220, height: 118, windows: 8, color: '#314b77' },
      { x: 380, width: 180, height: 168, windows: 10, color: '#5c7c99' },
      { x: 640, width: 210, height: 142, windows: 8, color: '#7f5977' },
      { x: 930, width: 200, height: 194, windows: 12, color: '#42658f' },
      { x: 1200, width: 220, height: 162, windows: 10, color: '#5b4d7a' },
    ];

    return base.map((building) => ({ ...building, passed: false }));
  }

  private seedStartingWorld(): void {
    this.createPickup(this.buildings[1], 'fish');
    this.createPickup(this.buildings[3], 'boost');
    this.createObstacle(this.buildings[2], 'vent', 0.26);
    this.createObstacle(this.buildings[4], 'tank', 0.62);
  }

  private extendBuildings(): void {
    let lastBuilding = this.buildings[this.buildings.length - 1];

    while (lastBuilding.x + lastBuilding.width < this.cameraX + this.sceneWidth + 460) {
      const pressure = Math.min(1, this.score / 40);
      const width = this.randomBetween(150 - Math.round(pressure * 18), 240 - Math.round(pressure * 24));
      const gap = this.randomBetween(72 + Math.round(pressure * 12), 152 + Math.round(pressure * 42));
      const heightShift = this.randomBetween(-54, 58);
      const height = this.clamp(lastBuilding.height + heightShift, 110, 276);
      const building: Building = {
        x: lastBuilding.x + lastBuilding.width + gap,
        width,
        height,
        windows: Math.max(6, Math.floor(width / 22)),
        color: this.palette[this.randomBetween(0, this.palette.length - 1)],
        passed: false,
      };

      this.buildings.push(building);

      if (Math.random() < 0.55) {
        this.createPickup(building, 'fish');
      }

      if (Math.random() < 0.15 + pressure * 0.2) {
        this.createPickup(building, 'boost');
      }

      if (Math.random() < 0.26 + pressure * 0.26) {
        this.createRandomObstacle(building);
      }

      lastBuilding = building;
    }
  }

  private trimWorld(): void {
    this.buildings = this.buildings.filter((building) => building.x + building.width > this.cameraX - 320);
    this.pickups = this.pickups.filter((pickup) => !pickup.collected && pickup.x > this.cameraX - 220);
    this.obstacles = this.obstacles.filter((obstacle) => obstacle.x + obstacle.width > this.cameraX - 220);
  }

  private markPassedBuildings(): void {
    const catFront = this.catX + this.catWidth;

    for (const building of this.buildings) {
      if (!building.passed && catFront > building.x + building.width) {
        building.passed = true;
        this.score += 1;
        this.buildingsSinceLastPickup += 1;
        this.energy = Math.max(20, this.energy - 1.4);

        if (this.buildingsSinceLastPickup >= 4) {
          this.combo = 0;
        }

        if (this.score > this.bestScore) {
          this.bestScore = this.score;
          this.storage.setBestScore(this.bestScore);
        }
      }
    }
  }

  private collectPickups(): void {
    const catLeft = this.catX + 6;
    const catRight = this.catX + this.catWidth - 6;
    const catBottom = this.catY + 8;
    const catTop = this.catY + this.catHeight;

    for (const pickup of this.pickups) {
      if (pickup.collected) {
        continue;
      }

      const pickupLeft = pickup.x;
      const pickupRight = pickup.x + 24;
      const pickupBottom = pickup.y;
      const pickupTop = pickup.y + 24;
      const overlaps =
        catRight > pickupLeft &&
        catLeft < pickupRight &&
        catTop > pickupBottom &&
        catBottom < pickupTop;

      if (!overlaps) {
        continue;
      }

      pickup.collected = true;
      this.buildingsSinceLastPickup = 0;

      if (pickup.kind === 'fish') {
        this.combo += 1;
        this.fishCaught += 1;
        this.score += 2;
        this.energy = Math.min(100, this.energy + 10);
        this.audio.playTone(740, 0.07, 'triangle', 0.03);

        if (this.combo > 0 && this.combo % 3 === 0) {
          this.score += 2;
          this.audio.playTone(880, 0.09, 'square', 0.025, 0.02);
        }
      } else {
        this.boostUntil = Math.max(this.boostUntil, this.now + 4000);
        this.energy = Math.min(100, this.energy + 14);
        this.audio.playTone(320, 0.08, 'sawtooth', 0.03);
        this.audio.playTone(510, 0.1, 'triangle', 0.02, 0.03);
      }

      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        this.storage.setBestScore(this.bestScore);
      }
    }
  }

  private createPickup(building: Building, kind: PickupKind): void {
    const xOffset = kind === 'fish' ? building.width * 0.5 - 12 : building.width * 0.72 - 12;
    const yOffset = kind === 'fish' ? 34 : 48;

    this.pickups.push({
      id: ++this.pickupId,
      x: building.x + xOffset,
      y: building.height + yOffset,
      kind,
      collected: false,
      bob: Math.random() * Math.PI * 2,
    });
  }

  private createRandomObstacle(building: Building): void {
    const kinds: ObstacleKind[] = ['tank', 'sign', 'vent'];
    const kind = kinds[this.randomBetween(0, kinds.length - 1)];
    const position = this.randomBetween(24, 72) / 100;
    this.createObstacle(building, kind, position);
  }

  private createObstacle(building: Building, kind: ObstacleKind, position: number): void {
    const width = kind === 'tank' ? 42 : kind === 'sign' ? 28 : 34;
    const height = kind === 'tank' ? 42 : kind === 'sign' ? 46 : 24;
    const clampedPosition = this.clamp(position, 0.18, 0.78);

    this.obstacles.push({
      id: ++this.obstacleId,
      x: building.x + building.width * clampedPosition - width / 2,
      y: building.height,
      width,
      height,
      kind,
    });
  }

  private findLandingBuilding(previousY: number): Building | null {
    const catLeft = this.catX + 8;
    const catRight = this.catX + this.catWidth - 8;

    for (const building of this.buildings) {
      const roofY = building.height;
      const overlapsHorizontally = catRight > building.x && catLeft < building.x + building.width;
      const wasAboveRoof = previousY >= roofY;
      const crossedRoof = this.catY <= roofY;

      if (overlapsHorizontally && this.catVelocityY >= 0 && wasAboveRoof && crossedRoof) {
        return building;
      }
    }

    return null;
  }

  private hitBuildingWall(): boolean {
    const catLeft = this.catX + 10;
    const catRight = this.catX + this.catWidth - 10;
    const catBottom = this.catY;
    const catTop = this.catY + this.catHeight - 8;

    return this.buildings.some((building) => {
      const roofY = building.height;
      const overlapsHorizontally = catRight > building.x && catLeft < building.x + building.width;
      const overlapsVertically = catBottom < roofY - 4 && catTop > 0;
      return overlapsHorizontally && overlapsVertically;
    });
  }

  private hitObstacle(): boolean {
    const catLeft = this.catX + 8;
    const catRight = this.catX + this.catWidth - 8;
    const catBottom = this.catY + 2;
    const catTop = this.catY + this.catHeight - 4;

    return this.obstacles.some((obstacle) => {
      const obstacleLeft = obstacle.x;
      const obstacleRight = obstacle.x + obstacle.width;
      const obstacleBottom = obstacle.y;
      const obstacleTop = obstacle.y + obstacle.height;

      return (
        catRight > obstacleLeft &&
        catLeft < obstacleRight &&
        catTop > obstacleBottom &&
        catBottom < obstacleTop
      );
    });
  }

  private getCurrentRoofY(): number {
    const support = this.buildings.find((building) => {
      const catCenter = this.catX + this.catWidth / 2;
      return catCenter >= building.x && catCenter <= building.x + building.width;
    });

    return support?.height ?? -200;
  }

  private isCatGrounded(): boolean {
    return Math.abs(this.catY - this.getCurrentRoofY()) < 2 && Math.abs(this.catVelocityY) < 20;
  }

  private isBoostActive(): boolean {
    return this.boostUntil > this.now;
  }

  private gameOver(reason: string): void {
    this.state = 'gameover';
    this.combo = 0;
    this.gameOverReason = reason;
    this.pushRanking();
    this.audio.playTone(220, 0.18, 'sawtooth', 0.04);
    this.audio.playTone(160, 0.24, 'triangle', 0.03, 0.08);
    this.audioEnabled = this.audio.isEnabled;
    this.stopLoop();
  }

  private pushRanking(): void {
    if (this.score <= 0) {
      return;
    }

    const entry: RankingEntry = {
      name: this.playerName.trim().slice(0, 14) || 'Player',
      score: this.score,
      distance: this.distance,
      fish: this.fishCaught,
    };

    this.ranking = this.storage.pushRanking(entry);
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
  }

  private randomBetween(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
}
