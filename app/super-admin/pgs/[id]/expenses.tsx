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

export default function SuperAdminPGExpensesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();

  const [expenses, setExpenses] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadExpenses = useCallback(async () => {
    if (!id) return;
    try {
      const res = await apiClient.get(API.EXPENSES.HISTORY, {
        params: { tenantId: id },
      });
      const data = res.data?.data;
      setExpenses(Array.isArray(data) ? data : []);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to load expenses.", "error");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const onRefresh = () => {
    setRefreshing(true);
    loadExpenses();
  };

  return (
    <View className="flex-1 bg-app-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#2563EB"]} />}
      >
        <View className="mb-4">
          <Text className="font-fraunces text-2xl font-bold text-text-heading">PG Expenses</Text>
          <Text className="font-inter text-xs text-text-secondary mt-0.5">
            Operating expenditure and supplies recorded for this property.
          </Text>
        </View>

        {isLoading ? (
          <View className="py-16 items-center">
            <ActivityIndicator size="large" color="#2563EB" />
            <Text className="font-inter text-xs text-text-secondary mt-2">Loading expenses...</Text>
          </View>
        ) : expenses.length === 0 ? (
          <View className="bg-white rounded-3xl p-8 border border-card-border items-center shadow-xs">
            <View className="w-14 h-14 rounded-2xl bg-amber-soft items-center justify-center mb-3">
              <Ionicons name="receipt-outline" size={28} color="#D97706" />
            </View>
            <Text className="font-fraunces text-lg font-bold text-text-heading text-center">No Expenses Recorded</Text>
            <Text className="font-inter text-xs text-text-secondary text-center mt-1">
              No expenditure entries logged for this property yet.
            </Text>
          </View>
        ) : (
          <View className="gap-3">
            {expenses.map((e) => (
              <View
                key={e.id || e._id}
                className="bg-white rounded-3xl p-4 border border-card-border shadow-xs"
              >
                <View className="flex-row items-start justify-between mb-2">
                  <View className="flex-1 pr-2 min-w-0">
                    <Text className="font-inter font-bold text-base text-text-heading shrink" numberOfLines={1}>
                      {e.title || e.categoryName || "Expense Entry"}
                    </Text>
                    <Text className="font-inter text-xs text-text-secondary mt-0.5">
                      {new Date(e.expenseDate || e.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <Text className="font-fraunces font-bold text-lg text-rose-accent">
                    ₹{(e.amount ?? 0).toLocaleString("en-IN")}
                  </Text>
                </View>

                {e.notes ? (
                  <Text className="font-inter text-xs text-text-secondary mt-1">{e.notes}</Text>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
