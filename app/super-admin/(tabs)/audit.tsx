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
import { useToast } from "../../../src/components/ui/Toast";

export default function SuperAdminAuditScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();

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
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to load audit logs.", "error");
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
    <View className="flex-1 bg-app-bg" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: (insets.bottom > 0 ? insets.bottom : 12) + 96,
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#2563EB"]} />}
      >
        {/* Header */}
        <View className="mb-5">
          <Text className="font-inter font-bold text-xs uppercase tracking-widest text-text-secondary">
            Compliance & Security Logs
          </Text>
          <Text className="font-fraunces text-3xl font-bold text-text-heading mt-0.5">Audit Trail</Text>
          <Text className="font-inter text-xs text-text-secondary mt-1">
            Immutable log of all user registrations, status overrides, and administrative actions.
          </Text>
        </View>

        {/* Search */}
        <View className="bg-white rounded-2xl border border-card-border px-4 py-2.5 flex-row items-center gap-3 mb-4 shadow-xs">
          <Ionicons name="search-outline" size={18} color="#64748B" />
          <TextInput
            placeholder="Search by action, description, actor name..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => loadLogs(1)}
            returnKeyType="search"
            className="flex-1 font-inter text-text-heading text-xs py-1"
          />
          {search ? (
            <Pressable onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </Pressable>
          ) : null}
        </View>

        {/* Role Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-5">
          <View className="flex-row gap-2">
            {[
              { id: undefined, label: "All Roles" },
              { id: "SUPER_ADMIN", label: "Super Admin" },
              { id: "ORGANIZATION_OWNER", label: "Org Owners" },
              { id: "PG_OWNER", label: "PG Owners" },
              { id: "PG_MANAGER", label: "Managers" },
            ].map((rf) => (
              <Pressable
                key={String(rf.id)}
                onPress={() => setRoleFilter(rf.id)}
                className={`px-3.5 py-2 rounded-xl border ${
                  roleFilter === rf.id
                    ? "bg-brand-blue border-brand-blue shadow-xs"
                    : "bg-white border-card-border"
                }`}
              >
                <Text
                  className={`font-inter text-xs font-semibold ${
                    roleFilter === rf.id ? "text-white" : "text-text-secondary"
                  }`}
                >
                  {rf.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        {/* Logs List */}
        {isLoading ? (
          <View className="py-16 items-center">
            <ActivityIndicator size="large" color="#2563EB" />
            <Text className="font-inter text-xs text-text-secondary mt-2">Loading audit events...</Text>
          </View>
        ) : logs.length === 0 ? (
          <View className="bg-white rounded-3xl p-8 border border-card-border items-center shadow-xs">
            <View className="w-14 h-14 rounded-2xl bg-brand-blue-light items-center justify-center mb-3">
              <Ionicons name="shield-checkmark-outline" size={28} color="#2563EB" />
            </View>
            <Text className="font-fraunces text-lg font-bold text-text-heading text-center">
              No Audit Records Found
            </Text>
            <Text className="font-inter text-xs text-text-secondary text-center mt-1">
              Adjust your search query or role filter.
            </Text>
          </View>
        ) : (
          <View className="gap-3 mb-6">
            {logs.map((log) => (
              <View
                key={log.id}
                className="bg-white rounded-3xl p-4 border border-card-border shadow-xs"
              >
                <View className="flex-row items-start justify-between mb-1.5">
                  <View className="flex-1 pr-2 min-w-0">
                    <Text className="font-inter font-bold text-sm text-text-heading shrink" numberOfLines={1}>
                      {log.action}
                    </Text>
                    <Text className="font-inter text-xs text-brand-blue font-semibold mt-0.5">
                      By {log.actorName || "System"} ({log.actorRole || "SYSTEM"})
                    </Text>
                  </View>
                  <Text className="font-inter text-[10px] text-text-muted shrink-0">
                    {new Date(log.createdAt).toLocaleString()}
                  </Text>
                </View>

                {log.description ? (
                  <Text className="font-inter text-xs text-text-secondary mt-1">
                    {log.description}
                  </Text>
                ) : null}

                {log.entityType ? (
                  <View className="mt-2 pt-2 border-t border-card-border flex-row items-center gap-2">
                    <Text className="font-inter text-[11px] text-text-muted">Target:</Text>
                    <View className="bg-slate-100 px-2 py-0.5 rounded-md">
                      <Text className="font-inter text-[10px] text-text-secondary font-mono">
                        {log.entityType} {log.entityId ? `#${String(log.entityId).slice(-6)}` : ""}
                      </Text>
                    </View>
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 ? (
          <View className="flex-row items-center justify-between bg-white rounded-2xl p-3 border border-card-border mb-6 shadow-xs">
            <Pressable
              disabled={!pagination.hasPreviousPage}
              onPress={() => loadLogs(page - 1)}
              className={`px-4 py-2 rounded-xl ${
                pagination.hasPreviousPage ? "bg-brand-navy" : "bg-slate-100 opacity-50"
              }`}
            >
              <Text className={`font-inter font-bold text-xs ${pagination.hasPreviousPage ? "text-white" : "text-text-muted"}`}>
                Previous
              </Text>
            </Pressable>

            <Text className="font-inter font-semibold text-xs text-text-secondary">
              Page {pagination.page} of {pagination.totalPages}
            </Text>

            <Pressable
              disabled={!pagination.hasNextPage}
              onPress={() => loadLogs(page + 1)}
              className={`px-4 py-2 rounded-xl ${
                pagination.hasNextPage ? "bg-brand-navy" : "bg-slate-100 opacity-50"
              }`}
            >
              <Text className={`font-inter font-bold text-xs ${pagination.hasNextPage ? "text-white" : "text-text-muted"}`}>
                Next
              </Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
