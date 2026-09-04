import { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  getOrganizationDashboard,
  type OrganizationDashboardData,
} from "../../../src/api/organization.api";
import { useAuth } from "../../../src/auth/auth-context";

export default function OrganizationDashboardScreen() {
  const { user, switchPg } = useAuth();
  const [data, setData] = useState<OrganizationDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const result = await getOrganizationDashboard();
      setData(result);
    } catch (err) {
      console.error("Failed to load organization dashboard:", err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const managePg = (pg: { id: string; name: string }) => {
    switchPg(pg.id, pg.name);
    router.push("/pg-owner");
  };

  if (isLoading) {
    return (
      <View className="flex-1 bg-parchment items-center justify-center">
        <ActivityIndicator size="large" color="#1B2A4C" />
        <Text className="font-inter text-slate text-sm mt-3">Loading Organization Portfolio...</Text>
      </View>
    );
  }

  const o = data?.overview;
  const org = data?.organization;
  const usage = data?.usage;

  return (
    <ScrollView
      className="flex-1 bg-parchment"
      contentContainerClassName="px-5 pt-12 pb-20"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#1B2A4C"]} />}
    >
      {/* Top Brand Banner */}
      <View className="flex-row items-center justify-between mb-6">
        <View>
          <View className="flex-row items-center gap-2">
            <View className="w-2.5 h-2.5 rounded-full bg-gold" />
            <Text className="font-inter font-bold text-xs uppercase tracking-widest text-slate">
              Organization Portfolio
            </Text>
          </View>
          <Text className="font-fraunces text-3xl text-ink mt-1">{org?.name || "My Organization"}</Text>
        </View>

        <Pressable
          onPress={() => router.push("/organization/pgs" as any)}
          className="px-3.5 py-2 rounded-2xl bg-ink items-center justify-center flex-row gap-1 shadow-sm"
        >
          <Ionicons name="add" size={16} color="#FAF7F1" />
          <Text className="font-inter font-semibold text-xs text-parchment">Add PG</Text>
        </Pressable>
      </View>

      {/* Main KPI Grid */}
      <View className="flex-row flex-wrap gap-3 mb-6">
        <MetricCard
          title="Total Properties"
          value={String(o?.totalPgs ?? 0)}
          icon="business-outline"
          subtitle={`${o?.activePgs ?? 0} active PGs`}
          accent="#1B2A4C"
        />
        <MetricCard
          title="Total Tenants"
          value={String(o?.activeMembers ?? 0)}
          icon="people-outline"
          subtitle={`${o?.checkedOutMembers ?? 0} checked out`}
          accent="#2E8B57"
        />
        <MetricCard
          title="Occupancy Rate"
          value={`${o?.occupancyPercentage ?? 0}%`}
          icon="pie-chart-outline"
          subtitle={`${o?.totalRooms ?? 0} total rooms`}
          accent="#C89B3C"
        />
        <MetricCard
          title="Rent Collected"
          value={`₹${(o?.collectedRent ?? 0).toLocaleString("en-IN")}`}
          icon="cash-outline"
          subtitle={`${o?.collectionRate ?? 0}% collected`}
          accent="#1B2A4C"
        />
      </View>

      {/* Rent Financial Overview Banner */}
      <View className="bg-white rounded-3xl p-5 border border-slate/15 mb-6 shadow-sm">
        <View className="flex-row items-center justify-between mb-4">
          <Text className="font-fraunces text-xl text-ink">Rent Collection (This Month)</Text>
          <View className="bg-forest/10 px-2.5 py-1 rounded-full">
            <Text className="font-inter font-bold text-xs text-forest">{o?.collectionRate ?? 0}% Rate</Text>
          </View>
        </View>

        <View className="flex-row justify-between bg-parchment rounded-2xl p-4 border border-slate/15 mb-3">
          <View>
            <Text className="font-inter text-xs text-slate">Expected</Text>
            <Text className="font-fraunces text-lg text-ink font-bold mt-0.5">
              ₹{(o?.expectedRent ?? 0).toLocaleString("en-IN")}
            </Text>
          </View>
          <View className="border-l border-slate/20 pl-4">
            <Text className="font-inter text-xs text-slate">Collected</Text>
            <Text className="font-fraunces text-lg text-forest font-bold mt-0.5">
              ₹{(o?.collectedRent ?? 0).toLocaleString("en-IN")}
            </Text>
          </View>
          <View className="border-l border-slate/20 pl-4">
            <Text className="font-inter text-xs text-slate">Pending</Text>
            <Text className="font-fraunces text-lg text-rust font-bold mt-0.5">
              ₹{(o?.pendingRent ?? 0).toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {/* Expenses Summary */}
        <View className="flex-row items-center justify-between pt-2">
          <Text className="font-inter text-xs text-slate">
            Today Expenses: <Text className="font-semibold text-ink">₹{(o?.todayExpenses ?? 0).toLocaleString("en-IN")}</Text>
          </Text>
          <Text className="font-inter text-xs text-slate">
            Monthly Expenses: <Text className="font-semibold text-ink">₹{(o?.monthlyExpenses ?? 0).toLocaleString("en-IN")}</Text>
          </Text>
        </View>
      </View>

      {/* Property Performance Cards */}
      <View className="mb-6">
        <View className="flex-row items-center justify-between mb-4">
          <Text className="font-fraunces text-2xl text-ink">Property Breakdown</Text>
          <Pressable onPress={() => router.push("/organization/pgs" as any)}>
            <Text className="font-inter font-semibold text-xs text-gold">Manage All →</Text>
          </Pressable>
        </View>

        {data?.pgPerformance && data.pgPerformance.length > 0 ? (
          <View className="gap-4">
            {data.pgPerformance.map((pg) => (
              <View key={pg.id} className="bg-white rounded-3xl p-5 border border-slate/15 shadow-sm">
                <View className="flex-row items-start justify-between mb-3">
                  <View className="flex-1 pr-3">
                    <Text className="font-inter font-bold text-lg text-ink">{pg.name}</Text>
                    <Text className="font-inter text-xs text-slate mt-0.5" numberOfLines={1}>
                      {pg.address}
                    </Text>
                  </View>
                  <View
                    className={`px-2.5 py-0.5 rounded-full ${
                      pg.status === "ACTIVE" ? "bg-forest/10" : "bg-rust/10"
                    }`}
                  >
                    <Text
                      className={`font-inter font-bold text-[11px] ${
                        pg.status === "ACTIVE" ? "text-forest" : "text-rust"
                      }`}
                    >
                      {pg.status}
                    </Text>
                  </View>
                </View>

                {/* PG Mini Stats */}
                <View className="flex-row justify-between bg-parchment rounded-2xl p-3 border border-slate/15 mb-4">
                  <View className="items-center flex-1">
                    <Text className="font-fraunces font-bold text-base text-ink">{pg.activeMembers}</Text>
                    <Text className="font-inter text-[10px] text-slate">Tenants</Text>
                  </View>
                  <View className="items-center flex-1 border-l border-r border-slate/20">
                    <Text className="font-fraunces font-bold text-base text-ink">{pg.totalRooms}</Text>
                    <Text className="font-inter text-[10px] text-slate">Rooms</Text>
                  </View>
                  <View className="items-center flex-1 border-r border-slate/20">
                    <Text className="font-fraunces font-bold text-base text-gold">{pg.occupancyPercentage}%</Text>
                    <Text className="font-inter text-[10px] text-slate">Occupancy</Text>
                  </View>
                  <View className="items-center flex-1">
                    <Text className="font-fraunces font-bold text-base text-forest">
                      ₹{(pg.collectedRent || 0).toLocaleString("en-IN")}
                    </Text>
                    <Text className="font-inter text-[10px] text-slate">Collected</Text>
                  </View>
                </View>

                {/* Manage PG Action Button */}
                <Pressable
                  onPress={() => managePg(pg)}
                  className="h-11 rounded-2xl bg-ink items-center justify-center flex-row gap-2 shadow-sm"
                >
                  <Text className="font-inter font-semibold text-xs text-parchment">Switch & Manage PG</Text>
                  <Ionicons name="arrow-forward" size={14} color="#FAF7F1" />
                </Pressable>
              </View>
            ))}
          </View>
        ) : (
          <View className="bg-white rounded-3xl p-8 border border-slate/15 items-center">
            <Ionicons name="business-outline" size={48} color="#5B6478" />
            <Text className="font-inter font-semibold text-ink text-base mt-3">No properties added yet</Text>
            <Pressable
              onPress={() => router.push("/organization/pgs" as any)}
              className="mt-3 px-4 py-2 rounded-xl bg-ink"
            >
              <Text className="font-inter font-semibold text-xs text-parchment">Add Your First PG</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Plan Usage Section */}
      {usage ? (
        <View className="bg-white rounded-3xl p-5 border border-slate/15 mb-6 shadow-sm">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="font-fraunces text-xl text-ink">Plan Limits & Usage</Text>
            <Pressable onPress={() => router.push("/organization/subscription" as any)}>
              <Text className="font-inter font-semibold text-xs text-gold">Details →</Text>
            </Pressable>
          </View>

          <UsageRow label="Properties (PGs)" current={usage.currentPgs} max={usage.maxPgs} />
          <UsageRow label="Total Tenants" current={usage.currentMembers} max={usage.maxMembers} />
          <UsageRow label="Total Rooms" current={usage.currentRooms} max={usage.maxRooms} />
          <UsageRow label="PG Managers" current={usage.currentManagers} max={usage.maxManagers} />
        </View>
      ) : null}
    </ScrollView>
  );
}

function MetricCard({
  title,
  value,
  icon,
  subtitle,
  accent,
}: {
  title: string;
  value: string;
  icon: any;
  subtitle: string;
  accent: string;
}) {
  return (
    <View
      style={{ width: "48%" }}
      className="bg-white rounded-3xl p-4 border border-slate/15 shadow-sm justify-between min-h-[115px]"
    >
      <View className="flex-row items-center justify-between">
        <Text className="font-inter text-xs font-semibold text-slate">{title}</Text>
        <Ionicons name={icon} size={18} color={accent} />
      </View>
      <View className="mt-2">
        <Text className="font-fraunces text-2xl text-ink font-bold">{value}</Text>
        <Text className="font-inter text-[11px] text-slate mt-0.5" numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
    </View>
  );
}

function UsageRow({ label, current, max }: { label: string; current: number; max: number }) {
  const percentage = max > 0 ? Math.min(100, Math.round((current / max) * 100)) : 0;
  return (
    <View className="mb-3">
      <View className="flex-row justify-between mb-1">
        <Text className="font-inter text-xs text-slate">{label}</Text>
        <Text className="font-inter font-bold text-xs text-ink">
          {current} / {max}
        </Text>
      </View>
      <View className="h-2 rounded-full bg-slate/10 overflow-hidden">
        <View
          style={{ width: `${percentage}%` }}
          className={`h-full rounded-full ${percentage > 85 ? "bg-rust" : "bg-ink"}`}
        />
      </View>
    </View>
  );
}
