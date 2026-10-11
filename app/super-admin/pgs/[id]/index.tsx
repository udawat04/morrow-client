import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getSuperAdminTenantById, updateSuperAdminTenantStatus } from "../../../../src/api/super-admin";
import { useToast } from "../../../../src/components/ui/Toast";

export default function SuperAdminPgDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();

  const [pg, setPg] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const data = await getSuperAdminTenantById(id);
      setPg(data);
    } catch {
      setPg({
        id,
        name: "PG Property",
        status: "ACTIVE",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const changeStatus = async (newStatus: "ACTIVE" | "SUSPENDED" | "DEACTIVATED") => {
    if (!id) return;
    try {
      await updateSuperAdminTenantStatus(id, newStatus);
      setPg((prev: any) => ({ ...prev, status: newStatus }));
      toast.show(`Property status set to ${newStatus}.`, "success");
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Could not update status.", "error");
    }
  };

  if (isLoading) {
    return (
      <View className="flex-1 bg-app-bg items-center justify-center">
        <ActivityIndicator size="large" color="#2563EB" />
        <Text className="font-inter text-xs text-text-secondary mt-2">Loading property...</Text>
      </View>
    );
  }

  const isActive = pg?.status === "ACTIVE";
  const isSuspended = pg?.status === "SUSPENDED";

  return (
    <ScrollView className="flex-1 bg-app-bg" contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
      {/* Property Header Card */}
      <View className="bg-white rounded-3xl p-5 border border-card-border mb-4 shadow-xs">
        <View className="flex-row items-start justify-between mb-2">
          <View className="flex-1 pr-3 min-w-0">
            <Text className="font-fraunces text-2xl font-bold text-text-heading" numberOfLines={1}>
              {pg?.name || "PG Property"}
            </Text>
            <Text className="font-inter text-xs text-text-secondary mt-0.5" numberOfLines={2}>
              {pg?.address || "No address specified"}
            </Text>
          </View>

          <View
            className={`px-3 py-1 rounded-full border shrink-0 ${
              isActive
                ? "bg-emerald-soft border-emerald-border"
                : isSuspended
                ? "bg-amber-soft border-amber-border"
                : "bg-slate-100 border-slate-200"
            }`}
          >
            <Text
              className={`font-inter font-bold text-xs ${
                isActive
                  ? "text-emerald-accent"
                  : isSuspended
                  ? "text-amber-accent"
                  : "text-text-secondary"
              }`}
            >
              {pg?.status || "UNKNOWN"}
            </Text>
          </View>
        </View>

        {pg?.ownerName ? (
          <View className="mt-2 pt-2 border-t border-card-border">
            <Text className="font-inter text-xs text-text-secondary">
              Owner: <Text className="font-semibold text-text-heading">{pg.ownerName}</Text> • {pg.ownerPhone || "No phone"}
            </Text>
            {pg.ownerEmail ? (
              <Text className="font-inter text-[11px] text-text-muted mt-0.5">{pg.ownerEmail}</Text>
            ) : null}
          </View>
        ) : null}

        {/* Real Status Action Buttons */}
        <View className="flex-row gap-2 mt-4 pt-4 border-t border-card-border">
          <Pressable
            disabled={isActive}
            onPress={() => changeStatus("ACTIVE")}
            className={`flex-1 h-10 rounded-xl items-center justify-center flex-row gap-1 px-1 ${
              isActive ? "bg-slate-100 opacity-50" : "bg-emerald-accent active:opacity-90"
            }`}
          >
            <Ionicons name="checkmark-circle-outline" size={14} color={isActive ? "#94A3B8" : "#FFFFFF"} />
            <Text className={`font-inter font-bold text-[11px] ${isActive ? "text-text-muted" : "text-white"}`} numberOfLines={1}>
              Activate
            </Text>
          </Pressable>

          <Pressable
            disabled={isSuspended}
            onPress={() => changeStatus("SUSPENDED")}
            className={`flex-1 h-10 rounded-xl items-center justify-center flex-row gap-1 border px-1 ${
              isSuspended ? "bg-slate-100 border-slate-200 opacity-50" : "bg-amber-soft border-amber-border active:opacity-90"
            }`}
          >
            <Ionicons name="pause-circle-outline" size={14} color={isSuspended ? "#94A3B8" : "#D97706"} />
            <Text className={`font-inter font-bold text-[11px] ${isSuspended ? "text-text-muted" : "text-amber-accent"}`} numberOfLines={1}>
              Suspend
            </Text>
          </Pressable>

          <Pressable
            disabled={pg?.status === "DEACTIVATED"}
            onPress={() => changeStatus("DEACTIVATED")}
            className={`flex-1 h-10 rounded-xl items-center justify-center flex-row gap-1 border px-1 ${
              pg?.status === "DEACTIVATED" ? "bg-slate-100 border-slate-200 opacity-50" : "bg-rose-soft border-rose-border active:opacity-90"
            }`}
          >
            <Ionicons name="ban-outline" size={14} color={pg?.status === "DEACTIVATED" ? "#94A3B8" : "#E11D48"} />
            <Text className={`font-inter font-bold text-[11px] ${pg?.status === "DEACTIVATED" ? "text-text-muted" : "text-rose-accent"}`} numberOfLines={1}>
              Deactivate
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Active Subscription Plan & Live Quota Usage (Single PGs) */}
      {(!pg?.organizationId || pg?.isSinglePg) && pg?.subscription && (
        <View className="bg-white rounded-3xl p-5 border border-card-border mb-4 shadow-xs">
          {/* Header */}
          <View className="flex-row items-center justify-between mb-3.5">
            <View className="flex-row items-center gap-2.5">
              <View className="w-9 h-9 rounded-xl bg-brand-blue-light items-center justify-center">
                <Ionicons name="sparkles" size={18} color="#2563EB" />
              </View>
              <View>
                <Text className="font-fraunces text-lg font-bold text-text-heading">
                  Active Subscription
                </Text>
                <Text className="font-inter text-xs text-text-secondary">
                  Single PG plan tier & live capacity limits
                </Text>
              </View>
            </View>

            {/* Status Pill */}
            <View
              className={`px-3 py-1 rounded-full border ${
                pg.subscription.isPendingApproval
                  ? "bg-amber-soft border-amber-border"
                  : pg.subscription.status === "ACTIVE"
                  ? "bg-emerald-soft border-emerald-border"
                  : pg.subscription.status === "TRIAL"
                  ? "bg-brand-blue-light border-brand-blue-soft"
                  : "bg-rose-soft border-rose-border"
              }`}
            >
              <Text
                className={`font-inter text-xs font-bold ${
                  pg.subscription.isPendingApproval
                    ? "text-amber-accent"
                    : pg.subscription.status === "ACTIVE"
                    ? "text-emerald-accent"
                    : pg.subscription.status === "TRIAL"
                    ? "text-brand-blue"
                    : "text-rose-accent"
                }`}
              >
                {pg.subscription.isPendingApproval
                  ? "Pending Approval"
                  : pg.subscription.daysLeft !== null
                  ? `${pg.subscription.daysLeft}d left`
                  : pg.subscription.status}
              </Text>
            </View>
          </View>

          {/* Plan Info Banner */}
          <View className="bg-app-bg rounded-2xl p-3.5 border border-card-border mb-3.5">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 mr-2">
                <View className="flex-row items-center gap-2">
                  <Text className="font-inter font-bold text-sm text-text-heading">
                    {pg.subscription.planName}
                  </Text>
                  {pg.subscription.isTrial ? (
                    <View className="bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded">
                      <Text className="font-inter text-[9px] font-bold text-amber-800">FREE TRIAL</Text>
                    </View>
                  ) : null}
                </View>
                <Text className="font-inter text-xs text-text-muted mt-0.5">
                  {pg.subscription.planPrice === 0
                    ? "1-Month Free Access Tier"
                    : `₹${Number(pg.subscription.planPrice).toLocaleString("en-IN")} / ${pg.subscription.billingPeriod?.toLowerCase() || "mo"}`}
                </Text>
              </View>
              {pg.subscription.daysLeft !== null ? (
                <View className="items-end">
                  <Text className="font-inter font-bold text-base text-text-heading">
                    {pg.subscription.daysLeft}
                  </Text>
                  <Text className="font-inter text-[10px] text-text-muted">Days Remaining</Text>
                </View>
              ) : null}
            </View>

            {pg.subscription.startDate && pg.subscription.endDate ? (
              <View className="flex-row items-center gap-1.5 mt-2.5 pt-2 border-t border-card-border">
                <Ionicons name="calendar-outline" size={12} color="#64748B" />
                <Text className="font-inter text-[11px] text-text-secondary">
                  Valid: {new Date(pg.subscription.startDate).toLocaleDateString()} — {new Date(pg.subscription.endDate).toLocaleDateString()}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Quota Usage Metrics */}
          <View className="gap-3">
            {/* Tenants Quota */}
            <View className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
              <View className="flex-row justify-between items-center mb-1.5">
                <View className="flex-row items-center gap-1.5">
                  <Ionicons name="people" size={14} color="#2563EB" />
                  <Text className="font-inter font-semibold text-xs text-text-heading">
                    Active Tenants Quota
                  </Text>
                </View>
                <Text className="font-inter text-xs text-text-secondary">
                  <Text className="font-bold text-text-heading">{pg.subscription.usage?.membersUsed ?? 0}</Text>
                  {" / "}{pg.subscription.usage?.membersLimit ?? 50}
                  <Text className="font-bold text-brand-blue"> ({pg.subscription.usage?.membersPercent ?? 0}%)</Text>
                </Text>
              </View>
              <View className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                <View
                  className={`h-full rounded-full ${
                    (pg.subscription.usage?.membersPercent ?? 0) >= 90
                      ? "bg-rose-500"
                      : (pg.subscription.usage?.membersPercent ?? 0) >= 75
                      ? "bg-amber-500"
                      : "bg-brand-blue"
                  }`}
                  style={{ width: `${Math.min(100, pg.subscription.usage?.membersPercent ?? 0)}%` }}
                />
              </View>
              <Text className="font-inter text-[10px] text-text-muted mt-1.5">
                {Math.max(0, (pg.subscription.usage?.membersLimit ?? 50) - (pg.subscription.usage?.membersUsed ?? 0))} tenant slots available under this plan
              </Text>
            </View>

            {/* Rooms Quota */}
            <View className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
              <View className="flex-row justify-between items-center mb-1.5">
                <View className="flex-row items-center gap-1.5">
                  <Ionicons name="bed" size={14} color="#059669" />
                  <Text className="font-inter font-semibold text-xs text-text-heading">
                    Total Rooms Quota
                  </Text>
                </View>
                <Text className="font-inter text-xs text-text-secondary">
                  <Text className="font-bold text-text-heading">{pg.subscription.usage?.roomsUsed ?? 0}</Text>
                  {" / "}{pg.subscription.usage?.roomsLimit ?? 20}
                  <Text className="font-bold text-emerald-accent"> ({pg.subscription.usage?.roomsPercent ?? 0}%)</Text>
                </Text>
              </View>
              <View className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                <View
                  className={`h-full rounded-full ${
                    (pg.subscription.usage?.roomsPercent ?? 0) >= 90
                      ? "bg-rose-500"
                      : (pg.subscription.usage?.roomsPercent ?? 0) >= 75
                      ? "bg-amber-500"
                      : "bg-emerald-500"
                  }`}
                  style={{ width: `${Math.min(100, pg.subscription.usage?.roomsPercent ?? 0)}%` }}
                />
              </View>
              <Text className="font-inter text-[10px] text-text-muted mt-1.5">
                {Math.max(0, (pg.subscription.usage?.roomsLimit ?? 20) - (pg.subscription.usage?.roomsUsed ?? 0))} room slots available under this plan
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Property Modules Navigation */}
      <View className="bg-white rounded-3xl p-5 border border-card-border mb-4 shadow-xs gap-3">
        <Text className="font-fraunces text-lg font-bold text-text-heading mb-1">Property Modules</Text>

        <Pressable
          onPress={() => router.push(`/super-admin/pgs/${id}/members` as any)}
          className="flex-row items-center justify-between p-3.5 rounded-2xl bg-app-bg border border-card-border active:bg-slate-100"
        >
          <View className="flex-row items-center gap-3 flex-1 min-w-0 pr-2">
            <View className="w-10 h-10 rounded-xl bg-brand-blue-light items-center justify-center shrink-0">
              <Ionicons name="people-outline" size={20} color="#2563EB" />
            </View>
            <View className="flex-1 min-w-0">
              <Text className="font-inter font-bold text-sm text-text-heading" numberOfLines={1}>PG Tenants / Members</Text>
              <Text className="font-inter text-xs text-text-secondary" numberOfLines={1}>View active and checked-out tenants</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </Pressable>

        <Pressable
          onPress={() => router.push(`/super-admin/pgs/${id}/rent` as any)}
          className="flex-row items-center justify-between p-3.5 rounded-2xl bg-app-bg border border-card-border active:bg-slate-100"
        >
          <View className="flex-row items-center gap-3 flex-1 min-w-0 pr-2">
            <View className="w-10 h-10 rounded-xl bg-emerald-soft items-center justify-center shrink-0">
              <Ionicons name="cash-outline" size={20} color="#059669" />
            </View>
            <View className="flex-1 min-w-0">
              <Text className="font-inter font-bold text-sm text-text-heading" numberOfLines={1}>PG Rent Transactions</Text>
              <Text className="font-inter text-xs text-text-secondary" numberOfLines={1}>View collection records & payment receipts</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </Pressable>

        <Pressable
          onPress={() => router.push(`/super-admin/pgs/${id}/expenses` as any)}
          className="flex-row items-center justify-between p-3.5 rounded-2xl bg-app-bg border border-card-border active:bg-slate-100"
        >
          <View className="flex-row items-center gap-3 flex-1 min-w-0 pr-2">
            <View className="w-10 h-10 rounded-xl bg-amber-soft items-center justify-center shrink-0">
              <Ionicons name="receipt-outline" size={20} color="#D97706" />
            </View>
            <View className="flex-1 min-w-0">
              <Text className="font-inter font-bold text-sm text-text-heading" numberOfLines={1}>PG Property Expenses</Text>
              <Text className="font-inter text-xs text-text-secondary" numberOfLines={1}>View recorded expenditures & utility bills</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </Pressable>
      </View>
    </ScrollView>
  );
}
