import { Ionicons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Tabs } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { THEME } from "@/theme";

const TAB_META: Record<
  string,
  { label: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  index: { label: "Jual Beli", icon: "bag-handle-outline" },
  "open-po": { label: "Open PO", icon: "receipt-outline" },
  linusku: { label: "LINUSKU", icon: "bus-outline" },
  berita: { label: "Berita", icon: "newspaper-outline" },
  jelajahi: { label: "Jelajahi", icon: "compass-outline" },
};

function FloatingPillTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        { bottom: 12 + insets.bottom },
      ]}
    >
      <View style={styles.pillBar}>
        {state.routes.map((route, idx) => {
          const focused = state.index === idx;
          const meta = TAB_META[route.name] || {
            label: route.name,
            icon: "ellipse-outline" as const,
          };

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          if (focused) {
            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                style={styles.activePill}
                accessibilityRole="tab"
                accessibilityState={{ selected: true }}
              >
                <Ionicons name={meta.icon} size={17} color={THEME.emeraldForest} />
                <Text style={styles.activeLabel} numberOfLines={1}>
                  {meta.label}
                </Text>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={styles.inactiveBtn}
              accessibilityRole="tab"
              accessibilityState={{ selected: false }}
              accessibilityLabel={meta.label}
            >
              <Ionicons name={meta.icon} size={20} color="rgba(255,255,255,0.84)" />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingPillTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: "Jual Beli" }} />
      <Tabs.Screen name="open-po" options={{ title: "Open PO" }} />
      <Tabs.Screen name="linusku" options={{ title: "LINUSKU" }} />
      <Tabs.Screen name="berita" options={{ title: "Berita" }} />
      <Tabs.Screen name="jelajahi" options={{ title: "Jelajahi" }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  pillBar: {
    width: "92%",
    maxWidth: 360,
    backgroundColor: THEME.emeraldForest,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.emeraldForest,
    padding: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#0A2E1F",
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  activePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: THEME.radius.pill,
    backgroundColor: "#D4F56A",
  },
  activeLabel: {
    color: THEME.emeraldForest,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: -0.2,
  },
  inactiveBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.pill,
  },
});
