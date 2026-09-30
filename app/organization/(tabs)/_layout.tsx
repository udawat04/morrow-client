import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet, View } from "react-native";
import { FloatingTabBar } from "@/components/layout/FloatingTabBar";

export default function OrganizationTabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} fadeColor="rgba(248, 250, 252, 0.95)" />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#2563EB",
        tabBarInactiveTintColor: "#64748B",
        tabBarStyle: {
          position: "absolute",
          bottom: (insets.bottom > 0 ? insets.bottom : 0) + 12,
          left: 16,
          right: 16,
          start: 16,
          end: 16,
          height: 64,
          borderRadius: 24,
          backgroundColor: Platform.OS === "android" ? "#FFFFFF" : "transparent",
          borderWidth: 1,
          borderColor: Platform.OS === "android" ? "#E2E8F0" : "rgba(226, 232, 240, 0.8)",
          elevation: 10,
          shadowColor: "#0F172A",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
          paddingTop: 8,
          paddingBottom: 8,
        },
        tabBarBackground: () =>
          Platform.OS === "ios" ? (
            <BlurView
              tint="light"
              intensity={50}
              style={[
                StyleSheet.absoluteFill,
                {
                  borderRadius: 24,
                  overflow: "hidden",
                  backgroundColor: "rgba(255, 255, 255, 0.85)",
                },
              ]}
            />
          ) : (
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  borderRadius: 24,
                  backgroundColor: "#FFFFFF",
                },
              ]}
            />
          ),
        tabBarLabelStyle: {
          fontFamily: Platform.OS === "ios" ? "System" : undefined,
          fontSize: 10,
          fontWeight: "600",
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Overview",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "grid" : "grid-outline"} size={22} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="pgs"
        options={{
          title: "My PGs",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "business" : "business-outline"} size={22} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="managers"
        options={{
          title: "Managers",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "people" : "people-outline"} size={22} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="subscription"
        options={{
          title: "Plan & Usage",
          tabBarLabel: "Plans",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "card" : "card-outline"} size={22} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "settings" : "settings-outline"} size={22} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
