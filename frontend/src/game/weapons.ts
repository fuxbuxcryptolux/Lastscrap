// LAST SCRAP — arsenal definitions
// Weapons, throwables, turrets. Per-weapon upgrades (damage scaling, attachments)
// are deferred — for now, the global ATTACK / AMMO_CAP / RELOAD SPEED upgrades
// scale every weapon equally.

export type WeaponId =
  | "pistol"
  | "smg"
  | "ar"
  | "lrg"
  | "laser"
  | "launcher"
  | "gatling"
  | "rpg";

export type Weapon = {
  id: WeaponId;
  name: string;
  short: string;
  cost: number;
  unlockWave: number; // requires this many waves cleared in the run
  damage: number;
  tapInterval: number; // s between semi-auto shots
  autoInterval: number; // s between full-auto shots (0 = no auto)
  magSize: number;
  reloadRate: number; // rounds/sec base while reloading
  pellets: number; // shots fired per trigger pull
  spreadDeg: number;
  pierce: number; // # of zombies bullet passes through
  aoeRadius: number; // 0 = no explosion
  aoeDamage: number;
  projectileSpeed: number;
  bulletColor: string;
  bulletSize: number;
  description: string;
};

export const WEAPONS: Record<WeaponId, Weapon> = {
  pistol: {
    id: "pistol", name: "PISTOL", short: "PSL", cost: 0, unlockWave: 0,
    damage: 12, tapInterval: 0.30, autoInterval: 0.12, magSize: 12, reloadRate: 8,
    pellets: 1, spreadDeg: 0, pierce: 0, aoeRadius: 0, aoeDamage: 0,
    projectileSpeed: 540, bulletColor: "#FFEFA8", bulletSize: 4,
    description: "Reliable sidearm. Decent accuracy.",
  },
  smg: {
    id: "smg", name: "SMG", short: "SMG", cost: 35, unlockWave: 2,
    damage: 7, tapInterval: 0.20, autoInterval: 0.06, magSize: 28, reloadRate: 14,
    pellets: 1, spreadDeg: 6, pierce: 0, aoeRadius: 0, aoeDamage: 0,
    projectileSpeed: 540, bulletColor: "#FFEFA8", bulletSize: 4,
    description: "High RPS, low damage, light spread.",
  },
  ar: {
    id: "ar", name: "ASSAULT RIFLE", short: "AR", cost: 75, unlockWave: 3,
    damage: 14, tapInterval: 0.22, autoInterval: 0.09, magSize: 30, reloadRate: 12,
    pellets: 1, spreadDeg: 2.5, pierce: 0, aoeRadius: 0, aoeDamage: 0,
    projectileSpeed: 600, bulletColor: "#FFEFA8", bulletSize: 4,
    description: "Balanced full-auto rifle.",
  },
  lrg: {
    id: "lrg", name: "LONG-RANGE RIFLE", short: "LRG", cost: 130, unlockWave: 5,
    damage: 55, tapInterval: 0.85, autoInterval: 0, magSize: 5, reloadRate: 2.5,
    pellets: 1, spreadDeg: 0, pierce: 3, aoeRadius: 0, aoeDamage: 0,
    projectileSpeed: 900, bulletColor: "#39FF14", bulletSize: 5,
    description: "Sniper-grade. Pierces 3 targets.",
  },
  laser: {
    id: "laser", name: "LASER RIFLE", short: "LSR", cost: 180, unlockWave: 7,
    damage: 22, tapInterval: 0.18, autoInterval: 0.14, magSize: 24, reloadRate: 7,
    pellets: 1, spreadDeg: 0, pierce: 2, aoeRadius: 0, aoeDamage: 0,
    projectileSpeed: 1100, bulletColor: "#FF2A95", bulletSize: 5,
    description: "Piercing energy beams. No spread.",
  },
  launcher: {
    id: "launcher", name: "GRENADE LAUNCHER", short: "GRL", cost: 220, unlockWave: 8,
    damage: 25, tapInterval: 0.55, autoInterval: 0, magSize: 4, reloadRate: 1.2,
    pellets: 1, spreadDeg: 0, pierce: 0, aoeRadius: 75, aoeDamage: 55,
    projectileSpeed: 460, bulletColor: "#F39C12", bulletSize: 8,
    description: "Explosive shells. 75px AoE.",
  },
  gatling: {
    id: "gatling", name: "GATLING GUN", short: "GAT", cost: 280, unlockWave: 10,
    damage: 9, tapInterval: 0.10, autoInterval: 0.045, magSize: 80, reloadRate: 22,
    pellets: 1, spreadDeg: 5, pierce: 0, aoeRadius: 0, aoeDamage: 0,
    projectileSpeed: 620, bulletColor: "#FFEFA8", bulletSize: 4,
    description: "Sustained fire, massive mag.",
  },
  rpg: {
    id: "rpg", name: "RPG", short: "RPG", cost: 380, unlockWave: 12,
    damage: 0, tapInterval: 0.9, autoInterval: 0, magSize: 1, reloadRate: 0.5,
    pellets: 1, spreadDeg: 0, pierce: 0, aoeRadius: 120, aoeDamage: 140,
    projectileSpeed: 380, bulletColor: "#FF2A2A", bulletSize: 10,
    description: "Devastating single-shot AoE rocket.",
  },
};

export const WEAPON_ORDER: WeaponId[] = [
  "pistol", "smg", "ar", "lrg", "laser", "launcher", "gatling", "rpg",
];

// --- Throwables ---
export type ThrowableType = "grenade" | "sticky" | "mine";

export type ThrowableDef = {
  id: ThrowableType;
  name: string;
  short: string;
  cost: number;
  unlockWave: number;
  damage: number;
  radius: number;
  fuseTime: number;
  description: string;
};

export const THROWABLES: Record<ThrowableType, ThrowableDef> = {
  grenade: {
    id: "grenade", name: "GRENADE", short: "GRN",
    cost: 8, unlockWave: 1, damage: 70, radius: 85, fuseTime: 1.6,
    description: "Lobs forward. 1.6s fuse. 85px AoE.",
  },
  sticky: {
    id: "sticky", name: "STICKY GRENADE", short: "STK",
    cost: 15, unlockWave: 4, damage: 110, radius: 70, fuseTime: 1.8,
    description: "Sticks to first zombie hit.",
  },
  mine: {
    id: "mine", name: "PROXIMITY MINE", short: "MIN",
    cost: 20, unlockWave: 4, damage: 130, radius: 80, fuseTime: 0.6,
    description: "Drops at your feet. Trips on contact.",
  },
};

export const THROWABLE_ORDER: ThrowableType[] = ["grenade", "sticky", "mine"];

// --- Turrets ---
export type TurretTier = 1 | 2 | 3;

export type TurretDef = {
  tier: TurretTier;
  name: string;
  short: string;
  cost: number;
  unlockWave: number;
  damage: number;
  fireRate: number; // shots/sec
  range: number;
  maxHp: number;
  description: string;
};

export const TURRETS: Record<TurretTier, TurretDef> = {
  1: {
    tier: 1, name: "AUTO-TURRET MK1", short: "T1",
    cost: 150, unlockWave: 5, damage: 9, fireRate: 2.5, range: 280, maxHp: 90,
    description: "Stationary auto-defender.",
  },
  2: {
    tier: 2, name: "AUTO-TURRET MK2", short: "T2",
    cost: 320, unlockWave: 9, damage: 16, fireRate: 3.2, range: 320, maxHp: 170,
    description: "Upgraded plating + harder rounds.",
  },
  3: {
    tier: 3, name: "AUTO-TURRET MK3", short: "T3",
    cost: 600, unlockWave: 14, damage: 26, fireRate: 4.0, range: 380, maxHp: 280,
    description: "Top-tier sentry. Use wisely.",
  },
};

export const TURRET_ORDER: TurretTier[] = [1, 2, 3];
export const MAX_PLACED_TURRETS = 4;
