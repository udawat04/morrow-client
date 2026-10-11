import { View, Text, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function SuperAdminCorrectionsScreen() {
  return (
    <ScrollView className="flex-1 bg-app-bg" contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
      <View className="bg-white rounded-3xl p-8 border border-card-border shadow-xs items-center">
        <View className="w-14 h-14 rounded-2xl bg-brand-blue-light items-center justify-center mb-3">
          <Ionicons name="build-outline" size={28} color="#2563EB" />
        </View>
        <Text className="font-fraunces text-xl font-bold text-text-heading text-center">Data Corrections</Text>
        <Text className="font-inter text-text-secondary text-xs text-center mt-1">
          Review tenant balance, room allotment, and payment ledger discrepancy requests.
        </Text>
        <Text className="font-inter text-text-muted text-xs text-center mt-4 italic">
          No pending correction requests from PG owners at this time.
        </Text>
      </View>
    </ScrollView>
  );
}
