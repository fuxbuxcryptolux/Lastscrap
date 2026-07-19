import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable } from 'react-native';

import { useReceipt } from '@/src/store/ReceiptContext';
import { getInventory, Inventory } from '@/src/api';
import { colors, fonts, rarityStyle, spacing } from '@/src/theme';

const RARITY_ORDER = ['LEGENDARY', 'RARE', 'UNCOMMON', 'COMMON'];

export default function LootScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { showToast } = useReceipt();

  const [inv, setInv] = useState<Inventory | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchInv = useCallback(async () => {
    try {
      const data = await getInventory();
      setInv(data);
    } catch (e) {
      showToast('Could not load loot', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useFocusEffect(
    useCallback(() => {
      fetchInv();
    }, [fetchInv]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchInv();
  }, [fetchInv]);

  const header = (
    <View>
      <View style={styles.statCard}>
        <Text style={styles.statLabel}>TOTAL POINTS</Text>
        <Text style={styles.statValue} testID="total-points">
          {inv?.total_points ?? 0}
        </Text>
        <View style={styles.statRow}>
          <View style={styles.statMini}>
            <Text style={styles.statMiniVal}>{inv?.total_scans ?? 0}</Text>
            <Text style={styles.statMiniLabel}>SCANS</Text>
          </View>
          <View style={styles.statMini}>
            <Text style={styles.statMiniVal}>{inv?.total_items ?? 0}</Text>
            <Text style={styles.statMiniLabel}>ITEMS</Text>
          </View>
          <View style={styles.statMini}>
            <Text style={styles.statMiniVal}>{inv?.unique_items ?? 0}</Text>
            <Text style={styles.statMiniLabel}>UNIQUE</Text>
          </View>
        </View>
      </View>

      <View style={styles.rarityBar}>
        {RARITY_ORDER.map((r) => {
          const rs = rarityStyle(r);
          const count = inv?.rarity_counts?.[r] ?? 0;
          return (
            <View key={r} style={styles.rarityChip}>
              <View style={[styles.rarityDot, { backgroundColor: rs.bg }]} />
              <Text style={styles.rarityCount}>{count}</Text>
              <Text style={styles.rarityLabel}>{r}</Text>
            </View>
          );
        })}
      </View>

      <Text style={styles.listHeading}>COLLECTION</Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.root}>
        <View style={[styles.pageHead, { paddingTop: insets.top + spacing.md }]}>
          <Text style={styles.title}>LOOT</Text>
          <Text style={styles.subtitle}>YOUR COLLECTION</Text>
        </View>
        <View style={styles.center}>
          <ActivityIndicator color={colors.onSurface} />
          <Text style={styles.centerText}>LOADING…</Text>
        </View>
      </View>
    );
  }

  const items = inv?.items ?? [];

  return (
    <View style={styles.root}>
      <View style={[styles.pageHead, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.title}>LOOT</Text>
        <Text style={styles.subtitle}>YOUR COLLECTION</Text>
      </View>

      {items.length === 0 ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="trophy-outline" size={48} color={colors.muted} />
          <Text style={styles.emptyTitle}>NO LOOT YET</Text>
          <Text style={styles.emptyBody}>
            Scan a receipt to collect its items as loot.
          </Text>
          <Pressable
            style={styles.cta}
            onPress={() => router.navigate('/scan')}
            testID="goto-scan-button"
          >
            <Text style={styles.ctaText}>START SCANNING</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it, i) => `${it.name}-${i}`}
          ListHeaderComponent={header}
          contentContainerStyle={{
            padding: spacing.lg,
            paddingBottom: insets.bottom + spacing.xl,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.onSurface}
            />
          }
          renderItem={({ item, index }) => {
            const rs = rarityStyle(item.rarity);
            return (
              <View style={styles.itemRow} testID={`inv-item-${index}`}>
                <View style={[styles.rarityStripe, { backgroundColor: rs.bg }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.itemMeta}>
                    ${item.price.toFixed(2)} · {item.points} pts
                  </Text>
                </View>
                <View style={[styles.rarityBadge, { backgroundColor: rs.bg }]}>
                  <Text style={[styles.rarityText, { color: rs.fg }]}>
                    {item.rarity}
                  </Text>
                </View>
                {item.count > 1 && (
                  <View style={styles.countBadge}>
                    <Text style={styles.countText}>×{item.count}</Text>
                  </View>
                )}
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  pageHead: {
    borderBottomWidth: 2,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  title: {
    fontFamily: fonts.monoBold,
    fontSize: 22,
    letterSpacing: 1,
    color: colors.onSurface,
  },
  subtitle: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 2,
    color: colors.brand,
    marginTop: 2,
  },
  statCard: {
    backgroundColor: colors.onSurface,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  statLabel: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 2,
    color: colors.onSurfaceInverse,
  },
  statValue: {
    fontFamily: fonts.monoBold,
    fontSize: 48,
    color: colors.brand,
    marginTop: spacing.xs,
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.xl,
    marginTop: spacing.md,
  },
  statMini: {},
  statMiniVal: {
    fontFamily: fonts.monoBold,
    fontSize: 18,
    color: colors.onSurfaceInverse,
  },
  statMiniLabel: {
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 1,
    color: colors.muted,
  },
  rarityBar: {
    flexDirection: 'row',
    borderWidth: 2,
    borderColor: colors.borderStrong,
    marginBottom: spacing.lg,
  },
  rarityChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRightWidth: 1,
    borderColor: colors.border,
  },
  rarityDot: { width: 12, height: 12, marginBottom: spacing.xs },
  rarityCount: {
    fontFamily: fonts.monoBold,
    fontSize: 16,
    color: colors.onSurface,
  },
  rarityLabel: {
    fontFamily: fonts.mono,
    fontSize: 7,
    letterSpacing: 0.5,
    color: colors.muted,
    marginTop: 2,
  },
  listHeading: {
    fontFamily: fonts.monoBold,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.onSurface,
    marginBottom: spacing.sm,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    marginBottom: spacing.sm,
    paddingRight: spacing.sm,
    overflow: 'hidden',
  },
  rarityStripe: { width: 8, alignSelf: 'stretch' },
  itemName: {
    fontFamily: fonts.monoBold,
    fontSize: 14,
    color: colors.onSurface,
    paddingVertical: spacing.sm,
  },
  itemMeta: { fontFamily: fonts.mono, fontSize: 10, color: colors.muted },
  rarityBadge: { paddingHorizontal: spacing.sm, paddingVertical: 4 },
  rarityText: {
    fontFamily: fonts.monoBold,
    fontSize: 9,
    letterSpacing: 1,
  },
  countBadge: {
    backgroundColor: colors.onSurface,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  countText: {
    fontFamily: fonts.monoBold,
    fontSize: 11,
    color: colors.onSurfaceInverse,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  centerText: {
    fontFamily: fonts.mono,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.muted,
  },
  emptyTitle: {
    fontFamily: fonts.monoBold,
    fontSize: 18,
    letterSpacing: 1,
    color: colors.onSurface,
  },
  emptyBody: {
    fontFamily: fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: colors.muted,
    textAlign: 'center',
  },
  cta: {
    backgroundColor: colors.brand,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    marginTop: spacing.sm,
  },
  ctaText: {
    fontFamily: fonts.monoBold,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.onBrand,
  },
});
