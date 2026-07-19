import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, spacing } from '@/src/theme';

export function Section({ title }: { title: string }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.text}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.onSurface,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  text: {
    color: colors.onSurfaceInverse,
    fontFamily: fonts.monoBold,
    fontSize: 12,
    letterSpacing: 2,
  },
});
