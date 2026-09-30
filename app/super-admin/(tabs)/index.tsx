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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getSuperAdminDashboard, type SuperAdminDashboardMetrics } from "../../../src/api/super-admin";
import { useAuth } from "../../../src/auth/auth-context";

export default function SuperAdminDashboardScreen() {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const [data, setData] = useState<SuperAdminDashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    try {
      setError("");
      const result = await getSuperAdminDashboard();
      setData(result);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load super admin dashboard.");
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
        <Text className="font-inter text-slate text-sm mt-3">Loading Platform Analytics...</Text>
      </View>
    );
  }

  const m = data?.metrics;

  return (
    <View className="flex-1 bg-parchment" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: (insets.bottom > 0 ? insets.bottom : 12) + 88,
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#1B2A4C"]} />}
      >
      {/* Top Header */}
      <View className="flex-row items-center justify-between mb-6">
        <View>
          <View className="flex-row items-center gap-2">
            <View className="w-2.5 h-2.5 rounded-full bg-gold" />
            <Text className="font-inter font-bold text-xs uppercase tracking-widest text-slate">
              Super Admin Console
            </Text>
          </View>
          <Text className="font-fraunces text-3xl text-ink mt-1">Platform Overview</Text>
        </View>
        <Pressable
          onPress={logout}
          className="w-10 h-10 rounded-full bg-slate/10 items-center justify-center border border-slate/20"
        >
          <Ionicons name="log-out-outline" size={20} color="#1B2A4C" />
        </Pressable>
      </View>

      {/* Pending Deletion Alert Banner */}
      {(m?.pendingDeletionRequests ?? 0) > 0 ? (
        <Pressable
          onPress={() => router.push("/super-admin/pgs")}
          className="bg-rust/10 border border-rust/30 rounded-2xl p-4 mb-6 flex-row items-center justify-between shadow-sm"
        >
          <View className="flex-row items-center gap-3 flex-1">
            <View className="w-10 h-10 rounded-full bg-rust/20 items-center justify-center">
              <Ionicons name="warning-outline" size={22} color="#C1502E" />
            </View>
            <View className="flex-1">
              <Text className="font-inter font-bold text-ink text-sm">
                {m?.pendingDeletionRequests} Pending PG Deletion Request{m?.pendingDeletionRequests! > 1 ? "s" : ""}
              </Text>
              <Text className="font-inter text-slate text-xs mt-0.5">
                Review and approve or reject requested PG deletions.
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#C1502E" />
        </Pressable>
      ) : null}

      {/* Key KPI Metrics Grid */}
      <View className="flex-row flex-wrap gap-3 mb-6">
        <MetricCard
          title="Organizations"
          value={String(m?.totalOrganizations ?? 0)}
          icon="business-outline"
          subtitle="Multi-PG Accounts"
          accent="#1B2A4C"
        />
        <MetricCard
          title="Single PGs"
          value={String(m?.totalSinglePgs ?? 0)}
          icon="home-outline"
          subtitle="Independent PGs"
          accent="#C89B3C"
        />
        <MetricCard
          title="Total Properties"
          value={String(m?.totalPgs ?? 0)}
          icon="cube-outline"
          subtitle={`${m?.activePgs ?? 0} active, ${m?.suspendedPgs ?? 0} suspended`}
          accent="#2E8B57"
        />
        <MetricCard
          title="Active Tenants"
          value={String(m?.totalMembers ?? 0)}
          icon="people-outline"
          subtitle="Across all properties"
          accent="#1B2A4C"
        />
        <MetricCard
          title="Active Subscriptions"
          value={String(m?.activeSubscriptions ?? 0)}
          icon="card-outline"
          subtitle={`${m?.trialSubscriptions ?? 0} trial, ${m?.expiredSubscriptions ?? 0} expired`}
          accent="#C89B3C"
        />
        <MetricCard
          title="Total Users"
          value={String(m?.totalUsers ?? 0)}
          icon="person-circle-outline"
          subtitle={`${m?.totalManagers ?? 0} managers`}
          accent="#5B6478"
        />
      </View>

      {/* Subscription Plans Distribution */}
      <View className="bg-white rounded-3xl p-5 border border-slate/15 mb-6 shadow-sm">
        <View className="flex-row items-center justify-between mb-4">
          <Text className="font-fraunces text-xl text-ink">Active Plan Distribution</Text>
          <Pressable onPress={() => router.push("/super-admin/plans" as any)}>
            <Text className="font-inter font-semibold text-xs text-gold">Manage Plans →</Text>
          </Pressable>
        </View>

        {data?.planDistribution && data.planDistribution.length > 0 ? (
          <View className="gap-3">
            {data.planDistribution.map((item, idx) => (
              <View key={idx} className="flex-row items-center justify-between py-2 border-b border-slate/10 last:border-b-0">
                <View className="flex-row items-center gap-2.5">
                  <View className="w-3 h-3 rounded-full bg-gold" />
                  <Text className="font-inter font-semibold text-sm text-ink">{item.planName}</Text>
                </View>
                <View className="flex-row items-center gap-2">
                  <Text className="font-inter font-bold text-sm text-ink">{item.count}</Text>
                  <Text className="font-inter text-xs text-slate">subs</Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Text className="font-inter text-slate text-sm text-center py-4">No active subscriptions yet</Text>
        )}
      </View>

      {/* Recent Registrations */}
      <View className="bg-white rounded-3xl p-5 border border-slate/15 mb-6 shadow-sm">
        <View className="flex-row items-center justify-between mb-4">
          <Text className="font-fraunces text-xl text-ink">Recent Registrations</Text>
          <Pressable onPress={() => router.push("/super-admin/organizations" as any)}>
            <Text className="font-inter font-semibold text-xs text-gold">View All →</Text>
          </Pressable>
        </View>

        {data?.recentRegistrations && data.recentRegistrations.length > 0 ? (
          <View className="gap-3">
            {data.recentRegistrations.map((t) => (
              <View key={t.id} className="py-3 border-b border-slate/10 last:border-b-0 flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text className="font-inter font-bold text-sm text-ink">{t.name}</Text>
                  <Text className="font-inter text-xs text-slate mt-0.5">
                    {t.ownerName} • {t.ownerPhone}
                  </Text>
                </View>
                <View className="items-end">
                  <View
                    className={`px-2.5 py-1 rounded-full ${
                      t.status === "ACTIVE"
                        ? "bg-forest/10"
                        : t.status === "SUSPENDED"
                        ? "bg-rust/10"
                        : "bg-slate/10"
                    }`}
                  >
                    <Text
                      className={`font-inter font-semibold text-[10px] ${
                        t.status === "ACTIVE"
                          ? "text-forest"
                          : t.status === "SUSPENDED"
                          ? "text-rust"
                          : "text-slate"
                      }`}
                    >
                      {t.status}
                    </Text>
                  </View>
                  <Text className="font-inter text-[10px] text-slate mt-1">{t.type}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Text className="font-inter text-slate text-sm text-center py-4">No recent registrations</Text>
        )}
      </View>

      {/* Recent Platform Audit Trail */}
      <View className="bg-white rounded-3xl p-5 border border-slate/15 mb-6 shadow-sm">
        <View className="flex-row items-center justify-between mb-4">
          <Text className="font-fraunces text-xl text-ink">Recent Audit Trail</Text>
          <Pressable onPress={() => router.push("/super-admin/audit")}>
            <Text className="font-inter font-semibold text-xs text-gold">Full Log →</Text>
          </Pressable>
        </View>

        {data?.recentAuditLogs && data.recentAuditLogs.length > 0 ? (
          <View className="gap-3">
            {data.recentAuditLogs.slice(0, 5).map((log) => (
              <View key={log.id} className="py-2.5 border-b border-slate/10 last:border-b-0">
                <View className="flex-row items-center justify-between">
                  <Text className="font-inter font-semibold text-xs text-ink">{log.action}</Text>
                  <Text className="font-inter text-[10px] text-slate">
                    {new Date(log.createdAt).toLocaleDateString()}
                  </Text>
                </View>
                <Text className="font-inter text-xs text-slate mt-0.5" numberOfLines={2}>
                  {log.description}
                </Text>
                <Text className="font-inter text-[10px] text-gold mt-0.5">
                  By {log.actorName} ({log.actorRole})
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text className="font-inter text-slate text-sm text-center py-4">No audit logs recorded</Text>
        )}
      </View>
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
