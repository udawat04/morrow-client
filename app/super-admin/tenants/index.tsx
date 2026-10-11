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
import { router } from "expo-router";
import { getSuperAdminTenants } from "../../../src/api/super-admin";
import { useToast } from "../../../src/components/ui/Toast";

export default function SuperAdminTenantsScreen() {
  const toast = useToast();

  const [tenants, setTenants] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadTenants = useCallback(async () => {
    try {
      const res = await getSuperAdminTenants({
        page: 1,
        limit: 30,
        search: search.trim() || undefined,
      });
      setTenants(res.data);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to load properties.", "error");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [search]);

  useEffect(() => {
    loadTenants();
  }, [loadTenants]);

  const onRefresh = () => {
    setRefreshing(true);
    loadTenants();
  };

  return (
    <View className="flex-1 bg-app-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#2563EB"]} />}
      >
        <View className="mb-4">
          <Text className="font-fraunces text-2xl font-bold text-text-heading">All PG Properties</Text>
          <Text className="font-inter text-xs text-text-secondary mt-0.5">
            Overview of single PGs and enterprise organization branches.
          </Text>
        </View>

        {/* Search */}
        <View className="bg-white rounded-2xl border border-card-border px-4 py-2.5 flex-row items-center gap-3 mb-4 shadow-xs">
          <Ionicons name="search-outline" size={18} color="#64748B" />
          <TextInput
            placeholder="Search properties by name, owner, city..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={loadTenants}
            className="flex-1 font-inter text-text-heading text-xs py-1"
          />
        </View>

        {isLoading ? (
          <View className="py-16 items-center">
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : tenants.length === 0 ? (
          <View className="bg-white rounded-3xl p-8 border border-card-border items-center shadow-xs">
            <Ionicons name="home-outline" size={32} color="#64748B" />
            <Text className="font-fraunces text-lg font-bold text-text-heading mt-2">No Properties</Text>
          </View>
        ) : (
          <View className="gap-3">
            {tenants.map((t) => (
              <Pressable
                key={t.id || t._id}
                onPress={() => router.push(`/super-admin/pgs/${t.id || t._id}` as any)}
                className="bg-white rounded-3xl p-4 border border-card-border shadow-xs active:bg-slate-50"
              >
                <View className="flex-row items-start justify-between mb-1">
                  <View className="flex-1 pr-2 min-w-0">
                    <Text className="font-inter font-bold text-base text-text-heading" numberOfLines={1}>
                      {t.name}
                    </Text>
                    <Text className="font-inter text-xs text-text-secondary mt-0.5" numberOfLines={1}>
                      {t.address || "No address"}
                    </Text>
                  </View>
                  <View className="bg-emerald-soft px-2.5 py-0.5 rounded-full border border-emerald-border shrink-0">
                    <Text className="font-inter text-[10px] font-bold text-emerald-accent">{t.status}</Text>
                  </View>
                </View>

                <View className="mt-2 pt-2 border-t border-card-border flex-row justify-between items-center">
                  <Text className="font-inter text-xs text-text-secondary">
                    {t.isSinglePg ? "Single PG" : `Org: ${t.organizationName}`}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
