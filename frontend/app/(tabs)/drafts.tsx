import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReceipt } from '@/src/store/ReceiptContext';
import { deleteDraft, listDrafts } from '@/src/api';
import { Draft } from '@/src/types';
import { colors, fonts, spacing } from '@/src/theme';

export default function DraftsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { loadDraft, showToast } = useReceipt();

  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDrafts = useCallback(async () => {
    try {
      const data = await listDrafts();
      setDrafts(data);
    } catch (e) {
      showToast('Could not load drafts', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useFocusEffect(
    useCallback(() => {
      fetchDrafts();
    }, [fetchDrafts]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchDrafts();
  }, [fetchDrafts]);

  const onOpen = useCallback(
    (draft: Draft) => {
      loadDraft(draft);
      showToast('Draft loaded into editor', 'info');
      router.navigate('/');
    },
    [loadDraft, router, showToast],
  );

  const onDelete = useCallback(
    async (draft: Draft) => {
      setDrafts((d) => d.filter((x) => x.id !== draft.id));
      try {
        await deleteDraft(draft.id);
      } catch (e) {
        showToast('Could not delete', 'error');
        fetchDrafts();
      }
    },
    [fetchDrafts, showToast],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: Draft; index: number }) => (
      <Pressable
        style={[styles.cell, index % 2 === 0 ? styles.cellLeft : undefined]}
        onPress={() => onOpen(item)}
        testID={`draft-${index}`}
      >
        <View style={styles.thumbWrap}>
          {item.thumbnail ? (
            <Image
              source={{ uri: `data:image/png;base64,${item.thumbnail}` }}
              style={styles.thumb}
              contentFit="contain"
            />
          ) : (
            <View style={styles.thumbEmpty}>
              <MaterialCommunityIcons
                name="receipt"
                size={40}
                color={colors.muted}
              />
            </View>
          )}
          <Pressable
            style={styles.del}
            onPress={() => onDelete(item)}
            hitSlop={8}
            testID={`draft-delete-${index}`}
          >
            <MaterialCommunityIcons
              name="close"
              size={16}
              color={colors.onBrand}
            />
          </Pressable>
        </View>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.meta}>
          {item.preset_id.toUpperCase()} ·{' '}
          {item.realistic ? 'REALISTIC' : 'CLEAN'}
        </Text>
      </Pressable>
    ),
    [onOpen, onDelete],
  );

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.title}>DRAFTS</Text>
        <Text style={styles.subtitle}>SAVED RECEIPTS</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.onSurface} />
          <Text style={styles.centerText}>LOADING…</Text>
        </View>
      ) : drafts.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>NO DRAFTS FOUND</Text>
          <Text style={styles.emptyBody}>
            Build a receipt and hit SAVE AS DRAFT to keep it here.
          </Text>
          <Pressable
            style={styles.cta}
            onPress={() => router.navigate('/')}
            testID="empty-create-button"
          >
            <Text style={styles.ctaText}>CREATE ONE</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={drafts}
          keyExtractor={(d) => d.id}
          renderItem={renderItem}
          numColumns={2}
          contentContainerStyle={{
            paddingBottom: insets.bottom + spacing.xl,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.onSurface}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: {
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
    fontSize: 11,
    letterSpacing: 3,
    color: colors.brand,
    marginTop: 2,
  },
  cell: {
    flex: 1,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    margin: -1,
    padding: spacing.sm,
    backgroundColor: colors.surface,
  },
  cellLeft: {},
  thumbWrap: {
    height: 180,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumb: { width: '100%', height: '100%' },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  del: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 30,
    height: 30,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontFamily: fonts.monoBold,
    fontSize: 12,
    color: colors.onSurface,
    marginTop: spacing.sm,
  },
  meta: {
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 0.5,
    color: colors.muted,
    marginTop: 2,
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
