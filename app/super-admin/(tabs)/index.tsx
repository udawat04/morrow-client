import { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  getSuperAdminDashboard,
  getSuperAdminSubscriptions,
  approveSuperAdminSubscription,
  rejectSuperAdminSubscription,
  updateSuperAdminOrganizationStatus,
  updateSuperAdminTenantStatus,
  type SuperAdminDashboardMetrics,
} from "../../../src/api/super-admin";
import { useAuth } from "../../../src/auth/auth-context";
import { useToast } from "../../../src/components/ui/Toast";

export default function SuperAdminDashboardScreen() {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const toast = useToast();

  const [data, setData] = useState<SuperAdminDashboardMetrics | null>(null);
  const [pendingSubs, setPendingSubs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Approval actions state
  const [isApprovingId, setIsApprovingId] = useState<string | null>(null);

  // Reject modal state
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedSubToReject, setSelectedSubToReject] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [dashResult, subsResult] = await Promise.all([
        getSuperAdminDashboard(),
        getSuperAdminSubscriptions({ status: "PENDING", limit: 20 }),
      ]);
      setData(dashResult);
      setPendingSubs(subsResult?.data || []);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to load dashboard metrics.", "error");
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

  const handleApproveSub = async (sub: any) => {
    setIsApprovingId(sub.id);
    try {
      await approveSuperAdminSubscription(sub.id);
      toast.show(`Payment approved! ${sub.entityName} is now active.`, "success");
      loadData();
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Could not approve subscription.", "error");
    } finally {
      setIsApprovingId(null);
    }
  };

  const openRejectModal = (sub: any) => {
    setSelectedSubToReject(sub);
    setRejectionReason("");
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!selectedSubToReject) return;
    if (!rejectionReason.trim()) {
      toast.show("Please enter a reason for rejecting payment.", "error");
      return;
    }

    setIsRejecting(true);
    try {
      await rejectSuperAdminSubscription(selectedSubToReject.id, rejectionReason.trim());
      toast.show(`Payment request for ${selectedSubToReject.entityName} rejected.`, "info");
      setRejectModalOpen(false);
      setSelectedSubToReject(null);
      setRejectionReason("");
      loadData();
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Could not reject subscription.", "error");
    } finally {
      setIsRejecting(false);
    }
  };

  const handleToggleRegistrationStatus = async (reg: any, newStatus: "ACTIVE" | "SUSPENDED" | "DEACTIVATED") => {
    try {
      if (reg.type === "Organization PG" || reg.type === "ORGANIZATION") {
        await updateSuperAdminOrganizationStatus(reg.id, newStatus);
      } else {
        await updateSuperAdminTenantStatus(reg.id, newStatus);
      }
      toast.show(`${reg.name} set to ${newStatus}`, "success");
      loadData();
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Could not update status.", "error");
    }
  };

  if (isLoading) {
    return (
      <View className="flex-1 bg-app-bg items-center justify-center">
        <ActivityIndicator size="large" color="#2563EB" />
        <Text className="font-inter text-text-secondary text-sm mt-3">Loading Platform Overview...</Text>
      </View>
    );
  }

  const m = data?.metrics;

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.warn("Logout error:", err);
    } finally {
      router.replace("/login");
    }
  };

  return (
    <View className="flex-1 bg-app-bg" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: (insets.bottom > 0 ? insets.bottom : 12) + 96,
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#2563EB"]} />}
      >
        {/* Top Header */}
        <View className="flex-row items-center justify-between mb-5">
          <View className="flex-1 pr-3">
            <View className="flex-row items-center gap-2">
              <View className="w-2.5 h-2.5 rounded-full bg-brand-blue" />
              <Text className="font-inter font-bold text-xs uppercase tracking-widest text-text-secondary">
                Super Admin Console
              </Text>
            </View>
            <Text className="font-fraunces text-3xl font-bold text-text-heading mt-0.5" numberOfLines={1}>
              Platform Overview
            </Text>
          </View>
          <Pressable
            onPress={handleLogout}
            className="w-10 h-10 rounded-full bg-white border border-card-border items-center justify-center shadow-xs active:bg-slate-50"
          >
            <Ionicons name="log-out-outline" size={20} color="#0F172A" />
          </Pressable>
        </View>

        {/* ======================================================== */}
        {/* PAYMENT APPROVALS QUEUE (PROMINENT MAIN SECTION) */}
        {/* ======================================================== */}
        <View className="mb-6">
          <View className="flex-row items-center justify-between mb-3 gap-2 flex-wrap">
            <View className="flex-row items-center gap-2 flex-1 min-w-0">
              <View className={`w-2.5 h-2.5 rounded-full ${pendingSubs.length > 0 ? "bg-amber-500 animate-pulse" : "bg-emerald-500"}`} />
              <Text className="font-fraunces text-xl font-bold text-text-heading shrink" numberOfLines={1}>
                Payment Approvals
              </Text>
              {pendingSubs.length > 0 ? (
                <View className="bg-amber-soft border border-amber-border px-2 py-0.5 rounded-full shrink-0">
                  <Text className="font-inter font-bold text-[11px] text-amber-accent">
                    {pendingSubs.length} Pending
                  </Text>
                </View>
              ) : null}
            </View>

            {/* DIRECT BUTTON TO GO TO ALL PAYMENT APPROVALS */}
            <Pressable
              onPress={() => router.push("/super-admin/approvals" as any)}
              className="flex-row items-center gap-1 py-1.5 px-3 rounded-xl bg-brand-blue-light border border-brand-blue-soft active:opacity-80 shrink-0"
            >
              <Text className="font-inter font-bold text-xs text-brand-blue">View All</Text>
              <Ionicons name="arrow-forward" size={13} color="#2563EB" />
            </Pressable>
          </View>

          {pendingSubs.length > 0 ? (
            <View className="gap-3">
              {pendingSubs.slice(0, 5).map((sub) => (
                <View
                  key={sub.id}
                  className="bg-white rounded-3xl p-5 border border-amber-300 bg-amber-50/15 shadow-xs"
                >
                  {/* Entity Header */}
                  <View className="flex-row items-start justify-between mb-2">
                    <View className="flex-1 pr-2 min-w-0">
                      <View className="flex-row items-center gap-2 flex-wrap mb-1">
                        <Text className="font-inter font-bold text-base text-text-heading shrink" numberOfLines={1}>
                          {sub.entityName}
                        </Text>
                        <View
                          className={`px-2 py-0.5 rounded-md ${
                            sub.entityType === "ORGANIZATION"
                              ? "bg-indigo-soft border border-indigo-border"
                              : "bg-brand-blue-light border border-brand-blue-soft"
                          }`}
                        >
                          <Text
                            className={`font-inter text-[10px] font-bold ${
                              sub.entityType === "ORGANIZATION" ? "text-indigo-accent" : "text-brand-blue"
                            }`}
                          >
                            {sub.entityType === "ORGANIZATION" ? "Organization" : "Single PG"}
                          </Text>
                        </View>
                      </View>
                      <Text className="font-inter text-xs text-text-secondary" numberOfLines={1}>
                        Owner: <Text className="font-semibold text-text-heading">{sub.userName}</Text>
                        {sub.ownerPhone ? ` • ${sub.ownerPhone}` : ""}
                      </Text>
                      {sub.userEmail ? (
                        <Text className="font-inter text-[11px] text-text-muted mt-0.5" numberOfLines={1}>
                          {sub.userEmail}
                        </Text>
                      ) : null}
                    </View>

                    <View className="bg-amber-soft border border-amber-border px-2.5 py-1 rounded-full">
                      <Text className="font-inter font-bold text-[10px] text-amber-accent">PENDING</Text>
                    </View>
                  </View>

                  {/* Plan Price & Validity Strip */}
                  <View className="bg-app-bg rounded-2xl p-3.5 border border-card-border my-2 flex-row items-center justify-between">
                    <View className="flex-1 pr-2 min-w-0">
                      <Text className="font-inter font-bold text-sm text-text-heading" numberOfLines={1}>
                        {sub.planName}
                      </Text>
                      <Text className="font-inter text-xs text-text-secondary mt-0.5">
                        Duration: {sub.planDurationMonths || 1} Month(s)
                      </Text>
                    </View>
                    <Text className="font-fraunces font-bold text-xl text-text-heading">
                      ₹{(sub.planPrice ?? 0).toLocaleString("en-IN")}
                    </Text>
                  </View>

                  {/* Real Action Buttons */}
                  <View className="flex-row gap-2 mt-2 pt-2 border-t border-card-border">
                    <Pressable
                      disabled={isApprovingId === sub.id}
                      onPress={() => handleApproveSub(sub)}
                      className="flex-[1.4] h-10 rounded-xl bg-emerald-accent items-center justify-center flex-row gap-1.5 shadow-xs active:opacity-90 px-2"
                    >
                      {isApprovingId === sub.id ? (
                        <ActivityIndicator color="#FFFFFF" size="small" />
                      ) : (
                        <>
                          <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                          <Text className="font-inter font-bold text-xs text-white" numberOfLines={1}>
                            Approve & Activate
                          </Text>
                        </>
                      )}
                    </Pressable>

                    <Pressable
                      onPress={() => openRejectModal(sub)}
                      className="flex-1 h-10 rounded-xl border border-rose-border bg-rose-soft items-center justify-center flex-row gap-1 active:opacity-90 px-2"
                    >
                      <Ionicons name="close-circle" size={16} color="#E11D48" />
                      <Text className="font-inter font-bold text-xs text-rose-accent" numberOfLines={1}>
                        Reject
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ))}

              {/* View All Approvals Button if more than 5 */}
              {pendingSubs.length > 5 ? (
                <Pressable
                  onPress={() => router.push("/super-admin/approvals" as any)}
                  className="py-3 items-center justify-center bg-white border border-card-border rounded-2xl shadow-xs"
                >
                  <Text className="font-inter font-bold text-xs text-brand-blue">
                    View All {pendingSubs.length} Pending Approvals →
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <View className="bg-white rounded-3xl p-5 border border-card-border flex-row items-center gap-3.5 shadow-xs">
              <View className="w-11 h-11 rounded-2xl bg-emerald-soft items-center justify-center">
                <Ionicons name="checkmark-done" size={22} color="#059669" />
              </View>
              <View className="flex-1 min-w-0">
                <Text className="font-inter font-bold text-text-heading text-sm">
                  All Payment Requests Approved
                </Text>
                <Text className="font-inter text-text-secondary text-xs mt-0.5">
                  No subscriptions currently pending verification.
                </Text>
              </View>
              <Pressable
                onPress={() => router.push("/super-admin/approvals" as any)}
                className="p-2 rounded-xl bg-slate-100"
              >
                <Ionicons name="chevron-forward" size={16} color="#64748B" />
              </Pressable>
            </View>
          )}
        </View>

        {/* Pending Deletion Alert Banner */}
        {(m?.pendingDeletionRequests ?? 0) > 0 ? (
          <Pressable
            onPress={() => router.push("/super-admin/organizations?tab=DELETIONS" as any)}
            className="bg-rose-soft border border-rose-border rounded-2xl p-4 mb-6 flex-row items-center justify-between shadow-xs active:opacity-90"
          >
            <View className="flex-row items-center gap-3 flex-1 min-w-0 pr-2">
              <View className="w-10 h-10 rounded-full bg-rose-border items-center justify-center">
                <Ionicons name="warning-outline" size={20} color="#E11D48" />
              </View>
              <View className="flex-1 min-w-0">
                <Text className="font-inter font-bold text-text-heading text-sm" numberOfLines={1}>
                  {m?.pendingDeletionRequests} Pending PG Deletion Request{m?.pendingDeletionRequests! > 1 ? "s" : ""}
                </Text>
                <Text className="font-inter text-text-secondary text-xs mt-0.5" numberOfLines={1}>
                  Review and approve or reject requested PG deletions.
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#E11D48" />
          </Pressable>
        ) : null}

        {/* Key KPI Metrics Grid */}
        <View className="flex-row flex-wrap gap-3 mb-6">
          <MetricCard
            title="Organizations"
            value={String(m?.totalOrganizations ?? 0)}
            icon="business-outline"
            subtitle="Multi-PG Accounts"
            accent="#4F46E5"
            onPress={() => router.push("/super-admin/organizations?tab=ORGS" as any)}
          />
          <MetricCard
            title="Single PGs"
            value={String(m?.totalSinglePgs ?? 0)}
            icon="home-outline"
            subtitle="Independent PGs"
            accent="#2563EB"
            onPress={() => router.push("/super-admin/organizations?tab=PGS" as any)}
          />
          <MetricCard
            title="Total Properties"
            value={String(m?.totalPgs ?? 0)}
            icon="cube-outline"
            subtitle={`${m?.activePgs ?? 0} active, ${m?.suspendedPgs ?? 0} suspended`}
            accent="#059669"
            onPress={() => router.push("/super-admin/organizations?tab=PGS" as any)}
          />
          <MetricCard
            title="Active Tenants"
            value={String(m?.totalMembers ?? 0)}
            icon="people-outline"
            subtitle="Across all properties"
            accent="#0F172A"
            onPress={() => router.push("/super-admin/organizations?tab=PGS" as any)}
          />
          <MetricCard
            title="Active Subscriptions"
            value={String(m?.activeSubscriptions ?? 0)}
            icon="card-outline"
            subtitle={`${m?.trialSubscriptions ?? 0} trial, ${m?.expiredSubscriptions ?? 0} expired`}
            accent="#D97706"
            onPress={() => router.push("/super-admin/approvals" as any)}
          />
          <MetricCard
            title="Total Users"
            value={String(m?.totalUsers ?? 0)}
            icon="person-circle-outline"
            subtitle={`${m?.totalManagers ?? 0} managers`}
            accent="#64748B"
            onPress={() => router.push("/super-admin/users" as any)}
          />
        </View>

        {/* Subscription Plans Distribution */}
        <View className="bg-white rounded-3xl p-5 border border-card-border mb-6 shadow-xs">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="font-fraunces text-xl font-bold text-text-heading">Plan Distribution</Text>
            <Pressable
              onPress={() => router.push("/super-admin/plans" as any)}
              className="flex-row items-center gap-1"
            >
              <Text className="font-inter font-bold text-xs text-brand-blue">Manage Plans</Text>
              <Ionicons name="arrow-forward" size={12} color="#2563EB" />
            </Pressable>
          </View>

          {data?.planDistribution && data.planDistribution.length > 0 ? (
            <View className="gap-2.5">
              {data.planDistribution.map((item, idx) => (
                <View key={idx} className="flex-row items-center justify-between py-2.5 border-b border-slate-100 last:border-b-0">
                  <View className="flex-row items-center gap-2.5 flex-1 min-w-0 pr-2">
                    <View className="w-2.5 h-2.5 rounded-full bg-brand-blue shrink-0" />
                    <Text className="font-inter font-semibold text-sm text-text-heading shrink" numberOfLines={1}>
                      {item.planName}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1.5 shrink-0">
                    <Text className="font-inter font-bold text-sm text-text-heading">{item.count}</Text>
                    <Text className="font-inter text-xs text-text-secondary">active subs</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <Text className="font-inter text-text-secondary text-sm text-center py-4">No active subscriptions yet</Text>
          )}
        </View>

        {/* Recent Registrations with Colorful Badges & Real Buttons */}
        <View className="bg-white rounded-3xl p-5 border border-card-border mb-6 shadow-xs">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="font-fraunces text-xl font-bold text-text-heading">Recent Registrations</Text>
            <Pressable
              onPress={() => router.push("/super-admin/organizations?tab=PGS" as any)}
              className="flex-row items-center gap-1"
            >
              <Text className="font-inter font-bold text-xs text-brand-blue">View All</Text>
              <Ionicons name="arrow-forward" size={12} color="#2563EB" />
            </Pressable>
          </View>

          {data?.recentRegistrations && data.recentRegistrations.length > 0 ? (
            <View className="gap-3.5">
              {data.recentRegistrations.map((t) => {
                const isOrg = t.type === "Organization PG" || t.type === "ORGANIZATION";
                const isActive = t.status === "ACTIVE";
                const isSuspended = t.status === "SUSPENDED";

                return (
                  <View key={t.id} className="p-4 rounded-2xl bg-app-bg border border-card-border">
                    <View className="flex-row items-start justify-between mb-2">
                      <View className="flex-1 pr-2 min-w-0">
                        <Text className="font-inter font-bold text-base text-text-heading" numberOfLines={1}>
                          {t.name}
                        </Text>
                        <Text className="font-inter text-xs text-text-secondary mt-0.5" numberOfLines={1}>
                          Owner: <Text className="font-semibold text-text-heading">{t.ownerName}</Text> • {t.ownerPhone}
                        </Text>
                      </View>

                      {/* Colorful Badges */}
                      <View className="flex-row items-center gap-1.5 shrink-0">
                        <View
                          className={`px-2 py-0.5 rounded-md ${
                            isOrg
                              ? "bg-indigo-soft border border-indigo-border"
                              : "bg-brand-blue-light border border-brand-blue-soft"
                          }`}
                        >
                          <Text
                            className={`font-inter text-[10px] font-bold ${
                              isOrg ? "text-indigo-accent" : "text-brand-blue"
                            }`}
                          >
                            {isOrg ? "Org PG" : "Single PG"}
                          </Text>
                        </View>

                        <View
                          className={`px-2 py-0.5 rounded-md ${
                            isActive
                              ? "bg-emerald-soft border border-emerald-border"
                              : isSuspended
                              ? "bg-amber-soft border border-amber-border"
                              : "bg-slate-100 border border-slate-200"
                          }`}
                        >
                          <Text
                            className={`font-inter text-[10px] font-bold ${
                              isActive
                                ? "text-emerald-accent"
                                : isSuspended
                                ? "text-amber-accent"
                                : "text-text-secondary"
                            }`}
                          >
                            {t.status}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Real Action Buttons */}
                    <View className="flex-row gap-2 mt-2 pt-2 border-t border-card-border">
                      <Pressable
                        disabled={isActive}
                        onPress={() => handleToggleRegistrationStatus(t, "ACTIVE")}
                        className={`flex-1 h-9 rounded-xl items-center justify-center flex-row gap-1 px-1 ${
                          isActive
                            ? "bg-slate-100 opacity-50"
                            : "bg-emerald-accent active:opacity-90"
                        }`}
                      >
                        <Ionicons name="checkmark-circle-outline" size={13} color={isActive ? "#94A3B8" : "#FFFFFF"} />
                        <Text className={`font-inter text-[11px] font-bold ${isActive ? "text-text-muted" : "text-white"}`} numberOfLines={1}>
                          Activate
                        </Text>
                      </Pressable>

                      <Pressable
                        disabled={isSuspended}
                        onPress={() => handleToggleRegistrationStatus(t, "SUSPENDED")}
                        className={`flex-1 h-9 rounded-xl items-center justify-center flex-row gap-1 border px-1 ${
                          isSuspended
                            ? "bg-slate-100 border-slate-200 opacity-50"
                            : "bg-amber-soft border-amber-border active:opacity-90"
                        }`}
                      >
                        <Ionicons name="pause-circle-outline" size={13} color={isSuspended ? "#94A3B8" : "#D97706"} />
                        <Text className={`font-inter text-[11px] font-bold ${isSuspended ? "text-text-muted" : "text-amber-accent"}`} numberOfLines={1}>
                          Suspend
                        </Text>
                      </Pressable>

                      <Pressable
                        disabled={t.status === "DEACTIVATED"}
                        onPress={() => handleToggleRegistrationStatus(t, "DEACTIVATED")}
                        className={`flex-1 h-9 rounded-xl items-center justify-center flex-row gap-1 border px-1 ${
                          t.status === "DEACTIVATED"
                            ? "bg-slate-100 border-slate-200 opacity-50"
                            : "bg-rose-soft border-rose-border active:opacity-90"
                        }`}
                      >
                        <Ionicons name="ban-outline" size={13} color={t.status === "DEACTIVATED" ? "#94A3B8" : "#E11D48"} />
                        <Text className={`font-inter text-[11px] font-bold ${t.status === "DEACTIVATED" ? "text-text-muted" : "text-rose-accent"}`} numberOfLines={1}>
                          Deactivate
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <Text className="font-inter text-text-secondary text-sm text-center py-4">No recent registrations</Text>
          )}
        </View>

        {/* Recent Platform Audit Trail */}
        <View className="bg-white rounded-3xl p-5 border border-card-border mb-6 shadow-xs">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="font-fraunces text-xl font-bold text-text-heading">Recent Audit Trail</Text>
            <Pressable
              onPress={() => router.push("/super-admin/audit" as any)}
              className="flex-row items-center gap-1"
            >
              <Text className="font-inter font-bold text-xs text-brand-blue">Full Log</Text>
              <Ionicons name="arrow-forward" size={12} color="#2563EB" />
            </Pressable>
          </View>

          {data?.recentAuditLogs && data.recentAuditLogs.length > 0 ? (
            <View className="gap-2.5">
              {data.recentAuditLogs.slice(0, 5).map((log) => (
                <View key={log.id} className="py-2.5 border-b border-slate-100 last:border-b-0">
                  <View className="flex-row items-center justify-between mb-0.5">
                    <Text className="font-inter font-bold text-xs text-text-heading shrink" numberOfLines={1}>
                      {log.action}
                    </Text>
                    <Text className="font-inter text-[10px] text-text-muted shrink-0 ml-2">
                      {new Date(log.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <Text className="font-inter text-xs text-text-secondary" numberOfLines={2}>
                    {log.description}
                  </Text>
                  <Text className="font-inter text-[10px] text-brand-blue font-semibold mt-0.5">
                    By {log.actorName} ({log.actorRole})
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text className="font-inter text-text-secondary text-sm text-center py-4">No audit logs recorded</Text>
          )}
        </View>
      </ScrollView>

      {/* Reject Payment Reason Modal */}
      <Modal visible={rejectModalOpen} animationType="fade" transparent>
        <View className="flex-1 bg-black/40 items-center justify-center px-6">
          <View className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-xl border border-card-border">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="font-fraunces text-xl font-bold text-text-heading">Reject Payment</Text>
              <Pressable
                onPress={() => setRejectModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center"
              >
                <Ionicons name="close" size={18} color="#0F172A" />
              </Pressable>
            </View>

            <Text className="font-inter text-xs text-text-secondary mb-3">
              Provide a clear reason for declining payment for{" "}
              <Text className="font-bold text-text-heading">{selectedSubToReject?.entityName}</Text>:
            </Text>

            <TextInput
              placeholder="e.g. Transaction ID invalid or payment not received."
              placeholderTextColor="#94A3B8"
              value={rejectionReason}
              onChangeText={setRejectionReason}
              multiline
              numberOfLines={3}
              className="bg-app-bg rounded-2xl border border-card-border p-3.5 font-inter text-text-heading text-xs mb-4 min-h-[80px] text-top"
            />

            <View className="flex-row gap-2.5">
              <Pressable
                onPress={() => setRejectModalOpen(false)}
                className="flex-1 h-11 rounded-2xl border border-card-border items-center justify-center"
              >
                <Text className="font-inter font-semibold text-xs text-text-secondary">Cancel</Text>
              </Pressable>

              <Pressable
                disabled={isRejecting}
                onPress={handleConfirmReject}
                className="flex-1 h-11 rounded-2xl bg-rose-accent items-center justify-center active:opacity-90"
              >
                {isRejecting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text className="font-inter font-bold text-xs text-white">Confirm Reject</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  return (
    <Pressable
      onPress={onPress}
      style={{ width: "48%" }}
      className="bg-white rounded-3xl p-4 border border-card-border shadow-xs justify-between min-h-[115px] active:scale-[0.98] transition-all"
    >
      <View className="flex-row items-center justify-between">
        <Text className="font-inter text-xs font-semibold text-text-secondary shrink pr-1" numberOfLines={1}>
          {title}
        </Text>
        <Ionicons name={icon} size={18} color={accent} />
      </View>
      <View className="mt-2">
        <Text className="font-fraunces text-2xl text-text-heading font-bold" numberOfLines={1}>
          {value}
        </Text>
        <Text className="font-inter text-[11px] text-text-muted mt-0.5" numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
    </Pressable>
  );
}
