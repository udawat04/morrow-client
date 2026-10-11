import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { getSuperAdminAuditLogs } from "../../../src/api/super-admin";
import { useToast } from "../../../src/components/ui/Toast";

export default function SuperAdminAuditLogsListScreen() {
  const toast = useToast();
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadLogs = async () => {
    try {
      const res = await getSuperAdminAuditLogs({ page: 1, limit: 30 });
      setLogs(res.data);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to load audit logs.", "error");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadLogs();
  };

  return (
    <View className="flex-1 bg-app-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#2563EB"]} />}
      >
        <View className="mb-4">
          <Text className="font-fraunces text-2xl font-bold text-text-heading">Audit Activity</Text>
          <Text className="font-inter text-xs text-text-secondary mt-0.5">
            Synchronized system security and administrative actions.
          </Text>
        </View>

        {isLoading ? (
          <View className="py-16 items-center">
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : logs.length === 0 ? (
          <View className="bg-white rounded-3xl p-8 border border-card-border items-center shadow-xs">
            <Text className="font-inter text-xs text-text-secondary">No audit logs found.</Text>
          </View>
        ) : (
          <View className="gap-3">
            {logs.map((log) => (
              <View key={log.id} className="bg-white rounded-3xl p-4 border border-card-border shadow-xs">
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="font-inter font-bold text-sm text-text-heading shrink" numberOfLines={1}>
                    {log.action}
                  </Text>
                  <Text className="font-inter text-[10px] text-text-muted shrink-0">
                    {new Date(log.createdAt).toLocaleDateString()}
                  </Text>
                </View>
                <Text className="font-inter text-xs text-text-secondary">{log.description}</Text>
                <Text className="font-inter text-[10px] text-brand-blue font-semibold mt-1">
                  By {log.actorName} ({log.actorRole})
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
