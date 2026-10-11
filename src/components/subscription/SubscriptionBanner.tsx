import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import {
  getMySubscription,
  getPublicPlans,
  selectPlan,
  subscribeToSubscriptionChanges,
  type PlanItem,
  type MySubscriptionResponse,
} from "../../api/plans.api";
import { useAuth } from "../../auth/auth-context";
import { useToast } from "../ui/Toast";

export interface SubscriptionBannerProps {
  sectionTitle?: string;
  refreshTrigger?: boolean | number;
}

export default function SubscriptionBanner({
  sectionTitle,
  refreshTrigger,
}: SubscriptionBannerProps) {
  const { user } = useAuth();
  const toast = useToast();
  const [subInfo, setSubInfo] = useState<MySubscriptionResponse | null>(null);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [selectingPlanId, setSelectingPlanId] = useState<string | null>(null);
  const [isRefreshingStatus, setIsRefreshingStatus] = useState(false);

  const fetchSubscription = useCallback(async () => {
    if (!user || user.role === "SUPER_ADMIN") return;
    try {
      const res = await getMySubscription();
      setSubInfo(res);
    } catch {
      // Silently fail if unauthenticated or network error
    }
  }, [user]);

  const loadPlans = useCallback(async () => {
    try {
      const targetType = user?.role === "ORGANIZATION_OWNER" ? "ORGANIZATION" : "SINGLE_PG";
      const list = await getPublicPlans(targetType);
      setPlans(Array.isArray(list) ? list : []);
    } catch {
      // Ignore
    }
  }, [user]);

  // Initial load
  useEffect(() => {
    fetchSubscription();
    loadPlans();
  }, [fetchSubscription, loadPlans]);

  // Auto-refresh when tab/screen gains focus
  useFocusEffect(
    useCallback(() => {
      fetchSubscription();
    }, [fetchSubscription])
  );

  // Subscribe to real-time subscription changes across app
  useEffect(() => {
    const unsubscribe = subscribeToSubscriptionChanges(() => {
      fetchSubscription();
    });
    return unsubscribe;
  }, [fetchSubscription]);

  // Re-fetch when parent component triggers pull-to-refresh
  const prevTrigger = useRef(refreshTrigger);
  useEffect(() => {
    if (refreshTrigger !== undefined && refreshTrigger !== prevTrigger.current) {
      prevTrigger.current = refreshTrigger;
      fetchSubscription();
    }
  }, [refreshTrigger, fetchSubscription]);

  const handleManualCheckStatus = async () => {
    setIsRefreshingStatus(true);
    try {
      await fetchSubscription();
      toast.show("Subscription status updated", "info");
    } finally {
      setIsRefreshingStatus(false);
    }
  };

  const handleNavigateToPlans = () => {
    if (user?.role === "ORGANIZATION_OWNER") {
      router.push("/organization/(tabs)/subscription" as any);
    } else {
      router.push("/pg-owner/plans" as any);
    }
  };

  const handleChoosePlanInExpiredModal = (plan: PlanItem) => {
    toast.confirm({
      title: `Confirm Upgrade: ${plan.name}`,
      message: `Are you sure you want to activate '${plan.name}' for ₹${plan.price}?`,
      confirmText: "Sure",
      cancelText: "Cancel",
      onConfirm: async () => {
        setSelectingPlanId(plan._id);
        try {
          const res = await selectPlan(plan._id);
          toast.show(res?.message || `'${plan.name}' activated successfully!`, "success");
          await fetchSubscription();
        } catch (err: any) {
          const msg = err?.response?.data?.message || "Could not select plan.";
          toast.show(msg, "error");
        } finally {
          setSelectingPlanId(null);
        }
      },
    });
  };

  if (!subInfo || user?.role === "SUPER_ADMIN") return null;

  const { isPendingApproval, isTrial, daysRemaining, isExpired, showRenewalReminder, plan } = subInfo;
  const isOrg = user?.role === "ORGANIZATION_OWNER";

  // Single PG quotas
  const membersUsed = subInfo.usage?.membersUsed ?? 0;
  const membersLimit = subInfo.usage?.membersLimit ?? subInfo.limits?.maxMembers ?? plan?.maxMembers ?? 25;
  const membersPercent =
    subInfo.usage?.membersPercent ??
    (membersLimit > 0 && Number.isFinite(membersUsed)
      ? Math.min(100, Math.round((membersUsed / membersLimit) * 100))
      : 0);

  const roomsUsed = subInfo.usage?.roomsUsed ?? 0;
  const roomsLimit = subInfo.usage?.roomsLimit ?? subInfo.limits?.maxRooms ?? plan?.maxRooms ?? 10;
  const roomsPercent =
    subInfo.usage?.roomsPercent ??
    (roomsLimit > 0 && Number.isFinite(roomsUsed)
      ? Math.min(100, Math.round((roomsUsed / roomsLimit) * 100))
      : 0);

  // Organization quotas
  const pgsUsed = subInfo.usage?.pgsUsed ?? 1;
  const pgsLimit = subInfo.usage?.pgsLimit ?? subInfo.limits?.maxPgs ?? plan?.maxPgs ?? 3;
  const pgsPercent =
    subInfo.usage?.pgsPercent ??
    (pgsLimit > 0 && Number.isFinite(pgsUsed)
      ? Math.min(100, Math.round((pgsUsed / pgsLimit) * 100))
      : 0);

  return (
    <View style={styles.container}>
      {/* Optional Section Header Title */}
      {sectionTitle ? (
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeaderText}>{sectionTitle}</Text>
          <View style={styles.livePlanBadge}>
            <Ionicons name="sparkles" size={11} color="#2563EB" />
            <Text style={styles.livePlanBadgeText}>Live Plan</Text>
          </View>
        </View>
      ) : null}

      {/* 1. Pending Approval Banner */}
      {isPendingApproval && (
        <View style={styles.cardWrapper}>
          <LinearGradient
            colors={["#D97706", "#B45309", "#78350F"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.cardGradient}
          >
            {/* Row 1: Title and Icon */}
            <View style={styles.headerTopRow}>
              <View style={styles.iconCircleAmber}>
                <Ionicons name="time" size={20} color="#FFFFFF" />
              </View>
              <View style={styles.planTitleContainer}>
                <Text style={styles.planNameText}>Payment Approval Pending</Text>
                <Text style={styles.planSubTextAmber}>
                  Requested: {plan?.name || "Selected Plan"} • ₹{plan?.price ?? 0}
                </Text>
              </View>
            </View>

            {/* Row 2: Badges on Next Line */}
            <View style={styles.badgesRow}>
              <View style={styles.pendingBadge}>
                <Ionicons name="hourglass" size={11} color="#78350F" />
                <Text style={styles.pendingBadgeText}>UNDER SUPER ADMIN REVIEW</Text>
              </View>
            </View>

            <Text style={styles.pendingDescText}>
              Your subscription upgrade request has been sent to Super Admin. Your capacity limits will unlock automatically upon verification.
            </Text>

            {/* Bottom Row */}
            <View style={styles.pendingActionsRow}>
              <TouchableOpacity
                onPress={handleManualCheckStatus}
                activeOpacity={0.8}
                style={styles.checkStatusBtn}
              >
                {isRefreshingStatus ? (
                  <ActivityIndicator size="small" color="#78350F" />
                ) : (
                  <>
                    <Ionicons name="refresh" size={13} color="#78350F" />
                    <Text style={styles.checkStatusText}>Check Status</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleNavigateToPlans}
                activeOpacity={0.8}
                style={styles.viewPlansBtn}
              >
                <Text style={styles.viewPlansText}>View All Plans</Text>
                <Ionicons name="chevron-forward" size={13} color="#FEF3C7" />
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>
      )}

      {/* 2. Free Trial Expiring Soon Banner (<= 3 Days) */}
      {!isPendingApproval && !isExpired && showRenewalReminder && isTrial && (
        <View style={styles.cardWrapper}>
          <LinearGradient
            colors={["#EA580C", "#DC2626", "#7F1D1D"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.cardGradient}
          >
            {/* Row 1: Plan Title */}
            <View style={styles.headerTopRow}>
              <View style={styles.iconCircleAlert}>
                <Ionicons name="warning" size={20} color="#FFFFFF" />
              </View>
              <View style={styles.planTitleContainer}>
                <Text style={styles.planNameText}>Free Trial Expiring Soon</Text>
                <Text style={styles.planSubText}>
                  {daysRemaining} day{daysRemaining === 1 ? "" : "s"} left to avoid account deactivation
                </Text>
              </View>
            </View>

            {/* Row 2: Badges on Next Line */}
            <View style={styles.badgesRow}>
              <View style={styles.alertDaysBadge}>
                <Ionicons name="timer-outline" size={11} color="#FFFFFF" />
                <Text style={styles.alertDaysBadgeText}>{daysRemaining}D REMAINING</Text>
              </View>
              <View style={styles.zeroDataLossBadge}>
                <Ionicons name="shield-checkmark" size={11} color="#FEF3C7" />
                <Text style={styles.zeroDataLossBadgeText}>Zero data loss guarantee</Text>
              </View>
            </View>

            <Text style={styles.pendingDescText}>
              Your trial ends soon. Upgrade now to preserve all rent records, tenant history, and staff access.
            </Text>

            {/* Line 1: Perk */}
            <View style={styles.perkContainer}>
              <Ionicons name="shield-checkmark" size={14} color="#FEF3C7" />
              <View style={styles.perkTextWrapper}>
                <Text style={styles.perkTitle}>Instant uninterrupted upgrade</Text>
                <Text style={styles.perkSubtitle}>Preserves all invoices and tenant records</Text>
              </View>
            </View>

            {/* Line 2: Upgrade button on dedicated next line */}
            <TouchableOpacity
              onPress={handleNavigateToPlans}
              activeOpacity={0.85}
              style={styles.fullWidthUpgradeButtonAmber}
            >
              <Ionicons name="flash" size={15} color="#78350F" />
              <Text style={styles.fullWidthUpgradeButtonAmberText}>Upgrade Plan Now</Text>
              <Ionicons name="arrow-forward" size={15} color="#78350F" />
            </TouchableOpacity>
          </LinearGradient>
        </View>
      )}

      {/* 3. Paid Plan Expiring Soon Banner (<= 3 Days) */}
      {!isPendingApproval && !isExpired && showRenewalReminder && !isTrial && (
        <View style={styles.cardWrapper}>
          <LinearGradient
            colors={["#2563EB", "#1D4ED8", "#0F172A"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.cardGradient}
          >
            {/* Row 1: Plan Title */}
            <View style={styles.headerTopRow}>
              <View style={styles.iconCircleBlue}>
                <Ionicons name="notifications" size={20} color="#FFFFFF" />
              </View>
              <View style={styles.planTitleContainer}>
                <Text style={styles.planNameText}>Plan Renewal Due</Text>
                <Text style={styles.planSubText}>
                  {plan?.name || "Active Plan"} expires in {daysRemaining} day{daysRemaining === 1 ? "" : "s"}
                </Text>
              </View>
            </View>

            {/* Row 2: Badges on Next Line */}
            <View style={styles.badgesRow}>
              <View style={styles.activePlanBadge}>
                <Ionicons name="checkmark-circle" size={11} color="#059669" />
                <Text style={styles.activePlanBadgeText}>RENEWAL DUE</Text>
              </View>
              <View style={styles.daysBadge}>
                <Ionicons name="time-outline" size={11} color="#FFFFFF" />
                <Text style={styles.daysBadgeText}>{daysRemaining}d left</Text>
              </View>
            </View>

            {/* Line 1: Perk */}
            <View style={styles.perkContainer}>
              <Ionicons name="sparkles" size={14} color="#93C5FD" />
              <View style={styles.perkTextWrapper}>
                <Text style={styles.perkTitle}>Seamless Capacity Renewal</Text>
                <Text style={styles.perkSubtitle}>Keep WhatsApp reminders and financial analytics active</Text>
              </View>
            </View>

            {/* Line 2: Renew button on dedicated next line */}
            <TouchableOpacity
              onPress={handleNavigateToPlans}
              activeOpacity={0.85}
              style={styles.fullWidthUpgradeButtonOrange}
            >
              <Ionicons name="sparkles" size={15} color="#FFFFFF" />
              <Text style={styles.fullWidthUpgradeButtonOrangeText}>Renew Subscription</Text>
              <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
            </TouchableOpacity>
          </LinearGradient>
        </View>
      )}

      {/* 4. Active Healthy Plan State (Bright Royal Blue on Left, Deep Navy on Right) */}
      {!isPendingApproval && !isExpired && !showRenewalReminder && (
        <View style={styles.cardWrapper}>
          <LinearGradient
            colors={["#2563EB", "#1D4ED8", "#0F172A"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.cardGradient}
          >
            {/* Line 1: Sparkle Icon + Plan Name + Pricing */}
            <View style={styles.headerTopRow}>
              <View style={styles.iconCircleOrange}>
                <Ionicons name="sparkles" size={18} color="#FFFFFF" />
              </View>
              <View style={styles.planTitleContainer}>
                <Text style={styles.planNameText} numberOfLines={1}>
                  {plan?.name || (isOrg ? "Organization Portfolio" : "Single PG Plan")}
                </Text>
                <Text style={styles.planSubText}>
                  {isTrial ? "Trial Period" : "Active Plan"} • ₹{plan?.price ?? 0}
                  {plan?.billingPeriod ? ` / ${plan.billingPeriod.toLowerCase()}` : " / month"}
                </Text>
              </View>
            </View>

            {/* Line 2: Badges on NEXT Line */}
            <View style={styles.badgesRow}>
              {isTrial ? (
                <View style={styles.trialBadge}>
                  <Ionicons name="flash" size={11} color="#D97706" />
                  <Text style={styles.trialBadgeText}>TRIAL ACTIVE</Text>
                </View>
              ) : (
                <View style={styles.activePlanBadge}>
                  <Ionicons name="checkmark-circle" size={11} color="#059669" />
                  <Text style={styles.activePlanBadgeText}>PRO ACTIVE</Text>
                </View>
              )}

              <View style={styles.daysBadge}>
                <Ionicons name="time-outline" size={11} color="#FFFFFF" />
                <Text style={styles.daysBadgeText}>{daysRemaining}d left</Text>
              </View>

              {isOrg && (
                <View style={styles.orgBadge}>
                  <Ionicons name="business" size={11} color="#93C5FD" />
                  <Text style={styles.orgBadgeText}>ORGANIZATION</Text>
                </View>
              )}
            </View>

            {/* Quota Progress Meters (High Contrast & Crystal Clear Text) */}
            <View style={styles.quotaBox}>
              {/* Column 1: Tenants / Properties */}
              <View style={styles.quotaCol}>
                <View style={styles.quotaColHeader}>
                  <View style={styles.quotaLabelGroup}>
                    <Ionicons
                      name={isOrg ? "business" : "people"}
                      size={13}
                      color="#93C5FD"
                    />
                    <Text style={styles.quotaLabelText}>
                      {isOrg ? "Properties" : "Tenants"}
                    </Text>
                  </View>
                  <Text style={styles.quotaValueText}>
                    {isOrg ? `${pgsUsed}/${pgsLimit}` : `${membersUsed}/${membersLimit}`}
                  </Text>
                </View>
                <View style={styles.quotaTrack}>
                  <View
                    style={[
                      styles.quotaFill,
                      {
                        width: `${Math.min(100, Math.max(0, isOrg ? pgsPercent : membersPercent))}%`,
                        backgroundColor:
                          (isOrg ? pgsPercent : membersPercent) >= 90
                            ? "#F87171"
                            : (isOrg ? pgsPercent : membersPercent) >= 75
                            ? "#FBBF24"
                            : "#38BDF8",
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Column Divider */}
              <View style={styles.quotaDivider} />

              {/* Column 2: Rooms / Members */}
              <View style={styles.quotaCol}>
                <View style={styles.quotaColHeader}>
                  <View style={styles.quotaLabelGroup}>
                    <Ionicons
                      name={isOrg ? "people" : "bed"}
                      size={13}
                      color="#86EFAC"
                    />
                    <Text style={styles.quotaLabelText}>
                      {isOrg ? "Members" : "Rooms"}
                    </Text>
                  </View>
                  <Text style={styles.quotaValueText}>
                    {isOrg ? `${membersUsed}/${membersLimit}` : `${roomsUsed}/${roomsLimit}`}
                  </Text>
                </View>
                <View style={styles.quotaTrack}>
                  <View
                    style={[
                      styles.quotaFill,
                      {
                        width: `${Math.min(100, Math.max(0, isOrg ? membersPercent : roomsPercent))}%`,
                        backgroundColor:
                          (isOrg ? membersPercent : roomsPercent) >= 90
                            ? "#F87171"
                            : (isOrg ? membersPercent : roomsPercent) >= 75
                            ? "#FBBF24"
                            : "#4ADE80",
                      },
                    ]}
                  />
                </View>
              </View>
            </View>

            {/* Bottom Row - Line 1: Feature Perk Text */}
            <View style={styles.perkContainer}>
              <Ionicons name="arrow-up-circle" size={16} color="#93C5FD" />
              <View style={styles.perkTextWrapper}>
                <Text style={styles.perkTitle}>
                  {isTrial
                    ? "Unlock unlimited capacity & features"
                    : isOrg
                    ? "Expand your Organization portfolio"
                    : "Expand your PG capacity"}
                </Text>
                <Text style={styles.perkSubtitle}>Instant activation • Zero data loss</Text>
              </View>
            </View>

            {/* Bottom Row - Line 2: Upgrade Button on dedicated NEXT LINE */}
            <TouchableOpacity
              onPress={handleNavigateToPlans}
              activeOpacity={0.85}
              style={styles.fullWidthUpgradeButtonOrange}
            >
              <Ionicons name="sparkles" size={15} color="#FFFFFF" />
              <Text style={styles.fullWidthUpgradeButtonOrangeText}>
                {isTrial ? "Upgrade Plan" : "Upgrade / Extend Plan"}
              </Text>
              <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
            </TouchableOpacity>
          </LinearGradient>
        </View>
      )}

      {/* 5. Expired Blocking Screen */}
      {isExpired ? (
        <Modal visible={true} animationType="slide" transparent={false}>
          <View style={styles.expiredModalContainer}>
            <View style={styles.expiredModalContent}>
              <View style={styles.expiredLockIconCircle}>
                <Ionicons name="lock-closed" size={32} color="#DC2626" />
              </View>

              <Text style={styles.expiredModalTitle}>Account Deactivated</Text>
              <Text style={styles.expiredModalSubtitle}>Trial or Subscription Expired</Text>

              <Text style={styles.expiredModalBodyText}>
                {isPendingApproval
                  ? "Your payment request is pending approval with Super Admin. Your features will automatically unlock as soon as approved."
                  : "Your validity period has ended. Select a paid plan below to restore operations immediately."}
              </Text>

              {isPendingApproval ? (
                <View style={styles.pendingModalBox}>
                  <Ionicons name="hourglass-outline" size={24} color="#D97706" />
                  <Text style={styles.pendingModalBoxTitle}>Payment Approval in Progress</Text>
                  <Text style={styles.pendingModalBoxSubtitle}>
                    Please submit payment to your administrator if required. Full access unlocks upon approval.
                  </Text>
                </View>
              ) : (
                <ScrollView style={styles.expiredPlansScroll}>
                  <View style={styles.expiredPlansList}>
                    {plans.map((p) => (
                      <View key={p._id} style={styles.expiredPlanCard}>
                        <View style={styles.expiredPlanHeader}>
                          <Text style={styles.expiredPlanName}>{p.name}</Text>
                          <Text style={styles.expiredPlanPrice}>₹{p.price}</Text>
                        </View>
                        <Text style={styles.expiredPlanDesc}>
                          {p.description || `Validity: ${p.billingPeriod || "1 Month"}`}
                        </Text>
                        <TouchableOpacity
                          disabled={selectingPlanId === p._id}
                          onPress={() => handleChoosePlanInExpiredModal(p)}
                          activeOpacity={0.85}
                          style={styles.expiredPlanSelectBtn}
                        >
                          {selectingPlanId === p._id ? (
                            <ActivityIndicator color="#FFFFFF" size="small" />
                          ) : (
                            <Text style={styles.expiredPlanSelectBtnText}>
                              Select & Request Approval
                            </Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              )}
            </View>

            <TouchableOpacity
              onPress={handleManualCheckStatus}
              style={styles.checkApprovalBtn}
            >
              <Text style={styles.checkApprovalBtnText}>Check Approval Status ↻</Text>
            </TouchableOpacity>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
    width: "100%",
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionHeaderText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 16,
    color: "#0F172A",
  },
  livePlanBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  livePlanBadgeText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 10,
    color: "#2563EB",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  /* Card Container */
  cardWrapper: {
    borderRadius: 24,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  cardGradient: {
    padding: 16,
  },

  /* Top Row: Icon + Title */
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconCircleOrange: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#F97316",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  iconCircleAmber: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  iconCircleAlert: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  iconCircleBlue: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  planTitleContainer: {
    flex: 1,
  },
  planNameText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 17,
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },
  planSubText: {
    fontFamily: "Inter-Regular",
    fontSize: 12,
    color: "#BFDBFE",
    marginTop: 2,
  },
  planSubTextAmber: {
    fontFamily: "Inter-Regular",
    fontSize: 12,
    color: "#FEF3C7",
    marginTop: 2,
  },

  /* Badges Row (Next Line below Plan Name) */
  badgesRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
    marginBottom: 4,
  },
  activePlanBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  activePlanBadgeText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 9.5,
    color: "#047857",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  trialBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  trialBadgeText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 9.5,
    color: "#B45309",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  daysBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255, 255, 255, 0.18)",
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.28)",
  },
  daysBadgeText: {
    fontFamily: "Inter-SemiBold",
    fontWeight: "600",
    fontSize: 10,
    color: "#FFFFFF",
  },
  orgBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(37, 99, 235, 0.35)",
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(147, 197, 253, 0.4)",
  },
  orgBadgeText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 9.5,
    color: "#DBEAFE",
    letterSpacing: 0.5,
  },
  pendingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  pendingBadgeText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 9.5,
    color: "#78350F",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  alertDaysBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255, 255, 255, 0.22)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.35)",
  },
  alertDaysBadgeText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 9.5,
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
  zeroDataLossBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  zeroDataLossBadgeText: {
    fontFamily: "Inter-Regular",
    fontSize: 10,
    color: "#FEF3C7",
  },
  pendingDescText: {
    fontFamily: "Inter-Regular",
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.9)",
    marginTop: 8,
    lineHeight: 18,
  },

  /* Quota Progress Box */
  quotaBox: {
    flexDirection: "row",
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    marginTop: 10,
    marginBottom: 10,
    alignItems: "center",
  },
  quotaCol: {
    flex: 1,
  },
  quotaColHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  quotaLabelGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  quotaLabelText: {
    fontFamily: "Inter-SemiBold",
    fontWeight: "600",
    fontSize: 12,
    color: "#FFFFFF",
  },
  quotaValueText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 12,
    color: "#FFFFFF",
  },
  quotaTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    overflow: "hidden",
  },
  quotaFill: {
    height: "100%",
    borderRadius: 3,
  },
  quotaDivider: {
    width: 1,
    height: "80%",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    marginHorizontal: 12,
  },

  /* Bottom Row: Feature Perk Text (Line 1) */
  perkContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 2,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.12)",
  },
  perkTextWrapper: {
    flex: 1,
  },
  perkTitle: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 12,
    color: "#FFFFFF",
  },
  perkSubtitle: {
    fontFamily: "Inter-Regular",
    fontSize: 10.5,
    color: "#BFDBFE",
    marginTop: 2,
  },

  /* Bottom Row: Upgrade Button on dedicated NEXT LINE (Line 2) */
  fullWidthUpgradeButtonOrange: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#F97316",
    height: 42,
    borderRadius: 12,
    marginTop: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 3,
  },
  fullWidthUpgradeButtonOrangeText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 13,
    color: "#FFFFFF",
    letterSpacing: 0.2,
  },
  fullWidthUpgradeButtonAmber: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FEF3C7",
    height: 42,
    borderRadius: 12,
    marginTop: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  fullWidthUpgradeButtonAmberText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 13,
    color: "#78350F",
    letterSpacing: 0.2,
  },

  /* Pending Actions */
  pendingActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.15)",
  },
  checkStatusBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  checkStatusText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 11.5,
    color: "#78350F",
  },
  viewPlansBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  viewPlansText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 11.5,
    color: "#FEF3C7",
  },

  /* Expired Modal */
  expiredModalContainer: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 24,
    paddingTop: 64,
    paddingBottom: 32,
    justifyContent: "space-between",
  },
  expiredModalContent: {
    flex: 1,
  },
  expiredLockIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 24,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    alignSelf: "center",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  expiredModalTitle: {
    fontFamily: "Fraunces-Bold",
    fontSize: 24,
    fontWeight: "700",
    color: "#0F172A",
    textAlign: "center",
  },
  expiredModalSubtitle: {
    fontFamily: "Inter-Bold",
    fontSize: 11,
    color: "#DC2626",
    textTransform: "uppercase",
    letterSpacing: 1,
    textAlign: "center",
    marginTop: 4,
  },
  expiredModalBodyText: {
    fontFamily: "Inter-Regular",
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    marginTop: 12,
    marginBottom: 24,
    paddingHorizontal: 16,
    lineHeight: 18,
  },
  pendingModalBox: {
    padding: 16,
    backgroundColor: "#FEF3C7",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#FDE68A",
    alignItems: "center",
  },
  pendingModalBoxTitle: {
    fontFamily: "Inter-Bold",
    fontSize: 14,
    color: "#78350F",
    marginTop: 8,
  },
  pendingModalBoxSubtitle: {
    fontFamily: "Inter-Regular",
    fontSize: 12,
    color: "#92400E",
    textAlign: "center",
    marginTop: 4,
    lineHeight: 17,
  },
  expiredPlansScroll: {
    maxHeight: 380,
  },
  expiredPlansList: {
    gap: 12,
  },
  expiredPlanCard: {
    padding: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  expiredPlanHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  expiredPlanName: {
    fontFamily: "Inter-Bold",
    fontSize: 16,
    color: "#0F172A",
  },
  expiredPlanPrice: {
    fontFamily: "Fraunces-Bold",
    fontSize: 18,
    fontWeight: "700",
    color: "#0F172A",
  },
  expiredPlanDesc: {
    fontFamily: "Inter-Regular",
    fontSize: 12,
    color: "#64748B",
    marginBottom: 12,
  },
  expiredPlanSelectBtn: {
    height: 40,
    borderRadius: 10,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
  },
  expiredPlanSelectBtnText: {
    fontFamily: "Inter-Bold",
    fontSize: 12,
    color: "#FFFFFF",
  },
  checkApprovalBtn: {
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  checkApprovalBtnText: {
    fontFamily: "Inter-SemiBold",
    fontSize: 12,
    color: "#64748B",
  },
});
