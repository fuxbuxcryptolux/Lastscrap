import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import {
  BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, spacing } from '@/src/theme';

const ICONS: Record<string, string> = {
  index: 'receipt',
  quick: 'flash',
  scan: 'camera',
  loot: 'trophy',
  drafts: 'folder',
};

function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.bar}>
      {state.routes.map((route, i) => {
        const focused = state.index === i;
        const { options } = descriptors[route.key];
        const label = (options.title ?? route.name).toUpperCase();
        const base = ICONS[route.name] ?? 'square';
        const iconName = (focused ? base : `${base}-outline`) as any;
        return (
          <Pressable
            key={route.key}
            onPress={() => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            }}
            style={[
              styles.tab,
              { paddingBottom: insets.bottom + spacing.sm },
              focused && styles.tabActive,
            ]}
            testID={`tab-${route.name}`}
          >
            <MaterialCommunityIcons
              name={iconName}
              size={22}
              color={focused ? colors.onSurfaceInverse : colors.onSurface}
            />
            <Text
              style={[
                styles.label,
                { color: focused ? colors.onSurfaceInverse : colors.onSurface },
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: 'Create' }} />
      <Tabs.Screen name="quick" options={{ title: 'Quick' }} />
      <Tabs.Screen name="scan" options={{ title: 'Scan' }} />
      <Tabs.Screen name="loot" options={{ title: 'Loot' }} />
      <Tabs.Screen name="drafts" options={{ title: 'Drafts' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 2,
    borderColor: colors.borderStrong,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.md,
    gap: 2,
  },
  tabActive: { backgroundColor: colors.onSurface },
  label: {
    fontFamily: fonts.monoBold,
    fontSize: 10,
    letterSpacing: 1,
  },
});
