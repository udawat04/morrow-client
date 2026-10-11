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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  getSuperAdminSubscriptions,
  approveSuperAdminSubscription,
  rejectSuperAdminSubscription,
} from "../../src/api/super-admin";
import { useToast } from "../../src/components/ui/Toast";

export default function SuperAdminApprovalsScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("PENDING");
  const [search, setSearch] = useState("");

  // Approval state
  const [isApprovingId, setIsApprovingId] = useState<string | null>(null);

  // Reject modal state
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedSub, setSelectedSub] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);

  const loadSubscriptions = useCallback(async () => {
    try {
      const res = await getSuperAdminSubscriptions({
        page: 1,
        limit: 50,
        status: statusFilter === "ALL" ? undefined : statusFilter,
        search: search.trim() || undefined,
      });
      setSubscriptions(res?.data || []);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to load payment subscriptions.", "error");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    setIsLoading(true);
    loadSubscriptions();
  }, [loadSubscriptions]);

  const onRefresh = () => {
    setRefreshing(true);
    loadSubscriptions();
  };

  const handleApprove = async (sub: any) => {
    setIsApprovingId(sub.id);
    try {
      await approveSuperAdminSubscription(sub.id);
      toast.show(`Payment approved! ${sub.entityName} is now active.`, "success");
      loadSubscriptions();
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Could not approve subscription.", "error");
    } finally {
      setIsApprovingId(null);
    }
  };

  const openRejectModal = (sub: any) => {
    setSelectedSub(sub);
    setRejectionReason("");
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!selectedSub) return;
    if (!rejectionReason.trim()) {
      toast.show("Please provide a reason for rejecting payment.", "error");
      return;
    }

    setIsRejecting(true);
    try {
      await rejectSuperAdminSubscription(selectedSub.id, rejectionReason.trim());
      toast.show(`Payment request for ${selectedSub.entityName} rejected.`, "info");
      setRejectModalOpen(false);
      setSelectedSub(null);
      setRejectionReason("");
      loadSubscriptions();
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Could not reject subscription.", "error");
    } finally {
      setIsRejecting(false);
    }
  };

  const pendingCount = subscriptions.filter((s) => s.status === "PENDING" || s.isPendingApproval).length;

  return (
    <View className="flex-1 bg-app-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: (insets.bottom > 0 ? insets.bottom : 12) + 40,
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#2563EB"]} />}
      >
        {/* Header description */}
        <View className="mb-4">
          <Text className="font-fraunces text-2xl font-bold text-text-heading">
            Payment Approvals
          </Text>
          <Text className="font-inter text-xs text-text-secondary mt-1">
            Review and verify subscription payment transactions submitted by Single PGs and Organizations.
          </Text>
        </View>

        {/* Search Bar */}
        <View className="bg-white rounded-2xl border border-card-border px-4 py-2.5 flex-row items-center gap-3 mb-4 shadow-xs">
          <Ionicons name="search-outline" size={18} color="#64748B" />
          <TextInput
            placeholder="Search by subscriber name, entity, email, phone..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={loadSubscriptions}
            returnKeyType="search"
            className="flex-1 font-inter text-text-heading text-xs py-1"
          />
          {search ? (
            <Pressable onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </Pressable>
          ) : null}
        </View>

        {/* Status Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-5">
          <View className="flex-row gap-2">
            {[
              { id: "PENDING", label: `Pending (${statusFilter === "PENDING" ? subscriptions.length : pendingCount})` },
              { id: "ACTIVE", label: "Active" },
              { id: "REJECTED", label: "Rejected" },
              { id: "TRIAL", label: "Trial" },
              { id: "EXPIRED", label: "Expired" },
              { id: "ALL", label: "All Records" },
            ].map((f) => (
              <Pressable
                key={f.id}
                onPress={() => setStatusFilter(f.id)}
                className={`px-3.5 py-2 rounded-xl border ${
                  statusFilter === f.id
                    ? "bg-brand-blue border-brand-blue shadow-xs"
                    : "bg-white border-card-border"
                }`}
              >
                <Text
                  className={`font-inter text-xs font-semibold ${
                    statusFilter === f.id ? "text-white" : "text-text-secondary"
                  }`}
                >
                  {f.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        {/* Subscriptions List */}
        {isLoading ? (
          <View className="py-16 items-center">
            <ActivityIndicator size="large" color="#2563EB" />
            <Text className="font-inter text-xs text-text-secondary mt-2">Loading payment records...</Text>
          </View>
        ) : subscriptions.length === 0 ? (
          <View className="bg-white rounded-3xl p-8 border border-card-border items-center shadow-xs">
            <View className="w-14 h-14 rounded-2xl bg-brand-blue-soft items-center justify-center mb-3">
              <Ionicons name="card-outline" size={28} color="#2563EB" />
            </View>
            <Text className="font-fraunces text-lg font-bold text-text-heading text-center">
              No Subscriptions Found
            </Text>
            <Text className="font-inter text-xs text-text-secondary text-center mt-1">
              {statusFilter === "PENDING"
                ? "All payment approval requests are up to date!"
                : "No subscriptions match your current filter."}
            </Text>
          </View>
        ) : (
          <View className="gap-3.5">
            {subscriptions.map((sub) => {
              const isPending = sub.status === "PENDING" || sub.isPendingApproval;
              const isRejected = sub.status === "REJECTED";
              const isActive = sub.status === "ACTIVE";

              return (
                <View
                  key={sub.id}
                  className={`bg-white rounded-3xl p-5 border shadow-xs ${
                    isPending ? "border-amber-300 bg-amber-50/20" : "border-card-border"
                  }`}
                >
                  {/* Entity Header */}
                  <View className="flex-row items-start justify-between mb-3">
                    <View className="flex-1 pr-3 min-w-0">
                      <View className="flex-row items-center gap-2 flex-wrap mb-1">
                        <Text className="font-inter font-bold text-base text-text-heading shrink" numberOfLines={1}>
                          {sub.entityName || "Subscriber Entity"}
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

                    {/* Status Badge */}
                    <View
                      className={`px-3 py-1 rounded-full border ${
                        isPending
                          ? "bg-amber-soft border-amber-border"
                          : isActive
                          ? "bg-emerald-soft border-emerald-border"
                          : isRejected
                          ? "bg-rose-soft border-rose-border"
                          : "bg-slate-100 border-slate-200"
                      }`}
                    >
                      <Text
                        className={`font-inter font-bold text-xs ${
                          isPending
                            ? "text-amber-accent"
                            : isActive
                            ? "text-emerald-accent"
                            : isRejected
                            ? "text-rose-accent"
                            : "text-text-secondary"
                        }`}
                      >
                        {sub.status}
                      </Text>
                    </View>
                  </View>

                  {/* Plan Details Card */}
                  <View className="bg-app-bg rounded-2xl p-3.5 border border-card-border mb-3">
                    <View className="flex-row items-center justify-between">
                      <View className="flex-1 pr-2 min-w-0">
                        <Text className="font-inter font-bold text-sm text-text-heading" numberOfLines={1}>
                          {sub.planName || "Standard Plan"}
                        </Text>
                        <Text className="font-inter text-xs text-text-secondary mt-0.5">
                          Validity: {sub.planDurationMonths || 1} Month(s)
                        </Text>
                      </View>
                      <Text className="font-fraunces font-bold text-xl text-text-heading">
                        ₹{(sub.planPrice ?? 0).toLocaleString("en-IN")}
                      </Text>
                    </View>

                    {sub.startDate ? (
                      <View className="mt-2.5 pt-2 border-t border-card-border flex-row justify-between">
                        <Text className="font-inter text-[11px] text-text-secondary">
                          Starts: {new Date(sub.startDate).toLocaleDateString()}
                        </Text>
                        {sub.endDate ? (
                          <Text className="font-inter text-[11px] font-semibold text-text-heading">
                            Expires: {new Date(sub.endDate).toLocaleDateString()}
                          </Text>
                        ) : null}
                      </View>
                    ) : null}
                  </View>

                  {/* Rejection Note */}
                  {isRejected && sub.rejectionReason ? (
                    <View className="bg-rose-soft p-3 rounded-2xl border border-rose-border mb-3">
                      <Text className="font-inter text-xs text-rose-accent font-semibold">
                        Rejection Reason: {sub.rejectionReason}
                      </Text>
                    </View>
                  ) : null}

                  {/* Action Buttons for Pending */}
                  {isPending ? (
                    <View className="flex-row gap-2 pt-1">
                      <Pressable
                        disabled={isApprovingId === sub.id}
                        onPress={() => handleApprove(sub)}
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
                  ) : null}
                </View>
              );
            })}
          </View>
        )}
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
              Please enter the reason for rejecting payment for{" "}
              <Text className="font-bold text-text-heading">{selectedSub?.entityName}</Text>:
            </Text>

            <TextInput
              placeholder="e.g. Transaction reference invalid or payment not received."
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
