
export enum Era {
  PREHISTORIC = 'PREHISTORIC',
  MEDIEVAL = 'MEDIEVAL',
  MODERN = 'MODERN',
  FUTURE = 'FUTURE'
}

export enum WeaponType {
  MELEE = 'MELEE',
  PROJECTILE = 'PROJECTILE',
  RAPID = 'RAPID'
}

export interface Weapon {
  id: string;
  name: string;
  era: Era;
  type: WeaponType;
  damage: number;
  cooldown: number;
  projectileSpeed?: number;
  color: string;
}

export interface Position {
  x: number;
  y: number;
}

export interface Entity {
  id: string;
  pos: Position;
  radius: number;
  health: number;
  maxHealth: number;
  color: string;
  name: string;
}

export interface Player extends Entity {
  inventory: Weapon[];
  equippedIndex: number;
  score: number;
  isBot: boolean;
  angle: number;
}

export interface Projectile {
  id: string;
  pos: Position;
  velocity: Position;
  damage: number;
  ownerId: string;
  color: string;
  era: Era;
  weaponId: string;
}

export interface GameState {
  players: Player[];
  projectiles: Projectile[];
  currentEra: Era;
  timeToNextEra: number;
  zoneRadius: number;
  isGameOver: boolean;
  winner: string | null;
}
