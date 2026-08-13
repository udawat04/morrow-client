import { ScrollView, Text, View } from "react-native";

export default function AuditLogsScreen() {
  return (
    <ScrollView
      className="flex-1 bg-parchment"
      contentContainerClassName="p-5 pb-10"
    >
      <View className="bg-white rounded-3xl border border-slate/10 p-5">
        <Text className="font-fraunces text-2xl text-ink">Audit Logs</Text>
        <Text className="font-inter text-slate mt-2">
          No audit activity has been synced yet.
        </Text>
      </View>
    </ScrollView>
  );
}
