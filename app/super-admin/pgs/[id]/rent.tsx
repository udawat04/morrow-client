import { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { apiClient } from "../../../../src/api/client";
import { API } from "../../../../src/constants/api";
import { useToast } from "../../../../src/components/ui/Toast";

export default function SuperAdminPGRentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();

  const [rents, setRents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadRents = useCallback(async () => {
    if (!id) return;
    try {
      const res = await apiClient.get(API.RENTS.BASE, {
        params: { tenantId: id },
      });
      const data = res.data?.data;
      setRents(Array.isArray(data) ? data : []);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to load rent records.", "error");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    loadRents();
  }, [loadRents]);

  const onRefresh = () => {
    setRefreshing(true);
    loadRents();
  };

  return (
    <View className="flex-1 bg-app-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#2563EB"]} />}
      >
        <View className="mb-4">
          <Text className="font-fraunces text-2xl font-bold text-text-heading">Rent Transactions</Text>
          <Text className="font-inter text-xs text-text-secondary mt-0.5">
            Active rent collection entries and payment statuses for this property.
          </Text>
        </View>

        {isLoading ? (
          <View className="py-16 items-center">
            <ActivityIndicator size="large" color="#2563EB" />
            <Text className="font-inter text-xs text-text-secondary mt-2">Loading rent ledgers...</Text>
          </View>
        ) : rents.length === 0 ? (
          <View className="bg-white rounded-3xl p-8 border border-card-border items-center shadow-xs">
            <View className="w-14 h-14 rounded-2xl bg-emerald-soft items-center justify-center mb-3">
              <Ionicons name="cash-outline" size={28} color="#059669" />
            </View>
            <Text className="font-fraunces text-lg font-bold text-text-heading text-center">No Rent Records</Text>
            <Text className="font-inter text-xs text-text-secondary text-center mt-1">
              No rent transactions recorded for this property yet.
            </Text>
          </View>
        ) : (
          <View className="gap-3">
            {rents.map((r) => (
              <View
                key={r.id || r._id}
                className="bg-white rounded-3xl p-4 border border-card-border shadow-xs"
              >
                <View className="flex-row items-start justify-between mb-2">
                  <View className="flex-1 pr-2 min-w-0">
                    <Text className="font-inter font-bold text-base text-text-heading shrink" numberOfLines={1}>
                      {r.memberName || r.memberId?.name || "Tenant"}
                    </Text>
                    <Text className="font-inter text-xs text-text-secondary mt-0.5">
                      Period: {r.month || "Current"} {r.year || ""}
                    </Text>
                  </View>
                  <View
                    className={`px-2.5 py-0.5 rounded-full border ${
                      r.status === "PAID"
                        ? "bg-emerald-soft border-emerald-border"
                        : r.status === "PARTIAL"
                        ? "bg-amber-soft border-amber-border"
                        : "bg-rose-soft border-rose-border"
                    }`}
                  >
                    <Text
                      className={`font-inter text-[10px] font-bold ${
                        r.status === "PAID"
                          ? "text-emerald-accent"
                          : r.status === "PARTIAL"
                          ? "text-amber-accent"
                          : "text-rose-accent"
                      }`}
                    >
                      {r.status || "PENDING"}
                    </Text>
                  </View>
                </View>

                <View className="pt-2 border-t border-card-border flex-row justify-between items-center">
                  <Text className="font-inter text-xs text-text-secondary">
                    Total Due: ₹{(r.totalAmount ?? r.amount ?? 0).toLocaleString("en-IN")}
                  </Text>
                  <Text className="font-inter text-xs font-bold text-emerald-accent">
                    Paid: ₹{(r.paidAmount ?? 0).toLocaleString("en-IN")}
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
