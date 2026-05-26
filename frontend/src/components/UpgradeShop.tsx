import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import {
  Ionicons,
  MaterialCommunityIcons,
  FontAwesome5,
  MaterialIcons,
} from "@expo/vector-icons";
import {
  GameState,
  UPGRADE_META,
  applyUpgrade,
  buyThrowable,
  buyTurret,
  buyWeapon,
  equipWeapon,
  repair,
  upgradeCost,
  upgradeValue,
} from "../game/engine";
import { UPGRADE_KEYS, Upgrades } from "../game/types";
import {
  THROWABLE_ORDER,
  THROWABLES,
  TURRET_ORDER,
  TURRETS,
  WEAPON_ORDER,
  WEAPONS,
} from "../game/weapons";

type Props = {
  state: GameState;
  onDeploy: () => void;
  forceTick: () => void;
};

type Tab = "upgrades" | "arsenal";

function IconFor({ family, name, color, size = 22 }: any) {
  if (family === "Ionicons") return <Ionicons name={name} size={size} color={color} />;
  if (family === "MaterialCommunityIcons")
    return <MaterialCommunityIcons name={name} size={size} color={color} />;
  if (family === "FontAwesome5") return <FontAwesome5 name={name} size={size} color={color} />;
  if (family === "MaterialIcons") return <MaterialIcons name={name} size={size} color={color} />;
  return null;
}

function formatValue(key: keyof Upgrades, v: number) {
  if (key === "armor") return `${Math.round(v * 100)}%`;
  if (key === "ammoRegen") return `${v.toFixed(2)}×`;
  if (key === "ammoCap") return `+${Math.round(v)} rds`;
  if (key === "moveSpeed") return `${Math.round(v)}u/s`;
  if (key === "pickupRadius") return `${Math.round(v)}px`;
  if (key === "attack") return `${v.toFixed(2)}× dmg`;
  return Math.round(v).toString();
}

export default function UpgradeShop({ state, onDeploy, forceTick }: Props) {
  const [tab, setTab] = useState<Tab>("upgrades");

  return (
    <View style={styles.overlay} testID="upgrade-shop">
      <View style={styles.panel}>
        <View style={styles.header}>
          <Text style={styles.headerTag}>[ SYSTEM ]</Text>
          <Text style={styles.headerTitle}>UPGRADE TERMINAL</Text>
          <View style={styles.headerRow}>
            <Text style={styles.headerSub}>
              WAVE {state.wave.toString().padStart(2, "0")} CLEARED
            </Text>
            <View style={styles.scrapPill}>
              <MaterialCommunityIcons name="nut" size={14} color="#F39C12" />
              <Text style={styles.scrapPillText} testID="shop-scrap-count">
                {state.scrap}
              </Text>
            </View>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          <TouchableOpacity
            testID="tab-upgrades"
            style={[styles.tab, tab === "upgrades" && styles.tabActive]}
            onPress={() => setTab("upgrades")}
          >
            <Text style={[styles.tabText, tab === "upgrades" && styles.tabTextActive]}>
              UPGRADES
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            testID="tab-arsenal"
            style={[styles.tab, tab === "arsenal" && styles.tabActive]}
            onPress={() => setTab("arsenal")}
          >
            <Text style={[styles.tabText, tab === "arsenal" && styles.tabTextActive]}>
              ARSENAL
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.list} contentContainerStyle={{ paddingVertical: 6 }}>
          {tab === "upgrades" && (
            <UpgradesPanel state={state} forceTick={forceTick} />
          )}
          {tab === "arsenal" && (
            <ArsenalPanel state={state} forceTick={forceTick} />
          )}
        </ScrollView>

        <TouchableOpacity
          style={styles.repairBtn}
          testID="repair-btn"
          activeOpacity={0.8}
          onPress={() => {
            repair(state);
            forceTick();
          }}
        >
          <FontAwesome5 name="wrench" size={14} color="#39FF14" />
          <Text style={styles.repairText}>FIELD REPAIR · FREE</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.deployBtn}
          testID="deploy-btn"
          onPress={onDeploy}
          activeOpacity={0.85}
        >
          <Text style={styles.deployText}>DEPLOY · WAVE {state.wave + 1}</Text>
          <Ionicons name="arrow-forward" size={18} color="#080808" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function UpgradesPanel({
  state,
  forceTick,
}: {
  state: GameState;
  forceTick: () => void;
}) {
  return (
    <>
      {UPGRADE_KEYS.map((key) => {
        const meta = UPGRADE_META[key];
        const lvl = state.upgrades[key];
        const cost = upgradeCost(key, lvl);
        const next = upgradeValue(key, lvl + 1);
        const cur = upgradeValue(key, lvl);
        const canAfford = state.scrap >= cost;
        return (
          <TouchableOpacity
            key={key}
            testID={`upgrade-${key}`}
            style={[styles.card, !canAfford && styles.cardDisabled]}
            onPress={() => {
              if (applyUpgrade(state, key)) forceTick();
            }}
            activeOpacity={0.7}
          >
            <View style={styles.cardIcon}>
              <IconFor {...meta.icon} color={meta.color} size={24} />
            </View>
            <View style={styles.cardBody}>
              <View style={styles.cardTop}>
                <Text style={styles.cardLabel}>{meta.label}</Text>
                <Text style={styles.cardLevel}>LV {lvl}</Text>
              </View>
              <Text style={styles.cardSub}>{meta.sub}</Text>
              <Text style={styles.cardDelta}>
                {formatValue(key, cur)} → {formatValue(key, next)}
              </Text>
            </View>
            <Cost cost={cost} canAfford={canAfford} />
          </TouchableOpacity>
        );
      })}
    </>
  );
}

function ArsenalPanel({
  state,
  forceTick,
}: {
  state: GameState;
  forceTick: () => void;
}) {
  return (
    <>
      <SectionLabel text="WEAPONS" />
      {WEAPON_ORDER.map((id) => {
        const w = WEAPONS[id];
        const owned = state.ownedWeapons.includes(id);
        const equipped = state.equippedWeapon === id;
        const locked = state.stats.wavesCleared < w.unlockWave;
        const canAfford = state.scrap >= w.cost;
        return (
          <TouchableOpacity
            key={id}
            testID={`weapon-${id}`}
            disabled={locked}
            style={[
              styles.card,
              locked && styles.cardDisabled,
              equipped && styles.cardEquipped,
            ]}
            activeOpacity={0.7}
            onPress={() => {
              if (locked) return;
              if (!owned) {
                if (buyWeapon(state, id)) {
                  equipWeapon(state, id);
                  forceTick();
                }
              } else if (!equipped) {
                equipWeapon(state, id);
                forceTick();
              }
            }}
          >
            <View style={styles.cardIcon}>
              <MaterialCommunityIcons name="pistol" size={22} color="#EAEAEA" />
            </View>
            <View style={styles.cardBody}>
              <View style={styles.cardTop}>
                <Text style={styles.cardLabel}>{w.name}</Text>
                {equipped && <Text style={styles.equippedTag}>EQUIPPED</Text>}
                {!equipped && owned && <Text style={styles.ownedTag}>OWNED</Text>}
                {locked && <Text style={styles.lockTag}>WAVE {w.unlockWave}</Text>}
              </View>
              <Text style={styles.cardSub}>{w.description}</Text>
              <Text style={styles.cardStats}>
                {w.damage} dmg · mag {w.magSize}
                {w.pellets > 1 ? ` · ×${w.pellets} pellets` : ""}
                {w.pierce > 0 ? ` · pierce ${w.pierce}` : ""}
                {w.aoeRadius > 0 ? ` · AoE ${w.aoeRadius}px` : ""}
              </Text>
            </View>
            {!owned && <Cost cost={w.cost} canAfford={canAfford && !locked} />}
            {owned && !equipped && (
              <View style={styles.cardCost}>
                <Text style={styles.equipText}>EQUIP</Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}

      <SectionLabel text="THROWABLES" />
      {THROWABLE_ORDER.map((id) => {
        const t = THROWABLES[id];
        const locked = state.stats.wavesCleared < t.unlockWave;
        const canAfford = state.scrap >= t.cost;
        const count = state.throwables[id];
        return (
          <TouchableOpacity
            key={id}
            testID={`throwable-${id}`}
            disabled={locked}
            style={[styles.card, locked && styles.cardDisabled]}
            activeOpacity={0.7}
            onPress={() => {
              if (buyThrowable(state, id, 1)) forceTick();
            }}
          >
            <View style={styles.cardIcon}>
              <MaterialCommunityIcons
                name={id === "mine" ? "land-mines" : "grenade"}
                size={22}
                color="#FF8800"
              />
            </View>
            <View style={styles.cardBody}>
              <View style={styles.cardTop}>
                <Text style={styles.cardLabel}>{t.name}</Text>
                <Text style={styles.cardLevel}>×{count}</Text>
                {locked && <Text style={styles.lockTag}>WAVE {t.unlockWave}</Text>}
              </View>
              <Text style={styles.cardSub}>{t.description}</Text>
              <Text style={styles.cardStats}>
                {t.damage} dmg · {t.radius}px AoE
              </Text>
            </View>
            <Cost cost={t.cost} canAfford={canAfford && !locked} />
          </TouchableOpacity>
        );
      })}

      <SectionLabel text="TURRETS · MAX 4 PLACED" />
      {TURRET_ORDER.map((tier) => {
        const def = TURRETS[tier];
        const owned = state.turretsOwned[tier];
        const locked = state.stats.wavesCleared < def.unlockWave;
        const canAfford = state.scrap >= def.cost;
        return (
          <TouchableOpacity
            key={tier}
            testID={`turret-${tier}`}
            disabled={locked}
            style={[styles.card, locked && styles.cardDisabled]}
            activeOpacity={0.7}
            onPress={() => {
              if (buyTurret(state, tier)) forceTick();
            }}
          >
            <View style={styles.cardIcon}>
              <MaterialCommunityIcons name="cctv" size={22} color="#00FFFF" />
            </View>
            <View style={styles.cardBody}>
              <View style={styles.cardTop}>
                <Text style={styles.cardLabel}>{def.name}</Text>
                <Text style={styles.cardLevel}>×{owned}</Text>
                {locked && <Text style={styles.lockTag}>WAVE {def.unlockWave}</Text>}
              </View>
              <Text style={styles.cardSub}>{def.description}</Text>
              <Text style={styles.cardStats}>
                {def.damage} dmg · {def.fireRate.toFixed(1)}/s · {def.range}px · {def.maxHp} HP
              </Text>
            </View>
            <Cost cost={def.cost} canAfford={canAfford && !locked} />
          </TouchableOpacity>
        );
      })}
    </>
  );
}

function SectionLabel({ text }: { text: string }) {
  return (
    <View style={styles.sectionLabel}>
      <Text style={styles.sectionLabelText}>{text}</Text>
      <View style={styles.sectionLine} />
    </View>
  );
}

function Cost({ cost, canAfford }: { cost: number; canAfford: boolean }) {
  return (
    <View style={styles.cardCost}>
      <MaterialCommunityIcons name="nut" size={12} color="#F39C12" />
      <Text style={[styles.cardCostText, { color: canAfford ? "#F39C12" : "#5a4a30" }]}>
        {cost}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(8,8,8,0.85)", alignItems: "center", justifyContent: "center", padding: 16 },
  panel: { width: "100%", maxWidth: 460, maxHeight: "92%", backgroundColor: "rgba(20,18,16,0.97)", borderWidth: 1, borderColor: "#D35400", padding: 16 },
  header: { borderBottomWidth: 1, borderColor: "#333", paddingBottom: 10, marginBottom: 8 },
  headerTag: { color: "#D35400", fontSize: 10, letterSpacing: 3, fontFamily: "Courier" },
  headerTitle: { color: "#EAEAEA", fontSize: 22, fontWeight: "900", letterSpacing: 3, marginTop: 2 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 6 },
  headerSub: { color: "#7A7A7A", fontSize: 11, letterSpacing: 2, fontFamily: "Courier" },
  scrapPill: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(243,156,18,0.1)", borderWidth: 1, borderColor: "#F39C12", paddingHorizontal: 8, paddingVertical: 3 },
  scrapPillText: { color: "#F39C12", fontSize: 14, fontWeight: "700", marginLeft: 6, fontFamily: "Courier" },
  tabs: { flexDirection: "row", marginBottom: 6 },
  tab: { flex: 1, paddingVertical: 8, alignItems: "center", borderBottomWidth: 2, borderBottomColor: "#333" },
  tabActive: { borderBottomColor: "#D35400" },
  tabText: { color: "#666", fontSize: 12, letterSpacing: 3, fontWeight: "800" },
  tabTextActive: { color: "#EAEAEA" },
  list: { flexGrow: 0 },
  card: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#333", backgroundColor: "rgba(10,9,8,0.7)", padding: 10, marginVertical: 4 },
  cardDisabled: { opacity: 0.45 },
  cardEquipped: { borderColor: "#39FF14" },
  cardIcon: { width: 36, alignItems: "center" },
  cardBody: { flex: 1, marginLeft: 8 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" },
  cardLabel: { color: "#EAEAEA", fontSize: 13, fontWeight: "800", letterSpacing: 2 },
  cardLevel: { color: "#7A7A7A", fontSize: 10, letterSpacing: 2, fontFamily: "Courier" },
  cardSub: { color: "#7A7A7A", fontSize: 10, letterSpacing: 1, marginTop: 1 },
  cardStats: { color: "#39FF14", fontSize: 10, fontFamily: "Courier", marginTop: 2 },
  cardDelta: { color: "#39FF14", fontSize: 11, fontFamily: "Courier", marginTop: 2 },
  cardCost: { flexDirection: "row", alignItems: "center", marginLeft: 6, minWidth: 56, justifyContent: "flex-end" },
  cardCostText: { fontSize: 14, fontWeight: "700", marginLeft: 4, fontFamily: "Courier" },
  equippedTag: { color: "#39FF14", fontSize: 9, letterSpacing: 2, fontWeight: "900", backgroundColor: "rgba(57,255,20,0.15)", paddingHorizontal: 4, paddingVertical: 1 },
  ownedTag: { color: "#00FFFF", fontSize: 9, letterSpacing: 2, fontWeight: "900" },
  lockTag: { color: "#FF2A2A", fontSize: 9, letterSpacing: 2, fontWeight: "800" },
  equipText: { color: "#00FFFF", fontSize: 11, fontWeight: "900", letterSpacing: 2 },
  sectionLabel: { flexDirection: "row", alignItems: "center", marginTop: 8, marginBottom: 2 },
  sectionLabelText: { color: "#D35400", fontSize: 10, letterSpacing: 3, fontWeight: "900", fontFamily: "Courier" },
  sectionLine: { flex: 1, height: 1, backgroundColor: "#333", marginLeft: 8 },
  repairBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#39FF14", paddingVertical: 8, marginTop: 10, gap: 8 },
  repairText: { color: "#39FF14", fontSize: 12, letterSpacing: 2, fontWeight: "800" },
  deployBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", backgroundColor: "#D35400", paddingVertical: 12, marginTop: 10, gap: 8 },
  deployText: { color: "#080808", fontSize: 14, letterSpacing: 3, fontWeight: "900" },
});
