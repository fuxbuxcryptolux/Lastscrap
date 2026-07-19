import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ReceiptConfig, ReceiptItem, TaxLine, Draft } from '@/src/types';
import { buildPreset } from '@/src/presets';
import { mkItem, mkTax } from '@/src/receiptUtils';
import { colors, fonts, spacing } from '@/src/theme';

type ToastType = 'success' | 'error' | 'info';

interface ReceiptContextValue {
  config: ReceiptConfig;
  realistic: boolean;
  presetId: string;
  setRealistic: (v: boolean) => void;
  update: (patch: Partial<ReceiptConfig>) => void;
  setItem: (key: string, patch: Partial<ReceiptItem>) => void;
  addItem: () => void;
  removeItem: (key: string) => void;
  setTax: (key: string, patch: Partial<TaxLine>) => void;
  addTax: () => void;
  removeTax: (key: string) => void;
  applyPreset: (id: string) => void;
  loadDraft: (draft: Draft) => void;
  loadConfig: (config: ReceiptConfig, presetId?: string) => void;
  showToast: (message: string, type?: ToastType) => void;
}

const ReceiptContext = createContext<ReceiptContextValue | null>(null);

export function useReceipt(): ReceiptContextValue {
  const ctx = useContext(ReceiptContext);
  if (!ctx) throw new Error('useReceipt must be used within ReceiptProvider');
  return ctx;
}

export function ReceiptProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [config, setConfig] = useState<ReceiptConfig>(() =>
    buildPreset('walmart'),
  );
  const [realistic, setRealistic] = useState(false);
  const [presetId, setPresetId] = useState('walmart');

  // ---- toast ----
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(
    null,
  );
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info') => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setToast({ message, type });
      Animated.timing(toastOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
      hideTimer.current = setTimeout(() => {
        Animated.timing(toastOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: Platform.OS !== 'web',
        }).start(() => setToast(null));
      }, 2400);
    },
    [toastOpacity],
  );

  const update = useCallback((patch: Partial<ReceiptConfig>) => {
    setConfig((c) => ({ ...c, ...patch }));
  }, []);

  const setItem = useCallback((key: string, patch: Partial<ReceiptItem>) => {
    setConfig((c) => ({
      ...c,
      items: c.items.map((it) => (it.key === key ? { ...it, ...patch } : it)),
    }));
  }, []);

  const addItem = useCallback(() => {
    setConfig((c) => ({ ...c, items: [...c.items, mkItem('NEW ITEM', '', '', '0.00', '')] }));
  }, []);

  const removeItem = useCallback((key: string) => {
    setConfig((c) => ({ ...c, items: c.items.filter((it) => it.key !== key) }));
  }, []);

  const setTax = useCallback((key: string, patch: Partial<TaxLine>) => {
    setConfig((c) => ({
      ...c,
      taxes: c.taxes.map((t) => (t.key === key ? { ...t, ...patch } : t)),
    }));
  }, []);

  const addTax = useCallback(() => {
    setConfig((c) => ({
      ...c,
      taxes: [...c.taxes, mkTax(`TAX ${c.taxes.length + 1}`, '0.000', '0.00')],
    }));
  }, []);

  const removeTax = useCallback((key: string) => {
    setConfig((c) => ({ ...c, taxes: c.taxes.filter((t) => t.key !== key) }));
  }, []);

  const applyPreset = useCallback((id: string) => {
    setConfig(buildPreset(id));
    setPresetId(id);
  }, []);

  const loadDraft = useCallback((draft: Draft) => {
    setConfig(draft.config);
    setRealistic(!!draft.realistic);
    setPresetId(draft.preset_id);
  }, []);

  const loadConfig = useCallback(
    (cfg: ReceiptConfig, pid?: string) => {
      setConfig(cfg);
      setPresetId(pid ?? cfg.presetId ?? 'custom');
    },
    [],
  );

  const value = useMemo(
    () => ({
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
      loadDraft,
      loadConfig,
      showToast,
    }),
    [
      config,
      realistic,
      presetId,
      update,
      setItem,
      addItem,
      removeItem,
      setTax,
      addTax,
      removeTax,
      applyPreset,
      loadDraft,
      loadConfig,
      showToast,
    ],
  );

  const toastBg =
    toast?.type === 'success'
      ? colors.success
      : toast?.type === 'error'
        ? colors.brand
        : colors.onSurface;

  return (
    <ReceiptContext.Provider value={value}>
      {children}
      {toast && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toast,
            {
              top: insets.top + spacing.sm,
              backgroundColor: toastBg,
              opacity: toastOpacity,
            },
          ]}
          testID="app-toast"
        >
          <Text style={styles.toastText}>{toast.message}</Text>
        </Animated.View>
      )}
    </ReceiptContext.Provider>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    zIndex: 1000,
  },
  toastText: {
    color: colors.onSurfaceInverse,
    fontFamily: fonts.monoBold,
    fontSize: 12,
    textAlign: 'center',
  },
});
