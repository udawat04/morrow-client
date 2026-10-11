import React, { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getMySubscription, getPublicPlans, selectPlan, type PlanItem } from "../../api/plans.api";
import { useAuth } from "../../auth/auth-context";

export default function SubscriptionBanner() {
  const { user } = useAuth();
  const [subInfo, setSubInfo] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [selectingPlanId, setSelectingPlanId] = useState<string | null>(null);

  const fetchSubscription = useCallback(async () => {
    if (!user || user.role === "SUPER_ADMIN") return;
    try {
      const res = await getMySubscription();
      setSubInfo(res);
    } catch (err) {
      // Silently fail if unauthenticated or network error
    }
  }, [user]);

  const loadPlans = useCallback(async () => {
    try {
      const targetType = user?.role === "ORGANIZATION_OWNER" ? "ORGANIZATION" : "SINGLE_PG";
      const list = await getPublicPlans(targetType);
      // Filter out ₹0 trial plans for upgrade screen
      const paidOnly = list.filter((p) => p.price > 0);
      setPlans(paidOnly.length > 0 ? paidOnly : list);
    } catch {
      // Ignore
    }
  }, [user]);

  useEffect(() => {
    fetchSubscription();
    loadPlans();
  }, [fetchSubscription, loadPlans]);

  const handleChoosePlan = async (plan: PlanItem) => {
    setSelectingPlanId(plan._id);
    try {
      await selectPlan(plan._id);
      Alert.alert(
        "Request Submitted",
        `Your request for '${plan.name}' (₹${plan.price}) has been sent to Super Admin. Once approved, your account will unlock.`,
      );
      setUpgradeModalOpen(false);
      fetchSubscription();
    } catch (err: any) {
      Alert.alert("Selection Failed", err?.response?.data?.message || "Could not select plan.");
    } finally {
      setSelectingPlanId(null);
    }
  };

  if (!subInfo || user?.role === "SUPER_ADMIN") return null;

  const { isPendingApproval, isTrial, daysRemaining, isExpired, showRenewalReminder, plan } = subInfo;

  return (
    <>
      {/* 1. Pending Approval Banner */}
      {isPendingApproval ? (
        <View className="bg-[#FFFBEB] border border-[#FDE68A] p-3.5 rounded-2xl mx-4 mb-3 flex-row items-center gap-3 shadow-xs">
          <View className="w-8 h-8 rounded-full bg-[#FEF3C7] items-center justify-center">
            <Ionicons name="time" size={18} color="#D97706" />
          </View>
          <View className="flex-1">
            <Text className="font-inter font-bold text-xs text-[#92400E]">
              Waiting for Payment Approval
            </Text>
            <Text className="font-inter text-[11px] text-[#B45309] mt-0.5">
              You selected {plan?.name || "a plan"}. Your request is in progress with Super Admin.
            </Text>
          </View>
        </View>
      ) : null}

      {/* 2. Free Trial 3-Day Countdown Banner */}
      {!isPendingApproval && !isExpired && showRenewalReminder && isTrial ? (
        <View className="bg-[#FFF7ED] border border-[#FFEDD5] p-3.5 rounded-2xl mx-4 mb-3 flex-row items-center justify-between gap-2.5 shadow-xs">
          <View className="flex-row items-center gap-2.5 flex-1">
            <View className="w-8 h-8 rounded-full bg-[#FFEDD5] items-center justify-center">
              <Ionicons name="warning" size={18} color="#EA580C" />
            </View>
            <View className="flex-1">
              <Text className="font-inter font-bold text-xs text-[#9A3412]">
                Free Trial Expiring Soon
              </Text>
              <Text className="font-inter text-[11px] text-[#C2410C] mt-0.5">
                {daysRemaining} day(s) remaining. Subscribe to a plan to avoid deactivation.
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => setUpgradeModalOpen(true)}
            className="px-3.5 py-1.5 bg-[#EA580C] rounded-xl"
          >
            <Text className="font-inter font-bold text-xs text-white">Subscribe</Text>
          </Pressable>
        </View>
      ) : null}

      {/* 3. Paid Plan 3-Day Renewal Reminder Banner */}
      {!isPendingApproval && !isExpired && showRenewalReminder && !isTrial ? (
        <View className="bg-[#EFF6FF] border border-[#DBEAFE] p-3.5 rounded-2xl mx-4 mb-3 flex-row items-center justify-between gap-2.5 shadow-xs">
          <View className="flex-row items-center gap-2.5 flex-1">
            <View className="w-8 h-8 rounded-full bg-[#DBEAFE] items-center justify-center">
              <Ionicons name="notifications" size={18} color="#2563EB" />
            </View>
            <View className="flex-1">
              <Text className="font-inter font-bold text-xs text-[#1E40AF]">
                Plan Renewal Reminder
              </Text>
              <Text className="font-inter text-[11px] text-[#1D4ED8] mt-0.5">
                Your {plan?.name || "plan"} expires in {daysRemaining} day(s). Renew now.
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => setUpgradeModalOpen(true)}
            className="px-3.5 py-1.5 bg-[#2563EB] rounded-xl"
          >
            <Text className="font-inter font-bold text-xs text-white">Renew</Text>
          </Pressable>
        </View>
      ) : null}

      {/* 4. Active Plan & Usage Overview (Normal Healthy State for Single PGs) */}
      {!isPendingApproval && !isExpired && !showRenewalReminder && user?.role === "PG_OWNER" && subInfo.usage && (
        <View className="bg-white border border-[#E2E8F0] p-3 rounded-2xl mx-4 mb-3 shadow-xs">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2 flex-1 mr-2 min-w-0">
              <View className="w-6 h-6 rounded-lg bg-[#C89B3C]/10 items-center justify-center shrink-0">
                <Ionicons name="sparkles" size={12} color="#C89B3C" />
              </View>
              <Text className="font-inter font-bold text-xs text-[#14182A]" numberOfLines={1}>
                {plan?.name || "Single PG Plan"}
              </Text>
              {isTrial ? (
                <View className="bg-amber-100 px-1.5 py-0.2 rounded border border-amber-300">
                  <Text className="font-inter text-[8.5px] font-bold text-amber-800">TRIAL</Text>
                </View>
              ) : null}
            </View>
            <Pressable
              onPress={() => setUpgradeModalOpen(true)}
              className="px-2 py-1 rounded-lg bg-[#C89B3C]/10 border border-[#C89B3C]/25"
            >
              <Text className="font-inter font-bold text-[10px] text-[#C89B3C]">
                {daysRemaining}d left • Upgrade
              </Text>
            </Pressable>
          </View>

          {/* Quota Progress */}
          <View className="flex-row gap-3 pt-1 border-t border-slate-100">
            <View className="flex-1">
              <View className="flex-row justify-between mb-1">
                <Text className="font-inter text-[10px] text-slate-500">
                  Tenants: {subInfo.usage.membersUsed}/{subInfo.usage.membersLimit}
                </Text>
                <Text className="font-inter text-[10px] font-bold text-slate-700">
                  {subInfo.usage.membersPercent}%
                </Text>
              </View>
              <View className="h-1 bg-slate-100 rounded-full overflow-hidden">
                <View
                  className={`h-full rounded-full ${
                    subInfo.usage.membersPercent >= 90
                      ? "bg-rose-500"
                      : subInfo.usage.membersPercent >= 75
                      ? "bg-amber-500"
                      : "bg-[#C89B3C]"
                  }`}
                  style={{ width: `${Math.min(100, subInfo.usage.membersPercent)}%` }}
                />
              </View>
            </View>

            <View className="flex-1">
              <View className="flex-row justify-between mb-1">
                <Text className="font-inter text-[10px] text-slate-500">
                  Rooms: {subInfo.usage.roomsUsed}/{subInfo.usage.roomsLimit}
                </Text>
                <Text className="font-inter text-[10px] font-bold text-slate-700">
                  {subInfo.usage.roomsPercent}%
                </Text>
              </View>
              <View className="h-1 bg-slate-100 rounded-full overflow-hidden">
                <View
                  className={`h-full rounded-full ${
                    subInfo.usage.roomsPercent >= 90
                      ? "bg-rose-500"
                      : subInfo.usage.roomsPercent >= 75
                      ? "bg-amber-500"
                      : "bg-emerald-500"
                  }`}
                  style={{ width: `${Math.min(100, subInfo.usage.roomsPercent)}%` }}
                />
              </View>
            </View>
          </View>
        </View>
      )}

      {/* 5. Expired & Deactivated Blocking Screen / Modal */}
      {isExpired ? (
        <Modal visible={true} animationType="slide" transparent={false}>
          <View className="flex-1 bg-[#FAF7F1] px-6 pt-16 pb-8 justify-between">
            <View>
              <View className="w-16 h-16 rounded-3xl bg-rust/10 items-center justify-center mb-5 self-center">
                <Ionicons name="lock-closed" size={32} color="#9B2C2C" />
              </View>

              <Text className="font-fraunces text-2xl text-ink text-center">
                Account Deactivated
              </Text>
              <Text className="font-inter font-bold text-xs text-rust uppercase tracking-wider text-center mt-1">
                Trial or Subscription Expired
              </Text>

              <Text className="font-inter text-xs text-slate text-center mt-3 mb-6 px-4">
                {isPendingApproval
                  ? "Your payment request is pending approval with Super Admin. Your features will automatically unlock as soon as approved."
                  : "Your 1-Month free trial or active subscription validity has ended. Select a paid plan below to restore operations."}
              </Text>

              {isPendingApproval ? (
                <View className="p-4 bg-amber-50 rounded-2xl border border-amber-200 mb-4 items-center">
                  <Ionicons name="hourglass-outline" size={24} color="#D97706" />
                  <Text className="font-inter font-bold text-sm text-amber-900 mt-2">
                    Payment Approval in Progress
                  </Text>
                  <Text className="font-inter text-xs text-amber-700 text-center mt-1">
                    Please submit cash payment to your administrator if required. Full access unlocks upon approval.
                  </Text>
                </View>
              ) : (
                <ScrollView className="max-h-[380px]">
                  <View className="gap-3">
                    {plans.map((p) => (
                      <View
                        key={p._id}
                        className="p-4 bg-white rounded-2xl border border-slate/20 shadow-xs"
                      >
                        <View className="flex-row justify-between items-center mb-1">
                          <Text className="font-inter font-bold text-base text-ink">{p.name}</Text>
                          <Text className="font-fraunces font-bold text-lg text-ink">₹{p.price}</Text>
                        </View>
                        <Text className="font-inter text-xs text-slate mb-3">
                          {p.description || `Validity: ${p.billingPeriod || "1 Month"}`}
                        </Text>
                        <Pressable
                          disabled={selectingPlanId === p._id}
                          onPress={() => handleChoosePlan(p)}
                          className="h-10 rounded-xl bg-ink items-center justify-center flex-row gap-2"
                        >
                          {selectingPlanId === p._id ? (
                            <ActivityIndicator color="#FAF7F1" size="small" />
                          ) : (
                            <Text className="font-inter font-bold text-xs text-parchment">
                              Select & Request Approval
                            </Text>
                          )}
                        </Pressable>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              )}
            </View>

            <Pressable
              onPress={fetchSubscription}
              className="py-3 items-center justify-center"
            >
              <Text className="font-inter font-semibold text-xs text-slate">
                Check Approval Status ↻
              </Text>
            </Pressable>
          </View>
        </Modal>
      ) : null}

      {/* Upgrade / Renewal Modal (when 3 days left or user clicks) */}
      <Modal visible={upgradeModalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-ink/50 justify-end">
          <View className="bg-parchment rounded-t-3xl p-6 max-h-[80%]">
            <View className="flex-row items-center justify-between mb-4">
              <View>
                <Text className="font-fraunces text-2xl text-ink">Choose a Paid Plan</Text>
                <Text className="font-inter text-xs text-slate">
                  Select 1 Month or 3 Months capacity tier
                </Text>
              </View>
              <Pressable
                onPress={() => setUpgradeModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate/10 items-center justify-center"
              >
                <Ionicons name="close" size={20} color="#1B2A4C" />
              </Pressable>
            </View>

            <ScrollView className="mb-4">
              <View className="gap-3">
                {plans.map((p) => (
                  <View key={p._id} className="p-4 bg-white rounded-2xl border border-slate/20">
                    <View className="flex-row justify-between items-center mb-1">
                      <Text className="font-inter font-bold text-base text-ink">{p.name}</Text>
                      <Text className="font-fraunces font-bold text-lg text-ink">₹{p.price}</Text>
                    </View>
                    <Text className="font-inter text-xs text-slate mb-3">{p.description}</Text>
                    <Pressable
                      disabled={selectingPlanId === p._id}
                      onPress={() => handleChoosePlan(p)}
                      className="h-10 rounded-xl bg-ink items-center justify-center flex-row gap-2"
                    >
                      {selectingPlanId === p._id ? (
                        <ActivityIndicator color="#FAF7F1" size="small" />
                      ) : (
                        <Text className="font-inter font-bold text-xs text-parchment">
                          Select & Send for Approval
                        </Text>
                      )}
                    </Pressable>
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}
