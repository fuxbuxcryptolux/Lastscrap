import { ThrowableType, TurretTier, WeaponId } from "./weapons";

export type Vec2 = { x: number; y: number };

export type Entity = {
  id: number;
  pos: Vec2;
  vel: Vec2;
  radius: number;
};

export type Zombie = Entity & {
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  reward: number;
  hitFlash: number;
};

export type Bullet = Entity & {
  ttl: number;
  damage: number;
  weapon: WeaponId;
  pierceLeft: number;
  aoeRadius: number;
  aoeDamage: number;
  fromTurret: boolean;
  hitIds: Record<number, true>; // set of zombie ids already hit (for pierce)
};

export type Scrap = Entity & {
  value: number;
  ttl: number;
};

export type Particle = {
  id: number;
  pos: Vec2;
  vel: Vec2;
  ttl: number;
  maxTtl: number;
  color: string;
  size: number;
};

export type Explosion = {
  id: number;
  pos: Vec2;
  radius: number;
  ttl: number;
  maxTtl: number;
  color: string;
};

export type Grenade = {
  id: number;
  type: ThrowableType; // grenade or sticky
  pos: Vec2;
  vel: Vec2;
  fuse: number; // seconds remaining
  stuckTo: number | null; // zombie id if sticky has attached
  stuckOffset: Vec2 | null;
  damage: number;
  radius: number;
};

export type Mine = {
  id: number;
  pos: Vec2;
  armTime: number; // seconds until armed
  damage: number;
  radius: number;
};

export type Turret = {
  id: number;
  tier: TurretTier;
  pos: Vec2;
  hp: number;
  maxHp: number;
  fireCd: number;
  facing: number;
  damage: number;
  fireRate: number;
  range: number;
};

export type Upgrades = {
  attack: number;
  health: number;
  armor: number;
  rigPlating: number;
  ammoCap: number;
  ammoRegen: number;
  moveSpeed: number;
  pickupRadius: number;
};

export const UPGRADE_KEYS: (keyof Upgrades)[] = [
  "attack",
  "health",
  "armor",
  "ammoCap",
  "ammoRegen",
  "rigPlating",
  "moveSpeed",
  "pickupRadius",
];

export type GameStatus = "playing" | "paused" | "shop" | "gameover" | "waveclear";
