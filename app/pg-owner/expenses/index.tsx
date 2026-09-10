import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View, StyleSheet, Platform, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTodayExpense, useExpenseCategories } from "../../../src/hooks/use-expenses";
import { LoadingState, ErrorState } from "../../../src/components/common/ScreenState";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function ExpensesScreen() {
  const q = useTodayExpense();
  const categories = useExpenseCategories();
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([q.refetch(), categories.refetch()]);
    } finally {
      setRefreshing(false);
    }
  }, [q, categories]);

  const categoriesList = useMemo(() => {
    const list = categories.data ?? [];
    return ["ALL", ...list.map((c) => c.name)];
  }, [categories.data]);

  const e = q.data;

  // Split calculations
  const { cashTotal, upiTotal, filteredItems } = useMemo(() => {
    if (!e || !e.items) {
      return { cashTotal: 0, upiTotal: 0, filteredItems: [] };
    }
    const items = e.items;
    
    // Calculate split totals
    let cashSum = 0;
    let upiSum = 0;
    items.forEach((item) => {
      const method = item.paymentMethod || "CASH";
      if (method === "CASH") {
        cashSum += item.price ?? 0;
      } else {
        upiSum += item.price ?? 0;
      }
    });

    // Filter items
    const filtered = items.filter((item) => {
      if (selectedCategory === "ALL") return true;
      const cat = item.categoryName || "Other";
      return cat.toLowerCase() === selectedCategory.toLowerCase();
    });

    return { cashTotal: cashSum, upiTotal: upiSum, filteredItems: filtered };
  }, [e, selectedCategory]);

  const getCategoryIcon = (category: string, productName: string): keyof typeof Ionicons.glyphMap => {
    const prod = (productName || "").toLowerCase();
    const cat = (category || "").toLowerCase();

    if (prod.includes("milk") || prod.includes("doodh") || prod.includes("bread") || prod.includes("egg") || cat === "grocery") return "basket-outline";
    if (prod.includes("bulb") || prod.includes("light") || prod.includes("wire") || cat === "utility") return "flash-outline";
    if (prod.includes("wifi") || prod.includes("internet") || prod.includes("bill")) return "wifi-outline";
    if (prod.includes("repair") || prod.includes("tool") || prod.includes("plumber") || cat === "maintenance") return "construct-outline";
    if (prod.includes("soap") || prod.includes("cleaner") || prod.includes("dustbin")) return "sparkles-outline";

    return "cube-outline";
  };

  if (q.isPending) return <LoadingState label="Loading today's expenses…" />;
  if (q.isError) {
    return (
      <ErrorState
        message="Unable to load today's expense."
        onRetry={() => void q.refetch()}
      />
    );
  }

  return (
    <View className="flex-1 bg-bone">
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 100 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#2563EB"]}
            tintColor="#2563EB"
          />
        }
      >
        
        {/* Page Header */}
        <View className="mb-5 mt-4">
          <Text className="font-fraunces font-bold text-3xl text-ink-dark">
            Expenses
          </Text>
          <Text className="font-inter text-xs text-ink-soft mt-1">
            Daily purchases and utility costs
          </Text>
        </View>

        {/* Top Action Buttons (Add & History) */}
        <View className="flex-row gap-3.5 mb-6">
          <TouchableOpacity
            delayPressIn={0}
            onPress={() => router.push("/pg-owner/expenses/add")}
            activeOpacity={0.8}
            className="flex-1 bg-brass h-11 rounded-[12px] flex-row items-center justify-center gap-1.5 shadow-sm active:opacity-90"
          >
            <Ionicons name="add" size={15} color="#FFF" />
            <Text className="font-inter font-bold text-white text-xs">
              Add Expense
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            delayPressIn={0}
            onPress={() => router.push("/pg-owner/expenses/history")}
            activeOpacity={0.7}
            className="flex-1 bg-white border border-line h-11 rounded-[12px] flex-row items-center justify-center gap-1.5 active:bg-bone"
          >
            <Ionicons name="time-outline" size={15} color="#3C4257" />
            <Text className="font-inter font-bold text-ink-soft text-xs">
              History
            </Text>
          </TouchableOpacity>
        </View>

        {!e ? (
          /* Inline Empty state card using safe styles */
          <View
            style={{
              paddingVertical: 48,
              paddingHorizontal: 20,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#FFFFFF",
              borderWidth: 1,
              borderColor: "#E6E3DC",
              borderRadius: 20,
              shadowColor: "#14182A",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.04,
              shadowRadius: 10,
              elevation: 2,
            }}
          >
            <Ionicons name="receipt-outline" size={44} color="#8A8776" style={{ opacity: 0.5, marginBottom: 12 }} />
            <Text
              style={{
                fontFamily: "System",
                fontSize: 16,
                fontWeight: "700",
                color: "#14182A",
                textAlign: "center",
                marginBottom: 6,
              }}
            >
              Nothing spent today
            </Text>
            <Text
              style={{
                fontFamily: "System",
                fontSize: 13,
                color: "#3C4257",
                textAlign: "center",
                marginBottom: 20,
              }}
            >
              Record today{"'s"} PG expenses and bills here.
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/pg-owner/expenses/add")}
              activeOpacity={0.7}
              style={{
                backgroundColor: "#A9782E",
                paddingHorizontal: 24,
                paddingVertical: 12,
                borderRadius: 12,
              }}
            >
              <Text style={{ color: "#FFFFFF", fontFamily: "System", fontWeight: "700", fontSize: 12 }}>
                Record PG Expense
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Total Spending Split Card */}
            <View className="bg-white border border-line rounded-[20px] p-5 mb-5 shadow-sm">
              <Text className="font-inter font-bold text-[10.5px] uppercase tracking-wider text-[#8A8776]">
                Today{"'s"} total spending
              </Text>
              <Text style={styles.totalVal}>
                ₹{e.totalAmount.toLocaleString("en-IN")}
              </Text>

              {/* Cash & UPI Split Row */}
              <View className="flex-row border-t border-line/60 mt-4 pt-4 gap-4">
                <View className="flex-1 flex-row items-center gap-2.5">
                  <View className="w-[34px] h-[34px] rounded-[10px] bg-amber-soft items-center justify-center">
                    <Ionicons name="cash-outline" size={16} color="#B8863A" />
                  </View>
                  <View>
                    <Text className="font-inter font-bold text-[9px] uppercase tracking-wider text-[#8A8776]">
                      Cash
                    </Text>
                    <Text style={styles.splitVal}>
                      ₹{cashTotal.toLocaleString("en-IN")}
                    </Text>
                  </View>
                </View>

                <View className="flex-1 flex-row items-center gap-2.5">
                  <View className="w-[34px] h-[34px] rounded-[10px] bg-sage-soft items-center justify-center">
                    <Ionicons name="card-outline" size={16} color="#3F6B52" />
                  </View>
                  <View>
                    <Text className="font-inter font-bold text-[9px] uppercase tracking-wider text-[#8A8776]">
                      UPI / Online
                    </Text>
                    <Text style={styles.splitVal}>
                      ₹{upiTotal.toLocaleString("en-IN")}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Filter Row Horizontal Chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
              className="mb-4"
            >
              {categoriesList.map((cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <TouchableOpacity
                    delayPressIn={0}
                    key={cat}
                    onPress={() => setSelectedCategory(cat)}
                    activeOpacity={0.7}
                    style={[
                      styles.filterChip,
                      isSelected && styles.filterChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        isSelected && styles.filterChipTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Items Purchased List Header */}
            <Text className="font-fraunces font-bold text-lg text-ink-dark mb-3">
              Items purchased
            </Text>

            <View className="gap-3">
              {filteredItems.length === 0 ? (
                /* Inline Empty state card using safe styles */
                <View
                  style={{
                    paddingVertical: 32,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: "#FFFFFF",
                    borderWidth: 1,
                    borderColor: "#E6E3DC",
                    borderRadius: 20,
                    shadowColor: "#14182A",
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.04,
                    shadowRadius: 10,
                    elevation: 2,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "System",
                      color: "#8A8776",
                      fontSize: 13,
                      fontWeight: "600",
                    }}
                  >
                    No items recorded in this category yet.
                  </Text>
                </View>
              ) : (
                filteredItems.map((item, idx) => {
                  const iconName = getCategoryIcon(item.categoryName || "", item.productName);
                  const itemMethod = item.paymentMethod || "CASH";

                  return (
                    <TouchableOpacity
                      delayPressIn={0}
                      key={item._id ?? idx}
                      onPress={() => router.push(`/pg-owner/expenses/${e._id}`)}
                      activeOpacity={0.8}
                      className="bg-white border border-line rounded-[20px] p-4 flex-row items-center justify-between shadow-sm active:opacity-95"
                    >
                      <View className="flex-row items-center flex-1 mr-3">
                        <View className="w-10 h-10 rounded-[12px] bg-slate-100 items-center justify-center mr-3">
                          <Ionicons name={iconName} size={18} color="#2563EB" />
                        </View>
                        <View className="flex-1">
                          <Text className="font-inter font-bold text-ink-dark text-sm" numberOfLines={1}>
                            {item.productName}
                          </Text>
                          <Text className="font-inter text-[11px] text-ink-soft mt-0.5">
                            {item.categoryName || "Uncategorized"}
                          </Text>
                        </View>
                      </View>

                      <View className="items-end">
                        <Text style={styles.itemAmt}>
                          ₹{(item.price ?? 0).toLocaleString("en-IN")}
                        </Text>
                        <Text className="font-inter font-bold text-[9px] uppercase tracking-wider text-[#8A8776] mt-1">
                          {itemMethod === "CASH" ? "Cash" : "UPI"}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          </>
        )}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  totalVal: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontWeight: "700",
    fontSize: 28,
    color: "#14182A",
    marginTop: 6,
  },
  splitVal: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontWeight: "600",
    fontSize: 14.5,
    color: "#14182A",
    marginTop: 2,
  },
  itemAmt: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontWeight: "700",
    fontSize: 15,
    color: "#14182A",
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E6E3DC",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  filterChipActive: {
    backgroundColor: "#14182A",
    borderColor: "#14182A",
  },
  filterChipText: {
    fontFamily: "System",
    fontSize: 12,
    fontWeight: "600",
    color: "#3C4257",
  },
  filterChipTextActive: {
    color: "#FFFFFF",
  },
});
