import { useLocalSearchParams } from "expo-router";
import { ScrollView, Text, View, Pressable, Image } from "react-native";
import { useState, useMemo, useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useCurrentRents, useAllPayments } from "../../../src/hooks/use-rents";
import { LoadingState, ErrorState, EmptyState } from "../../../src/components/common/ScreenState";
import { formatDateDDMMYYYY, formatPeriodDDMMYYYY } from "../../../src/utils/date";

export default function RentPaymentHistoryScreen() {
  const { rentId } = useLocalSearchParams<{ rentId?: string }>();
  const rentsQuery = useCurrentRents();
  const allPaymentsQuery = useAllPayments();

  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});

  // Helper to resolve avatar styling
  const getInitials = useCallback((name: string) => {
    return (name || "Member")
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }, []);

  const getAvatarBg = useCallback((name: string) => {
    const firstChar = name ? name[0].toUpperCase() : "A";
    if (firstChar >= "A" && firstChar <= "H") return "bg-brass";
    if (firstChar >= "I" && firstChar <= "P") return "bg-sage";
    return "bg-ink-dark";
  }, []);

  const allPayments = allPaymentsQuery.data;

  // Group payments by Year-Month
  const groups = useMemo(() => {
    const paymentsList = allPayments ?? [];
    const map: Record<string, { payments: any[]; total: number; label: string }> = {};

    paymentsList.forEach((p) => {
      const date = new Date(p.paymentDate);
      if (isNaN(date.getTime())) return;

      const year = date.getFullYear();
      const month = date.getMonth(); // 0-11
      const key = `${year}-${String(month + 1).padStart(2, "0")}`;

      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];
      const label = `${monthNames[month]} ${year}`;

      if (!map[key]) {
        map[key] = { payments: [], total: 0, label };
      }

      map[key].payments.push(p);
      map[key].total += p.amount;
    });

    // Sort months descending
    return Object.entries(map)
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([key, value]) => ({ key, ...value }));
  }, [allPayments]);

  const toggleMonth = (key: string) => {
    setExpandedMonths((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // 1. Single Rent Cycle View
  if (rentId) {
    if (rentsQuery.isPending) return <LoadingState label="Loading cycle payments…" />;
    if (rentsQuery.isError) return <ErrorState message="Unable to load payments." />;

    const rent = (rentsQuery.data ?? []).find((r) => r._id === rentId);
    if (!rent) return <ErrorState message="Rent cycle record not found." />;
    const payments = rent.payments ?? [];

    const member = (rent.memberId && typeof rent.memberId === "object" ? rent.memberId : (rent.member || {})) as any;
    const memberName = member.name || "Member";

    return (
      <ScrollView className="flex-1 bg-parchment" contentContainerClassName="p-5 pb-10">
        <View className="mb-6">
          <Text className="font-fraunces text-2xl text-ink font-bold">
            {memberName}{"'s"} Payments
          </Text>
          <Text className="font-inter text-slate text-xs mt-1">
            Period: {formatPeriodDDMMYYYY(rent.billingPeriodStart, rent.billingPeriodEnd)}
          </Text>
        </View>

        {payments.length === 0 ? (
          <EmptyState title="No Payments" message="No transactions recorded for this cycle yet." />
        ) : (
          [...payments].reverse().map((p, i) => (
            <View key={p._id ?? i} className="bg-white rounded-3xl border border-slate/10 p-5 mb-4 shadow-sm">
              <View className="flex-row justify-between items-center">
                <Text className="font-plex font-bold text-ink text-lg">₹{p.amount.toLocaleString("en-IN")}</Text>
                <View className="bg-slate-50 border border-slate/10 px-2.5 py-1 rounded-full">
                  <Text className="font-inter text-slate text-[10px] uppercase font-bold tracking-wider">{p.paymentMethod}</Text>
                </View>
              </View>
              <Text className="font-inter text-slate text-xs mt-2.5">
                Paid on {formatDateDDMMYYYY(p.paymentDate)} at {new Date(p.paymentDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </Text>
              {p.note ? (
                <View className="bg-slate-50 border border-slate/10 rounded-xl p-3 mt-3">
                  <Text className="font-inter text-slate text-xs italic">
                    Note: {p.note}
                  </Text>
                </View>
              ) : null}
            </View>
          ))
        )}
      </ScrollView>
    );
  }

  // 2. Global Month-Wise Payment History View
  if (allPaymentsQuery.isPending) return <LoadingState label="Loading payment history…" />;
  if (allPaymentsQuery.isError) return <ErrorState message="Unable to load global payment history." />;

  return (
    <ScrollView className="flex-1 bg-parchment" contentContainerClassName="p-5 pb-10">
      <View className="mb-6">
        <Text className="font-fraunces text-3xl text-ink font-bold">Payment History</Text>
        <Text className="font-inter text-slate text-sm mt-1">
          Month-wise summary of rent collections.
        </Text>
      </View>

      {groups.length === 0 ? (
        <EmptyState title="No History" message="Recorded payments will show up here month by month." />
      ) : (
        groups.map((group) => {
          const isExpanded = expandedMonths[group.key] ?? false;

          return (
            <View key={group.key} className="bg-white rounded-3xl border border-slate/10 mb-4 overflow-hidden shadow-sm">
              <Pressable
                onPress={() => toggleMonth(group.key)}
                className="p-5 flex-row justify-between items-center active:bg-slate-50 border-b border-slate-50"
              >
                <View className="flex-1 mr-2">
                  <Text className="font-fraunces font-bold text-lg text-ink">{group.label}</Text>
                  <Text className="font-inter text-slate text-xs mt-0.5">
                    {group.payments.length} transaction{group.payments.length > 1 ? "s" : ""}
                  </Text>
                </View>
                <View className="flex-row items-center gap-3">
                  <Text className="font-plex font-bold text-emerald-700 text-base">
                    ₹{group.total.toLocaleString("en-IN")}
                  </Text>
                  <Ionicons
                    name={isExpanded ? "chevron-up" : "chevron-down"}
                    size={18}
                    color="#5B6478"
                  />
                </View>
              </Pressable>

              {isExpanded && (
                <View className="p-4 bg-slate-50/50">
                  {group.payments.map((p, idx) => {
                    const memberName = p.memberId?.name || "Deleted Member";
                    const initials = getInitials(memberName);
                    const avatarBg = getAvatarBg(memberName);
                    const photo = p.memberId?.photo;

                    return (
                      <View
                        key={p._id ?? idx}
                        className="bg-white rounded-2xl border border-slate/5 p-4 mb-3 shadow-xs flex-row justify-between items-center last:mb-0"
                      >
                        <View className="flex-row items-center gap-3 flex-1 mr-2">
                          {photo ? (
                            <Image
                              source={{ uri: photo }}
                              className="w-10 h-10 rounded-[12px] border border-line"
                            />
                          ) : (
                            <View className={`w-10 h-10 rounded-[12px] ${avatarBg} items-center justify-center`}>
                              <Text className="font-fraunces text-white font-bold text-sm">{initials}</Text>
                            </View>
                          )}
                          <View className="flex-1">
                            <Text className="font-inter font-bold text-ink text-sm" numberOfLines={1}>
                              {memberName}
                            </Text>
                            <Text className="font-inter text-slate text-[10.5px] mt-0.5">
                              {formatDateDDMMYYYY(p.paymentDate)} at {new Date(p.paymentDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · via {p.paymentMethod}
                            </Text>
                            {p.note ? (
                              <Text className="font-inter text-slate text-xs italic mt-1" numberOfLines={2}>
                                Note: {p.note}
                              </Text>
                            ) : null}
                          </View>
                        </View>
                        <Text className="font-plex font-bold text-ink text-base">
                          ₹{p.amount.toLocaleString("en-IN")}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}
