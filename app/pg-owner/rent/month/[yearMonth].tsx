import { useLocalSearchParams, router } from "expo-router";
import { ScrollView, Text, View, Pressable, Image } from "react-native";
import { useState, useMemo } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useCurrentRents } from "../../../../src/hooks/use-rents";
import { LoadingState, ErrorState, EmptyState } from "../../../../src/components/common/ScreenState";

export default function MonthRentDetailScreen() {
  const { yearMonth } = useLocalSearchParams<{ yearMonth: string }>(); // e.g. "2026-09"
  const rentsQuery = useCurrentRents();

  const [activeTab, setActiveTab] = useState<"PENDING" | "PAID">("PENDING");

  // Parse Year and Month from URL param to display a nice header
  const monthName = useMemo(() => {
    if (!yearMonth) return "Month";
    const [y, m] = yearMonth.split("-");
    const date = new Date(Number(y), Number(m) - 1, 1);
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }, [yearMonth]);

  // Filter rents to just this month, then partition into paid and pending
  const { pendingRents, paidRents } = useMemo(() => {
    const all = rentsQuery.data ?? [];
    
    const monthRents = all.filter((r) => {
      if (!r.billingPeriodStart) return false;
      const d = new Date(r.billingPeriodStart);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      return key === yearMonth;
    });

    const pending: any[] = [];
    const paid: any[] = [];

    monthRents.forEach((r) => {
      if (r.status === "PAID") {
        paid.push(r);
      } else {
        pending.push(r);
      }
    });

    return { pendingRents: pending, paidRents: paid };
  }, [rentsQuery.data, yearMonth]);

  if (rentsQuery.isPending) return <LoadingState label="Loading member rents…" />;
  if (rentsQuery.isError) return <ErrorState message="Unable to load member rents." />;

  const displayedRents = activeTab === "PENDING" ? pendingRents : paidRents;

  const renderMemberRent = (r: any) => {
    const member = r.memberId && typeof r.memberId === "object" ? r.memberId : (r.member || {});
    const memberName = member.name || "Member";
    const roomNumber = member.roomId && typeof member.roomId === "object" ? member.roomId.roomNumber : (member.room?.roomNumber || "");
    const roomText = roomNumber ? `Room ${roomNumber}` : "No Room";

    const initials = memberName
      .split(" ")
      .map((n: string) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

    let avatarBg = "bg-ink-dark";
    const firstChar = memberName ? memberName[0].toUpperCase() : "A";
    if (firstChar >= "A" && firstChar <= "H") avatarBg = "bg-brass";
    else if (firstChar >= "I" && firstChar <= "P") avatarBg = "bg-sage";

    const isPaid = r.status === "PAID";
    const statusText = isPaid ? "Paid" : (r.status === "PARTIAL" ? "Partial" : "Due");
    const badgeBg = isPaid ? "bg-sage-soft border-sage/10" : (r.status === "PARTIAL" ? "bg-amber-soft border-amber/10" : "bg-rose-soft border-rose/10");
    const badgeText = isPaid ? "text-sage" : (r.status === "PARTIAL" ? "text-amber" : "text-rose");

    return (
      <Pressable
        key={r._id}
        onPress={() => router.push(`/pg-owner/rent/payment?memberId=${member._id}&rentId=${r._id}` as any)}
        className="bg-white rounded-[20px] border border-line p-5 mb-4 shadow-sm active:opacity-95"
      >
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-row items-center gap-3">
            {member.photo ? (
              <Image source={{ uri: member.photo }} className="w-10 h-10 rounded-[12px] border border-line" />
            ) : (
              <View className={`w-10 h-10 rounded-[12px] ${avatarBg} items-center justify-center`}>
                <Text className="font-fraunces text-white font-bold text-sm">{initials}</Text>
              </View>
            )}
            <View>
              <Text className="font-inter font-bold text-ink-dark text-sm">{memberName}</Text>
              <Text className="font-inter text-xs text-ink-soft mt-0.5">{roomText}</Text>
            </View>
          </View>
          <View className={`px-3 py-1 rounded-full border ${badgeBg}`}>
            <Text className={`font-inter font-bold text-[10px] uppercase tracking-wider ${badgeText}`}>
              {statusText}
            </Text>
          </View>
        </View>

        <View className="border-t border-line pt-3 flex-row justify-between items-center">
          <View>
            <Text className="font-inter text-[10px] font-bold text-[#8A8776] uppercase tracking-wider">Rent Cycle</Text>
            <Text className="font-plex text-ink-dark font-semibold text-sm mt-1">
              ₹{(r.rentAmount || 0).toLocaleString("en-IN")}
            </Text>
          </View>
          
          <View className="items-center">
            <Text className="font-inter text-[10px] font-bold text-[#8A8776] uppercase tracking-wider">Collected</Text>
            <Text className="font-plex font-semibold text-emerald-700 text-sm mt-1">
              ₹{(r.paidAmount || 0).toLocaleString("en-IN")}
            </Text>
          </View>
          
          <View className="items-end">
            <Text className="font-inter text-[10px] font-bold text-[#8A8776] uppercase tracking-wider">Remaining</Text>
            <Text className={`font-plex font-semibold text-sm mt-1 ${r.remainingAmount > 0 ? "text-rose" : "text-sage"}`}>
              ₹{(r.remainingAmount || 0).toLocaleString("en-IN")}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <View className="flex-1 bg-parchment">
      {/* Header */}
      <View className="px-5 pt-5 pb-3">
        <Text className="font-inter text-slate text-xs uppercase tracking-widest font-bold mb-1">
          Monthly Breakdown
        </Text>
        <Text className="font-fraunces text-3xl font-bold text-ink">
          {monthName}
        </Text>
      </View>

      {/* Tabs */}
      <View className="flex-row mx-5 bg-slate-50 p-1.5 rounded-[20px] mb-4 border border-line">
        <Pressable
          onPress={() => setActiveTab("PENDING")}
          className={`flex-1 py-2.5 rounded-[16px] items-center justify-center transition-colors ${
            activeTab === "PENDING" ? "bg-white shadow-xs border border-line" : ""
          }`}
        >
          <Text
            className={`font-inter font-bold text-xs ${
              activeTab === "PENDING" ? "text-ink" : "text-slate"
            }`}
          >
            Pending ({pendingRents.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab("PAID")}
          className={`flex-1 py-2.5 rounded-[16px] items-center justify-center transition-colors ${
            activeTab === "PAID" ? "bg-white shadow-xs border border-line" : ""
          }`}
        >
          <Text
            className={`font-inter font-bold text-xs ${
              activeTab === "PAID" ? "text-ink" : "text-slate"
            }`}
          >
            Paid ({paidRents.length})
          </Text>
        </Pressable>
      </View>

      {/* List */}
      <ScrollView contentContainerClassName="px-5 pb-20">
        {displayedRents.length === 0 ? (
          <EmptyState 
            title={activeTab === "PENDING" ? "No Pending Rents" : "No Paid Rents"} 
            message={activeTab === "PENDING" ? "All rents have been collected for this month!" : "No one has paid rent yet for this month."} 
          />
        ) : (
          displayedRents.map(renderMemberRent)
        )}
      </ScrollView>
    </View>
  );
}
