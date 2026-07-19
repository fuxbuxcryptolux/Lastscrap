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
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';

import { useReceipt } from '@/src/store/ReceiptContext';
import { scanReceipt, ScanResult } from '@/src/api';
import { colors, fonts, rarityStyle, spacing } from '@/src/theme';

export default function ScanScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { showToast } = useReceipt();

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageB64, setImageB64] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [permBlocked, setPermBlocked] = useState(false);

  function setPicked(asset: ImagePicker.ImagePickerAsset | undefined) {
    if (!asset) return;
    setImageUri(asset.uri);
    let b64 = asset.base64 ?? null;
    if (!b64 && asset.uri && asset.uri.startsWith('data:')) {
      b64 = asset.uri.split(',')[1] ?? null;
    }
    setImageB64(b64);
    setResult(null);
  }

  async function pickFromLibrary() {
    const perm = await ImagePicker.getMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      if (perm.canAskAgain) {
        const req = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!req.granted) {
          if (!req.canAskAgain) setPermBlocked(true);
          return;
        }
      } else {
        setPermBlocked(true);
        return;
      }
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      base64: true,
      quality: 0.6,
    });
    if (!res.canceled) setPicked(res.assets[0]);
  }

  async function takePhoto() {
    const perm = await ImagePicker.getCameraPermissionsAsync();
    if (!perm.granted) {
      if (perm.canAskAgain) {
        const req = await ImagePicker.requestCameraPermissionsAsync();
        if (!req.granted) {
          if (!req.canAskAgain) setPermBlocked(true);
          return;
        }
      } else {
        setPermBlocked(true);
        return;
      }
    }
    const res = await ImagePicker.launchCameraAsync({
      base64: true,
      quality: 0.6,
    });
    if (!res.canceled) setPicked(res.assets[0]);
  }

  async function analyze() {
    if (!imageB64 || scanning) return;
    setScanning(true);
    try {
      const r = await scanReceipt(imageB64);
      setResult(r);
      if (r.valid) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast(`+${r.total_points} pts · ${r.loot_count} loot collected`, 'success');
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        showToast('No loot found on this image', 'error');
      }
    } catch (e) {
      showToast('Scan failed — try again', 'error');
    } finally {
      setScanning(false);
    }
  }

  function reset() {
    setImageUri(null);
    setImageB64(null);
    setResult(null);
  }

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.title}>SCAN</Text>
        <Text style={styles.subtitle}>SCAVENGE · VALIDATE · COLLECT</Text>
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: insets.bottom + spacing.xxl,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* image stage */}
        <View style={styles.stage}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.preview} contentFit="contain" />
          ) : (
            <View style={styles.placeholder}>
              <MaterialCommunityIcons
                name="barcode-scan"
                size={54}
                color={colors.muted}
              />
              <Text style={styles.placeholderText}>
                POINT AT A RECEIPT{'\n'}OR UPLOAD ONE
              </Text>
            </View>
          )}
        </View>

        {!imageUri ? (
          <>
            <Pressable style={styles.primaryBtn} onPress={takePhoto} testID="take-photo-button">
              <MaterialCommunityIcons name="camera" size={18} color={colors.onBrand} />
              <Text style={styles.primaryText}>TAKE PHOTO</Text>
            </Pressable>
            <Pressable style={styles.secondaryBtn} onPress={pickFromLibrary} testID="upload-button">
              <MaterialCommunityIcons name="image-multiple-outline" size={18} color={colors.onSurface} />
              <Text style={styles.secondaryText}>UPLOAD IMAGE</Text>
            </Pressable>
          </>
        ) : (
          <>
            {!result && (
              <Pressable style={styles.primaryBtn} onPress={analyze} testID="analyze-button">
                <MaterialCommunityIcons name="magnify-scan" size={18} color={colors.onBrand} />
                <Text style={styles.primaryText}>ANALYZE RECEIPT</Text>
              </Pressable>
            )}
            <Pressable style={styles.secondaryBtn} onPress={reset} testID="reset-button">
              <MaterialCommunityIcons name="refresh" size={18} color={colors.onSurface} />
              <Text style={styles.secondaryText}>CHOOSE ANOTHER</Text>
            </Pressable>
          </>
        )}

        {/* result */}
        {result && (
          <View style={styles.result} testID="scan-result">
            {result.valid ? (
              <>
                <View style={styles.resultHead}>
                  <View>
                    <Text style={styles.resultStore}>{result.store_name || 'UNKNOWN STORE'}</Text>
                    {!!result.tc_number && (
                      <Text style={styles.resultTc}>TC# {result.tc_number}</Text>
                    )}
                  </View>
                  <View style={styles.pointsPill}>
                    <Text style={styles.pointsPillText}>+{result.total_points}</Text>
                    <Text style={styles.pointsPillLabel}>PTS</Text>
                  </View>
                </View>

                <Text style={styles.lootHeading}>
                  LOOT COLLECTED · {result.loot_count}
                </Text>
                {result.registered && (
                  <View style={styles.regBanner} testID="registered-banner">
                    <MaterialCommunityIcons
                      name="star-four-points"
                      size={16}
                      color={colors.onSurface}
                    />
                    <Text style={styles.regBannerText}>
                      REGISTERED LOOT · RARITY BOOSTED
                      {result.bonus_points ? ` · +${result.bonus_points} BONUS` : ''}
                    </Text>
                  </View>
                )}
                {result.items.map((it, i) => {
                  const rs = rarityStyle(it.rarity);
                  return (
                    <View key={i} style={styles.lootRow} testID={`loot-${i}`}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.lootName} numberOfLines={1}>
                          {it.name}
                        </Text>
                        <Text style={styles.lootPrice}>${it.price.toFixed(2)}</Text>
                      </View>
                      <View style={[styles.rarityBadge, { backgroundColor: rs.bg }]}>
                        <Text style={[styles.rarityText, { color: rs.fg }]}>
                          {it.rarity}
                        </Text>
                      </View>
                      <Text style={styles.lootPts}>+{it.points}</Text>
                    </View>
                  );
                })}

                <Pressable
                  style={styles.gotoLoot}
                  onPress={() => router.navigate('/loot')}
                  testID="view-loot-button"
                >
                  <Text style={styles.gotoLootText}>VIEW MY LOOT →</Text>
                </Pressable>
              </>
            ) : (
              <View style={styles.invalid}>
                <MaterialCommunityIcons name="close-octagon-outline" size={40} color={colors.brand} />
                <Text style={styles.invalidTitle}>NO LOOT FOUND</Text>
                <Text style={styles.invalidBody}>
                  Couldn&apos;t read any items. Use a clearer photo of a receipt
                  with visible line items.
                </Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* scanning overlay */}
      <Modal visible={scanning} transparent animationType="fade">
        <View style={styles.scanOverlay}>
          <View style={styles.scanCard} testID="scanning-overlay">
            <ActivityIndicator size="large" color={colors.brand} />
            <Text style={styles.scanText}>SCANNING RECEIPT…</Text>
            <Text style={styles.scanSub}>Reading items with OCR</Text>
          </View>
        </View>
      </Modal>

      {/* permission blocked */}
      <Modal
        visible={permBlocked}
        transparent
        animationType="fade"
        onRequestClose={() => setPermBlocked(false)}
      >
        <View style={styles.scanOverlay}>
          <View style={styles.scanCard} testID="scan-perm-modal">
            <Text style={styles.invalidTitle}>ACCESS NEEDED</Text>
            <Text style={styles.invalidBody}>
              Enable camera / photo access to scan receipts.
            </Text>
            <Pressable
              style={styles.primaryBtn}
              onPress={() => {
                setPermBlocked(false);
                Linking.openSettings();
              }}
              testID="scan-open-settings-button"
            >
              <Text style={styles.primaryText}>OPEN SETTINGS</Text>
            </Pressable>
            <Pressable style={styles.secondaryBtn} onPress={() => setPermBlocked(false)}>
              <Text style={styles.secondaryText}>NOT NOW</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
    fontSize: 10,
    letterSpacing: 2,
    color: colors.brand,
    marginTop: 2,
  },
  stage: {
    height: 260,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  preview: { width: '100%', height: '100%' },
  placeholder: { alignItems: 'center', gap: spacing.md },
  placeholderText: {
    fontFamily: fonts.mono,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 18,
  },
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
    marginBottom: spacing.md,
  },
  secondaryText: {
    fontFamily: fonts.monoBold,
    fontSize: 14,
    letterSpacing: 1,
    color: colors.onSurface,
  },
  result: {
    marginTop: spacing.md,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    padding: spacing.md,
  },
  resultHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  resultStore: {
    fontFamily: fonts.monoBold,
    fontSize: 16,
    color: colors.onSurface,
  },
  resultTc: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.muted,
    marginTop: 2,
  },
  pointsPill: {
    backgroundColor: colors.onSurface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  pointsPillText: {
    fontFamily: fonts.monoBold,
    fontSize: 20,
    color: colors.brand,
  },
  pointsPillLabel: {
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 2,
    color: colors.onSurfaceInverse,
  },
  lootHeading: {
    fontFamily: fonts.monoBold,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.muted,
    marginBottom: spacing.sm,
  },
  regBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.warning,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  regBannerText: {
    fontFamily: fonts.monoBold,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.onSurface,
    flex: 1,
  },
  lootRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
  },
  lootName: {
    fontFamily: fonts.monoBold,
    fontSize: 13,
    color: colors.onSurface,
  },
  lootPrice: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
  rarityBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  rarityText: {
    fontFamily: fonts.monoBold,
    fontSize: 9,
    letterSpacing: 1,
  },
  lootPts: {
    fontFamily: fonts.monoBold,
    fontSize: 13,
    color: colors.onSurface,
    width: 44,
    textAlign: 'right',
  },
  gotoLoot: {
    marginTop: spacing.md,
    backgroundColor: colors.onSurface,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  gotoLootText: {
    fontFamily: fonts.monoBold,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.onSurfaceInverse,
  },
  invalid: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  invalidTitle: {
    fontFamily: fonts.monoBold,
    fontSize: 16,
    letterSpacing: 1,
    color: colors.onSurface,
  },
  invalidBody: {
    fontFamily: fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: colors.muted,
    textAlign: 'center',
  },
  scanOverlay: {
    flex: 1,
    backgroundColor: 'rgba(9,9,11,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  scanCard: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
    alignSelf: 'stretch',
  },
  scanText: {
    fontFamily: fonts.monoBold,
    fontSize: 15,
    letterSpacing: 1,
    color: colors.onSurface,
    marginTop: spacing.sm,
  },
  scanSub: { fontFamily: fonts.mono, fontSize: 11, color: colors.muted },
});
