import React, { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import {
  getMySubscription,
  getPublicPlans,
  selectPlan,
  subscribeToSubscriptionChanges,
  type PlanItem,
  type MySubscriptionResponse,
} from "../../src/api/plans.api";
import { useToast } from "../../src/components/ui/Toast";

export default function PGOwnerPlansScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const [subInfo, setSubInfo] = useState<MySubscriptionResponse | null>(null);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectingPlanId, setSelectingPlanId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [subRes, plansRes] = await Promise.all([
        getMySubscription().catch(() => null),
        getPublicPlans("SINGLE_PG").catch(() => []),
      ]);
      setSubInfo(subRes);
      // Include ALL available plans (both free and paid) so free plan option is shown
      setPlans(Array.isArray(plansRes) ? plansRes : []);
    } catch {
      toast.show("Could not load plans information.", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Auto-reload on screen focus
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  // Subscribe to real-time subscription changes
  useEffect(() => {
    const unsub = subscribeToSubscriptionChanges(() => {
      loadData();
    });
    return unsub;
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handlePlanSelect = (p: PlanItem) => {
    const isFree = p.price === 0 || p.code?.includes("free");
    const priceLabel = isFree ? "Free" : `₹${Number(p.price).toLocaleString("en-IN")}`;
    const periodLabel = p.billingPeriod ? ` (${p.billingPeriod})` : " (1 Month)";

    // Show toast confirmation first - only activate when user taps "Sure"
    toast.confirm({
      title: `Confirm Plan: ${p.name}`,
      message: `Activate '${p.name}' (${priceLabel}${periodLabel})? Plan validity will start from today for 30 days. Includes up to ${p.maxMembers || 50} tenants and ${p.maxRooms || 20} rooms.`,
      confirmText: "Sure",
      cancelText: "Cancel",
      onConfirm: async () => {
        setSelectingPlanId(p._id);
        try {
          const res = await selectPlan(p._id);
          toast.show(
            res?.message || `'${p.name}' activated successfully!`,
            "success"
          );
          await loadData();
        } catch (err: any) {
          const msg = err?.response?.data?.message || "Failed to activate plan.";
          toast.show(msg, "error");
        } finally {
          setSelectingPlanId(null);
        }
      },
    });
  };

  if (loading) {
    return (
      <View style={[styles.centeredContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Loading subscription plans...</Text>
      </View>
    );
  }

  const activePlan = subInfo?.plan;
  const isTrial = subInfo?.isTrial;
  const daysRemaining = subInfo?.daysRemaining ?? 0;
  const isPendingApproval = subInfo?.isPendingApproval;

  const membersUsed = subInfo?.usage?.membersUsed ?? 0;
  const membersLimit =
    subInfo?.usage?.membersLimit ?? subInfo?.limits?.maxMembers ?? activePlan?.maxMembers ?? 25;
  const membersPercent =
    subInfo?.usage?.membersPercent ??
    (membersLimit > 0 && Number.isFinite(membersUsed)
      ? Math.min(100, Math.round((membersUsed / membersLimit) * 100))
      : 0);

  const roomsUsed = subInfo?.usage?.roomsUsed ?? 0;
  const roomsLimit =
    subInfo?.usage?.roomsLimit ?? subInfo?.limits?.maxRooms ?? activePlan?.maxRooms ?? 10;
  const roomsPercent =
    subInfo?.usage?.roomsPercent ??
    (roomsLimit > 0 && Number.isFinite(roomsUsed)
      ? Math.min(100, Math.round((roomsUsed / roomsLimit) * 100))
      : 0);

  return (
    <View style={[styles.mainContainer, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: (insets.bottom > 0 ? insets.bottom : 16) + 40 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#2563EB"]}
            tintColor="#2563EB"
          />
        }
      >
        {/* Header Block */}
        <View style={styles.headerBlock}>
          <Text style={styles.headerEyebrow}>PLANS & CAPACITY</Text>
          <Text style={styles.headerTitle}>Subscription & Upgrades</Text>
          <Text style={styles.headerSubtitle}>
            Review your active property tier, quota allocation, and upgrade seamlessly.
          </Text>
        </View>

        {/* Pending Approval Notice Banner */}
        {isPendingApproval && (
          <View style={styles.pendingNotice}>
            <View style={styles.pendingIconBox}>
              <Ionicons name="hourglass" size={20} color="#D97706" />
            </View>
            <View style={styles.pendingContent}>
              <Text style={styles.pendingTitle}>Payment Approval in Progress</Text>
              <Text style={styles.pendingDesc}>
                You selected {activePlan?.name || "a plan"} (₹{activePlan?.price || 0}). Capacity limits unlock automatically.
              </Text>
            </View>
          </View>
        )}

        {/* Current Active Plan Banner at Top (Inverted Gradient: Blue on Left, Navy on Right) */}
        <View style={styles.activeCardWrapper}>
          <LinearGradient
            colors={["#2563EB", "#1D4ED8", "#0F172A"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.activeCardGradient}
          >
            {/* Top Row: Plan Name & Shield */}
            <View style={styles.activeTopRow}>
              <View style={styles.activePlanInfo}>
                <Text style={styles.activePlanName} numberOfLines={1}>
                  {activePlan?.name || "Single PG Starter"}
                </Text>
                <Text style={styles.activePlanPrice}>
                  {activePlan?.price === 0
                    ? "Free Plan"
                    : `₹${activePlan?.price?.toLocaleString("en-IN") || 0}`}
                  <Text style={styles.activePlanPeriod}>
                    {activePlan?.billingPeriod
                      ? ` / ${activePlan.billingPeriod.toLowerCase()}`
                      : " / month"}
                  </Text>
                </Text>
              </View>

              <View style={styles.activeShieldIcon}>
                <Ionicons name="shield-checkmark" size={24} color="#FFFFFF" />
              </View>
            </View>

            {/* Badges on Next Line */}
            <View style={styles.activeBadgesRow}>
              {isTrial ? (
                <View style={styles.trialBadge}>
                  <Ionicons name="flash" size={11} color="#D97706" />
                  <Text style={styles.trialBadgeText}>FREE TRIAL</Text>
                </View>
              ) : (
                <View style={styles.activeBadge}>
                  <Ionicons name="checkmark-circle" size={11} color="#059669" />
                  <Text style={styles.activeBadgeText}>ACTIVE PLAN</Text>
                </View>
              )}
              <View style={styles.daysBadge}>
                <Ionicons name="time-outline" size={11} color="#FFFFFF" />
                <Text style={styles.daysBadgeText}>{daysRemaining} days left</Text>
              </View>
            </View>

            {/* Quota Progress with High Contrast */}
            <View style={styles.quotaBox}>
              {/* Tenants Column */}
              <View style={styles.quotaCol}>
                <View style={styles.quotaHeader}>
                  <View style={styles.quotaLabelRow}>
                    <Ionicons name="people" size={12} color="#93C5FD" />
                    <Text style={styles.quotaLabel}>Tenants</Text>
                  </View>
                  <Text style={styles.quotaValue}>
                    {membersUsed}/{membersLimit}
                  </Text>
                </View>
                <View style={styles.quotaTrack}>
                  <View
                    style={[
                      styles.quotaFill,
                      {
                        width: `${Math.min(100, Math.max(0, membersPercent))}%`,
                        backgroundColor:
                          membersPercent >= 90
                            ? "#F87171"
                            : membersPercent >= 75
                            ? "#FBBF24"
                            : "#38BDF8",
                      },
                    ]}
                  />
                </View>
              </View>

              <View style={styles.quotaDivider} />

              {/* Rooms Column */}
              <View style={styles.quotaCol}>
                <View style={styles.quotaHeader}>
                  <View style={styles.quotaLabelRow}>
                    <Ionicons name="bed" size={12} color="#86EFAC" />
                    <Text style={styles.quotaLabel}>Rooms</Text>
                  </View>
                  <Text style={styles.quotaValue}>
                    {roomsUsed}/{roomsLimit}
                  </Text>
                </View>
                <View style={styles.quotaTrack}>
                  <View
                    style={[
                      styles.quotaFill,
                      {
                        width: `${Math.min(100, Math.max(0, roomsPercent))}%`,
                        backgroundColor:
                          roomsPercent >= 90
                            ? "#F87171"
                            : roomsPercent >= 75
                            ? "#FBBF24"
                            : "#4ADE80",
                      },
                    ]}
                  />
                </View>
              </View>
            </View>

            {/* Bottom perk note */}
            <View style={styles.activeBottomPerk}>
              <Ionicons name="sparkles" size={13} color="#93C5FD" />
              <Text style={styles.activeBottomPerkText}>
                Includes full rent management, digital receipts, and WhatsApp alerts.
              </Text>
            </View>
          </LinearGradient>
        </View>

        {/* Section: Available Plans */}
        <View style={styles.plansSection}>
          <Text style={styles.plansSectionTitle}>Available Plans</Text>
          <Text style={styles.plansSectionSubtitle}>
            Select or renew a plan. Plans start from current date for their full duration (Netflix model).
          </Text>

          <View style={styles.plansList}>
            {plans.map((p) => {
              const isCurrent = activePlan?._id === p._id || activePlan?.code === p.code;
              const isPopular = p.isPopular;
              const isFree = p.price === 0 || p.code?.includes("free");

              return (
                <View
                  key={p._id}
                  style={[
                    styles.planCard,
                    isCurrent ? styles.planCardCurrent : (isPopular ? styles.planCardPopular : null),
                  ]}
                >
                  {/* Top Badges */}
                  {isPopular && !isCurrent && (
                    <View style={styles.recommendedBadge}>
                      <Ionicons name="flame" size={11} color="#FFFFFF" />
                      <Text style={styles.recommendedBadgeText}>RECOMMENDED</Text>
                    </View>
                  )}

                  {isCurrent && (
                    <View style={styles.currentPlanPill}>
                      <Ionicons name="checkmark-circle" size={13} color="#059669" />
                      <Text style={styles.currentPlanPillText}>CURRENT ACTIVE PLAN</Text>
                    </View>
                  )}

                  {/* Header Row: Title and Price */}
                  <View style={styles.planCardHeader}>
                    <View style={styles.planCardTitleGroup}>
                      <Text style={styles.planCardName}>{p.name}</Text>
                      <Text style={styles.planCardPeriod}>
                        Validity: {p.billingPeriod || "1 Month"}
                      </Text>
                    </View>

                    <View style={styles.planCardPriceGroup}>
                      <Text style={styles.planCardPrice}>
                        {isFree ? "Free" : `₹${Number(p.price).toLocaleString("en-IN")}`}
                      </Text>
                      <Text style={styles.planCardPriceSub}>
                        {isFree ? "no cost" : "per month"}
                      </Text>
                    </View>
                  </View>

                  {p.description ? (
                    <Text style={styles.planCardDesc}>{p.description}</Text>
                  ) : null}

                  {/* Limits Chips */}
                  <View style={styles.chipsRow}>
                    <View style={styles.chipBlue}>
                      <Ionicons name="people-outline" size={12} color="#2563EB" />
                      <Text style={styles.chipTextBlue}>Max {p.maxMembers || 50} Tenants</Text>
                    </View>
                    <View style={styles.chipEmerald}>
                      <Ionicons name="bed-outline" size={12} color="#059669" />
                      <Text style={styles.chipTextEmerald}>Max {p.maxRooms || 20} Rooms</Text>
                    </View>
                    <View style={styles.chipAmber}>
                      <Ionicons name="person-outline" size={12} color="#D97706" />
                      <Text style={styles.chipTextAmber}>{p.maxManagers || 1} Manager</Text>
                    </View>
                  </View>

                  {/* Action Button */}
                  {isCurrent ? (
                    <View style={styles.currentlyActiveButton}>
                      <Ionicons name="checkmark-circle" size={16} color="#059669" />
                      <Text style={styles.currentlyActiveButtonText}>Currently Active Plan</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      disabled={selectingPlanId === p._id}
                      onPress={() => handlePlanSelect(p)}
                      activeOpacity={0.85}
                      style={[
                        styles.upgradePlanButton,
                        isPopular ? styles.upgradePlanButtonPopular : styles.upgradePlanButtonStandard,
                      ]}
                    >
                      {selectingPlanId === p._id ? (
                        <ActivityIndicator color="#FFFFFF" size="small" />
                      ) : (
                        <>
                          <Ionicons name={isFree ? "arrow-forward" : "sparkles"} size={14} color="#FFFFFF" />
                          <Text style={styles.upgradePlanButtonText}>
                            {isFree ? "Select Free Plan" : `Upgrade to ${p.name}`}
                          </Text>
                          <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  centeredContainer: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  loadingText: {
    fontFamily: "Inter-Regular",
    fontSize: 12,
    color: "#64748B",
    marginTop: 10,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },

  /* Header */
  headerBlock: {
    marginBottom: 20,
  },
  headerEyebrow: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 10.5,
    color: "#2563EB",
    textTransform: "uppercase",
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  headerTitle: {
    fontFamily: "Fraunces-Bold",
    fontSize: 26,
    fontWeight: "700",
    color: "#0F172A",
  },
  headerSubtitle: {
    fontFamily: "Inter-Regular",
    fontSize: 12,
    color: "#64748B",
    marginTop: 4,
    lineHeight: 18,
  },

  /* Pending Notice */
  pendingNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FEF3C7",
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  pendingIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  pendingContent: {
    flex: 1,
  },
  pendingTitle: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 12,
    color: "#78350F",
  },
  pendingDesc: {
    fontFamily: "Inter-Regular",
    fontSize: 11,
    color: "#92400E",
    marginTop: 2,
    lineHeight: 16,
  },

  /* Active Plan Card (Top Banner) */
  activeCardWrapper: {
    borderRadius: 24,
    overflow: "hidden",
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  activeCardGradient: {
    padding: 18,
  },
  activeTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  activePlanInfo: {
    flex: 1,
    marginRight: 12,
  },
  activePlanName: {
    fontFamily: "Fraunces-Bold",
    fontSize: 22,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  activePlanPrice: {
    fontFamily: "Inter-Bold",
    fontSize: 14,
    color: "#FFFFFF",
    marginTop: 3,
  },
  activePlanPeriod: {
    fontFamily: "Inter-Regular",
    fontSize: 12,
    color: "#BFDBFE",
  },
  activeShieldIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },

  /* Active Badges Row (Next Line) */
  activeBadgesRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
    marginBottom: 4,
  },
  activeBadge: {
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
  activeBadgeText: {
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

  /* Quota Progress Box */
  quotaBox: {
    flexDirection: "row",
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    marginTop: 12,
    marginBottom: 8,
    alignItems: "center",
  },
  quotaCol: {
    flex: 1,
  },
  quotaHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  quotaLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  quotaLabel: {
    fontFamily: "Inter-SemiBold",
    fontWeight: "600",
    fontSize: 12,
    color: "#FFFFFF",
  },
  quotaValue: {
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

  /* Active bottom perk */
  activeBottomPerk: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.12)",
  },
  activeBottomPerkText: {
    fontFamily: "Inter-Regular",
    fontSize: 11,
    color: "#BFDBFE",
    flex: 1,
  },

  /* Plans Section */
  plansSection: {
    marginBottom: 16,
  },
  plansSectionTitle: {
    fontFamily: "Fraunces-Bold",
    fontSize: 20,
    fontWeight: "700",
    color: "#0F172A",
  },
  plansSectionSubtitle: {
    fontFamily: "Inter-Regular",
    fontSize: 12,
    color: "#64748B",
    marginTop: 4,
    marginBottom: 14,
  },
  plansList: {
    gap: 14,
  },

  /* Unified Plan Card Styles */
  planCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    position: "relative",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  planCardCurrent: {
    backgroundColor: "#FFFFFF",
    borderColor: "#059669",
    borderWidth: 2,
    shadowColor: "#059669",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  planCardPopular: {
    borderColor: "#F97316",
    borderWidth: 2,
  },
  recommendedBadge: {
    position: "absolute",
    top: 0,
    right: 0,
    backgroundColor: "#F97316",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderTopRightRadius: 18,
    borderBottomLeftRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  recommendedBadgeText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 9,
    color: "#FFFFFF",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  currentPlanPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: "flex-start",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  currentPlanPillText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 9.5,
    color: "#059669",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  planCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 6,
  },
  planCardTitleGroup: {
    flex: 1,
    marginRight: 8,
  },
  planCardName: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 16.5,
    color: "#0F172A",
  },
  planCardPeriod: {
    fontFamily: "Inter-Regular",
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  planCardPriceGroup: {
    alignItems: "flex-end",
  },
  planCardPrice: {
    fontFamily: "Fraunces-Bold",
    fontSize: 22,
    fontWeight: "700",
    color: "#0F172A",
  },
  planCardPriceSub: {
    fontFamily: "Inter-Regular",
    fontSize: 9.5,
    color: "#94A3B8",
  },
  planCardDesc: {
    fontFamily: "Inter-Regular",
    fontSize: 12,
    color: "#475569",
    marginBottom: 12,
    lineHeight: 18,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  chipBlue: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  chipTextBlue: {
    fontFamily: "Inter-SemiBold",
    fontWeight: "600",
    fontSize: 11,
    color: "#2563EB",
  },
  chipEmerald: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  chipTextEmerald: {
    fontFamily: "Inter-SemiBold",
    fontWeight: "600",
    fontSize: 11,
    color: "#059669",
  },
  chipAmber: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  chipTextAmber: {
    fontFamily: "Inter-SemiBold",
    fontWeight: "600",
    fontSize: 11,
    color: "#D97706",
  },
  currentlyActiveButton: {
    height: 44,
    backgroundColor: "#ECFDF5",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 4,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  currentlyActiveButtonText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 13,
    color: "#059669",
  },
  upgradePlanButton: {
    height: 44,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  upgradePlanButtonPopular: {
    backgroundColor: "#F97316",
  },
  upgradePlanButtonStandard: {
    backgroundColor: "#2563EB",
  },
  upgradePlanButtonText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 13,
    color: "#FFFFFF",
  },
});
