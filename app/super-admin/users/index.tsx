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
import {
  getSuperAdminUsers,
  updateSuperAdminUserStatus,
} from "../../../src/api/super-admin";
import { useToast } from "../../../src/components/ui/Toast";

export default function SuperAdminUsersScreen() {
  const toast = useToast();

  const [users, setUsers] = useState<any[]>([]);
  const [pagination, setPagination] = useState<any>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadUsers = useCallback(async (targetPage = 1) => {
    try {
      const res = await getSuperAdminUsers({
        page: targetPage,
        limit: 20,
        search: search.trim() || undefined,
        role: roleFilter,
        status: statusFilter,
      });
      setUsers(res.data);
      setPagination(res.pagination);
      setPage(targetPage);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to load users.", "error");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [search, roleFilter, statusFilter]);

  useEffect(() => {
    loadUsers(1);
  }, [loadUsers]);

  const onRefresh = () => {
    setRefreshing(true);
    loadUsers(1);
  };

  const toggleUserStatus = async (user: any) => {
    const nextStatus = user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    try {
      await updateSuperAdminUserStatus(user.id || user._id, nextStatus);
      toast.show(`User '${user.name}' status set to ${nextStatus}.`, "success");
      loadUsers(page);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Could not update user status.", "error");
    }
  };

  return (
    <View className="flex-1 bg-app-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#2563EB"]} />}
      >
        <View className="mb-4">
          <Text className="font-fraunces text-2xl font-bold text-text-heading">Platform Users</Text>
          <Text className="font-inter text-xs text-text-secondary mt-0.5">
            Manage account roles, permissions, and active statuses across the platform.
          </Text>
        </View>

        {/* Search */}
        <View className="bg-white rounded-2xl border border-card-border px-4 py-2.5 flex-row items-center gap-3 mb-4 shadow-xs">
          <Ionicons name="search-outline" size={18} color="#64748B" />
          <TextInput
            placeholder="Search by name, email, phone..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => loadUsers(1)}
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
              { id: "ORGANIZATION_OWNER", label: "Org Owners" },
              { id: "PG_OWNER", label: "PG Owners" },
              { id: "PG_MANAGER", label: "Managers" },
              { id: "SUPER_ADMIN", label: "Super Admins" },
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

        {/* Users List */}
        {isLoading ? (
          <View className="py-16 items-center">
            <ActivityIndicator size="large" color="#2563EB" />
            <Text className="font-inter text-xs text-text-secondary mt-2">Loading users...</Text>
          </View>
        ) : users.length === 0 ? (
          <View className="bg-white rounded-3xl p-8 border border-card-border items-center shadow-xs">
            <View className="w-14 h-14 rounded-2xl bg-brand-blue-light items-center justify-center mb-3">
              <Ionicons name="person-circle-outline" size={28} color="#2563EB" />
            </View>
            <Text className="font-fraunces text-lg font-bold text-text-heading text-center">No Users Found</Text>
            <Text className="font-inter text-xs text-text-secondary text-center mt-1">
              Adjust your search query or role filter.
            </Text>
          </View>
        ) : (
          <View className="gap-3.5 mb-6">
            {users.map((u) => {
              const isActive = u.status === "ACTIVE";

              return (
                <View
                  key={u.id || u._id}
                  className="bg-white rounded-3xl p-5 border border-card-border shadow-xs"
                >
                  <View className="flex-row items-start justify-between mb-2">
                    <View className="flex-1 pr-2 min-w-0">
                      <View className="flex-row items-center gap-2 flex-wrap mb-1">
                        <Text className="font-inter font-bold text-base text-text-heading shrink" numberOfLines={1}>
                          {u.name}
                        </Text>
                        <View className="bg-brand-blue-light px-2 py-0.5 rounded-md border border-brand-blue-soft shrink-0">
                          <Text className="font-inter text-[10px] font-bold text-brand-blue">
                            {u.role}
                          </Text>
                        </View>
                      </View>
                      <Text className="font-inter text-xs text-text-secondary" numberOfLines={1}>
                        {u.email} {u.phone ? `• ${u.phone}` : ""}
                      </Text>
                    </View>

                    <View
                      className={`px-2.5 py-0.5 rounded-full border shrink-0 ${
                        isActive
                          ? "bg-emerald-soft border-emerald-border"
                          : "bg-amber-soft border-amber-border"
                      }`}
                    >
                      <Text
                        className={`font-inter text-[10px] font-bold ${
                          isActive ? "text-emerald-accent" : "text-amber-accent"
                        }`}
                      >
                        {u.status}
                      </Text>
                    </View>
                  </View>

                  {/* Real Action Button */}
                  <View className="pt-2 border-t border-card-border flex-row justify-end">
                    <Pressable
                      onPress={() => toggleUserStatus(u)}
                      className={`h-9 px-4 rounded-xl items-center justify-center flex-row gap-1.5 border ${
                        isActive
                          ? "bg-amber-soft border-amber-border active:opacity-90"
                          : "bg-emerald-accent border-emerald-accent active:opacity-90"
                      }`}
                    >
                      <Ionicons
                        name={isActive ? "pause-circle-outline" : "checkmark-circle-outline"}
                        size={15}
                        color={isActive ? "#D97706" : "#FFFFFF"}
                      />
                      <Text className={`font-inter font-bold text-xs ${isActive ? "text-amber-accent" : "text-white"}`}>
                        {isActive ? "Suspend User" : "Activate User"}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 ? (
          <View className="flex-row items-center justify-between bg-white rounded-2xl p-3 border border-card-border mb-6 shadow-xs">
            <Pressable
              disabled={!pagination.hasPreviousPage}
              onPress={() => loadUsers(page - 1)}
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
              onPress={() => loadUsers(page + 1)}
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
