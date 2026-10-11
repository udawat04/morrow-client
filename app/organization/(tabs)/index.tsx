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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import SubscriptionBanner from "../../../src/components/subscription/SubscriptionBanner";

export default function OrganizationDashboardScreen() {
  const { user, switchPg } = useAuth();
  const insets = useSafeAreaInsets();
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
      <View className="flex-1 bg-app-bg items-center justify-center">
        <ActivityIndicator size="large" color="#2563EB" />
        <Text className="font-inter text-text-secondary text-sm mt-3">Loading Organization Portfolio...</Text>
      </View>
    );
  }

  const o = data?.overview;
  const org = data?.organization;
  const usage = data?.usage;

  return (
    <View className="flex-1 bg-app-bg" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: (insets.bottom > 0 ? insets.bottom : 12) + 88,
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#2563EB"]} />}
      >
      {/* Top Brand Banner */}
      <View className="flex-row items-center justify-between mb-6">
        <View>
          <View className="flex-row items-center gap-2">
            <View className="w-2.5 h-2.5 rounded-full bg-brand-blue" />
            <Text className="font-inter font-bold text-xs uppercase tracking-widest text-text-secondary">
              Organization Portfolio
            </Text>
          </View>
          <Text className="font-fraunces text-3xl font-bold text-text-heading mt-1">
            {org?.name || "My Organization"}
          </Text>
        </View>

        <Pressable
          onPress={() => router.push("/organization/pgs" as any)}
          className="px-3.5 py-2 rounded-2xl bg-brand-navy items-center justify-center flex-row gap-1.5 shadow-xs"
        >
          <Ionicons name="add" size={16} color="#FFFFFF" />
          <Text className="font-inter font-semibold text-xs text-white">Add PG</Text>
        </Pressable>
      </View>

      {/* Main KPI Grid */}
      <View className="flex-row flex-wrap gap-3 mb-6">
        <MetricCard
          title="Total Properties"
          value={String(o?.totalPgs ?? 0)}
          icon="business-outline"
          subtitle={`${o?.activePgs ?? 0} active PGs`}
          accent="#2563EB"
          onPress={() => router.push("/organization/(tabs)/pgs" as any)}
        />
        <MetricCard
          title="Total Members"
          value={String(o?.activeMembers ?? 0)}
          icon="people-outline"
          subtitle={`${o?.checkedOutMembers ?? 0} checked out`}
          accent="#16A34A"
          onPress={() => router.push("/organization/members-breakdown" as any)}
        />
        <MetricCard
          title="Occupancy Rate"
          value={`${o?.occupancyPercentage ?? 0}%`}
          icon="pie-chart-outline"
          subtitle={`${o?.totalRooms ?? 0} total rooms`}
          accent="#D97706"
          onPress={() => router.push("/organization/occupancy-breakdown" as any)}
        />
        <MetricCard
          title="Rent Collected"
          value={`₹${(o?.collectedRent ?? 0).toLocaleString("en-IN")}`}
          icon="cash-outline"
          subtitle={`${o?.collectionRate ?? 0}% collected`}
          accent="#0F172A"
          onPress={() => router.push("/organization/rent-breakdown" as any)}
        />
      </View>

      {/* Subscription Status & Expiry Banner */}
      <SubscriptionBanner sectionTitle="Plan & Subscription" refreshTrigger={refreshing} />

      {/* Rent Financial Overview Banner */}
      <View className="bg-white rounded-3xl p-5 border border-card-border mb-6 shadow-xs">
        <View className="flex-row items-center justify-between mb-4">
          <Text className="font-fraunces text-lg font-bold text-text-heading">Rent Collection (This Month)</Text>
          <View className="bg-emerald-soft px-2.5 py-1 rounded-full border border-emerald-accent/20">
            <Text className="font-inter font-bold text-xs text-emerald-accent">{o?.collectionRate ?? 0}% Rate</Text>
          </View>
        </View>

        <View className="flex-row justify-between bg-app-bg rounded-2xl p-4 border border-card-border mb-3">
          <View>
            <Text className="font-inter text-xs text-text-secondary">Expected</Text>
            <Text className="font-fraunces text-lg text-text-heading font-bold mt-0.5">
              ₹{(o?.expectedRent ?? 0).toLocaleString("en-IN")}
            </Text>
          </View>
          <View className="border-l border-card-border pl-4">
            <Text className="font-inter text-xs text-text-secondary">Collected</Text>
            <Text className="font-fraunces text-lg text-emerald-accent font-bold mt-0.5">
              ₹{(o?.collectedRent ?? 0).toLocaleString("en-IN")}
            </Text>
          </View>
          <View className="border-l border-card-border pl-4">
            <Text className="font-inter text-xs text-text-secondary">Pending</Text>
            <Text className="font-fraunces text-lg text-rose font-bold mt-0.5">
              ₹{(o?.pendingRent ?? 0).toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {/* Expenses Summary */}
        <View className="flex-row items-center justify-between pt-2">
          <Text className="font-inter text-xs text-text-secondary">
            Today Expenses: <Text className="font-semibold text-text-heading">₹{(o?.todayExpenses ?? 0).toLocaleString("en-IN")}</Text>
          </Text>
          <Text className="font-inter text-xs text-text-secondary">
            Monthly Expenses: <Text className="font-semibold text-text-heading">₹{(o?.monthlyExpenses ?? 0).toLocaleString("en-IN")}</Text>
          </Text>
        </View>
      </View>

      {/* Property Breakdown Cards */}
      <View className="mb-6">
        <View className="flex-row items-center justify-between mb-4">
          <Text className="font-fraunces text-2xl font-bold text-text-heading">Property Breakdown</Text>
          <Pressable onPress={() => router.push("/organization/pgs" as any)} className="flex-row items-center gap-1">
            <Text className="font-inter font-semibold text-xs  text-brand-blue">Manage All</Text>
            <Ionicons name="arrow-forward" size={12} color="#2563EB" />
          </Pressable>
        </View>

        {data?.pgPerformance && data.pgPerformance.length > 0 ? (
          <View className="gap-4">
            {data.pgPerformance.map((pg) => (
              <View key={pg.id} className="bg-white rounded-3xl p-5 border border-card-border shadow-xs">
                <View className="flex-row items-start justify-between mb-3">
                  <View className="flex-1 pr-3">
                    <Text className="font-inter font-bold text-lg capitalize text-text-heading">{pg.name}</Text>
                    <Text className="font-inter text-xs text-text-secondary mt-0.5" numberOfLines={1}>
                      {pg.address}
                    </Text>
                  </View>
                  <View
                    className={`px-2.5 py-0.5 rounded-full border ${
                      pg.status === "ACTIVE"
                        ? "bg-emerald-soft border-emerald-accent/20"
                        : "bg-rose-soft border-rose/20"
                    }`}
                  >
                    <Text
                      className={`font-inter font-bold text-[11px] ${
                        pg.status === "ACTIVE" ? "text-emerald-accent" : "text-rose"
                      }`}
                    >
                      {pg.status}
                    </Text>
                  </View>
                </View>

                {/* PG Mini Stats */}
                <View className="flex-row justify-between bg-app-bg rounded-2xl p-3 border border-card-border mb-4">
                  <View className="items-center flex-1">
                    <Text className="font-fraunces font-bold text-base text-text-heading">{pg.activeMembers}</Text>
                    <Text className="font-inter text-[10px] text-text-secondary">Members</Text>
                  </View>
                  <View className="items-center flex-1 border-l border-r border-card-border">
                    <Text className="font-fraunces font-bold text-base text-text-heading">{pg.totalRooms}</Text>
                    <Text className="font-inter text-[10px] text-text-secondary">Rooms</Text>
                  </View>
                  <View className="items-center flex-1 border-r border-card-border">
                    <Text className="font-fraunces font-bold text-base text-brand-blue">{pg.occupancyPercentage}%</Text>
                    <Text className="font-inter text-[10px] text-text-secondary">Occupancy</Text>
                  </View>
                  <View className="items-center flex-1">
                    <Text className="font-fraunces font-bold text-base text-emerald-accent">
                      ₹{(pg.collectedRent || 0).toLocaleString("en-IN")}
                    </Text>
                    <Text className="font-inter text-[10px] text-text-secondary">Collected</Text>
                  </View>
                </View>

                {/* Manage PG Action Button */}
                <Pressable
                  onPress={() => managePg(pg)}
                  className="h-11 rounded-2xl bg-brand-blue active:bg-brand-blue-hover items-center justify-center flex-row gap-2 shadow-xs"
                >
                  <Text className="font-inter font-semibold text-xs text-white">Switch & Manage PG</Text>
                  <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                </Pressable>
              </View>
            ))}
          </View>
        ) : (
          <View className="bg-white rounded-3xl p-8 border border-card-border items-center">
            <Ionicons name="business-outline" size={48} color="#94A3B8" />
            <Text className="font-inter font-semibold text-text-heading text-base mt-3">No properties added yet</Text>
            <Pressable
              onPress={() => router.push("/organization/pgs" as any)}
              className="mt-3 px-4 py-2 rounded-xl bg-brand-navy"
            >
              <Text className="font-inter font-semibold text-xs text-white">Add Your First PG</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Plan Usage Section */}
      {usage ? (
        <View className="bg-white rounded-3xl p-5 border border-card-border mb-6 shadow-xs">
          <View className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="font-fraunces text-xl font-bold text-text-heading">Plan Limits & Usage</Text>
              {usage.planName ? (
                <Text className="font-inter text-xs text-brand-blue font-semibold mt-0.5">
                  {usage.planName}
                </Text>
              ) : null}
            </View>
            <Pressable onPress={() => router.push("/organization/subscription" as any)} className="flex-row items-center gap-1">
              <Text className="font-inter font-semibold text-xs text-brand-blue">Details</Text>
              <Ionicons name="arrow-forward" size={12} color="#2563EB" />
            </Pressable>
          </View>

          <UsageRow
            label="Properties (PGs)"
            current={usage.currentPgs ?? usage.limits?.pgs?.used ?? o?.totalPgs ?? 0}
            max={usage.maxPgs ?? usage.limits?.pgs?.max ?? 3}
          />
          <UsageRow
            label="Total Members"
            current={usage.currentMembers ?? usage.limits?.members?.used ?? o?.activeMembers ?? 0}
            max={usage.maxMembers ?? usage.limits?.members?.max ?? 100}
          />
          <UsageRow
            label="Total Rooms"
            current={usage.currentRooms ?? usage.limits?.rooms?.used ?? o?.totalRooms ?? 0}
            max={usage.maxRooms ?? usage.limits?.rooms?.max ?? 50}
          />
          <UsageRow
            label="PG Managers"
            current={usage.currentManagers ?? usage.limits?.managers?.used ?? 0}
            max={usage.maxManagers ?? usage.limits?.managers?.max ?? 5}
          />
        </View>
      ) : null}
    </ScrollView>
    </View>
  );
}

function MetricCard({
  title,
  value,
  icon,
  subtitle,
  accent,
  onPress,
}: {
  title: string;
  value: string;
  icon: any;
  subtitle: string;
  accent: string;
  onPress?: () => void;
}) {
  const CardComponent = onPress ? Pressable : View;
  return (
    <CardComponent
      onPress={onPress}
      style={{ width: "48%" }}
      className={`bg-white rounded-3xl p-4 border border-card-border shadow-xs justify-between min-h-[115px] ${onPress ? "active:opacity-80" : ""}`}
    >
      <View className="flex-row items-center justify-between">
        <Text className="font-inter text-xs font-semibold text-text-secondary">{title}</Text>
        <Ionicons name={icon} size={18} color={accent} />
      </View>
      <View className="mt-2">
        <Text className="font-fraunces text-2xl text-text-heading font-bold">{value}</Text>
        <Text className="font-inter text-[11px] text-text-secondary mt-0.5" numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
    </CardComponent>
  );
}

function UsageRow({ label, current, max }: { label: string; current?: number; max?: number }) {
  const safeCurrent = Number(current) || 0;
  const safeMax = Number(max) || 0;
  const percentage = safeMax > 0 ? Math.min(100, Math.round((safeCurrent / safeMax) * 100)) : 0;
  return (
    <View className="mb-3">
      <View className="flex-row justify-between mb-1">
        <Text className="font-inter text-xs text-text-secondary">{label}</Text>
        <Text className="font-inter font-bold text-xs text-text-heading">
          {safeCurrent} / {safeMax}
        </Text>
      </View>
      <View className="h-2 rounded-full bg-slate/10 overflow-hidden">
        <View
          style={{ width: `${percentage}%` }}
          className={`h-full rounded-full ${percentage > 85 ? "bg-rose" : "bg-brand-blue"}`}
        />
      </View>
    </View>
  );
}
