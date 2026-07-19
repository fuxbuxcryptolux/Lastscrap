import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { ReceiptItem } from '@/src/types';
import { colors, fonts, spacing } from '@/src/theme';

interface ItemRowProps {
  index: number;
  item: ReceiptItem;
  onChange: (patch: Partial<ReceiptItem>) => void;
  onRemove: () => void;
}

function Cell({
  label,
  value,
  onChangeText,
  flex,
  keyboardType,
  testID,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  flex: number;
  keyboardType?: 'default' | 'decimal-pad';
  testID?: string;
}) {
  return (
    <View style={{ flex }}>
      <Text style={styles.cellLabel}>{label}</Text>
      <TextInput
        style={styles.cellInput}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholderTextColor={colors.muted}
        testID={testID}
      />
    </View>
  );
}

export function ItemRow({ index, item, onChange, onRemove }: ItemRowProps) {
  return (
    <View style={styles.wrap} testID={`item-row-${index}`}>
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cellLabel}>ITEM NAME</Text>
          <TextInput
            style={styles.cellInput}
            value={item.name}
            onChangeText={(t) => onChange({ name: t })}
            autoCapitalize="characters"
            autoCorrect={false}
            testID={`item-name-${index}`}
          />
        </View>
        <Pressable
          onPress={onRemove}
          style={styles.remove}
          hitSlop={8}
          testID={`item-remove-${index}`}
        >
          <MaterialCommunityIcons name="close" size={18} color={colors.onBrand} />
        </Pressable>
      </View>
      <View style={styles.bottomRow}>
        <Cell
          label="CODE / UPC"
          value={item.code}
          onChangeText={(t) => onChange({ code: t })}
          flex={3}
          testID={`item-code-${index}`}
        />
        <Cell
          label="FLAG"
          value={item.flag}
          onChangeText={(t) => onChange({ flag: t })}
          flex={1}
          testID={`item-flag-${index}`}
        />
        <Cell
          label="PRICE"
          value={item.price}
          onChangeText={(t) => onChange({ price: t })}
          flex={2}
          keyboardType="decimal-pad"
          testID={`item-price-${index}`}
        />
        <Cell
          label="TAX"
          value={item.taxCode}
          onChangeText={(t) => onChange({ taxCode: t })}
          flex={1}
          testID={`item-tax-${index}`}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 2,
    borderColor: colors.borderStrong,
    padding: spacing.sm,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
  },
  topRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  bottomRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  remove: {
    width: 38,
    height: 38,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellLabel: {
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 0.5,
    color: colors.muted,
    marginBottom: 2,
  },
  cellInput: {
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    fontFamily: fonts.mono,
    fontSize: 13,
    color: colors.onSurface,
  },
});
