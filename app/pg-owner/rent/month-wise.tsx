import { router } from "expo-router";
import { ScrollView, Text, View, Pressable } from "react-native";
import { useMemo } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useCurrentRents } from "../../../src/hooks/use-rents";
import { LoadingState, ErrorState, EmptyState } from "../../../src/components/common/ScreenState";

export default function MonthWiseRentScreen() {
  const rentsQuery = useCurrentRents();

  // Group rents by Year-Month
  const groups = useMemo(() => {
    const rentsList = rentsQuery.data ?? [];
    const map: Record<string, { totalRent: number; totalCollected: number; totalRemaining: number; label: string }> = {};

    rentsList.forEach((r) => {
      if (!r.billingPeriodStart) return;
      
      const date = new Date(r.billingPeriodStart);
      if (isNaN(date.getTime())) return;

      const year = date.getFullYear();
      const month = date.getMonth(); // 0-11
      const key = `${year}-${String(month + 1).padStart(2, "0")}`; // e.g. "2026-09"

      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];
      const label = `${monthNames[month]} ${year}`;

      if (!map[key]) {
        map[key] = { totalRent: 0, totalCollected: 0, totalRemaining: 0, label };
      }

      map[key].totalRent += Number(r.rentAmount || 0);
      map[key].totalCollected += Number(r.paidAmount || 0);
      map[key].totalRemaining += Number(r.remainingAmount || 0);
    });

    // Sort months descending (newest first)
    return Object.entries(map)
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([key, value]) => ({ key, ...value }));
  }, [rentsQuery.data]);

  if (rentsQuery.isPending) return <LoadingState label="Loading rent cycles…" />;
  if (rentsQuery.isError) return <ErrorState message="Unable to load rent cycles." />;

  return (
    <ScrollView className="flex-1 bg-parchment" contentContainerClassName="p-5 pb-10">
      <View className="mb-6">
        <Text className="font-fraunces text-3xl text-ink font-bold">Month-wise Rent</Text>
        <Text className="font-inter text-slate text-sm mt-1">
          Select a month to view detailed rent collection status.
        </Text>
      </View>

      {groups.length === 0 ? (
        <EmptyState title="No Records" message="No rent cycles found." />
      ) : (
        groups.map((group) => {
          return (
            <Pressable
              key={group.key}
              onPress={() => router.push(`/pg-owner/rent/month/${group.key}` as any)}
              className="bg-white rounded-3xl border border-slate/10 mb-4 overflow-hidden shadow-sm p-5 active:bg-slate-50"
            >
              <View className="flex-row justify-between items-center mb-3">
                <Text className="font-fraunces font-bold text-xl text-ink">{group.label}</Text>
                <Ionicons name="chevron-forward" size={20} color="#5B6478" />
              </View>

              <View className="flex-row justify-between bg-slate-50 border border-slate/10 rounded-2xl p-2.5">
                <View className="flex-1 border-r border-slate/10 items-center px-1">
                  <Text numberOfLines={1} adjustsFontSizeToFit className="font-inter font-semibold text-[10px] text-slate uppercase tracking-tight mb-1">Total Due</Text>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} className="font-plex font-bold text-ink text-sm">₹{group.totalRent.toLocaleString("en-IN")}</Text>
                </View>
                
                <View className="flex-1 border-r border-slate/10 items-center px-1">
                  <Text numberOfLines={1} adjustsFontSizeToFit className="font-inter font-semibold text-[10px] text-emerald-700 uppercase tracking-tight mb-1">Collected</Text>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} className="font-plex font-bold text-emerald-700 text-sm">₹{group.totalCollected.toLocaleString("en-IN")}</Text>
                </View>
                
                <View className="flex-1 items-center px-1">
                  <Text numberOfLines={1} adjustsFontSizeToFit className="font-inter font-semibold text-[10px] text-rose uppercase tracking-tight mb-1">Remaining</Text>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} className="font-plex font-bold text-rose text-sm">₹{group.totalRemaining.toLocaleString("en-IN")}</Text>
                </View>
              </View>
            </Pressable>
          );
        })
      )}
    </ScrollView>
  );
}
