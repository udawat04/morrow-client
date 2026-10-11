import { View, Text, ScrollView } from "react-native";
import { useLocalSearchParams } from "expo-router";

export default function SuperAdminAuditDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScrollView className="flex-1 bg-app-bg" contentContainerStyle={{ padding: 20 }}>
      <View className="bg-white rounded-3xl p-5 border border-card-border shadow-xs">
        <Text className="font-fraunces text-xl font-bold text-text-heading">Audit Event Details</Text>
        <Text className="font-mono text-xs text-text-muted mt-1">ID: {id}</Text>
        <View className="mt-4 pt-4 border-t border-card-border">
          <Text className="font-inter text-xs text-text-secondary">
            Full event metadata and cryptographic audit signature recorded in server logs.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
