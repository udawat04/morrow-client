import { router } from "expo-router";
import { useState, useMemo, useEffect } from "react";
import { ScrollView, Text, View, StyleSheet, Platform, TouchableOpacity, TextInput } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useExpenseHistory } from "../../../src/hooks/use-expenses";
import { LoadingState, ErrorState } from "../../../src/components/common/ScreenState";

export default function ExpenseHistoryScreen() {
  const q = useExpenseHistory();
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const data = q.data;

  // Filter history lists dynamically
  const filteredHistory = useMemo(() => {
    const dataList = data ?? [];
    return dataList.filter((e) => {
      const dateStr = new Date(e.expenseDate).toLocaleDateString(undefined, {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
      }).toLowerCase();
      
      const noteStr = (e.note || "").toLowerCase();
      
      const matchesProduct = e.items.some((item) =>
        (item.productName || "").toLowerCase().includes(search.toLowerCase())
      );

      return (
        dateStr.includes(search.toLowerCase()) ||
        noteStr.includes(search.toLowerCase()) ||
        matchesProduct
      );
    });
  }, [data, search]);

  // Pagination calculation
  const totalFiltered = filteredHistory.length;
  const totalPages = Math.ceil(totalFiltered / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;

  const paginatedHistory = useMemo(() => {
    return filteredHistory.slice(startIndex, endIndex);
  }, [filteredHistory, startIndex, endIndex]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
    }, 0);
    return () => clearTimeout(timer);
  }, [search]);

  if (q.isPending) return <LoadingState label="Loading expense history…" />;
  if (q.isError) {
    return (
      <ErrorState
        message="Unable to load expense history."
        onRetry={() => void q.refetch()}
      />
    );
  }

  return (
    <View className="flex-1 bg-bone">
      <ScrollView
        contentContainerClassName="p-5 pb-10"
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View className="mb-5 mt-4">
          <Text className="font-fraunces text-3xl text-ink-dark font-bold">Expense History</Text>
          <Text className="font-inter text-ink-soft text-xs mt-1">
            Logs of past daily expenses recorded.
          </Text>
        </View>

        {/* Search Bar */}
        <View className="bg-white border border-line rounded-[16px] px-4 py-3.5 flex-row items-center gap-2.5 shadow-sm mb-5">
          <Ionicons name="search-outline" size={16} color="#8A8776" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search by date, product, note..."
            placeholderTextColor="#8A8776"
            className="flex-1 font-inter text-ink-dark text-xs p-0"
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={16} color="#8A8776" />
            </TouchableOpacity>
          ) : null}
        </View>

        {totalFiltered === 0 ? (
          /* Inline Empty state card using safe styles */
          <View
            style={{
              paddingVertical: 48,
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
            <Ionicons name="time-outline" size={44} color="#8A8776" style={{ opacity: 0.5, marginBottom: 12 }} />
            <Text
              style={{
                fontFamily: "System",
                fontSize: 15,
                fontWeight: "700",
                color: "#14182A",
                textAlign: "center",
                marginBottom: 6,
              }}
            >
              No history found
            </Text>
            <Text
              style={{
                fontFamily: "System",
                fontSize: 12,
                color: "#3C4257",
                textAlign: "center",
              }}
            >
              No expense records match your search criteria.
            </Text>
          </View>
        ) : (
          <>
            <View>
              {paginatedHistory.map((e) => {
                const cashCount = e.items.filter((i) => i.paymentMethod === "CASH").length;
                const upiCount = e.items.filter((i) => i.paymentMethod === "UPI").length;

                return (
                  <TouchableOpacity
                    delayPressIn={0}
                    key={e._id}
                    onPress={() => router.push(`/pg-owner/expenses/${e._id}`)}
                    activeOpacity={0.8}
                    className="bg-white rounded-[20px] border border-line p-5 mb-4 shadow-sm flex-row items-center justify-between active:opacity-95"
                  >
                    <View className="flex-1 mr-3">
                      <View className="flex-row items-center gap-2 mb-2.5">
                        <Ionicons name="calendar-outline" size={16} color="#A9782E" />
                        <Text className="font-fraunces font-bold text-ink-dark text-base">
                          {new Date(e.expenseDate).toLocaleDateString(undefined, {
                            weekday: "short",
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </Text>
                      </View>
                      
                      <View className="flex-row items-center gap-2">
                        <View className="px-2.5 py-1 rounded-[8px] bg-bone border border-line flex-row items-center gap-1">
                          <Ionicons name="cart-outline" size={12} color="#3C4257" />
                          <Text className="font-inter text-ink-soft text-[10px] font-bold">
                            {e.items.length} Item{e.items.length > 1 ? "s" : ""}
                          </Text>
                        </View>
                        {cashCount > 0 ? (
                          <View className="px-2.5 py-1 rounded-[8px] bg-bone border border-line flex-row items-center gap-1">
                            <Ionicons name="cash-outline" size={10} color="#2F7A4D" />
                            <Text className="font-inter text-wa text-[10px] font-bold uppercase">
                              {cashCount} Cash
                            </Text>
                          </View>
                        ) : null}
                        {upiCount > 0 ? (
                          <View className="px-2.5 py-1 rounded-[8px] bg-bone border border-line flex-row items-center gap-1">
                            <Ionicons name="phone-portrait-outline" size={10} color="#A9782E" />
                            <Text className="font-inter text-brass text-[10px] font-bold uppercase">
                              {upiCount} UPI
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </View>

                    <View className="items-end">
                      <Text style={styles.historyAmt}>
                        ₹{(e.totalAmount ?? 0).toLocaleString("en-IN")}
                      </Text>
                      <View className="flex-row items-center gap-0.5 mt-1.5">
                        <Text className="font-inter text-[10px] text-brass font-bold">Details</Text>
                        <Ionicons name="chevron-forward" size={10} color="#A9782E" />
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Pagination Controls */}
            {totalPages > 1 ? (
              <View className="flex-row justify-between items-center mt-5 bg-white border border-line rounded-[16px] p-3 shadow-sm">
                <TouchableOpacity
                  onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className={`w-9 h-9 rounded-lg items-center justify-center border border-line ${
                    currentPage === 1 ? "opacity-40 bg-bone" : "bg-white active:bg-bone"
                  }`}
                >
                  <Ionicons name="chevron-back" size={16} color="#14182A" />
                </TouchableOpacity>

                <Text className="font-inter font-bold text-ink-soft text-[11.5px]">
                  Page {currentPage} of {totalPages}
                </Text>

                <TouchableOpacity
                  onPress={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className={`w-9 h-9 rounded-lg items-center justify-center border border-line ${
                    currentPage === totalPages ? "opacity-40 bg-bone" : "bg-white active:bg-bone"
                  }`}
                >
                  <Ionicons name="chevron-forward" size={16} color="#14182A" />
                </TouchableOpacity>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  historyAmt: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontWeight: "700",
    fontSize: 17,
    color: "#14182A",
  },
});
