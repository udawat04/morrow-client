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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getOrganizationDashboard } from "../../../src/api/organization.api";

export default function OrganizationSubscriptionScreen() {
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await getOrganizationDashboard();
      setData(res);
    } catch (err) {
      console.error("Failed to load subscription info:", err);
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

  if (isLoading) {
    return (
      <View className="flex-1 bg-app-bg items-center justify-center">
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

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
      {/* Header */}
      <View className="mb-6">
        <Text className="font-inter font-bold text-xs uppercase tracking-widest text-text-secondary">
          Plan & Capacity
        </Text>
        <Text className="font-fraunces text-3xl font-bold text-text-heading mt-1">Subscription Usage</Text>
      </View>

      {/* Plan Card */}
      <View className="bg-brand-navy rounded-3xl p-6 mb-6 shadow-xs border border-brand-navy-hover">
        <View className="flex-row items-center justify-between mb-4">
          <View className="bg-brand-blue/20 px-3 py-1 rounded-full border border-brand-blue/40">
            <Text className="font-inter font-bold text-xs text-brand-blue-soft uppercase tracking-wider">
              {usage?.planName || "Organization Plan"}
            </Text>
          </View>
          <Text className="font-inter text-xs text-white/60">Active Subscription</Text>
        </View>

        <Text className="font-fraunces text-3xl text-white font-bold mb-1">
          {usage?.planName || "Enterprise Tier"}
        </Text>
        <Text className="font-inter text-xs text-white/70 mt-0.5">
          Billing Period: Monthly • All core modules enabled
        </Text>
      </View>

      {/* Usage Progress Cards */}
      <View className="bg-white rounded-3xl p-5 border border-card-border mb-6 shadow-xs">
        <Text className="font-fraunces text-xl font-bold text-text-heading mb-4">Resource Allocation</Text>

        <UsageCard
          label="Properties (PGs)"
          current={usage?.currentPgs ?? usage?.limits?.pgs?.used ?? data?.overview?.totalPgs ?? 0}
          max={usage?.maxPgs ?? usage?.limits?.pgs?.max ?? 3}
          icon="business-outline"
        />

        <UsageCard
          label="Total Members / Beds"
          current={usage?.currentMembers ?? usage?.limits?.members?.used ?? data?.overview?.activeMembers ?? 0}
          max={usage?.maxMembers ?? usage?.limits?.members?.max ?? 300}
          icon="people-outline"
        />

        <UsageCard
          label="Total Rooms"
          current={usage?.currentRooms ?? usage?.limits?.rooms?.used ?? data?.overview?.totalRooms ?? 0}
          max={usage?.maxRooms ?? usage?.limits?.rooms?.max ?? 150}
          icon="cube-outline"
        />

        <UsageCard
          label="PG Managers"
          current={usage?.currentManagers ?? usage?.limits?.managers?.used ?? 0}
          max={usage?.maxManagers ?? usage?.limits?.managers?.max ?? 5}
          icon="person-circle-outline"
        />
      </View>

      {/* Feature Matrix */}
      <View className="bg-white rounded-3xl p-5 border border-card-border mb-6 shadow-xs">
        <Text className="font-fraunces text-xl font-bold text-text-heading mb-3">Included Features</Text>

        <FeatureItem title="Multi-Property Consolidated Dashboard" enabled={true} />
        <FeatureItem title="Staff / PG Manager Accounts" enabled={true} />
        <FeatureItem title="Expense Tracking & Daily Breakdown" enabled={true} />
        <FeatureItem title="Rent Collection & Invoice History" enabled={true} />
        <FeatureItem title="WhatsApp Rent Reminders" enabled={true} />
        <FeatureItem title="Audit Trail & Security Logging" enabled={true} />
      </View>
    </ScrollView>
    </View>
  );
}

function UsageCard({
  label,
  current,
  max,
  icon,
}: {
  label: string;
  current: number;
  max: number;
  icon: any;
}) {
  const percentage = max > 0 ? Math.min(100, Math.round((current / max) * 100)) : 0;
  const isNearLimit = percentage >= 85;

  return (
    <View className="bg-app-bg rounded-2xl p-4 border border-card-border mb-3">
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-row items-center gap-2">
          <Ionicons name={icon} size={16} color="#2563EB" />
          <Text className="font-inter font-bold text-xs text-text-heading">{label}</Text>
        </View>
        <Text className="font-inter font-bold text-xs text-text-heading">
          {current} <Text className="text-text-secondary font-normal">/ {max}</Text>
        </Text>
      </View>

      <View className="h-2 rounded-full bg-slate/10 overflow-hidden">
        <View
          style={{ width: `${percentage}%` }}
          className={`h-full rounded-full ${isNearLimit ? "bg-rose" : "bg-brand-blue"}`}
        />
      </View>
      <Text className="font-inter text-[10px] text-text-secondary text-right mt-1">{percentage}% capacity utilized</Text>
    </View>
  );
}

function FeatureItem({ title, enabled }: { title: string; enabled: boolean }) {
  return (
    <View className="flex-row items-center justify-between py-2.5 border-b border-card-border last:border-b-0">
      <Text className="font-inter text-xs text-text-heading">{title}</Text>
      <Ionicons
        name={enabled ? "checkmark-circle" : "close-circle"}
        size={18}
        color={enabled ? "#16A34A" : "#94A3B8"}
      />
    </View>
  );
}
