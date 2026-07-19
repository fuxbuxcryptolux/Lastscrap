import React, { useCallback, useMemo, useRef } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import BottomSheet, {
  BottomSheetScrollView,
  BottomSheetView,
} from '@gorhom/bottom-sheet';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ReceiptConfig } from '@/src/types';
import { colors, fonts, spacing } from '@/src/theme';
import { ReceiptCanvas } from './ReceiptCanvas';

interface PreviewSheetProps {
  config: ReceiptConfig;
  realistic: boolean;
  setRealistic: (v: boolean) => void;
  onSaveGallery: () => void;
  onSaveDraft: () => void;
  savingGallery: boolean;
  savingDraft: boolean;
}

export function PreviewSheet({
  config,
  realistic,
  setRealistic,
  onSaveGallery,
  onSaveDraft,
  savingGallery,
  savingDraft,
}: PreviewSheetProps) {
  const insets = useSafeAreaInsets();
  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => [78, '92%'], []);

  const expand = useCallback(() => sheetRef.current?.snapToIndex(1), []);

  return (
    <BottomSheet
      ref={sheetRef}
      index={0}
      snapPoints={snapPoints}
      enablePanDownToClose={false}
      handleComponent={null}
      backgroundStyle={styles.sheetBg}
      style={styles.sheet}
    >
      <BottomSheetView style={styles.handleWrap}>
        <Pressable
          style={styles.handleBtn}
          onPress={expand}
          testID="preview-handle"
        >
          <MaterialCommunityIcons
            name="chevron-up"
            size={20}
            color={colors.onSurfaceInverse}
          />
          <Text style={styles.handleText}>LIVE PREVIEW</Text>
          <Text style={styles.handleMode}>
            {realistic ? 'REALISTIC' : 'CLEAN'}
          </Text>
        </Pressable>
      </BottomSheetView>

      <BottomSheetScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* mode toggle */}
        <View style={styles.toggle}>
          <Pressable
            style={[styles.toggleBtn, !realistic && styles.toggleActive]}
            onPress={() => setRealistic(false)}
            testID="mode-clean"
          >
            <Text
              style={[
                styles.toggleText,
                !realistic && styles.toggleTextActive,
              ]}
            >
              CLEAN
            </Text>
          </Pressable>
          <Pressable
            style={[styles.toggleBtn, realistic && styles.toggleActive]}
            onPress={() => setRealistic(true)}
            testID="mode-realistic"
          >
            <Text
              style={[styles.toggleText, realistic && styles.toggleTextActive]}
            >
              REALISTIC
            </Text>
          </Pressable>
        </View>

        {/* preview */}
        <View
          style={[
            styles.previewStage,
            realistic && styles.previewStageReal,
          ]}
        >
          <ReceiptCanvas config={config} realistic={realistic} />
        </View>

        {/* actions */}
        <Pressable
          style={[styles.primaryBtn, savingGallery && styles.btnDisabled]}
          onPress={onSaveGallery}
          disabled={savingGallery}
          testID="save-gallery-button"
        >
          {savingGallery ? (
            <ActivityIndicator color={colors.onBrand} />
          ) : (
            <>
              <MaterialCommunityIcons
                name="download"
                size={18}
                color={colors.onBrand}
              />
              <Text style={styles.primaryText}>SAVE TO GALLERY</Text>
            </>
          )}
        </Pressable>

        <Pressable
          style={[styles.secondaryBtn, savingDraft && styles.btnDisabled]}
          onPress={onSaveDraft}
          disabled={savingDraft}
          testID="save-draft-button"
        >
          {savingDraft ? (
            <ActivityIndicator color={colors.onSurface} />
          ) : (
            <>
              <MaterialCommunityIcons
                name="content-save-outline"
                size={18}
                color={colors.onSurface}
              />
              <Text style={styles.secondaryText}>SAVE AS DRAFT</Text>
            </>
          )}
        </Pressable>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheet: {
    borderTopWidth: 2,
    borderColor: colors.borderStrong,
  },
  sheetBg: {
    backgroundColor: colors.surface,
    borderRadius: 0,
  },
  handleWrap: {
    backgroundColor: colors.onSurface,
  },
  handleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  handleText: {
    fontFamily: fonts.monoBold,
    fontSize: 13,
    letterSpacing: 2,
    color: colors.onSurfaceInverse,
  },
  handleMode: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.brand,
    marginLeft: spacing.xs,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    alignItems: 'stretch',
  },
  toggle: {
    flexDirection: 'row',
    borderWidth: 2,
    borderColor: colors.borderStrong,
    marginBottom: spacing.lg,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  toggleActive: { backgroundColor: colors.onSurface },
  toggleText: {
    fontFamily: fonts.monoBold,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.onSurface,
  },
  toggleTextActive: { color: colors.onSurfaceInverse },
  previewStage: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    marginBottom: spacing.lg,
  },
  previewStageReal: { backgroundColor: '#2A2723' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.brand,
    paddingVertical: spacing.lg,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    marginBottom: spacing.md,
  },
  primaryText: {
    fontFamily: fonts.monoBold,
    fontSize: 14,
    letterSpacing: 1,
    color: colors.onBrand,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    paddingVertical: spacing.lg,
    borderWidth: 2,
    borderColor: colors.borderStrong,
  },
  secondaryText: {
    fontFamily: fonts.monoBold,
    fontSize: 14,
    letterSpacing: 1,
    color: colors.onSurface,
  },
  btnDisabled: { opacity: 0.6 },
});
