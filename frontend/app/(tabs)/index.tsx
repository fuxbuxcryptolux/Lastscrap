import React, { useRef, useState } from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import * as MediaLibrary from 'expo-media-library';
import * as Haptics from 'expo-haptics';

import { useReceipt } from '@/src/store/ReceiptContext';
import { PRESETS } from '@/src/presets';
import { resolveDisplay } from '@/src/receiptUtils';
import { saveDraft, registerLoot, registryFromConfig } from '@/src/api';
import { colors, fonts, spacing } from '@/src/theme';
import { Field } from '@/src/components/Field';
import { Section } from '@/src/components/Section';
import { ItemRow } from '@/src/components/ItemRow';
import { ReceiptCanvas } from '@/src/components/ReceiptCanvas';
import { PreviewSheet } from '@/src/components/PreviewSheet';

export default function CreateScreen() {
  const insets = useSafeAreaInsets();
  const {
    config,
    realistic,
    presetId,
    setRealistic,
    update,
    setItem,
    addItem,
    removeItem,
    setTax,
    addTax,
    removeTax,
    applyPreset,
    showToast,
  } = useReceipt();

  const captureViewRef = useRef<View>(null);
  const [savingGallery, setSavingGallery] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [permBlocked, setPermBlocked] = useState(false);

  const totals = resolveDisplay(config);

  async function ensureMediaPermission(): Promise<boolean> {
    const current = await MediaLibrary.getPermissionsAsync();
    if (current.granted) return true;
    if (current.canAskAgain) {
      const req = await MediaLibrary.requestPermissionsAsync();
      if (req.granted) return true;
      if (!req.canAskAgain) setPermBlocked(true);
      return false;
    }
    setPermBlocked(true);
    return false;
  }

  async function handleSaveGallery() {
    if (savingGallery) return;
    setSavingGallery(true);
    try {
      const ok = await ensureMediaPermission();
      if (!ok) {
        setSavingGallery(false);
        return;
      }
      const uri = await captureRef(captureViewRef, {
        format: 'png',
        quality: 1,
      });
      await MediaLibrary.saveToLibraryAsync(uri);
      registerLoot(registryFromConfig(config)).catch(() => {});
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('Receipt saved to gallery', 'success');
    } catch (e) {
      showToast('Could not save image', 'error');
    } finally {
      setSavingGallery(false);
    }
  }

  async function handleSaveDraft() {
    if (savingDraft) return;
    setSavingDraft(true);
    try {
      let thumbnail: string | undefined;
      try {
        thumbnail = await captureRef(captureViewRef, {
          format: 'png',
          quality: 0.4,
          result: 'base64',
        });
      } catch {
        thumbnail = undefined; // capture unsupported (e.g. web) — save without preview
      }
      await saveDraft({
        name: `${config.storeName} · ${config.date}`,
        preset_id: presetId,
        config,
        thumbnail,
        realistic,
      });
      registerLoot(registryFromConfig(config)).catch(() => {});
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('Draft saved', 'success');
    } catch (e) {
      showToast('Could not save draft', 'error');
    } finally {
      setSavingDraft(false);
    }
  }

  return (
    <View style={styles.root}>
      {/* Hidden capture layer (rendered behind opaque UI) */}
      <View style={styles.captureLayer} pointerEvents="none">
        <View ref={captureViewRef} collapsable={false} style={styles.captureInner}>
          <ReceiptCanvas config={config} realistic={realistic} />
        </View>
      </View>

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>THERMALGEN</Text>
            <Text style={styles.subtitle}>RECEIPT STUDIO</Text>
          </View>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>GEN</Text>
          </View>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
          style={styles.chipScroll}
        >
          {PRESETS.map((p) => {
            const active = presetId === p.id;
            return (
              <Pressable
                key={p.id}
                onPress={() => applyPreset(p.id)}
                style={[styles.chip, active && styles.chipActive]}
                testID={`preset-${p.id}`}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {p.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Form */}
      <KeyboardAwareScrollView
        style={styles.form}
        contentContainerStyle={styles.formContent}
        bottomOffset={20}
        showsVerticalScrollIndicator={false}
        testID="editor-scroll"
      >
        <Section title="STORE INFO" />
        <Field
          label="STORE NAME"
          value={config.storeName}
          onChangeText={(t) => update({ storeName: t })}
          testID="field-store-name"
        />
        <Field
          label="PHONE"
          value={config.phone}
          onChangeText={(t) => update({ phone: t })}
        />
        <Field
          label="MANAGER / SERVER"
          value={config.manager}
          onChangeText={(t) => update({ manager: t })}
        />
        <Field
          label="ADDRESS"
          value={config.address}
          onChangeText={(t) => update({ address: t })}
        />
        <Field
          label="CITY / STATE / ZIP"
          value={config.cityLine}
          onChangeText={(t) => update({ cityLine: t })}
        />
        <Field
          label="STORE INFO LINE"
          value={config.storeInfoLine}
          onChangeText={(t) => update({ storeInfoLine: t })}
        />
        <Field
          label="FEEDBACK LINE"
          value={config.feedbackLine}
          onChangeText={(t) => update({ feedbackLine: t })}
          autoCapitalize="none"
        />
        <Field
          label="THANK YOU ID"
          value={config.thankYouId}
          onChangeText={(t) => update({ thankYouId: t })}
        />

        <Section title="LINE ITEMS" />
        {config.items.map((it, i) => (
          <ItemRow
            key={it.key}
            index={i}
            item={it}
            onChange={(patch) => setItem(it.key, patch)}
            onRemove={() => removeItem(it.key)}
          />
        ))}
        <Pressable style={styles.addBtn} onPress={addItem} testID="add-item-button">
          <Text style={styles.addBtnText}>+ ADD ITEM</Text>
        </Pressable>

        <Section title="TOTALS" />
        <View style={styles.switchRow}>
          <View>
            <Text style={styles.switchLabel}>AUTO-CALCULATE</Text>
            <Text style={styles.switchHint}>Sum items · apply tax %</Text>
          </View>
          <Switch
            value={config.autoTotals}
            onValueChange={(v) => update({ autoTotals: v })}
            trackColor={{ true: colors.brand, false: colors.surfaceTertiary }}
            thumbColor={colors.surface}
            testID="auto-totals-switch"
          />
        </View>
        <Field
          label="SUBTOTAL"
          value={config.autoTotals ? totals.subtotal : config.subtotal}
          onChangeText={(t) => update({ subtotal: t })}
          keyboardType="decimal-pad"
          editable={!config.autoTotals}
          testID="field-subtotal"
        />
        {config.taxes.map((tx, i) => (
          <View key={tx.key} style={styles.taxBlock} testID={`tax-block-${i}`}>
            <View style={styles.taxTop}>
              <View style={{ flex: 1 }}>
                <Field
                  label="TAX LABEL"
                  value={tx.label}
                  onChangeText={(t) => setTax(tx.key, { label: t })}
                />
              </View>
              <Pressable
                onPress={() => removeTax(tx.key)}
                style={styles.taxRemove}
                testID={`tax-remove-${i}`}
              >
                <Text style={styles.taxRemoveText}>✕</Text>
              </Pressable>
            </View>
            <View style={styles.taxCols}>
              <View style={{ flex: 1 }}>
                <Field
                  label="RATE %"
                  value={tx.rate}
                  onChangeText={(t) => setTax(tx.key, { rate: t })}
                  keyboardType="decimal-pad"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Field
                  label="AMOUNT"
                  value={
                    config.autoTotals
                      ? totals.taxes[i]?.amount ?? ''
                      : tx.amount
                  }
                  onChangeText={(t) => setTax(tx.key, { amount: t })}
                  keyboardType="decimal-pad"
                  editable={!config.autoTotals}
                />
              </View>
            </View>
          </View>
        ))}
        <Pressable style={styles.addBtn} onPress={addTax} testID="add-tax-button">
          <Text style={styles.addBtnText}>+ ADD TAX LINE</Text>
        </Pressable>
        <Field
          label="TOTAL"
          value={config.autoTotals ? totals.total : config.total}
          onChangeText={(t) => update({ total: t })}
          keyboardType="decimal-pad"
          editable={!config.autoTotals}
          testID="field-total"
        />

        <Section title="PAYMENT" />
        <Field
          label="TENDER TYPE"
          value={config.tenderType}
          onChangeText={(t) => update({ tenderType: t })}
        />
        <Field
          label="TENDER AMOUNT"
          value={config.tenderAmount}
          onChangeText={(t) => update({ tenderAmount: t })}
          keyboardType="decimal-pad"
        />
        <Field
          label="CHANGE DUE"
          value={config.changeDue}
          onChangeText={(t) => update({ changeDue: t })}
          keyboardType="decimal-pad"
        />
        <Field
          label="PAYMENT METHOD"
          value={config.paymentMethod}
          onChangeText={(t) => update({ paymentMethod: t })}
        />
        <Field
          label="PAY FROM"
          value={config.payFrom}
          onChangeText={(t) => update({ payFrom: t })}
        />
        <Field
          label="TOTAL PURCHASE"
          value={config.totalPurchase}
          onChangeText={(t) => update({ totalPurchase: t })}
        />
        <Field
          label="CARD TYPE"
          value={config.cardType}
          onChangeText={(t) => update({ cardType: t })}
        />
        <Field
          label="CARD LAST 4"
          value={config.cardLast4}
          onChangeText={(t) => update({ cardLast4: t })}
          keyboardType="number-pad"
        />
        <Field
          label="REF #"
          value={config.refNumber}
          onChangeText={(t) => update({ refNumber: t })}
        />
        <Field
          label="NETWORK ID"
          value={config.networkId}
          onChangeText={(t) => update({ networkId: t })}
        />
        <Field
          label="APPR CODE"
          value={config.apprCode}
          onChangeText={(t) => update({ apprCode: t })}
        />
        <Field
          label="AID"
          value={config.aid}
          onChangeText={(t) => update({ aid: t })}
        />
        <Field
          label="AAC"
          value={config.aac}
          onChangeText={(t) => update({ aac: t })}
        />
        <Field
          label="TERMINAL #"
          value={config.terminal}
          onChangeText={(t) => update({ terminal: t })}
        />

        <Section title="TRANSACTION & BARCODE" />
        <View style={styles.taxCols}>
          <View style={{ flex: 1 }}>
            <Field
              label="DATE"
              value={config.date}
              onChangeText={(t) => update({ date: t })}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label="TIME"
              value={config.time}
              onChangeText={(t) => update({ time: t })}
            />
          </View>
        </View>
        <Field
          label="# ITEMS SOLD"
          value={config.itemsSold}
          onChangeText={(t) => update({ itemsSold: t })}
          keyboardType="number-pad"
        />
        <Field
          label="TC # (TRANSACTION CODE)"
          value={config.tcNumber}
          onChangeText={(t) => update({ tcNumber: t })}
          testID="field-tc"
        />
        <Field
          label="BARCODE VALUE (ENCODED)"
          value={config.barcodeValue}
          onChangeText={(t) => update({ barcodeValue: t })}
          autoCapitalize="none"
          testID="field-barcode"
        />
        <Field
          label="TAGLINE"
          value={config.tagline}
          onChangeText={(t) => update({ tagline: t })}
          autoCapitalize="sentences"
        />
        <View style={styles.taxCols}>
          <View style={{ flex: 1 }}>
            <Field
              label="FOOTER DATE"
              value={config.footerDate}
              onChangeText={(t) => update({ footerDate: t })}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label="FOOTER TIME"
              value={config.footerTime}
              onChangeText={(t) => update({ footerTime: t })}
            />
          </View>
        </View>
      </KeyboardAwareScrollView>

      <PreviewSheet
        config={config}
        realistic={realistic}
        setRealistic={setRealistic}
        onSaveGallery={handleSaveGallery}
        onSaveDraft={handleSaveDraft}
        savingGallery={savingGallery}
        savingDraft={savingDraft}
      />

      {/* Permission blocked modal */}
      <Modal
        visible={permBlocked}
        transparent
        animationType="fade"
        onRequestClose={() => setPermBlocked(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard} testID="perm-modal">
            <Text style={styles.modalTitle}>PHOTO ACCESS NEEDED</Text>
            <Text style={styles.modalBody}>
              Enable photo library access to save your generated receipts to
              your gallery.
            </Text>
            <Pressable
              style={styles.modalPrimary}
              onPress={() => {
                setPermBlocked(false);
                Linking.openSettings();
              }}
              testID="open-settings-button"
            >
              <Text style={styles.modalPrimaryText}>OPEN SETTINGS</Text>
            </Pressable>
            <Pressable
              style={styles.modalSecondary}
              onPress={() => setPermBlocked(false)}
            >
              <Text style={styles.modalSecondaryText}>NOT NOW</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  captureLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: -1,
  },
  captureInner: { backgroundColor: 'transparent' },
  header: {
    backgroundColor: colors.surface,
    borderBottomWidth: 2,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  badge: {
    backgroundColor: colors.brand,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 2,
    borderColor: colors.borderStrong,
  },
  badgeText: {
    fontFamily: fonts.monoBold,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.onBrand,
  },
  chipScroll: { marginHorizontal: -spacing.lg, marginTop: spacing.md },
  chipRow: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  chip: {
    height: 36,
    paddingHorizontal: spacing.lg,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  chipActive: { backgroundColor: colors.onSurface },
  chipText: {
    fontFamily: fonts.monoBold,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.onSurface,
  },
  chipTextActive: { color: colors.onSurfaceInverse },
  form: { flex: 1, backgroundColor: colors.surface },
  formContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 130,
  },
  addBtn: {
    borderWidth: 2,
    borderColor: colors.borderStrong,
    borderStyle: 'dashed',
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  addBtnText: {
    fontFamily: fonts.monoBold,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.onSurface,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.borderStrong,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  switchLabel: {
    fontFamily: fonts.monoBold,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.onSurface,
  },
  switchHint: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.muted,
    marginTop: 2,
  },
  taxBlock: {
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  taxTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  taxRemove: {
    width: 34,
    height: 34,
    backgroundColor: colors.onSurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  taxRemoveText: { color: colors.onSurfaceInverse, fontFamily: fonts.monoBold },
  taxCols: { flexDirection: 'row', gap: spacing.sm },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(9,9,11,0.6)',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    padding: spacing.lg,
  },
  modalTitle: {
    fontFamily: fonts.monoBold,
    fontSize: 16,
    letterSpacing: 1,
    color: colors.onSurface,
    marginBottom: spacing.sm,
  },
  modalBody: {
    fontFamily: fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: colors.onSurfaceSecondary,
    marginBottom: spacing.lg,
  },
  modalPrimary: {
    backgroundColor: colors.brand,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.borderStrong,
    marginBottom: spacing.sm,
  },
  modalPrimaryText: {
    fontFamily: fonts.monoBold,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.onBrand,
  },
  modalSecondary: { paddingVertical: spacing.sm, alignItems: 'center' },
  modalSecondaryText: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.muted,
  },
});
