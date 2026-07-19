import React, { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import { captureRef } from 'react-native-view-shot';
import * as Haptics from 'expo-haptics';

import { useReceipt } from '@/src/store/ReceiptContext';
import {
  quickExtractItems,
  quickExtractStore,
  registerLoot,
  registryFromConfig,
  saveDraft,
} from '@/src/api';
import {
  BuildQuickOpts,
  CURATED_STORES,
  PaymentMethod,
  QuickItemInput,
  QuickStoreInput,
  StoreLocation,
  buildQuickReceipt,
  fmtDate,
  fmtTime,
  randomManager,
  taxRateForState,
} from '@/src/stores';
import { uid } from '@/src/receiptUtils';
import { ReceiptConfig } from '@/src/types';
import { colors, fonts, spacing } from '@/src/theme';
import { Field } from '@/src/components/Field';
import { Section } from '@/src/components/Section';
import { ReceiptCanvas } from '@/src/components/ReceiptCanvas';

interface QItem extends QuickItemInput {
  key: string;
}

function storeFromLocation(loc: StoreLocation): QuickStoreInput {
  return {
    displayName: loc.displayName,
    storeNumber: loc.storeNumber,
    address: loc.address,
    city: loc.city,
    state: loc.state,
    zip: loc.zip,
    phone: loc.phone,
    manager: randomManager(),
    feedbackLine: loc.feedbackLine,
    tagline: loc.tagline,
  };
}

const PAYMENTS: PaymentMethod[] = ['DEBIT', 'CREDIT', 'CASH'];

export default function QuickScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { loadConfig, setRealistic: setCtxRealistic, showToast } = useReceipt();

  const now = new Date();
  const [store, setStore] = useState<QuickStoreInput>(
    storeFromLocation(CURATED_STORES[0]),
  );
  const [items, setItems] = useState<QItem[]>([]);
  const [payment, setPayment] = useState<PaymentMethod>('DEBIT');
  const [taxRate, setTaxRate] = useState<string>(
    taxRateForState(CURATED_STORES[0].state).toFixed(3),
  );
  const [date, setDate] = useState(fmtDate(now));
  const [time, setTime] = useState(fmtTime(now));

  const [config, setConfig] = useState<ReceiptConfig | null>(null);
  const [realistic, setRealistic] = useState(false);

  const [storePicker, setStorePicker] = useState(false);
  const [scanningStore, setScanningStore] = useState(false);
  const [scanningItem, setScanningItem] = useState(false);
  const [savingGallery, setSavingGallery] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [permBlocked, setPermBlocked] = useState(false);

  const captureViewRef = React.useRef<View>(null);

  function patchStore(patch: Partial<QuickStoreInput>) {
    setStore((s) => ({ ...s, ...patch }));
  }

  function selectStore(loc: StoreLocation) {
    setStore(storeFromLocation(loc));
    setTaxRate(taxRateForState(loc.state).toFixed(3));
    setStorePicker(false);
  }

  function addManualItem() {
    setItems((its) => [
      ...its,
      { key: uid('q'), name: 'NEW ITEM', price: '0.00', quantity: '1', upc: '' },
    ]);
  }
  function patchItem(key: string, patch: Partial<QItem>) {
    setItems((its) => its.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  }
  function removeItem(key: string) {
    setItems((its) => its.filter((i) => i.key !== key));
  }

  async function pickImage(useCamera: boolean): Promise<string | null> {
    if (useCamera) {
      const p = await ImagePicker.getCameraPermissionsAsync();
      if (!p.granted) {
        if (p.canAskAgain) {
          const r = await ImagePicker.requestCameraPermissionsAsync();
          if (!r.granted) {
            if (!r.canAskAgain) setPermBlocked(true);
            return null;
          }
        } else {
          setPermBlocked(true);
          return null;
        }
      }
      const res = await ImagePicker.launchCameraAsync({
        base64: true,
        quality: 0.6,
      });
      if (res.canceled) return null;
      const a = res.assets[0];
      return a.base64 ?? (a.uri.startsWith('data:') ? a.uri.split(',')[1] : null);
    }
    const p = await ImagePicker.getMediaLibraryPermissionsAsync();
    if (!p.granted) {
      if (p.canAskAgain) {
        const r = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!r.granted) {
          if (!r.canAskAgain) setPermBlocked(true);
          return null;
        }
      } else {
        setPermBlocked(true);
        return null;
      }
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      base64: true,
      quality: 0.6,
    });
    if (res.canceled) return null;
    const a = res.assets[0];
    return a.base64 ?? (a.uri.startsWith('data:') ? a.uri.split(',')[1] : null);
  }

  async function scanStore(useCamera: boolean) {
    const b64 = await pickImage(useCamera);
    if (!b64) return;
    setScanningStore(true);
    try {
      const s = await quickExtractStore(b64);
      setStore((prev) => ({
        ...prev,
        displayName: s.store_name || prev.displayName,
        storeNumber: s.store_number || prev.storeNumber,
        address: s.address || prev.address,
        city: s.city || prev.city,
        state: s.state || prev.state,
        zip: s.zip || prev.zip,
        phone: s.phone || prev.phone,
        manager: s.manager || prev.manager || randomManager(),
      }));
      if (s.state) setTaxRate(taxRateForState(s.state).toFixed(3));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('Store details filled from photo', 'success');
    } catch {
      showToast('Could not read store photo', 'error');
    } finally {
      setScanningStore(false);
    }
  }

  async function scanItem(useCamera: boolean) {
    const b64 = await pickImage(useCamera);
    if (!b64) return;
    setScanningItem(true);
    try {
      const extracted = await quickExtractItems(b64);
      if (!extracted.length) {
        showToast('No item found in photo', 'error');
        return;
      }
      setItems((its) => [
        ...its,
        ...extracted.map((e) => ({
          key: uid('q'),
          name: e.name,
          price: (e.price ?? 0).toFixed(2),
          quantity: String(e.quantity ?? 1),
          upc: e.upc ?? '',
        })),
      ]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(`Added ${extracted.length} item(s)`, 'success');
    } catch {
      showToast('Could not read item photo', 'error');
    } finally {
      setScanningItem(false);
    }
  }

  function generate() {
    if (items.length === 0) {
      showToast('Add at least one item first', 'error');
      return;
    }
    const opts: BuildQuickOpts = {
      store,
      items,
      payment,
      taxRate,
      date,
      time,
      presetId: 'quick',
    };
    const cfg = buildQuickReceipt(opts);
    setConfig(cfg);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // Register this receipt's TC# as scannable loot (fire-and-forget).
    registerLoot(registryFromConfig(cfg))
      .then(() => showToast('Registered as scannable loot', 'success'))
      .catch(() => {});
  }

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
      if (!ok) return;
      const uri = await captureRef(captureViewRef, { format: 'png', quality: 1 });
      await MediaLibrary.saveToLibraryAsync(uri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('Receipt saved to gallery', 'success');
    } catch {
      showToast('Could not save image', 'error');
    } finally {
      setSavingGallery(false);
    }
  }

  async function handleSaveDraft() {
    if (savingDraft || !config) return;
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
        thumbnail = undefined;
      }
      await saveDraft({
        name: `${config.storeName} · ${config.date}`,
        preset_id: 'quick',
        config,
        thumbnail,
        realistic,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('Draft saved', 'success');
    } catch {
      showToast('Could not save draft', 'error');
    } finally {
      setSavingDraft(false);
    }
  }

  function editInFullEditor() {
    if (!config) return;
    loadConfig(config, 'quick');
    setCtxRealistic(realistic);
    router.navigate('/');
  }

  // ---------------- RESULT VIEW ----------------
  if (config) {
    return (
      <View style={styles.root}>
        <View style={styles.captureLayer}>
          <View ref={captureViewRef} collapsable={false} style={{ backgroundColor: 'transparent' }}>
            <ReceiptCanvas config={config} realistic={realistic} />
          </View>
        </View>

        <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
          <Text style={styles.title}>RECEIPT READY</Text>
          <Text style={styles.subtitle}>REVIEW · SAVE · EDIT</Text>
        </View>

        <ScrollView
          style={styles.formBg}
          contentContainerStyle={{
            padding: spacing.lg,
            paddingBottom: insets.bottom + spacing.xxl,
            alignItems: 'stretch',
          }}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.toggle}>
            <Pressable
              style={[styles.toggleBtn, !realistic && styles.toggleActive]}
              onPress={() => setRealistic(false)}
              testID="quick-mode-clean"
            >
              <Text style={[styles.toggleText, !realistic && styles.toggleTextActive]}>
                CLEAN
              </Text>
            </Pressable>
            <Pressable
              style={[styles.toggleBtn, realistic && styles.toggleActive]}
              onPress={() => setRealistic(true)}
              testID="quick-mode-realistic"
            >
              <Text style={[styles.toggleText, realistic && styles.toggleTextActive]}>
                REALISTIC
              </Text>
            </Pressable>
          </View>

          <View style={[styles.previewStage, realistic && styles.previewStageReal]}>
            <ReceiptCanvas config={config} realistic={realistic} />
          </View>

          <Pressable
            style={[styles.primaryBtn, savingGallery && styles.disabled]}
            onPress={handleSaveGallery}
            disabled={savingGallery}
            testID="quick-save-gallery"
          >
            {savingGallery ? (
              <ActivityIndicator color={colors.onBrand} />
            ) : (
              <>
                <MaterialCommunityIcons name="download" size={18} color={colors.onBrand} />
                <Text style={styles.primaryText}>SAVE TO GALLERY</Text>
              </>
            )}
          </Pressable>
          <Pressable
            style={[styles.secondaryBtn, savingDraft && styles.disabled]}
            onPress={handleSaveDraft}
            disabled={savingDraft}
            testID="quick-save-draft"
          >
            {savingDraft ? (
              <ActivityIndicator color={colors.onSurface} />
            ) : (
              <Text style={styles.secondaryText}>SAVE AS DRAFT</Text>
            )}
          </Pressable>
          <Pressable style={styles.secondaryBtn} onPress={editInFullEditor} testID="quick-edit-editor">
            <MaterialCommunityIcons name="pencil" size={18} color={colors.onSurface} />
            <Text style={styles.secondaryText}>EDIT IN FULL EDITOR</Text>
          </Pressable>
          <Pressable style={styles.ghostBtn} onPress={() => setConfig(null)} testID="quick-make-another">
            <Text style={styles.ghostText}>← MAKE ANOTHER</Text>
          </Pressable>
        </ScrollView>

        {renderPermModal(permBlocked, setPermBlocked)}
      </View>
    );
  }

  // ---------------- FORM VIEW ----------------
  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.title}>QUICK MAKE</Text>
        <Text style={styles.subtitle}>PHOTO → INSTANT RECEIPT</Text>
      </View>

      <KeyboardAwareScrollView
        style={styles.formBg}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingBottom: insets.bottom + 100,
        }}
        bottomOffset={20}
        showsVerticalScrollIndicator={false}
        testID="quick-scroll"
      >
        <Section title="STORE" />
        <View style={styles.rowBtns}>
          <Pressable style={styles.pickBtn} onPress={() => setStorePicker(true)} testID="store-picker-button">
            <MaterialCommunityIcons name="storefront-outline" size={16} color={colors.onSurface} />
            <Text style={styles.pickText}>PICK STORE</Text>
          </Pressable>
          <Pressable style={styles.iconBtn} onPress={() => scanStore(false)} testID="store-upload-button">
            <MaterialCommunityIcons name="image-outline" size={18} color={colors.onSurface} />
          </Pressable>
          <Pressable style={styles.iconBtn} onPress={() => scanStore(true)} testID="store-camera-button">
            <MaterialCommunityIcons name="camera-outline" size={18} color={colors.onSurface} />
          </Pressable>
        </View>

        <Field label="STORE NAME" value={store.displayName} onChangeText={(t) => patchStore({ displayName: t })} testID="quick-store-name" />
        <Field label="STORE #" value={store.storeNumber} onChangeText={(t) => patchStore({ storeNumber: t })} />
        <Field label="ADDRESS" value={store.address} onChangeText={(t) => patchStore({ address: t })} />
        <View style={styles.cols}>
          <View style={{ flex: 2 }}>
            <Field label="CITY" value={store.city} onChangeText={(t) => patchStore({ city: t })} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="STATE" value={store.state} onChangeText={(t) => { patchStore({ state: t }); if (t.length === 2) setTaxRate(taxRateForState(t).toFixed(3)); }} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="ZIP" value={store.zip} onChangeText={(t) => patchStore({ zip: t })} keyboardType="number-pad" />
          </View>
        </View>
        <Field label="PHONE" value={store.phone} onChangeText={(t) => patchStore({ phone: t })} />
        <Field label="MANAGER" value={store.manager} onChangeText={(t) => patchStore({ manager: t })} />

        <Section title="ITEMS" />
        <View style={styles.rowBtns}>
          <Pressable style={styles.pickBtn} onPress={() => scanItem(false)} testID="item-upload-button">
            <MaterialCommunityIcons name="image-outline" size={16} color={colors.onSurface} />
            <Text style={styles.pickText}>UPLOAD ITEM</Text>
          </Pressable>
          <Pressable style={styles.iconBtn} onPress={() => scanItem(true)} testID="item-camera-button">
            <MaterialCommunityIcons name="camera-outline" size={18} color={colors.onSurface} />
          </Pressable>
        </View>

        {items.length === 0 ? (
          <Text style={styles.hint}>Scan an item photo or add one manually.</Text>
        ) : (
          items.map((it, idx) => (
            <View key={it.key} style={styles.itemCard} testID={`quick-item-${idx}`}>
              <View style={styles.itemTop}>
                <View style={{ flex: 1 }}>
                  <Field label="ITEM NAME" value={it.name} onChangeText={(t) => patchItem(it.key, { name: t })} testID={`quick-item-name-${idx}`} />
                </View>
                <Pressable style={styles.remove} onPress={() => removeItem(it.key)} testID={`quick-item-remove-${idx}`}>
                  <MaterialCommunityIcons name="close" size={18} color={colors.onBrand} />
                </Pressable>
              </View>
              <View style={styles.cols}>
                <View style={{ flex: 2 }}>
                  <Field label="UNIT PRICE" value={it.price} onChangeText={(t) => patchItem(it.key, { price: t })} keyboardType="decimal-pad" testID={`quick-item-price-${idx}`} />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="QTY" value={it.quantity} onChangeText={(t) => patchItem(it.key, { quantity: t })} keyboardType="number-pad" testID={`quick-item-qty-${idx}`} />
                </View>
              </View>
            </View>
          ))
        )}
        <Pressable style={styles.addBtn} onPress={addManualItem} testID="quick-add-item">
          <Text style={styles.addBtnText}>+ ADD ITEM MANUALLY</Text>
        </Pressable>

        <Section title="DETAILS" />
        <Text style={styles.fieldLabel}>PAYMENT METHOD</Text>
        <View style={styles.segment}>
          {PAYMENTS.map((p) => (
            <Pressable
              key={p}
              style={[styles.segBtn, payment === p && styles.segActive]}
              onPress={() => setPayment(p)}
              testID={`payment-${p.toLowerCase()}`}
            >
              <Text style={[styles.segText, payment === p && styles.segTextActive]}>{p}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.cols}>
          <View style={{ flex: 1 }}>
            <Field label="DATE" value={date} onChangeText={setDate} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="TIME" value={time} onChangeText={setTime} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="TAX %" value={taxRate} onChangeText={setTaxRate} keyboardType="decimal-pad" testID="quick-tax-rate" />
          </View>
        </View>

        <Pressable style={styles.generateBtn} onPress={generate} testID="generate-receipt-button">
          <MaterialCommunityIcons name="flash" size={20} color={colors.onBrand} />
          <Text style={styles.generateText}>GENERATE RECEIPT</Text>
        </Pressable>
      </KeyboardAwareScrollView>

      {/* store picker */}
      <Modal visible={storePicker} transparent animationType="slide" onRequestClose={() => setStorePicker(false)}>
        <View style={styles.pickerBackdrop}>
          <View style={styles.pickerSheet}>
            <View style={styles.pickerHead}>
              <Text style={styles.pickerTitle}>CHOOSE A STORE</Text>
              <Pressable onPress={() => setStorePicker(false)} testID="store-picker-close">
                <MaterialCommunityIcons name="close" size={22} color={colors.onSurface} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ paddingBottom: insets.bottom + spacing.lg }}>
              {CURATED_STORES.map((loc) => (
                <Pressable key={loc.id} style={styles.storeRow} onPress={() => selectStore(loc)} testID={`store-option-${loc.id}`}>
                  <Text style={styles.storeRowName}>{loc.displayName} #{loc.storeNumber}</Text>
                  <Text style={styles.storeRowMeta}>{loc.address}, {loc.city} {loc.state}</Text>
                  <Text style={styles.storeRowMeta}>{loc.phone}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* scanning overlay */}
      <Modal visible={scanningStore || scanningItem} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.overlayCard} testID="quick-scanning-overlay">
            <ActivityIndicator size="large" color={colors.brand} />
            <Text style={styles.overlayText}>
              {scanningStore ? 'READING STORE…' : 'READING ITEM…'}
            </Text>
            <Text style={styles.overlaySub}>OCR in progress</Text>
          </View>
        </View>
      </Modal>

      {renderPermModal(permBlocked, setPermBlocked)}
    </View>
  );
}

function renderPermModal(visible: boolean, setVisible: (v: boolean) => void) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
      <View style={styles.overlay}>
        <View style={styles.overlayCard} testID="quick-perm-modal">
          <Text style={styles.overlayText}>ACCESS NEEDED</Text>
          <Text style={styles.overlaySub}>Enable camera / photo access to continue.</Text>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => {
              setVisible(false);
              Linking.openSettings();
            }}
            testID="quick-open-settings"
          >
            <Text style={styles.primaryText}>OPEN SETTINGS</Text>
          </Pressable>
          <Pressable style={styles.ghostBtn} onPress={() => setVisible(false)}>
            <Text style={styles.ghostText}>NOT NOW</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  formBg: { flex: 1, backgroundColor: colors.surface },
  captureLayer: { position: 'absolute', top: 0, left: 0, zIndex: -1, pointerEvents: 'none' },
  header: {
    backgroundColor: colors.surface,
    borderBottomWidth: 2,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  title: { fontFamily: fonts.monoBold, fontSize: 22, letterSpacing: 1, color: colors.onSurface },
  subtitle: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 2, color: colors.brand, marginTop: 2 },
  rowBtns: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  pickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    paddingVertical: spacing.md,
  },
  pickText: { fontFamily: fonts.monoBold, fontSize: 12, letterSpacing: 1, color: colors.onSurface },
  iconBtn: {
    width: 48,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cols: { flexDirection: 'row', gap: spacing.sm },
  fieldLabel: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.muted,
    marginBottom: spacing.xs,
  },
  hint: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.muted,
    marginBottom: spacing.md,
  },
  itemCard: {
    borderWidth: 2,
    borderColor: colors.borderStrong,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  itemTop: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  remove: {
    width: 38,
    height: 38,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  addBtn: {
    borderWidth: 2,
    borderColor: colors.borderStrong,
    borderStyle: 'dashed',
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  addBtnText: { fontFamily: fonts.monoBold, fontSize: 12, letterSpacing: 1, color: colors.onSurface },
  segment: { flexDirection: 'row', borderWidth: 2, borderColor: colors.borderStrong, marginBottom: spacing.md },
  segBtn: { flex: 1, paddingVertical: spacing.md, alignItems: 'center', backgroundColor: colors.surface },
  segActive: { backgroundColor: colors.onSurface },
  segText: { fontFamily: fonts.monoBold, fontSize: 12, letterSpacing: 1, color: colors.onSurface },
  segTextActive: { color: colors.onSurfaceInverse },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.brand,
    paddingVertical: spacing.lg,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    marginTop: spacing.md,
  },
  generateText: { fontFamily: fonts.monoBold, fontSize: 15, letterSpacing: 1, color: colors.onBrand },
  // result
  toggle: { flexDirection: 'row', borderWidth: 2, borderColor: colors.borderStrong, marginBottom: spacing.lg },
  toggleBtn: { flex: 1, paddingVertical: spacing.md, alignItems: 'center', backgroundColor: colors.surface },
  toggleActive: { backgroundColor: colors.onSurface },
  toggleText: { fontFamily: fonts.monoBold, fontSize: 12, letterSpacing: 1, color: colors.onSurface },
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
  primaryText: { fontFamily: fonts.monoBold, fontSize: 14, letterSpacing: 1, color: colors.onBrand },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    paddingVertical: spacing.lg,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    marginBottom: spacing.md,
  },
  secondaryText: { fontFamily: fonts.monoBold, fontSize: 14, letterSpacing: 1, color: colors.onSurface },
  ghostBtn: { paddingVertical: spacing.md, alignItems: 'center' },
  ghostText: { fontFamily: fonts.mono, fontSize: 12, letterSpacing: 1, color: colors.muted },
  disabled: { opacity: 0.6 },
  // picker
  pickerBackdrop: { flex: 1, backgroundColor: 'rgba(9,9,11,0.5)', justifyContent: 'flex-end' },
  pickerSheet: { backgroundColor: colors.surface, borderTopWidth: 2, borderColor: colors.borderStrong },
  pickerHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 2,
    borderColor: colors.borderStrong,
  },
  pickerTitle: { fontFamily: fonts.monoBold, fontSize: 14, letterSpacing: 1, color: colors.onSurface },
  storeRow: { padding: spacing.lg, borderBottomWidth: 1, borderColor: colors.border },
  storeRowName: { fontFamily: fonts.monoBold, fontSize: 14, color: colors.onSurface },
  storeRowMeta: { fontFamily: fonts.mono, fontSize: 11, color: colors.muted, marginTop: 2 },
  // overlays
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(9,9,11,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  overlayCard: {
    alignSelf: 'stretch',
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  overlayText: { fontFamily: fonts.monoBold, fontSize: 15, letterSpacing: 1, color: colors.onSurface, marginTop: spacing.sm },
  overlaySub: { fontFamily: fonts.mono, fontSize: 11, color: colors.muted, marginBottom: spacing.sm },
});
