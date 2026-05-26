import React from "react";
import { View, StyleSheet, Image } from "react-native";
import { GameState } from "../game/engine";

const ARENA_BG = require("../../assets/images/game/arena.jpg");
const RIG_IMG = require("../../assets/images/game/rig.png");
const HERO_IMG = require("../../assets/images/game/hero.png");
const Z_WALKER = require("../../assets/images/game/zombie_walker.png");
const Z_RUNNER = require("../../assets/images/game/zombie_runner.png");
const Z_BRUTE = require("../../assets/images/game/zombie_brute.png");

const HERO_SIZE = 42;
const RIG_SIZE = 110;

type Props = {
  state: GameState;
};

function zombieSprite(radius: number) {
  if (radius >= 18) return Z_BRUTE;
  if (radius <= 12) return Z_RUNNER;
  return Z_WALKER;
}

function zombieRenderSize(radius: number) {
  return radius * 2.6;
}

function Arena({ state }: Props) {
  const { arena, rig, player, zombies, bullets, scraps, particles } = state;

  const pulse = (Math.sin(Date.now() / 320) + 1) / 2;
  const rigFlash = rig.damageFlash > 0;
  const rigSize = RIG_SIZE + pulse * 6;
  const rigShieldSize = rig.radius * 2 + 38;

  return (
    <View
      testID="game-arena"
      pointerEvents="none"
      style={[styles.arena, { width: arena.width, height: arena.height }]}
    >
      {/* Arena floor background */}
      <Image
        source={ARENA_BG}
        resizeMode="cover"
        style={[
          StyleSheet.absoluteFill,
          { width: arena.width, height: arena.height, opacity: 0.85 },
        ]}
      />
      {/* Vignette */}
      <View style={styles.vignette} pointerEvents="none" />

      {/* RIG shield aura */}
      <View
        style={[
          styles.rigShield,
          {
            left: rig.pos.x - rigShieldSize / 2,
            top: rig.pos.y - rigShieldSize / 2,
            width: rigShieldSize,
            height: rigShieldSize,
            borderColor: rigFlash
              ? "rgba(255,42,42,0.85)"
              : "rgba(0,255,255,0.35)",
            opacity: 0.4 + pulse * 0.4,
          },
        ]}
      />

      {/* RIG sprite */}
      <View
        style={{
          position: "absolute",
          left: rig.pos.x - rigSize / 2,
          top: rig.pos.y - rigSize / 2,
          width: rigSize,
          height: rigSize,
        }}
      >
        <Image
          source={RIG_IMG}
          style={{ width: "100%", height: "100%", opacity: 0.95 }}
          resizeMode="contain"
        />
        {rigFlash && (
          <View
            style={[
              StyleSheet.absoluteFillObject,
              {
                backgroundColor: "#FF2A2A",
                opacity: 0.35,
                borderRadius: rigSize / 2,
              },
            ]}
          />
        )}
      </View>

      {/* RIG HP indicator */}
      <View
        style={[
          styles.rigHpBar,
          {
            left: rig.pos.x - 46,
            top: rig.pos.y + rigSize / 2 + 6,
            width: 92,
          },
        ]}
      >
        <View
          style={[
            styles.rigHpFill,
            {
              width: `${Math.max(0, (rig.hp / rig.maxHp) * 100)}%`,
              backgroundColor:
                rig.hp / rig.maxHp > 0.4 ? "#00FFFF" : "#FF2A2A",
            },
          ]}
        />
      </View>

      {/* Scrap drops */}
      {scraps.map((s) => (
        <View
          key={s.id}
          style={[
            styles.scrap,
            { left: s.pos.x - 5, top: s.pos.y - 5 },
          ]}
        />
      ))}

      {/* Zombies */}
      {zombies.map((z) => {
        const sprite = zombieSprite(z.radius);
        const visSize = zombieRenderSize(z.radius);
        const flash = z.hitFlash > 0;
        const hpRatio = z.hp / z.maxHp;
        return (
          <View key={z.id}>
            <Image
              source={sprite}
              resizeMode="contain"
              style={{
                position: "absolute",
                left: z.pos.x - visSize / 2,
                top: z.pos.y - visSize / 2,
                width: visSize,
                height: visSize,
                opacity: flash ? 0.6 : 1,
              }}
            />
            {flash && (
              <View
                style={{
                  position: "absolute",
                  left: z.pos.x - visSize / 2,
                  top: z.pos.y - visSize / 2,
                  width: visSize,
                  height: visSize,
                  backgroundColor: "#FFFFFF",
                  opacity: 0.35,
                  borderRadius: visSize / 2,
                }}
              />
            )}
            {hpRatio < 1 && (
              <View
                style={[
                  styles.zHp,
                  {
                    left: z.pos.x - z.radius,
                    top: z.pos.y - visSize / 2 - 6,
                    width: z.radius * 2,
                  },
                ]}
              >
                <View style={[styles.zHpFill, { width: `${hpRatio * 100}%` }]} />
              </View>
            )}
          </View>
        );
      })}

      {/* Bullets */}
      {bullets.map((b) => (
        <View
          key={b.id}
          style={[
            styles.bullet,
            {
              left: b.pos.x - 3,
              top: b.pos.y - 3,
              backgroundColor:
                b.weapon === "lrg" ? "#39FF14" :
                b.weapon === "laser" ? "#FF2A95" :
                b.weapon === "launcher" || b.weapon === "rpg" ? "#F39C12" :
                "#FFEFA8",
              width: b.aoeRadius > 0 ? 9 : 6,
              height: b.aoeRadius > 0 ? 9 : 6,
              borderRadius: b.aoeRadius > 0 ? 5 : 3,
            },
          ]}
        />
      ))}

      {/* Mines */}
      {state.mines.map((m) => (
        <View
          key={`mine-${m.id}`}
          style={{
            position: "absolute",
            left: m.pos.x - 9,
            top: m.pos.y - 9,
            width: 18, height: 18, borderRadius: 9,
            backgroundColor: m.armTime > 0 ? "rgba(255,42,42,0.4)" : "#FF2A2A",
            borderWidth: 2,
            borderColor: "#FF8800",
          }}
        />
      ))}

      {/* Grenades / Sticky */}
      {state.grenades.map((g) => (
        <View
          key={`gren-${g.id}`}
          style={{
            position: "absolute",
            left: g.pos.x - 6,
            top: g.pos.y - 6,
            width: 12, height: 12, borderRadius: 6,
            backgroundColor: g.type === "sticky" ? "#FF8800" : "#39FF14",
            borderWidth: 1,
            borderColor: "#080808",
            opacity: Math.max(0.5, 0.5 + (g.fuse % 0.4) > 0.2 ? 1 : 0.5),
          }}
        />
      ))}

      {/* Turrets */}
      {state.turrets.map((t) => {
        const size = t.tier === 3 ? 32 : t.tier === 2 ? 28 : 24;
        const tierColor = t.tier === 3 ? "#FF2A95" : t.tier === 2 ? "#00FFFF" : "#39FF14";
        const hpRatio = t.hp / t.maxHp;
        return (
          <View key={`tur-${t.id}`}>
            <View
              style={{
                position: "absolute",
                left: t.pos.x - size / 2,
                top: t.pos.y - size / 2,
                width: size, height: size, borderRadius: size / 2,
                backgroundColor: "rgba(20,18,16,0.85)",
                borderWidth: 2,
                borderColor: tierColor,
                alignItems: "center", justifyContent: "center",
              }}
            >
              <View
                style={{
                  position: "absolute",
                  left: size / 2 - 2,
                  top: -size * 0.3,
                  width: 4, height: size * 0.6,
                  backgroundColor: tierColor,
                  transform: [{ rotate: `${t.facing + Math.PI / 2}rad` }],
                  transformOrigin: `2px ${size * 0.8}px`,
                }}
              />
            </View>
            {hpRatio < 1 && (
              <View
                style={{
                  position: "absolute",
                  left: t.pos.x - 14,
                  top: t.pos.y - size / 2 - 8,
                  width: 28, height: 3,
                  backgroundColor: "rgba(255,42,42,0.2)",
                }}
              >
                <View style={{ width: `${hpRatio * 100}%`, height: "100%", backgroundColor: tierColor }} />
              </View>
            )}
          </View>
        );
      })}

      {/* Explosions */}
      {state.explosions.map((e) => {
        const t = e.ttl / e.maxTtl; // 1 -> 0
        const expand = (1 - t);
        const sz = e.radius * 2 * (0.4 + expand * 0.8);
        return (
          <View
            key={`exp-${e.id}`}
            style={{
              position: "absolute",
              left: e.pos.x - sz / 2,
              top: e.pos.y - sz / 2,
              width: sz, height: sz, borderRadius: sz / 2,
              backgroundColor: e.color,
              opacity: t * 0.7,
            }}
          />
        );
      })}

      {/* Player hero sprite */}
      <View
        style={{
          position: "absolute",
          left: player.pos.x - HERO_SIZE / 2,
          top: player.pos.y - HERO_SIZE / 2,
          width: HERO_SIZE,
          height: HERO_SIZE,
          transform: [{ rotate: `${player.facing - Math.PI / 2}rad` }],
        }}
      >
        <Image
          source={HERO_IMG}
          resizeMode="contain"
          style={{ width: "100%", height: "100%" }}
        />
        {player.damageFlash > 0 && (
          <View
            style={[
              StyleSheet.absoluteFillObject,
              {
                backgroundColor: "#FF2A2A",
                opacity: 0.45,
                borderRadius: HERO_SIZE / 2,
              },
            ]}
          />
        )}
      </View>

      {/* Particles */}
      {particles.map((p) => (
        <View
          key={p.id}
          style={{
            position: "absolute",
            left: p.pos.x - p.size / 2,
            top: p.pos.y - p.size / 2,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            opacity: Math.max(0, p.ttl / p.maxTtl),
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  arena: {
    position: "absolute",
    backgroundColor: "#080808",
    overflow: "hidden",
  },
  vignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(8,8,8,0.35)",
  },
  rigShield: {
    position: "absolute",
    borderRadius: 999,
    borderWidth: 2,
  },
  rigHpBar: {
    position: "absolute",
    height: 4,
    backgroundColor: "rgba(255,42,42,0.25)",
    borderWidth: 1,
    borderColor: "#333",
  },
  rigHpFill: {
    height: "100%",
  },
  zHp: {
    position: "absolute",
    height: 2,
    backgroundColor: "rgba(255,42,42,0.25)",
  },
  zHpFill: {
    height: "100%",
    backgroundColor: "#FF2A2A",
  },
  bullet: {
    position: "absolute",
    width: 6,
    height: 6,
    backgroundColor: "#FFEFA8",
    borderRadius: 3,
  },
  scrap: {
    position: "absolute",
    width: 10,
    height: 10,
    backgroundColor: "#F39C12",
    borderWidth: 1,
    borderColor: "#7a4500",
    transform: [{ rotate: "45deg" }],
  },
});

export default Arena;
