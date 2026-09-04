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
import { getOrganizationDashboard } from "../../../src/api/organization.api";

export default function OrganizationSubscriptionScreen() {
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
      <View className="flex-1 bg-parchment items-center justify-center">
        <ActivityIndicator size="large" color="#1B2A4C" />
      </View>
    );
  }

  const usage = data?.usage;

  return (
    <ScrollView
      className="flex-1 bg-parchment"
      contentContainerClassName="px-5 pt-12 pb-20"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#1B2A4C"]} />}
    >
      {/* Header */}
      <View className="mb-6">
        <Text className="font-inter font-bold text-xs uppercase tracking-widest text-slate">
          Plan & Capacity
        </Text>
        <Text className="font-fraunces text-3xl text-ink mt-1">Subscription Usage</Text>
      </View>

      {/* Plan Card */}
      <View className="bg-ink rounded-3xl p-6 mb-6 shadow-md border border-slate/30">
        <View className="flex-row items-center justify-between mb-4">
          <View className="bg-gold/20 px-3 py-1 rounded-full border border-gold/40">
            <Text className="font-inter font-bold text-xs text-gold uppercase tracking-wider">
              {usage?.planName || "Organization Plan"}
            </Text>
          </View>
          <Text className="font-inter text-xs text-parchment/60">Active Subscription</Text>
        </View>

        <Text className="font-fraunces text-3xl text-parchment font-bold mb-1">
          {usage?.planName || "Enterprise Tier"}
        </Text>
        <Text className="font-inter text-xs text-slate mt-0.5">
          Billing Period: Monthly • All core modules enabled
        </Text>
      </View>

      {/* Usage Progress Cards */}
      <View className="bg-white rounded-3xl p-5 border border-slate/15 mb-6 shadow-sm">
        <Text className="font-fraunces text-xl text-ink mb-4">Resource Allocation</Text>

        <UsageCard
          label="Properties (PGs)"
          current={usage?.currentPgs ?? 0}
          max={usage?.maxPgs ?? 1}
          icon="business-outline"
        />

        <UsageCard
          label="Total Tenants / Beds"
          current={usage?.currentMembers ?? 0}
          max={usage?.maxMembers ?? 100}
          icon="people-outline"
        />

        <UsageCard
          label="Total Rooms"
          current={usage?.currentRooms ?? 0}
          max={usage?.maxRooms ?? 50}
          icon="cube-outline"
        />

        <UsageCard
          label="PG Managers"
          current={usage?.currentManagers ?? 0}
          max={usage?.maxManagers ?? 5}
          icon="person-circle-outline"
        />
      </View>

      {/* Feature Matrix */}
      <View className="bg-white rounded-3xl p-5 border border-slate/15 mb-6 shadow-sm">
        <Text className="font-fraunces text-xl text-ink mb-3">Included Features</Text>

        <FeatureItem title="Multi-Property Consolidated Dashboard" enabled={true} />
        <FeatureItem title="Staff / PG Manager Accounts" enabled={true} />
        <FeatureItem title="Expense Tracking & Daily Breakdown" enabled={true} />
        <FeatureItem title="Rent Collection & Invoice History" enabled={true} />
        <FeatureItem title="WhatsApp Rent Reminders" enabled={true} />
        <FeatureItem title="Audit Trail & Security Logging" enabled={true} />
      </View>
    </ScrollView>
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
    <View className="bg-parchment rounded-2xl p-4 border border-slate/15 mb-3">
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-row items-center gap-2">
          <Ionicons name={icon} size={16} color="#1B2A4C" />
          <Text className="font-inter font-bold text-xs text-ink">{label}</Text>
        </View>
        <Text className="font-inter font-bold text-xs text-ink">
          {current} <Text className="text-slate font-normal">/ {max}</Text>
        </Text>
      </View>

      <View className="h-2.5 rounded-full bg-slate/15 overflow-hidden">
        <View
          style={{ width: `${percentage}%` }}
          className={`h-full rounded-full ${isNearLimit ? "bg-rust" : "bg-ink"}`}
        />
      </View>
      <Text className="font-inter text-[10px] text-slate text-right mt-1">{percentage}% capacity utilized</Text>
    </View>
  );
}

function FeatureItem({ title, enabled }: { title: string; enabled: boolean }) {
  return (
    <View className="flex-row items-center justify-between py-2.5 border-b border-slate/10 last:border-b-0">
      <Text className="font-inter text-xs text-ink">{title}</Text>
      <Ionicons
        name={enabled ? "checkmark-circle" : "close-circle"}
        size={18}
        color={enabled ? "#2E8B57" : "#5B6478"}
      />
    </View>
  );
}
