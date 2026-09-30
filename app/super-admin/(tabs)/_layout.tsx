import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet, View } from "react-native";
import { FloatingTabBar } from "@/components/layout/FloatingTabBar";

export default function SuperAdminTabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} fadeColor="rgba(250, 247, 241, 0.98)" />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#1B2A4C",
        tabBarInactiveTintColor: "#5B6478",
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
          borderColor: Platform.OS === "android" ? "#E2E8F0" : "rgba(91, 100, 120, 0.18)",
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
                  backgroundColor: "rgba(250, 247, 241, 0.85)",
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
          title: "Dashboard",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "grid" : "grid-outline"} size={22} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="organizations"
        options={{
          title: "Organizations",
          tabBarLabel: "Orgs",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "business" : "business-outline"} size={22} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="pgs"
        options={{
          title: "PGs & Deletions",
          tabBarLabel: "PGs",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "home" : "home-outline"} size={22} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="plans"
        options={{
          title: "Plans",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "pricetags" : "pricetags-outline"} size={22} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="audit"
        options={{
          title: "Audit",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "shield-checkmark" : "shield-checkmark-outline"} size={22} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Security",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "lock-closed" : "lock-closed-outline"} size={22} color={color} />
          ),
        }}
      />

      {/* Hide unused correction tab from bar if still exists */}
      <Tabs.Screen
        name="corrections"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
