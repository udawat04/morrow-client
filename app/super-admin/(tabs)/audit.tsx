import { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getSuperAdminAuditLogs } from "../../../src/api/super-admin";

export default function SuperAdminAuditScreen() {
  const insets = useSafeAreaInsets();
  const [logs, setLogs] = useState<any[]>([]);
  const [pagination, setPagination] = useState<any>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadLogs = useCallback(async (targetPage = 1) => {
    try {
      const res = await getSuperAdminAuditLogs({
        page: targetPage,
        limit: 20,
        search: search.trim() || undefined,
        actorRole: roleFilter,
      });
      setLogs(res.data);
      setPagination(res.pagination);
      setPage(targetPage);
    } catch (err) {
      console.error("Failed to load audit logs:", err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [search, roleFilter]);

  useEffect(() => {
    loadLogs(1);
  }, [loadLogs]);

  const onRefresh = () => {
    setRefreshing(true);
    loadLogs(1);
  };

  return (
    <View className="flex-1 bg-parchment" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: (insets.bottom > 0 ? insets.bottom : 12) + 88,
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#1B2A4C"]} />}
      >
        {/* Title */}
        <View className="mb-5">
          <Text className="font-inter font-bold text-xs uppercase tracking-widest text-slate">
            Security & Compliance
          </Text>
          <Text className="font-fraunces text-3xl text-ink mt-1">Platform Audit Trail</Text>
        </View>

        {/* Search */}
        <View className="bg-white rounded-2xl border border-slate/20 px-4 py-2.5 flex-row items-center gap-3 mb-4 shadow-sm">
          <Ionicons name="search-outline" size={20} color="#5B6478" />
          <TextInput
            placeholder="Search audit actions, descriptions, actors..."
            placeholderTextColor="#5B6478"
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => loadLogs(1)}
            returnKeyType="search"
            className="flex-1 font-inter text-ink text-sm py-1"
          />
          {search ? (
            <Pressable onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color="#5B6478" />
            </Pressable>
          ) : null}
        </View>

        {/* Role Filters */}
        <View className="flex-row gap-2 mb-6">
          <FilterTab label="All Roles" active={roleFilter === undefined} onPress={() => setRoleFilter(undefined)} />
          <FilterTab label="Super Admin" active={roleFilter === "SUPER_ADMIN"} onPress={() => setRoleFilter("SUPER_ADMIN")} />
          <FilterTab label="Org Owners" active={roleFilter === "ORGANIZATION_OWNER"} onPress={() => setRoleFilter("ORGANIZATION_OWNER")} />
          <FilterTab label="PG Owners" active={roleFilter === "PG_OWNER"} onPress={() => setRoleFilter("PG_OWNER")} />
        </View>

        {/* Audit List */}
        {isLoading ? (
          <View className="py-12 items-center">
            <ActivityIndicator size="large" color="#1B2A4C" />
          </View>
        ) : logs.length === 0 ? (
          <View className="bg-white rounded-3xl p-8 border border-slate/15 items-center">
            <Ionicons name="shield-checkmark-outline" size={48} color="#5B6478" />
            <Text className="font-inter font-semibold text-ink text-base mt-3">No audit logs found</Text>
          </View>
        ) : (
          <View className="gap-3 mb-6">
            {logs.map((log) => (
              <View key={log.id || log._id} className="bg-white rounded-2xl p-4 border border-slate/15 shadow-sm">
                <View className="flex-row items-center justify-between mb-1.5">
                  <View className="bg-slate/10 px-2 py-0.5 rounded-md">
                    <Text className="font-mono text-xs font-bold text-ink">{log.action}</Text>
                  </View>
                  <Text className="font-inter text-[10px] text-slate">
                    {new Date(log.createdAt).toLocaleString()}
                  </Text>
                </View>

                <Text className="font-inter text-xs text-ink leading-5 mb-2">{log.description}</Text>

                <View className="pt-2 border-t border-slate/10 flex-row items-center justify-between">
                  <Text className="font-inter text-[11px] text-gold font-semibold">
                    Actor: {log.actorName || "System"}
                  </Text>
                  <View className="bg-parchment px-2 py-0.5 rounded-full border border-slate/15">
                    <Text className="font-inter text-[10px] text-slate font-medium">{log.actorRole}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 ? (
          <View className="flex-row items-center justify-between bg-white rounded-2xl p-3 border border-slate/15 mb-6">
            <Pressable
              disabled={!pagination.hasPreviousPage}
              onPress={() => loadLogs(page - 1)}
              className={`px-4 py-2 rounded-xl ${
                pagination.hasPreviousPage ? "bg-ink" : "bg-slate/10"
              }`}
            >
              <Text
                className={`font-inter font-semibold text-xs ${
                  pagination.hasPreviousPage ? "text-parchment" : "text-slate"
                }`}
              >
                Previous
              </Text>
            </Pressable>

            <Text className="font-inter font-semibold text-xs text-ink">
              Page {pagination.page} of {pagination.totalPages}
            </Text>

            <Pressable
              disabled={!pagination.hasNextPage}
              onPress={() => loadLogs(page + 1)}
              className={`px-4 py-2 rounded-xl ${
                pagination.hasNextPage ? "bg-ink" : "bg-slate/10"
              }`}
            >
              <Text
                className={`font-inter font-semibold text-xs ${
                  pagination.hasNextPage ? "text-parchment" : "text-slate"
                }`}
              >
                Next
              </Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function FilterTab({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`px-3 py-1.5 rounded-xl border ${
        active ? "bg-ink border-ink" : "bg-white border-slate/20"
      }`}
    >
      <Text
        className={`font-inter font-semibold text-xs ${
          active ? "text-parchment" : "text-ink"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
