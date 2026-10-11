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
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getMembers } from "../../../../src/api/members.api";
import { useToast } from "../../../../src/components/ui/Toast";

export default function SuperAdminPGMembersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();

  const [members, setMembers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadMembers = useCallback(async () => {
    if (!id) return;
    try {
      const data = await getMembers(id);
      setMembers(Array.isArray(data) ? data : []);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to load members.", "error");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const onRefresh = () => {
    setRefreshing(true);
    loadMembers();
  };

  const filteredMembers = members.filter((m) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      m.name?.toLowerCase().includes(q) ||
      m.phone?.toLowerCase().includes(q) ||
      m.email?.toLowerCase().includes(q)
    );
  });

  return (
    <View className="flex-1 bg-app-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#2563EB"]} />}
      >
        <View className="mb-4">
          <Text className="font-fraunces text-2xl font-bold text-text-heading">PG Tenants</Text>
          <Text className="font-inter text-xs text-text-secondary mt-0.5">
            Active and registered members assigned to this property.
          </Text>
        </View>

        {/* Search */}
        <View className="bg-white rounded-2xl border border-card-border px-4 py-2.5 flex-row items-center gap-3 mb-4 shadow-xs">
          <Ionicons name="search-outline" size={18} color="#64748B" />
          <TextInput
            placeholder="Search by name, phone, email..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
            className="flex-1 font-inter text-text-heading text-xs py-1"
          />
          {search ? (
            <Pressable onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </Pressable>
          ) : null}
        </View>

        {isLoading ? (
          <View className="py-16 items-center">
            <ActivityIndicator size="large" color="#2563EB" />
            <Text className="font-inter text-xs text-text-secondary mt-2">Loading members...</Text>
          </View>
        ) : filteredMembers.length === 0 ? (
          <View className="bg-white rounded-3xl p-8 border border-card-border items-center shadow-xs">
            <View className="w-14 h-14 rounded-2xl bg-brand-blue-light items-center justify-center mb-3">
              <Ionicons name="people-outline" size={28} color="#2563EB" />
            </View>
            <Text className="font-fraunces text-lg font-bold text-text-heading text-center">No Members Found</Text>
            <Text className="font-inter text-xs text-text-secondary text-center mt-1">
              No tenant records exist for this property.
            </Text>
          </View>
        ) : (
          <View className="gap-3">
            {filteredMembers.map((m) => (
              <View
                key={m.id || m._id}
                className="bg-white rounded-3xl p-4 border border-card-border shadow-xs"
              >
                <View className="flex-row items-start justify-between mb-2">
                  <View className="flex-1 pr-2 min-w-0">
                    <Text className="font-inter font-bold text-base text-text-heading shrink" numberOfLines={1}>
                      {m.name}
                    </Text>
                    <Text className="font-inter text-xs text-text-secondary mt-0.5" numberOfLines={1}>
                      {m.phone} {m.email ? `• ${m.email}` : ""}
                    </Text>
                  </View>
                  <View
                    className={`px-2.5 py-0.5 rounded-full border ${
                      m.status === "ACTIVE"
                        ? "bg-emerald-soft border-emerald-border"
                        : "bg-slate-100 border-slate-200"
                    }`}
                  >
                    <Text
                      className={`font-inter text-[10px] font-bold ${
                        m.status === "ACTIVE" ? "text-emerald-accent" : "text-text-secondary"
                      }`}
                    >
                      {m.status || "ACTIVE"}
                    </Text>
                  </View>
                </View>

                <View className="pt-2 border-t border-card-border flex-row justify-between items-center">
                  <Text className="font-inter text-xs text-text-secondary">
                    Room: <Text className="font-semibold text-text-heading">{m.roomName || m.roomId?.roomNumber || "Assigned"}</Text>
                  </Text>
                  <Text className="font-inter text-xs font-bold text-text-heading">
                    ₹{(m.rentAmount ?? 0).toLocaleString("en-IN")}/mo
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
