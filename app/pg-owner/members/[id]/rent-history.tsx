import { useState, useMemo, useCallback, useEffect } from "react";
import { Pressable, ScrollView, Text, View, TextInput, TouchableOpacity } from "react-native";
import { useLocalSearchParams, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LoadingState, ErrorState } from "../../../../src/components/common/ScreenState";
import { useMember } from "../../../../src/hooks/use-members";
import { useMemberRent } from "../../../../src/hooks/use-rents";
import { formatDateDDMMYYYY, formatPeriodDDMMYYYY } from "../../../../src/utils/date";

const ITEMS_PER_PAGE = 8;

export default function RentHistoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const m = useMember(id);
  const q = useMemberRent(id);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [expandedRentId, setExpandedRentId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void q.refetch();
      void m.refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [q.refetch, m.refetch])
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PAID":
        return { bg: "bg-emerald-50 border-emerald-100", text: "text-emerald-700" };
      case "PARTIAL":
        return { bg: "bg-amber-50 border-amber-100", text: "text-amber-700" };
      default:
        return { bg: "bg-rose-50 border-rose-100", text: "text-rust" };
    }
  };

  const sortedRents = useMemo(() => {
    return Array.isArray(q.data)
      ? [...q.data].sort((a, b) => new Date(b.billingPeriodStart).getTime() - new Date(a.billingPeriodStart).getTime())
      : [];
  }, [q.data]);

  const filteredRents = useMemo(() => {
    if (!search.trim()) return sortedRents;
    const term = search.toLowerCase().trim();
    return sortedRents.filter((rent: any) => {
      const monthNames = [
        "january", "february", "march", "april", "may", "june",
        "july", "august", "september", "october", "november", "december"
      ];
      const start = new Date(rent.billingPeriodStart);
      const monthName = monthNames[start.getMonth()];
      const year = String(start.getFullYear());
      return monthName.includes(term) || year.includes(term) || rent.status.toLowerCase().includes(term);
    });
  }, [sortedRents, search]);

  const totalPages = Math.max(Math.ceil(filteredRents.length / ITEMS_PER_PAGE), 1);

  // Reset page to 1 when search query changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [search]);

  const paginatedRents = useMemo(() => {
    const startIdx = (page - 1) * ITEMS_PER_PAGE;
    return filteredRents.slice(startIdx, startIdx + ITEMS_PER_PAGE);
  }, [filteredRents, page]);

  if (m.isPending || q.isPending) return <LoadingState label="Loading history…" />;
  if (m.isError || !m.data) return <ErrorState message="Unable to load member." />;

  return (
    <View className="flex-1 bg-parchment">
      {/* Search Header */}
      <View className="p-5 bg-white border-b border-line">
        <Text className="font-fraunces text-2xl text-ink font-bold mb-1">
          {m.data.name}{"'s"} Rent History
        </Text>
        <Text className="font-inter text-slate text-xs mb-4">
          Complete month-wise ledger and records.
        </Text>
        <View className="flex-row items-center bg-bone border border-line rounded-xl px-3 py-2">
          <Ionicons name="search-outline" size={18} color="#8A8776" style={{ marginRight: 8 }} />
          <TextInput
            className="flex-1 font-inter text-sm text-ink-dark"
            placeholder="Search by month (e.g. May) or year..."
            placeholderTextColor="#8A8776"
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={16} color="#8A8776" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView contentContainerClassName="p-5 pb-16">
        {paginatedRents.length === 0 ? (
          <View className="bg-white rounded-3xl border border-slate/10 p-8 items-center justify-center mt-4">
            <Ionicons name="search-outline" size={32} color="#8A8776" style={{ opacity: 0.6, marginBottom: 8 }} />
            <Text className="font-inter text-sm text-slate text-center">No matching billing cycles found.</Text>
          </View>
        ) : (
          paginatedRents.map((rent: any) => (
            <Pressable
              key={rent._id}
              onPress={() => setExpandedRentId(expandedRentId === rent._id ? null : rent._id)}
              className="bg-white rounded-3xl border border-slate/10 p-6 mb-4 shadow-sm"
            >
              <View className="flex-row justify-between items-center mb-2">
                <View>
                  <Text className="font-fraunces text-base text-ink font-bold">
                    {new Date(rent.billingPeriodStart).toLocaleDateString(undefined, { month: "short", year: "numeric" })}
                  </Text>
                  <Text className="font-inter text-slate text-[10px] mt-0.5">
                    {formatPeriodDDMMYYYY(rent.billingPeriodStart, rent.billingPeriodEnd)}
                  </Text>
                </View>
                <View className="flex-row items-center gap-2">
                  <View className={`px-2.5 py-0.5 rounded-full border ${getStatusBadge(rent.status).bg}`}>
                    <Text className={`font-inter font-bold text-[10px] uppercase tracking-wider ${getStatusBadge(rent.status).text}`}>
                      {rent.status}
                    </Text>
                  </View>
                  <Ionicons name={expandedRentId === rent._id ? "chevron-up" : "chevron-down"} size={16} color="#8A8776" />
                </View>
              </View>

              <View className="flex-row justify-between items-center mt-3 pt-2 border-t border-slate/5">
                <Text className="font-inter text-xs text-slate">Pending Amount</Text>
                <Text className={`font-plex font-bold text-sm ${rent.remainingAmount > 0 ? "text-rust" : "text-emerald-700"}`}>
                  ₹{rent.remainingAmount}
                </Text>
              </View>

              {/* Expanded details */}
              {expandedRentId === rent._id && (
                <View className="mt-4 border-t border-slate/5 pt-4">
                  <View className="flex-row justify-between items-center py-2 border-b border-slate/5">
                    <Text className="font-inter text-xs text-slate">Rent Amount</Text>
                    <Text className="font-plex font-bold text-ink text-sm">₹{rent.rentAmount}</Text>
                  </View>
                  <View className="flex-row justify-between items-center py-2 border-b border-slate/5">
                    <Text className="font-inter text-xs text-slate">Paid Amount</Text>
                    <Text className="font-plex font-bold text-emerald-600 text-sm">₹{rent.paidAmount}</Text>
                  </View>

                  <Text className="font-fraunces text-sm text-ink font-bold mt-4 mb-2.5">Payment Logs</Text>
                  {!Array.isArray(rent.payments) || rent.payments.length === 0 ? (
                    <Text className="font-inter text-slate text-xs italic">No transactions recorded yet.</Text>
                  ) : (
                    rent.payments.map((p: any, pIdx: number) => (
                      <View key={p._id || pIdx} className="bg-bone border border-line rounded-2xl p-4 mb-2">
                        <View className="flex-row justify-between items-center mb-1">
                          <Text className="font-plex font-bold text-ink-dark text-sm">₹{p.amount.toLocaleString("en-IN")}</Text>
                          <View className="bg-white border border-line px-2 py-0.5 rounded-full">
                            <Text className="font-inter text-ink-soft text-[9px] uppercase font-bold tracking-wider">{p.paymentMethod}</Text>
                          </View>
                        </View>
                        <Text className="font-inter text-slate text-[10px]">
                          Paid on {formatDateDDMMYYYY(p.paymentDate)} at {new Date(p.paymentDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </Text>
                        {p.note ? (
                          <Text className="font-inter text-ink-soft text-xs mt-1.5 bg-white border border-line/60 rounded-lg p-2 italic">
                            {p.note}
                          </Text>
                        ) : null}
                      </View>
                    ))
                  )}
                </View>
              )}
            </Pressable>
          ))
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <View className="flex-row justify-between items-center mt-4">
            <TouchableOpacity
              disabled={page === 1}
              onPress={() => setPage(page - 1)}
              className={`px-4 py-2.5 rounded-xl border ${page === 1 ? "bg-bone border-line opacity-50" : "bg-white border-line active:bg-bone"}`}
            >
              <Text className="font-inter text-xs text-ink-soft font-bold">Previous</Text>
            </TouchableOpacity>
            <Text className="font-inter text-xs text-slate">
              Page {page} of {totalPages}
            </Text>
            <TouchableOpacity
              disabled={page === totalPages}
              onPress={() => setPage(page + 1)}
              className={`px-4 py-2.5 rounded-xl border ${page === totalPages ? "bg-bone border-line opacity-50" : "bg-white border-line active:bg-bone"}`}
            >
              <Text className="font-inter text-xs text-ink-soft font-bold">Next</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
