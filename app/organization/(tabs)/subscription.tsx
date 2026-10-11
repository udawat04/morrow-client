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
import { getOrganizationDashboard } from "../../../src/api/organization.api";
import {
  getMySubscription,
  getPublicPlans,
  selectPlan,
  subscribeToSubscriptionChanges,
  type PlanItem,
  type MySubscriptionResponse,
} from "../../../src/api/plans.api";
import { useToast } from "../../../src/components/ui/Toast";

export default function OrganizationSubscriptionScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const [data, setData] = useState<any | null>(null);
  const [subInfo, setSubInfo] = useState<MySubscriptionResponse | null>(null);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectingPlanId, setSelectingPlanId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [orgRes, subRes, plansRes] = await Promise.all([
        getOrganizationDashboard().catch(() => null),
        getMySubscription().catch(() => null),
        getPublicPlans("ORGANIZATION").catch(() => []),
      ]);
      setData(orgRes);
      setSubInfo(subRes);
      setPlans(Array.isArray(plansRes) ? plansRes : []);
    } catch (err) {
      console.error("Failed to load subscription info:", err);
      toast.show("Could not load organization subscription plans.", "error");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Auto-reload when focusing tab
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

  const handleChoosePlan = (p: PlanItem) => {
    // Show toast confirmation first - only activate when user taps "Sure"
    toast.confirm({
      title: `Confirm Upgrade: ${p.name}`,
      message: `Are you sure you want to upgrade to '${p.name}' for ₹${Number(p.price).toLocaleString("en-IN")}${p.billingPeriod ? ` (${p.billingPeriod})` : ""}? Includes up to ${p.maxPgs || 3} PGs, ${p.maxMembers || 300} members, and ${p.maxRooms || 150} rooms.`,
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

  if (isLoading) {
    return (
      <View style={[styles.centeredContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Loading organization plans & capacity...</Text>
      </View>
    );
  }

  const usage = data?.usage;
  const activePlan = subInfo?.plan;
  const isTrial = subInfo?.isTrial;
  const daysRemaining = subInfo?.daysRemaining ?? 30;
  const isPendingApproval = subInfo?.isPendingApproval;

  return (
    <View style={[styles.mainContainer, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: (insets.bottom > 0 ? insets.bottom : 12) + 88 },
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
          <Text style={styles.headerEyebrow}>ORGANIZATION PORTFOLIO</Text>
          <Text style={styles.headerTitle}>Subscription Usage</Text>
          <Text style={styles.headerSubtitle}>
            Track active multi-property capacity, days remaining, and upgrade tiers.
          </Text>
        </View>

        {/* Pending Approval Notice */}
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

        {/* Active Plan Card (Inverted Gradient: Blue Left, Navy Right) */}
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
                  {activePlan?.name || usage?.planName || "Enterprise Tier"}
                </Text>
                <Text style={styles.activePlanSubText}>
                  Billing Period: {activePlan?.billingPeriod || "Monthly"} • Multi-branch modules active
                </Text>
              </View>

              <View style={styles.activeShieldIcon}>
                <Ionicons name="business" size={22} color="#FFFFFF" />
              </View>
            </View>

            {/* Badges on NEXT Line */}
            <View style={styles.activeBadgesRow}>
              {isTrial ? (
                <View style={styles.trialBadge}>
                  <Ionicons name="flash" size={11} color="#D97706" />
                  <Text style={styles.trialBadgeText}>ORGANIZATION TRIAL</Text>
                </View>
              ) : (
                <View style={styles.activeBadge}>
                  <Ionicons name="checkmark-circle" size={11} color="#059669" />
                  <Text style={styles.activeBadgeText}>ACTIVE SUBSCRIPTION</Text>
                </View>
              )}

              <View style={styles.daysBadge}>
                <Ionicons name="time-outline" size={11} color="#FFFFFF" />
                <Text style={styles.daysBadgeText}>{daysRemaining} Days Left</Text>
              </View>
            </View>

            <View style={styles.activeBottomPerk}>
              <Ionicons name="sparkles" size={13} color="#93C5FD" />
              <Text style={styles.activeBottomPerkText}>
                Consolidated finances, multi-branch tracking, and staff manager accounts.
              </Text>
            </View>
          </LinearGradient>
        </View>

        {/* Resource Allocation Usage Cards */}
        <View style={styles.usageContainerCard}>
          <Text style={styles.usageCardTitle}>Resource Allocation</Text>

          <UsageCard
            label="Properties (PGs)"
            current={usage?.currentPgs ?? usage?.limits?.pgs?.used ?? data?.overview?.totalPgs ?? 0}
            max={usage?.maxPgs ?? usage?.limits?.pgs?.max ?? activePlan?.maxPgs ?? 3}
            icon="business-outline"
          />

          <UsageCard
            label="Total Members / Beds"
            current={usage?.currentMembers ?? usage?.limits?.members?.used ?? data?.overview?.activeMembers ?? 0}
            max={usage?.maxMembers ?? usage?.limits?.members?.max ?? activePlan?.maxMembers ?? 300}
            icon="people-outline"
          />

          <UsageCard
            label="Total Rooms"
            current={usage?.currentRooms ?? usage?.limits?.rooms?.used ?? data?.overview?.totalRooms ?? 0}
            max={usage?.maxRooms ?? usage?.limits?.rooms?.max ?? activePlan?.maxRooms ?? 150}
            icon="cube-outline"
          />

          <UsageCard
            label="PG Managers"
            current={usage?.currentManagers ?? usage?.limits?.managers?.used ?? 0}
            max={usage?.maxManagers ?? usage?.limits?.managers?.max ?? activePlan?.maxManagers ?? 5}
            icon="person-circle-outline"
          />
        </View>

        {/* Available Organization Plans Section */}
        <View style={styles.plansSection}>
          <Text style={styles.plansSectionTitle}>Available Organization Plans</Text>
          <Text style={styles.plansSectionSubtitle}>
            Upgrade or switch your organization capacity tier to manage more properties and staff.
          </Text>

          <View style={styles.plansList}>
            {plans.map((p) => {
              const isCurrent = activePlan?._id === p._id || activePlan?.code === p.code;
              const isPopular = p.isPopular;

              return (
                <View
                  key={p._id}
                  style={[
                    styles.planCard,
                    isCurrent ? styles.planCardCurrent : (isPopular ? styles.planCardPopular : null),
                  ]}
                >
                  {isPopular && !isCurrent && (
                    <View style={styles.recommendedBadge}>
                      <Ionicons name="flame" size={11} color="#FFFFFF" />
                      <Text style={styles.recommendedBadgeText}>RECOMMENDED</Text>
                    </View>
                  )}

                  {isCurrent && (
                    <View style={styles.currentPlanPill}>
                      <Ionicons name="checkmark-circle" size={12} color="#059669" />
                      <Text style={styles.currentPlanPillText}>CURRENT ACTIVE PLAN</Text>
                    </View>
                  )}

                  <View style={styles.planCardHeader}>
                    <View style={styles.planCardTitleGroup}>
                      <Text style={styles.planCardName}>{p.name}</Text>
                      <Text style={styles.planCardPeriod}>
                        Validity: {p.billingPeriod || "1 Month"}
                      </Text>
                    </View>

                    <View style={styles.planCardPriceGroup}>
                      <Text style={styles.planCardPrice}>
                        ₹{Number(p.price).toLocaleString("en-IN")}
                      </Text>
                      <Text style={styles.planCardPriceSub}>one-time</Text>
                    </View>
                  </View>

                  {p.description ? (
                    <Text style={styles.planCardDesc}>{p.description}</Text>
                  ) : null}

                  {/* Quota Chips */}
                  <View style={styles.chipsRow}>
                    <View style={styles.chipBlue}>
                      <Ionicons name="business-outline" size={12} color="#2563EB" />
                      <Text style={styles.chipTextBlue}>Max {p.maxPgs || 3} Properties</Text>
                    </View>
                    <View style={styles.chipBlue}>
                      <Ionicons name="people-outline" size={12} color="#2563EB" />
                      <Text style={styles.chipTextBlue}>Max {p.maxMembers || 300} Members</Text>
                    </View>
                    <View style={styles.chipEmerald}>
                      <Ionicons name="cube-outline" size={12} color="#059669" />
                      <Text style={styles.chipTextEmerald}>Max {p.maxRooms || 150} Rooms</Text>
                    </View>
                    <View style={styles.chipAmber}>
                      <Ionicons name="person-circle-outline" size={12} color="#D97706" />
                      <Text style={styles.chipTextAmber}>Max {p.maxManagers || 5} Managers</Text>
                    </View>
                  </View>

                  {/* Action Button */}
                  {isCurrent ? (
                    <View style={styles.currentlyActiveButton}>
                      <Ionicons name="checkmark-circle" size={16} color="#059669" />
                      <Text style={styles.currentlyActiveButtonText}>Currently Active</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      disabled={selectingPlanId === p._id}
                      onPress={() => handleChoosePlan(p)}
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
                          <Ionicons name="sparkles" size={14} color="#FFFFFF" />
                          <Text style={styles.upgradePlanButtonText}>Upgrade to {p.name}</Text>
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

        {/* Feature Matrix */}
        <View style={styles.featuresCard}>
          <Text style={styles.featuresTitle}>Included Features</Text>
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
  const safeCurrent = Number.isFinite(current) ? Math.max(0, current) : 0;
  const safeMax = Number.isFinite(max) && max > 0 ? max : 1;
  const percentage = Math.min(100, Math.round((safeCurrent / safeMax) * 100));
  const isNearLimit = percentage >= 85;

  return (
    <View style={styles.usageItemBox}>
      <View style={styles.usageItemHeader}>
        <View style={styles.usageItemLabelGroup}>
          <Ionicons name={icon} size={16} color="#2563EB" />
          <Text style={styles.usageItemLabel}>{label}</Text>
        </View>
        <Text style={styles.usageItemNumbers}>
          {safeCurrent}{" "}
          <Text style={styles.usageItemNumbersMax}>/ {safeMax}</Text>
        </Text>
      </View>

      <View style={styles.usageProgressBarTrack}>
        <View
          style={[
            styles.usageProgressBarFill,
            {
              width: `${percentage}%`,
              backgroundColor: isNearLimit ? "#DC2626" : "#2563EB",
            },
          ]}
        />
      </View>
      <Text style={styles.usagePercentText}>{percentage}% capacity utilized</Text>
    </View>
  );
}

function FeatureItem({ title, enabled }: { title: string; enabled: boolean }) {
  return (
    <View style={styles.featureRow}>
      <Text style={styles.featureTitle}>{title}</Text>
      <Ionicons
        name={enabled ? "checkmark-circle" : "close-circle"}
        size={18}
        color={enabled ? "#16A34A" : "#94A3B8"}
      />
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
    color: "#64748B",
    textTransform: "uppercase",
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  headerTitle: {
    fontFamily: "Fraunces-Bold",
    fontSize: 28,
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
    marginBottom: 20,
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

  /* Active Plan Banner at Top */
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
    padding: 20,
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
    fontSize: 24,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  activePlanSubText: {
    fontFamily: "Inter-Regular",
    fontSize: 12,
    color: "#BFDBFE",
    marginTop: 3,
  },
  activeShieldIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },

  /* Badges Row (Next Line) */
  activeBadgesRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    marginBottom: 8,
  },
  activeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 10,
    paddingVertical: 4,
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
    paddingHorizontal: 10,
    paddingVertical: 4,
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
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.28)",
  },
  daysBadgeText: {
    fontFamily: "Inter-SemiBold",
    fontWeight: "600",
    fontSize: 10.5,
    color: "#FFFFFF",
  },
  activeBottomPerk: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.12)",
  },
  activeBottomPerkText: {
    fontFamily: "Inter-Regular",
    fontSize: 11,
    color: "#BFDBFE",
    flex: 1,
  },

  /* Resource Allocation Card */
  usageContainerCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  usageCardTitle: {
    fontFamily: "Fraunces-Bold",
    fontSize: 20,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 16,
  },
  usageItemBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 10,
  },
  usageItemHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  usageItemLabelGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  usageItemLabel: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 12,
    color: "#0F172A",
  },
  usageItemNumbers: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 12,
    color: "#0F172A",
  },
  usageItemNumbersMax: {
    fontFamily: "Inter-Regular",
    fontWeight: "400",
    color: "#64748B",
  },
  usageProgressBarTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "#E2E8F0",
    overflow: "hidden",
  },
  usageProgressBarFill: {
    height: "100%",
    borderRadius: 4,
  },
  usagePercentText: {
    fontFamily: "Inter-Regular",
    fontSize: 10,
    color: "#64748B",
    textAlign: "right",
    marginTop: 4,
  },

  /* Plans List Section */
  plansSection: {
    marginBottom: 24,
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

  /* Individual Plan Card */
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
    fontSize: 12.5,
    color: "#FFFFFF",
  },

  /* Feature Matrix */
  featuresCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  featuresTitle: {
    fontFamily: "Fraunces-Bold",
    fontSize: 20,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 12,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  featureTitle: {
    fontFamily: "Inter-Regular",
    fontSize: 12,
    color: "#0F172A",
  },
});
