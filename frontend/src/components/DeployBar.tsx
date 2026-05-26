import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { GameState } from "../game/engine";
import { THROWABLE_ORDER, THROWABLES, TURRET_ORDER, TURRETS, MAX_PLACED_TURRETS } from "../game/weapons";

type Props = {
  state: GameState;
  onThrow: (type: "grenade" | "sticky" | "mine") => void;
  onTurret: (tier: 1 | 2 | 3) => void;
};

export default function DeployBar({ state, onThrow, onTurret }: Props) {
  return (
    <View pointerEvents="box-none" style={styles.root}>
      <View style={styles.bar} pointerEvents="box-none">
        {THROWABLE_ORDER.map((id) => {
          const count = state.throwables[id];
          if (count <= 0) return null;
          const def = THROWABLES[id];
          return (
            <TouchableOpacity
              key={id}
              testID={`deploy-${id}`}
              style={styles.slot}
              activeOpacity={0.7}
              onPress={() => onThrow(id)}
            >
              <MaterialCommunityIcons
                name={id === "mine" ? "land-mines" : "grenade"}
                size={20}
                color="#FF8800"
              />
              <Text style={styles.short}>{def.short}</Text>
              <Text style={styles.count}>×{count}</Text>
            </TouchableOpacity>
          );
        })}
        {TURRET_ORDER.map((tier) => {
          const count = state.turretsOwned[tier];
          if (count <= 0) return null;
          const def = TURRETS[tier];
          const atCap = state.turrets.length >= MAX_PLACED_TURRETS;
          return (
            <TouchableOpacity
              key={`t${tier}`}
              testID={`deploy-turret-${tier}`}
              style={[styles.slot, atCap && styles.slotDisabled]}
              activeOpacity={0.7}
              disabled={atCap}
              onPress={() => onTurret(tier)}
            >
              <MaterialCommunityIcons name="cctv" size={20} color="#00FFFF" />
              <Text style={styles.short}>{def.short}</Text>
              <Text style={styles.count}>×{count}</Text>
            </TouchableOpacity>
          );
        })}
        {state.turrets.length > 0 && (
          <View style={[styles.slot, styles.slotInfo]}>
            <Text style={styles.placedLabel}>PLACED</Text>
            <Text style={styles.placedCount}>
              {state.turrets.length}/{MAX_PLACED_TURRETS}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: "absolute",
    top: 80,
    right: 16,
    alignItems: "flex-end",
  },
  bar: {
    flexDirection: "column",
    gap: 6,
    alignItems: "flex-end",
  },
  slot: {
    backgroundColor: "rgba(20,18,16,0.85)",
    borderWidth: 1,
    borderColor: "#D35400",
    paddingVertical: 5,
    paddingHorizontal: 7,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minWidth: 78,
    justifyContent: "flex-end",
  },
  slotDisabled: { opacity: 0.45 },
  slotInfo: {
    flexDirection: "column",
    borderColor: "#00FFFF",
    minWidth: 64,
    paddingVertical: 4,
  },
  short: {
    color: "#EAEAEA",
    fontSize: 10,
    fontFamily: "Courier",
    letterSpacing: 1,
    fontWeight: "800",
  },
  count: {
    color: "#F39C12",
    fontSize: 12,
    fontFamily: "Courier",
    fontWeight: "900",
  },
  placedLabel: { color: "#00FFFF", fontSize: 8, letterSpacing: 2, fontWeight: "800" },
  placedCount: { color: "#EAEAEA", fontSize: 11, fontFamily: "Courier", fontWeight: "800" },
});
