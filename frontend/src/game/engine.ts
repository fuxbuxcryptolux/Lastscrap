import {
  Bullet,
  Explosion,
  GameStatus,
  Grenade,
  Mine,
  Particle,
  Scrap,
  Turret,
  Upgrades,
  Vec2,
  Zombie,
} from "./types";
import {
  MAX_PLACED_TURRETS,
  THROWABLES,
  ThrowableType,
  TURRETS,
  TurretTier,
  Weapon,
  WeaponId,
  WEAPONS,
} from "./weapons";

export const BASE_UPGRADES: Upgrades = {
  attack: 1,
  health: 1,
  armor: 1,
  rigPlating: 1,
  ammoCap: 1,
  ammoRegen: 1,
  moveSpeed: 1,
  pickupRadius: 1,
};

export function upgradeValue(key: keyof Upgrades, level: number): number {
  switch (key) {
    case "attack":
      // Multiplier on weapon damage. Level 1 = 1.0×, +12% per level.
      return 1 + (level - 1) * 0.12;
    case "health":
      return 100 + (level - 1) * 25;
    case "armor":
      return Math.min(0.65, (level - 1) * 0.05);
    case "rigPlating":
      return 300 + (level - 1) * 80;
    case "ammoCap":
      // Bonus rounds added to current weapon's base magazine
      return (level - 1) * 4;
    case "ammoRegen":
      // Multiplier on reload rate, +15% per level above 1.
      return 1 + (level - 1) * 0.15;
    case "moveSpeed":
      return 150 + (level - 1) * 15;
    case "pickupRadius":
      return 60 + (level - 1) * 18;
  }
}

export function upgradeCost(key: keyof Upgrades, level: number): number {
  const base: Record<keyof Upgrades, number> = {
    attack: 18, health: 16, armor: 22, rigPlating: 20,
    ammoCap: 14, ammoRegen: 18, moveSpeed: 14, pickupRadius: 12,
  };
  return Math.round(base[key] * Math.pow(1.55, level - 1));
}

export const UPGRADE_META: Record<
  keyof Upgrades,
  { label: string; sub: string; icon: { family: string; name: string }; color: string }
> = {
  attack: { label: "ATTACK", sub: "Weapon damage ×", icon: { family: "MaterialCommunityIcons", name: "ammunition" }, color: "#FF2A2A" },
  health: { label: "HEALTH", sub: "Operator max HP", icon: { family: "FontAwesome5", name: "heartbeat" }, color: "#39FF14" },
  armor: { label: "ARMOR", sub: "Damage reduction", icon: { family: "MaterialCommunityIcons", name: "shield-half-full" }, color: "#9a9a9a" },
  rigPlating: { label: "RIG PLATING", sub: "Reactor integrity", icon: { family: "Ionicons", name: "nuclear" }, color: "#00FFFF" },
  ammoCap: { label: "MAG SIZE", sub: "Bonus rounds per mag", icon: { family: "MaterialCommunityIcons", name: "package-variant" }, color: "#F39C12" },
  ammoRegen: { label: "RELOAD SPEED", sub: "Reload rate ×", icon: { family: "MaterialCommunityIcons", name: "autorenew" }, color: "#D35400" },
  moveSpeed: { label: "MOBILITY", sub: "Boot servos", icon: { family: "MaterialCommunityIcons", name: "run-fast" }, color: "#EAEAEA" },
  pickupRadius: { label: "MAGNETIZER", sub: "Scrap pickup radius", icon: { family: "MaterialCommunityIcons", name: "magnet" }, color: "#F39C12" },
};

export type GameState = {
  arena: { width: number; height: number };
  player: {
    pos: Vec2;
    facing: number;
    hp: number;
    maxHp: number;
    fireCd: number;
    damageFlash: number;
    ammo: number;
    maxAmmo: number;
    ammoAcc: number;
    reloading: boolean;
  };
  rig: { pos: Vec2; hp: number; maxHp: number; radius: number; damageFlash: number };
  zombies: Zombie[];
  bullets: Bullet[];
  scraps: Scrap[];
  particles: Particle[];
  explosions: Explosion[];
  grenades: Grenade[];
  mines: Mine[];
  turrets: Turret[]; // currently placed on field
  upgrades: Upgrades;
  // Arsenal
  equippedWeapon: WeaponId;
  ownedWeapons: WeaponId[];
  throwables: Record<ThrowableType, number>;
  turretsOwned: Record<TurretTier, number>;
  // Economy & wave
  scrap: number;
  wave: number;
  spawnQueue: number;
  spawnCd: number;
  status: GameStatus;
  stats: { kills: number; totalScrap: number; wavesCleared: number };
  flash: { screen: number; rig: number };
  input: Vec2;
  fireHeld: boolean;
  fireQueued: boolean;
  nextId: number;
};

export function getEquipped(s: GameState): Weapon {
  return WEAPONS[s.equippedWeapon];
}

export function maxAmmoFor(s: GameState, w: Weapon): number {
  return w.magSize + Math.round(upgradeValue("ammoCap", s.upgrades.ammoCap));
}

export function createState(width: number, height: number): GameState {
  const upgrades = { ...BASE_UPGRADES };
  const playerMaxHp = upgradeValue("health", upgrades.health);
  const rigMaxHp = upgradeValue("rigPlating", upgrades.rigPlating);
  const startWeapon: WeaponId = "pistol";
  const w = WEAPONS[startWeapon];
  const magBonus = Math.round(upgradeValue("ammoCap", upgrades.ammoCap));
  const maxAmmo = w.magSize + magBonus;
  return {
    arena: { width, height },
    player: {
      pos: { x: width / 2 + 80, y: height / 2 },
      facing: 0,
      hp: playerMaxHp,
      maxHp: playerMaxHp,
      fireCd: 0,
      damageFlash: 0,
      ammo: maxAmmo,
      maxAmmo,
      ammoAcc: 0,
      reloading: false,
    },
    rig: { pos: { x: width / 2, y: height / 2 }, hp: rigMaxHp, maxHp: rigMaxHp, radius: 38, damageFlash: 0 },
    zombies: [], bullets: [], scraps: [], particles: [],
    explosions: [], grenades: [], mines: [], turrets: [],
    upgrades,
    equippedWeapon: startWeapon,
    ownedWeapons: [startWeapon],
    throwables: { grenade: 0, sticky: 0, mine: 0 },
    turretsOwned: { 1: 0, 2: 0, 3: 0 },
    scrap: 0,
    wave: 0,
    spawnQueue: 0,
    spawnCd: 0,
    status: "playing",
    stats: { kills: 0, totalScrap: 0, wavesCleared: 0 },
    flash: { screen: 0, rig: 0 },
    input: { x: 0, y: 0 },
    fireHeld: false,
    fireQueued: false,
    nextId: 1,
  };
}

export function startWave(s: GameState) {
  s.wave += 1;
  const count = 6 + Math.floor(s.wave * 2.2);
  s.spawnQueue = count;
  s.spawnCd = 1.2;
  s.status = "playing";
}

function spawnZombie(s: GameState) {
  const { width, height } = s.arena;
  const side = Math.floor(Math.random() * 4);
  let x = 0, y = 0;
  const margin = 24;
  if (side === 0) { x = Math.random() * width; y = -margin; }
  else if (side === 1) { x = width + margin; y = Math.random() * height; }
  else if (side === 2) { x = Math.random() * width; y = height + margin; }
  else { x = -margin; y = Math.random() * height; }

  const tier = Math.random();
  const waveScale = 1 + s.wave * 0.06;
  let hp = 18 * waveScale, speed = 50 + s.wave * 2.2, radius = 14;
  let reward = 2, damage = 6, color = "#39FF14";
  if (tier > 0.92) { hp = 60 * waveScale; speed = 35 + s.wave * 1.5; radius = 20; reward = 7; damage = 14; color = "#7DBE00"; }
  else if (tier > 0.7) { hp = 12 * waveScale; speed = 78 + s.wave * 3; radius = 11; reward = 3; damage = 4; color = "#A8FF00"; }
  s.zombies.push({
    id: s.nextId++, pos: { x, y }, vel: { x: 0, y: 0 }, radius,
    hp, maxHp: hp, speed, damage, reward, hitFlash: 0,
    // @ts-ignore
    color,
  });
}

function dist(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x, dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function clamp(v: number, lo: number, hi: number) {
  return v < lo ? lo : v > hi ? hi : v;
}

function angleDiff(a: number, b: number) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function spawnParticles(s: GameState, pos: Vec2, color: string, count: number, speed: number) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (0.3 + Math.random() * 0.7) * speed;
    s.particles.push({
      id: s.nextId++,
      pos: { x: pos.x, y: pos.y },
      vel: { x: Math.cos(a) * sp, y: Math.sin(a) * sp },
      ttl: 0.4 + Math.random() * 0.3,
      maxTtl: 0.7,
      color,
      size: 2 + Math.random() * 2,
    });
  }
}

function explode(s: GameState, pos: Vec2, radius: number, damage: number, color = "#F39C12") {
  s.explosions.push({
    id: s.nextId++, pos: { x: pos.x, y: pos.y },
    radius, ttl: 0.35, maxTtl: 0.35, color,
  });
  spawnParticles(s, pos, color, 18, 220);
  for (const z of s.zombies) {
    if (z.hp <= 0) continue;
    const d = dist(z.pos, pos);
    if (d < radius) {
      const falloff = 1 - d / radius;
      z.hp -= damage * (0.4 + 0.6 * falloff);
      z.hitFlash = 0.15;
    }
  }
  for (const t of s.turrets) {
    const d = dist(t.pos, pos);
    if (d < radius) t.hp -= damage * 0.4;
  }
  s.flash.screen = Math.max(s.flash.screen, 0.18);
}

function findAimTarget(s: GameState): Zombie | null {
  const CONE = Math.PI / 7.2;
  const RANGE = 320;
  let best: Zombie | null = null;
  let bestScore = Infinity;
  for (const z of s.zombies) {
    if (z.hp <= 0) continue;
    const dx = z.pos.x - s.player.pos.x, dy = z.pos.y - s.player.pos.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > RANGE) continue;
    const ang = Math.atan2(dy, dx);
    const diff = Math.abs(angleDiff(ang, s.player.facing));
    if (diff > CONE) continue;
    const score = d + diff * 140;
    if (score < bestScore) { bestScore = score; best = z; }
  }
  return best;
}

function applyProximityFacing(s: GameState, dt: number) {
  const NEAR = 220;
  let nearest: Zombie | null = null;
  let nd = Infinity;
  for (const z of s.zombies) {
    if (z.hp <= 0) continue;
    const d = dist(z.pos, s.player.pos);
    if (d < nd) { nd = d; nearest = z; }
  }
  if (!nearest || nd > NEAR) return;
  const target = Math.atan2(nearest.pos.y - s.player.pos.y, nearest.pos.x - s.player.pos.x);
  const diff = angleDiff(target, s.player.facing);
  const max = 3 * dt;
  s.player.facing += clamp(diff, -max, max);
}

function fireOne(s: GameState) {
  if (s.player.ammo < 1) return;
  s.player.ammo -= 1;
  const w = getEquipped(s);
  const attackMul = upgradeValue("attack", s.upgrades.attack);
  const dmg = w.damage * attackMul;
  const aoeDmg = w.aoeDamage * attackMul;

  const target = findAimTarget(s);
  let baseAngle = s.player.facing;
  if (target) {
    baseAngle = Math.atan2(target.pos.y - s.player.pos.y, target.pos.x - s.player.pos.x);
  }

  const spread = (w.spreadDeg * Math.PI) / 180;
  for (let i = 0; i < w.pellets; i++) {
    const offset = w.pellets === 1 ? 0 : (i / (w.pellets - 1) - 0.5) * spread;
    const jitter = (Math.random() - 0.5) * spread * (w.pellets === 1 ? 1 : 0.3);
    const ang = baseAngle + offset + jitter;
    s.bullets.push({
      id: s.nextId++,
      pos: { x: s.player.pos.x, y: s.player.pos.y },
      vel: { x: Math.cos(ang) * w.projectileSpeed, y: Math.sin(ang) * w.projectileSpeed },
      radius: w.bulletSize,
      ttl: w.aoeRadius > 0 ? 1.6 : 1.2,
      damage: dmg,
      weapon: w.id,
      pierceLeft: w.pierce,
      aoeRadius: w.aoeRadius,
      aoeDamage: aoeDmg,
      fromTurret: false,
      hitIds: {},
    });
  }
}

function turretFire(s: GameState, t: Turret) {
  // Find nearest zombie in range
  let best: Zombie | null = null;
  let bd = Infinity;
  for (const z of s.zombies) {
    if (z.hp <= 0) continue;
    const d = dist(z.pos, t.pos);
    if (d < t.range && d < bd) { bd = d; best = z; }
  }
  if (!best) return;
  const ang = Math.atan2(best.pos.y - t.pos.y, best.pos.x - t.pos.x);
  t.facing = ang;
  s.bullets.push({
    id: s.nextId++,
    pos: { x: t.pos.x, y: t.pos.y },
    vel: { x: Math.cos(ang) * 560, y: Math.sin(ang) * 560 },
    radius: 4,
    ttl: 1.0,
    damage: t.damage,
    weapon: "pistol",
    pierceLeft: 0,
    aoeRadius: 0,
    aoeDamage: 0,
    fromTurret: true,
    hitIds: {},
  });
}

// --- Throwable / Turret deploy actions (called from UI) ---

export function deployThrowable(s: GameState, type: ThrowableType) {
  if (s.status !== "playing") return false;
  if (s.throwables[type] <= 0) return false;
  const def = THROWABLES[type];
  const attackMul = upgradeValue("attack", s.upgrades.attack);
  s.throwables[type] -= 1;
  if (type === "mine") {
    s.mines.push({
      id: s.nextId++,
      pos: { x: s.player.pos.x, y: s.player.pos.y },
      armTime: def.fuseTime,
      damage: def.damage * attackMul,
      radius: def.radius,
    });
  } else {
    // grenade or sticky — lob forward in facing direction
    const a = s.player.facing;
    const sp = 360;
    s.grenades.push({
      id: s.nextId++,
      type,
      pos: { x: s.player.pos.x, y: s.player.pos.y },
      vel: { x: Math.cos(a) * sp, y: Math.sin(a) * sp },
      fuse: def.fuseTime,
      stuckTo: null,
      stuckOffset: null,
      damage: def.damage * attackMul,
      radius: def.radius,
    });
  }
  return true;
}

export function deployTurret(s: GameState, tier: TurretTier) {
  if (s.status !== "playing") return false;
  if (s.turretsOwned[tier] <= 0) return false;
  if (s.turrets.length >= MAX_PLACED_TURRETS) return false;
  const def = TURRETS[tier];
  s.turretsOwned[tier] -= 1;
  // Place slightly behind/in front of player based on facing
  const off = 40;
  const a = s.player.facing;
  s.turrets.push({
    id: s.nextId++,
    tier,
    pos: { x: s.player.pos.x + Math.cos(a) * off, y: s.player.pos.y + Math.sin(a) * off },
    hp: def.maxHp,
    maxHp: def.maxHp,
    fireCd: 0,
    facing: a,
    damage: def.damage,
    fireRate: def.fireRate,
    range: def.range,
  });
  return true;
}

// Switch active weapon (in shop only).
export function equipWeapon(s: GameState, id: WeaponId) {
  if (!s.ownedWeapons.includes(id)) return false;
  s.equippedWeapon = id;
  const w = WEAPONS[id];
  const mag = maxAmmoFor(s, w);
  s.player.maxAmmo = mag;
  s.player.ammo = mag;
  s.player.reloading = false;
  s.player.ammoAcc = 0;
  s.player.fireCd = 0;
  return true;
}

export function buyWeapon(s: GameState, id: WeaponId): boolean {
  const w = WEAPONS[id];
  if (s.ownedWeapons.includes(id)) return false;
  if (s.stats.wavesCleared < w.unlockWave) return false;
  if (s.scrap < w.cost) return false;
  s.scrap -= w.cost;
  s.ownedWeapons.push(id);
  return true;
}

export function buyThrowable(s: GameState, type: ThrowableType, qty = 1): boolean {
  const def = THROWABLES[type];
  if (s.stats.wavesCleared < def.unlockWave) return false;
  const total = def.cost * qty;
  if (s.scrap < total) return false;
  s.scrap -= total;
  s.throwables[type] += qty;
  return true;
}

export function buyTurret(s: GameState, tier: TurretTier): boolean {
  const def = TURRETS[tier];
  if (s.stats.wavesCleared < def.unlockWave) return false;
  if (s.scrap < def.cost) return false;
  s.scrap -= def.cost;
  s.turretsOwned[tier] += 1;
  return true;
}

// -------- TICK --------

export function tick(s: GameState, dt: number) {
  if (s.status !== "playing") return;

  // Spawning
  if (s.spawnQueue > 0) {
    s.spawnCd -= dt;
    if (s.spawnCd <= 0) {
      spawnZombie(s);
      s.spawnQueue -= 1;
      s.spawnCd = Math.max(0.45, 1.4 - s.wave * 0.04);
    }
  }

  // Player movement
  const moveSpeed = upgradeValue("moveSpeed", s.upgrades.moveSpeed);
  const inLen = Math.hypot(s.input.x, s.input.y);
  if (inLen > 0.05) {
    const nx = s.input.x / Math.max(inLen, 1);
    const ny = s.input.y / Math.max(inLen, 1);
    s.player.pos.x += nx * moveSpeed * dt;
    s.player.pos.y += ny * moveSpeed * dt;
    s.player.facing = Math.atan2(ny, nx);
  } else {
    applyProximityFacing(s, dt);
  }
  s.player.pos.x = clamp(s.player.pos.x, 16, s.arena.width - 16);
  s.player.pos.y = clamp(s.player.pos.y, 16, s.arena.height - 16);

  // Ammo reload — only kicks in when empty
  if (s.player.ammo <= 0 && !s.player.reloading) {
    s.player.reloading = true;
    s.player.ammoAcc = 0;
  }
  if (s.player.reloading) {
    const w = getEquipped(s);
    const reloadRate = w.reloadRate * upgradeValue("ammoRegen", s.upgrades.ammoRegen);
    s.player.ammoAcc += reloadRate * dt;
    while (s.player.ammoAcc >= 1) {
      s.player.ammoAcc -= 1;
      if (s.player.ammo < s.player.maxAmmo) s.player.ammo += 1;
    }
    if (s.player.ammo >= s.player.maxAmmo) {
      s.player.reloading = false;
      s.player.ammoAcc = 0;
    }
  }

  // Firing — locked while reloading so empty-mag doesn't drip-fire each regenerated round
  s.player.fireCd = Math.max(0, s.player.fireCd - dt);
  const wantFire = s.fireHeld || s.fireQueued;
  const eq = getEquipped(s);
  if (
    wantFire &&
    !s.player.reloading &&
    s.player.fireCd <= 0 &&
    s.player.ammo > 0
  ) {
    fireOne(s);
    const interval = s.fireHeld && eq.autoInterval > 0 ? eq.autoInterval : eq.tapInterval;
    s.player.fireCd = interval;
    s.fireQueued = false;
  }

  // Bullets
  for (const b of s.bullets) {
    b.pos.x += b.vel.x * dt;
    b.pos.y += b.vel.y * dt;
    b.ttl -= dt;
  }
  // Bullet vs zombie collisions (with pierce + AoE)
  for (const b of s.bullets) {
    if (b.ttl <= 0) continue;
    for (const z of s.zombies) {
      if (z.hp <= 0) continue;
      if (b.hitIds[z.id]) continue;
      const d = dist(b.pos, z.pos);
      if (d < z.radius + b.radius) {
        if (b.damage > 0) {
          z.hp -= b.damage;
          z.hitFlash = 0.1;
        }
        b.hitIds[z.id] = true;
        spawnParticles(s, b.pos, "#FFFFFF", 2, 70);
        if (b.aoeRadius > 0) {
          explode(s, b.pos, b.aoeRadius, b.aoeDamage, "#F39C12");
          b.ttl = 0;
          break;
        }
        if (b.pierceLeft > 0) {
          b.pierceLeft -= 1;
        } else {
          b.ttl = 0;
          break;
        }
      }
    }
  }
  // AoE bullets that timed out without hitting also explode at end of life
  for (const b of s.bullets) {
    if (b.ttl <= 0 && b.aoeRadius > 0 && Object.keys(b.hitIds).length === 0) {
      explode(s, b.pos, b.aoeRadius, b.aoeDamage, "#F39C12");
    }
  }
  s.bullets = s.bullets.filter(
    (b) => b.ttl > 0 &&
      b.pos.x > -10 && b.pos.x < s.arena.width + 10 &&
      b.pos.y > -10 && b.pos.y < s.arena.height + 10,
  );

  // Grenades (in air)
  for (const g of s.grenades) {
    if (g.stuckTo != null) {
      // Track its target zombie
      const target = s.zombies.find((z) => z.id === g.stuckTo);
      if (target && target.hp > 0 && g.stuckOffset) {
        g.pos.x = target.pos.x + g.stuckOffset.x;
        g.pos.y = target.pos.y + g.stuckOffset.y;
      }
    } else {
      g.pos.x += g.vel.x * dt;
      g.pos.y += g.vel.y * dt;
      g.vel.x *= 0.96;
      g.vel.y *= 0.96;
      if (g.type === "sticky") {
        for (const z of s.zombies) {
          if (z.hp <= 0) continue;
          if (dist(g.pos, z.pos) < z.radius + 6) {
            g.stuckTo = z.id;
            g.stuckOffset = { x: g.pos.x - z.pos.x, y: g.pos.y - z.pos.y };
            g.vel.x = 0; g.vel.y = 0;
            break;
          }
        }
      }
    }
    g.fuse -= dt;
  }
  // Detonate
  s.grenades = s.grenades.filter((g) => {
    if (g.fuse <= 0) {
      explode(s, g.pos, g.radius, g.damage, "#FF2A2A");
      return false;
    }
    return true;
  });

  // Mines
  for (const m of s.mines) {
    if (m.armTime > 0) {
      m.armTime -= dt;
      continue;
    }
    for (const z of s.zombies) {
      if (z.hp <= 0) continue;
      if (dist(m.pos, z.pos) < z.radius + 18) {
        m.armTime = -1; // mark for detonation
        explode(s, m.pos, m.radius, m.damage, "#FF8800");
        break;
      }
    }
  }
  s.mines = s.mines.filter((m) => m.armTime >= 0);

  // Turrets — auto-fire AI
  for (const t of s.turrets) {
    t.fireCd = Math.max(0, t.fireCd - dt);
    if (t.hp <= 0) continue;
    if (t.fireCd <= 0) {
      turretFire(s, t);
      t.fireCd = 1 / t.fireRate;
    }
  }
  s.turrets = s.turrets.filter((t) => t.hp > 0);

  // Zombie movement & damage
  const armorReduction = upgradeValue("armor", s.upgrades.armor);
  for (const z of s.zombies) {
    if (z.hp <= 0) continue;
    // Determine zombie target: closest of (player, RIG, nearest turret)
    let target: Vec2 = s.rig.pos;
    let bestD = dist(z.pos, s.rig.pos);
    const dp = dist(z.pos, s.player.pos);
    if (dp < bestD - 40) { target = s.player.pos; bestD = dp; }
    let nearestTurret: Turret | null = null;
    for (const t of s.turrets) {
      const d = dist(z.pos, t.pos);
      if (d < bestD - 30) { bestD = d; nearestTurret = t; target = t.pos; }
    }
    const a = Math.atan2(target.y - z.pos.y, target.x - z.pos.x);
    z.vel.x = Math.cos(a) * z.speed;
    z.vel.y = Math.sin(a) * z.speed;
    z.pos.x += z.vel.x * dt;
    z.pos.y += z.vel.y * dt;
    z.hitFlash = Math.max(0, z.hitFlash - dt);

    if (dist(z.pos, s.rig.pos) < z.radius + s.rig.radius) {
      s.rig.hp -= z.damage;
      s.rig.damageFlash = 0.25;
      s.flash.rig = 0.3;
      z.hp = -1;
      spawnParticles(s, z.pos, "#00FFFF", 6, 110);
    }
    if (dist(z.pos, s.player.pos) < z.radius + 14) {
      const dmg = z.damage * dt * 2.4 * (1 - armorReduction);
      s.player.hp -= dmg;
      s.player.damageFlash = 0.18;
      s.flash.screen = 0.25;
    }
    if (nearestTurret && dist(z.pos, nearestTurret.pos) < z.radius + 18) {
      nearestTurret.hp -= z.damage * dt * 6;
    }
  }

  // Kill dead zombies, drop scrap
  for (const z of s.zombies) {
    if (z.hp <= 0) {
      s.stats.kills += 1;
      spawnParticles(s, z.pos, "#39FF14", 10, 120);
      s.scraps.push({
        id: s.nextId++,
        pos: { x: z.pos.x, y: z.pos.y },
        vel: { x: 0, y: 0 },
        radius: 6,
        value: z.reward,
        ttl: 12,
      });
    }
  }
  s.zombies = s.zombies.filter((z) => z.hp > 0);

  // Scrap magnet & pickup
  const pickup = upgradeValue("pickupRadius", s.upgrades.pickupRadius);
  for (const sc of s.scraps) {
    const d = dist(sc.pos, s.player.pos);
    if (d < pickup) {
      const a = Math.atan2(s.player.pos.y - sc.pos.y, s.player.pos.x - sc.pos.x);
      const pull = 220 + (pickup - d) * 3;
      sc.pos.x += Math.cos(a) * pull * dt;
      sc.pos.y += Math.sin(a) * pull * dt;
    }
    sc.ttl -= dt;
    if (d < 16) {
      s.scrap += sc.value;
      s.stats.totalScrap += sc.value;
      sc.ttl = -1;
      spawnParticles(s, sc.pos, "#F39C12", 4, 60);
    }
  }
  s.scraps = s.scraps.filter((sc) => sc.ttl > 0);

  // Particles
  for (const p of s.particles) {
    p.pos.x += p.vel.x * dt;
    p.pos.y += p.vel.y * dt;
    p.vel.x *= 0.92;
    p.vel.y *= 0.92;
    p.ttl -= dt;
  }
  s.particles = s.particles.filter((p) => p.ttl > 0);

  // Explosions visual decay
  for (const e of s.explosions) e.ttl -= dt;
  s.explosions = s.explosions.filter((e) => e.ttl > 0);

  // Flashes
  s.flash.screen = Math.max(0, s.flash.screen - dt);
  s.flash.rig = Math.max(0, s.flash.rig - dt);
  s.player.damageFlash = Math.max(0, s.player.damageFlash - dt);
  s.rig.damageFlash = Math.max(0, s.rig.damageFlash - dt);

  if (s.player.hp <= 0 || s.rig.hp <= 0) {
    s.player.hp = Math.max(0, s.player.hp);
    s.rig.hp = Math.max(0, s.rig.hp);
    s.status = "gameover";
    return;
  }

  if (s.spawnQueue === 0 && s.zombies.length === 0) {
    s.stats.wavesCleared += 1;
    const bonus = 8 + s.wave * 3;
    s.scrap += bonus;
    s.stats.totalScrap += bonus;
    // Recall all placed turrets back to inventory
    for (const t of s.turrets) {
      s.turretsOwned[t.tier] += 1;
    }
    s.turrets = [];
    // Clear active mines/grenades at wave end (they don't carry over)
    s.mines = [];
    s.grenades = [];
    s.status = "waveclear";
  }
}

export function applyUpgrade(s: GameState, key: keyof Upgrades): boolean {
  const cost = upgradeCost(key, s.upgrades[key]);
  if (s.scrap < cost) return false;
  s.scrap -= cost;
  s.upgrades[key] += 1;

  if (key === "health") {
    const newMax = upgradeValue("health", s.upgrades.health);
    const diff = newMax - s.player.maxHp;
    s.player.maxHp = newMax;
    s.player.hp = Math.min(newMax, s.player.hp + Math.max(0, diff));
  }
  if (key === "rigPlating") {
    const newMax = upgradeValue("rigPlating", s.upgrades.rigPlating);
    const diff = newMax - s.rig.maxHp;
    s.rig.maxHp = newMax;
    s.rig.hp = Math.min(newMax, s.rig.hp + Math.max(0, diff));
  }
  if (key === "ammoCap") {
    const newCap = maxAmmoFor(s, getEquipped(s));
    const diff = newCap - s.player.maxAmmo;
    s.player.maxAmmo = newCap;
    s.player.ammo = Math.min(newCap, s.player.ammo + Math.max(0, diff));
  }
  return true;
}

export function repair(s: GameState) {
  s.player.hp = Math.min(s.player.maxHp, s.player.hp + s.player.maxHp * 0.15);
  s.rig.hp = Math.min(s.rig.maxHp, s.rig.hp + s.rig.maxHp * 0.1);
  s.player.ammo = s.player.maxAmmo;
}
