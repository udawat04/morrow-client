import { router } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../../src/auth/auth-context";
import { useMembers } from "../../../src/hooks/use-members";
import { useCurrentRents } from "../../../src/hooks/use-rents";
import { useTodayExpense } from "../../../src/hooks/use-expenses";
import { LoadingState } from "../../../src/components/common/ScreenState";
import { useToast } from "../../../src/components/ui/Toast";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface DueMemberCycle {
  _id: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  rentAmount: number;
  paidAmount: number;
  remainingAmount: number;
  status: string;
  monthName: string;
}

interface DueMemberGroup {
  memberId: string;
  member: any;
  displayName: string;
  phone: string;
  whatsappNumber: string;
  photo?: string;
  roomNumber: string;
  totalRemainingAmount: number;
  totalRentAmount: number;
  hasOverdue: boolean;
  cycles: DueMemberCycle[];
}

export default function PGOwnerDashboard() {
  const { user, logout, selectedPgName, switchPg } = useAuth();
  const members = useMembers();
  const rents = useCurrentRents();
  const expense = useTodayExpense();
  const toast = useToast();
  const insets = useSafeAreaInsets();

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const isNavigatingRef = useRef(false);

  // WhatsApp Alert Modal state
  const [whatsappModalMember, setWhatsappModalMember] = useState<DueMemberGroup | null>(null);
  const [customMessage, setCustomMessage] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<"detailed" | "urgent" | "standard">("detailed");

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        members.refetch(),
        rents.refetch(),
        expense.refetch(),
      ]);
    } catch (err) {
      console.error("Failed to refresh dashboard:", err);
    } finally {
      setRefreshing(false);
    }
  }, [members, rents, expense]);

  if (members.isPending || rents.isPending || expense.isPending) {
    return <LoadingState label="Loading your dashboard…" />;
  }

  // Filter out rents for checked-out members
  const activeRents = (rents.data ?? []).filter((r: any) => {
    const memberObj = r.memberId && typeof r.memberId === "object" ? r.memberId : {};
    return memberObj.status !== "CHECKED_OUT";
  });

  const rentDue = activeRents
    .filter((r) => r.status !== "PAID")
    .reduce((s, r) => s + r.remainingAmount, 0);
  const pendingCount = activeRents.filter((r) => r.status !== "PAID").length;
  const paidCount = activeRents.filter((r) => r.status === "PAID").length;

  // Group overdue and pending rents by member so members with multiple unpaid months appear only once
  const dueMemberGroups = useMemo(() => {
    const groups: Record<string, DueMemberGroup> = {};

    activeRents.forEach((r: any) => {
      if (r.status === "PAID" || !r.remainingAmount || r.remainingAmount <= 0) return;

      const memberObj = typeof r.memberId === "object" && r.memberId !== null ? (r.memberId as any) : null;
      const mId = memberObj?._id || (typeof r.memberId === "string" ? r.memberId : null);
      if (!mId) return;

      if (!groups[mId]) {
        const displayName = memberObj?.name || "Member";
        const roomNo =
          memberObj && typeof memberObj.roomId === "object" && memberObj.roomId !== null
            ? memberObj.roomId.roomNumber
            : memberObj?.room?.roomNumber || "—";

        groups[mId] = {
          memberId: mId,
          member: memberObj,
          displayName,
          phone: memberObj?.phone || "",
          whatsappNumber: memberObj?.whatsappNumber || memberObj?.phone || "",
          photo: memberObj?.photo,
          roomNumber: String(roomNo),
          totalRemainingAmount: 0,
          totalRentAmount: 0,
          hasOverdue: false,
          cycles: [],
        };
      }

      const cycleDate = r.billingPeriodStart ? new Date(r.billingPeriodStart) : new Date();
      const monthName = cycleDate.toLocaleDateString("en-US", { month: "short", year: "numeric" });

      groups[mId].cycles.push({
        _id: r._id,
        billingPeriodStart: r.billingPeriodStart,
        billingPeriodEnd: r.billingPeriodEnd,
        rentAmount: Number(r.rentAmount || 0),
        paidAmount: Number(r.paidAmount || 0),
        remainingAmount: Number(r.remainingAmount || 0),
        status: r.status,
        monthName,
      });

      groups[mId].totalRemainingAmount += Number(r.remainingAmount || 0);
      groups[mId].totalRentAmount += Number(r.rentAmount || 0);
      if (r.status === "OVERDUE") {
        groups[mId].hasOverdue = true;
      }
    });

    // Sort cycles chronologically (oldest first so breakdown reads naturally)
    Object.values(groups).forEach((g) => {
      g.cycles.sort(
        (a, b) => new Date(a.billingPeriodStart).getTime() - new Date(b.billingPeriodStart).getTime()
      );
    });

    // Sort members by total pending amount descending
    return Object.values(groups).sort((a, b) => b.totalRemainingAmount - a.totalRemainingAmount);
  }, [activeRents]);

  const todayStr = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

  const formatShortDate = (dateStr: string) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const navigateSnappy = (path: string) => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;
    router.push(path as any);
    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 800);
  };

  const generateWhatsAppMessage = useCallback(
    (group: DueMemberGroup, templateType: "detailed" | "urgent" | "standard" = "detailed") => {
      const pgTitle = selectedPgName || "our PG";
      const name = group.displayName;
      const totalDue = Number(group.totalRemainingAmount).toLocaleString("en-IN");

      // Month-wise breakdown lines
      const breakdownLines = group.cycles
        .map((c) => {
          const statusLabel = c.status === "OVERDUE" ? "Overdue" : "Due";
          const amt = Number(c.remainingAmount).toLocaleString("en-IN");
          return `• ${c.monthName}: ₹${amt} (${statusLabel})`;
        })
        .join("\n");

      if (templateType === "urgent") {
        return `⚠️ *URGENT RENT OVERDUE ALERT*\n\nDear ${name},\n\nThis is an urgent reminder from *${pgTitle}*. You have overdue rent balance of *₹${totalDue}* for Room ${group.roomNumber}.\n\n📋 *Month-wise Due Breakdown:*\n${breakdownLines}\n\n💰 *Total Outstanding: ₹${totalDue}*\n\nPlease clear the overdue balance immediately to avoid late penalties. If you have already paid, kindly share the payment screenshot.\n\nThank you,\n*${pgTitle} Management*`;
      }

      if (templateType === "standard") {
        return `Hi ${name},\n\nThis is a friendly reminder from *${pgTitle}* regarding your pending rent of *₹${totalDue}* for Room ${group.roomNumber}.\n\nPlease arrange for payment via UPI or Cash at your earliest convenience.\n\nThank you,\n*${pgTitle} Management*`;
      }

      // Default: Detailed Breakdown
      return `Hi ${name},\n\nThis is a friendly reminder from *${pgTitle}* regarding your pending rent for Room ${group.roomNumber}.\n\n📋 *Month-wise Pending Breakdown:*\n${breakdownLines}\n\n💰 *Total Due: ₹${totalDue}*\n\nPlease settle the pending dues at your earliest convenience. If already paid, kindly share the screenshot.\n\nThank you,\n*${pgTitle} Management*`;
    },
    [selectedPgName]
  );

  const openWhatsAppModal = useCallback(
    (group: DueMemberGroup) => {
      setWhatsappModalMember(group);
      setSelectedTemplate("detailed");
      setCustomMessage(generateWhatsAppMessage(group, "detailed"));
    },
    [generateWhatsAppMessage]
  );

  const sendCustomWhatsAppMessage = useCallback(() => {
    if (!whatsappModalMember) return;

    const phone = whatsappModalMember.whatsappNumber || whatsappModalMember.phone || "";
    if (!phone) {
      toast.show(`WhatsApp or phone number is not available for ${whatsappModalMember.displayName}.`, "error");
      return;
    }

    let cleanPhone = phone.replace(/[^0-9]/g, "");
    if (cleanPhone.length === 10) {
      cleanPhone = "91" + cleanPhone;
    }

    const url = `whatsapp://send?phone=${cleanPhone}&text=${encodeURIComponent(customMessage)}`;
    const webUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(customMessage)}`;

    Linking.openURL(url).catch(() => {
      Linking.openURL(webUrl).catch(() => {
        toast.show("Could not launch WhatsApp or web browser.", "error");
      });
    });

    setWhatsappModalMember(null);
  }, [whatsappModalMember, customMessage, toast]);

  // Avatar Initials & Background Colors matching details/rent screens
  const getInitials = (name: string) => {
    if (!name) return "M";
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  };

  const getAvatarBg = (name: string) => {
    const firstChar = name ? name[0].toUpperCase() : "A";
    if (firstChar >= "A" && firstChar <= "H") {
      return "#2563EB"; // blue
    } else if (firstChar >= "I" && firstChar <= "P") {
      return "#0D9488"; // teal
    }
    return "#0F172A"; // navy
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 88 }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#2563EB"]}
            tintColor="#2563EB"
          />
        }
      >
        {/* Organization Portfolio Banner (When viewed by Org Owner) */}
        {user?.role === "ORGANIZATION_OWNER" && (
          <View style={styles.orgContextBanner}>
            <View style={styles.orgContextLeft}>
              <View style={styles.orgBadgeIcon}>
                <Ionicons name="business" size={16} color="#2563EB" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.orgContextEyebrow}>ORGANIZATION PORTFOLIO</Text>
                <Text style={styles.orgContextName} numberOfLines={1}>
                  Managing: {selectedPgName || "Selected Property"}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => {
                switchPg(null);
                router.replace("/organization");
              }}
              activeOpacity={0.7}
              style={styles.backToOrgBtn}
            >
              <Ionicons name="arrow-back" size={14} color="#2563EB" />
              <Text style={styles.backToOrgText}>Back to Org</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Topbar / Header */}
        <View style={styles.topbar}>
          <View style={styles.brand}>
            <View style={styles.brandMark}>
              <Ionicons name="business" size={16} color="#FFF" />
            </View>
            <Text style={styles.brandName}>MORROW PG</Text>
          </View>

          <TouchableOpacity
            onPress={() => setShowProfileMenu(true)}
            activeOpacity={0.6}
            style={styles.avatarButton}
          >
            <Text style={styles.avatarText}>
              {(user?.name || "O").charAt(0).toUpperCase()}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Greeting Section */}
        <View style={styles.greetingBlock}>
          <Text style={styles.eyebrow}>{todayStr} · TODAY{"'S"} STATUS</Text>
          <Text style={styles.greeting}>Hello, {user?.name || "Manager"}</Text>
          <Text style={styles.subtitle}>Here is your property operational summary for today.</Text>
        </View>

        {/* Key Metrics Stats Grid (2 Columns) */}
        <View style={styles.statGrid}>
          {/* Active Stay Card */}
          <View style={[styles.card, styles.statCard, styles.brassAccent]}>
            <Text style={styles.statLabel}>ACTIVE STAY</Text>
            <Text style={styles.statValue}>{members.data?.length ?? 0}</Text>
            <Text style={styles.statCaption}>Members present</Text>
          </View>

          {/* Rent Due Card */}
          <View style={[styles.card, styles.statCard, styles.roseAccent]}>
            <Text style={styles.statLabel}>RENT DUE</Text>
            <Text style={styles.statValue}>
              ₹{rentDue.toLocaleString("en-IN")}
            </Text>
            <Text style={styles.statCaption}>Total pending</Text>
          </View>
        </View>

        {/* Today's Expense Card (Full Width) */}
        <View style={[styles.card, styles.expenseCard, styles.sageAccent]}>
          <View style={styles.expenseInfo}>
            <Text style={styles.statLabel}>TODAY{"'S"} EXPENSES</Text>
            <Text style={styles.statValue}>
              ₹{(expense.data?.totalAmount ?? 0).toLocaleString("en-IN")}
            </Text>
            <Text style={styles.statCaption}>
              {expense.data?.items?.length ?? 0} items purchased today
            </Text>
          </View>
          <TouchableOpacity
            delayPressIn={0}
            onPress={() => navigateSnappy("/pg-owner/(tabs)/expenses")}
            activeOpacity={0.7}
            style={[styles.badgeIcon, styles.sageBadge]}
          >
            <Ionicons name="receipt-outline" size={20} color="#059669" />
          </TouchableOpacity>
        </View>

        {/* Quick Actions Grid (3 Columns) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionGrid}>
            {/* Action 1: Add Member */}
            <TouchableOpacity
              delayPressIn={0}
              onPress={() => navigateSnappy("/pg-owner/members/add")}
              activeOpacity={0.7}
              style={[styles.card, styles.actionCard]}
            >
              <View style={[styles.badgeIcon, styles.brassBadge]}>
                <Ionicons name="person-add-outline" size={18} color="#2563EB" />
              </View>
              <Text style={styles.actionTitle}>Add Member</Text>
            </TouchableOpacity>

            {/* Action 2: Add Expense */}
            <TouchableOpacity
              delayPressIn={0}
              onPress={() => navigateSnappy("/pg-owner/expenses/add")}
              activeOpacity={0.7}
              style={[styles.card, styles.actionCard]}
            >
              <View style={[styles.badgeIcon, styles.sageBadge]}>
                <Ionicons name="cash-outline" size={18} color="#059669" />
              </View>
              <Text style={styles.actionTitle}>Add Expense</Text>
            </TouchableOpacity>

            {/* Action 3: Add Room */}
            <TouchableOpacity
              delayPressIn={0}
              onPress={() => navigateSnappy("/pg-owner/rooms/add")}
              activeOpacity={0.7}
              style={[styles.card, styles.actionCard]}
            >
              <View style={[styles.badgeIcon, styles.amberBadge]}>
                <Ionicons name="bed-outline" size={18} color="#D97706" />
              </View>
              <Text style={styles.actionTitle}>Add Room</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Rent Cycles / Billing Status (2 Columns) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Billing Status</Text>
          <View style={styles.statGrid}>
            {/* Paid Card */}
            <View style={[styles.card, styles.pillCard]}>
              <View style={[styles.badgeIcon, styles.sageBadge, styles.pillBadge]}>
                <Ionicons name="checkmark-sharp" size={16} color="#059669" />
              </View>
              <View>
                <Text style={styles.pillNum}>{paidCount}</Text>
                <Text style={styles.pillCap}>Paid Cycles</Text>
              </View>
            </View>

            {/* Pending Card */}
            <View style={[styles.card, styles.pillCard]}>
              <View style={[styles.badgeIcon, styles.roseBadge, styles.pillBadge]}>
                <Ionicons name="alert-circle-outline" size={16} color="#DC2626" />
              </View>
              <View>
                <Text style={styles.pillNum}>{pendingCount}</Text>
                <Text style={styles.pillCap}>Pending</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Overdue & Pending List (Top 5 Items) */}
        <View style={styles.section}>
          <View style={styles.listHeader}>
            <Text style={styles.sectionTitle}>Overdue & Pending</Text>
            <Text style={styles.listHeaderAction}>
              {dueMemberGroups.length} Member{dueMemberGroups.length === 1 ? "" : "s"} Due
            </Text>
          </View>

          <View style={styles.listContainer}>
            {(() => {
              if (dueMemberGroups.length === 0) {
                return (
                  <View style={[styles.card, styles.emptyCard]}>
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={24}
                      color="#059669"
                    />
                    <Text style={styles.emptyText}>
                      All rent balances settled!
                    </Text>
                  </View>
                );
              }
              return dueMemberGroups.slice(0, 5).map((g) => {
                const displayName = g.displayName;
                const roomNo = g.roomNumber;
                const initials = getInitials(displayName);
                const avatarBg = getAvatarBg(displayName);

                const totalRentVal = Number(g.totalRentAmount || 0);
                const totalRemainingVal = Number(g.totalRemainingAmount || 0);
                const firstCycleId = g.cycles[0]?._id;

                return (
                  <TouchableOpacity
                    delayPressIn={0}
                    key={g.memberId}
                    onPress={() =>
                      navigateSnappy(
                        `/pg-owner/rent/payment?memberId=${g.memberId}${firstCycleId ? `&rentId=${firstCycleId}` : ""}`
                      )
                    }
                    activeOpacity={0.8}
                    style={styles.dueRentCard}
                  >
                    {/* Header Row */}
                    <View style={styles.dueHeaderRow}>
                      <View style={styles.dueHeaderLeft}>
                        {g.photo ? (
                          <Image
                            source={{ uri: g.photo }}
                            style={styles.dueAvatarImage}
                          />
                        ) : (
                          <View style={[styles.dueAvatarCircle, { backgroundColor: avatarBg }]}>
                            <Text style={styles.dueAvatarText}>{initials}</Text>
                          </View>
                        )}
                        <View style={styles.dueNameBlock}>
                          <Text style={styles.dueNameText} numberOfLines={1}>
                            {displayName}
                          </Text>
                          <Text style={styles.dueRoomText}>
                            Room {roomNo} {g.cycles.length > 1 ? `· ${g.cycles.length} cycles due` : `· Due ${g.cycles[0]?.monthName || ""}`}
                          </Text>
                        </View>
                      </View>

                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        {g.cycles.length > 1 && (
                          <View style={styles.dueCyclesBadge}>
                            <Text style={styles.dueCyclesBadgeText}>{g.cycles.length} MONTHS</Text>
                          </View>
                        )}
                        <View style={g.hasOverdue ? styles.dueBadgeOverdue : styles.dueBadgePending}>
                          <Text style={g.hasOverdue ? styles.dueBadgeOverdueText : styles.dueBadgePendingText}>
                            {g.hasOverdue ? "OVERDUE" : "DUE"}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Month wise chips if multiple cycles */}
                    {g.cycles.length > 1 && (
                      <View style={styles.dueMonthChipsRow}>
                        {g.cycles.map((c) => (
                          <View
                            key={c._id}
                            style={[
                              styles.dueMonthChip,
                              c.status === "OVERDUE" ? styles.dueMonthChipOverdue : styles.dueMonthChipPending,
                            ]}
                          >
                            <Text
                              style={[
                                styles.dueMonthChipText,
                                c.status === "OVERDUE" ? styles.dueMonthChipTextOverdue : styles.dueMonthChipTextPending,
                              ]}
                            >
                              {c.monthName.split(" ")[0]}: ₹{c.remainingAmount.toLocaleString("en-IN")}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}

                    {/* Divider Line */}
                    <View style={styles.dueDivider} />

                    {/* Rent Summary Info */}
                    <View style={styles.dueInfoRow}>
                      <View>
                        <Text style={styles.dueInfoLabel}>Total Rent</Text>
                        <Text style={styles.dueInfoVal}>₹{totalRentVal.toLocaleString("en-IN")}</Text>
                      </View>
                      <View style={{ alignItems: "flex-end" }}>
                        <Text style={styles.dueInfoLabel}>Total Pending</Text>
                        <Text style={[styles.dueInfoVal, { color: "#DC2626" }]}>₹{totalRemainingVal.toLocaleString("en-IN")}</Text>
                      </View>
                    </View>

                    {/* Action buttons row */}
                    <View style={styles.dueActionRow}>
                      <TouchableOpacity
                        onPress={() =>
                          navigateSnappy(
                            `/pg-owner/rent/payment?memberId=${g.memberId}${firstCycleId ? `&rentId=${firstCycleId}` : ""}`
                          )
                        }
                        activeOpacity={0.7}
                        style={styles.dueCollectBtn}
                      >
                        <Text style={styles.dueCollectBtnText}>Collect Payment</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => openWhatsAppModal(g)}
                        activeOpacity={0.7}
                        style={styles.dueWhatsAppBtn}
                      >
                        <Ionicons name="logo-whatsapp" size={18} color="#16A34A" />
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                );
              });
            })()}
          </View>

          {/* View All Pending Payments Button (Always Rendered) */}
          <TouchableOpacity
            delayPressIn={0}
            onPress={() => navigateSnappy("/pg-owner/(tabs)/rent")}
            activeOpacity={0.65}
            style={styles.viewAllButton}
          >
            <Text style={styles.viewAllText}>
              View All Pending Payments
            </Text>
            <Ionicons
              name="arrow-forward-outline"
              size={14}
              color="#2563EB"
            />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Profile Dropdown Modal */}
      <Modal
        visible={showProfileMenu}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowProfileMenu(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowProfileMenu(false)}
        >
          <View style={[styles.card, styles.dropdownMenu]}>
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownHeaderLabel}>SIGNED IN AS</Text>
              <Text style={styles.dropdownHeaderVal} numberOfLines={1}>
                {user?.email}
              </Text>
            </View>
            <View style={styles.dropdownDivider} />

            {user?.role === "ORGANIZATION_OWNER" && (
              <>
                <TouchableOpacity
                  onPress={() => {
                    setShowProfileMenu(false);
                    switchPg(null);
                    router.replace("/organization");
                  }}
                  activeOpacity={0.6}
                  style={styles.dropdownOption}
                >
                  <Ionicons name="business-outline" size={18} color="#2563EB" />
                  <Text style={[styles.dropdownOptionText, { color: "#2563EB" }]}>Org Portfolio</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setShowProfileMenu(false);
                    router.push("/organization/(tabs)/pgs" as any);
                  }}
                  activeOpacity={0.6}
                  style={styles.dropdownOption}
                >
                  <Ionicons name="swap-horizontal-outline" size={18} color="#2563EB" />
                  <Text style={styles.dropdownOptionText}>Switch Property</Text>
                </TouchableOpacity>

                <View style={styles.dropdownDivider} />
              </>
            )}

            <TouchableOpacity
              onPress={() => {
                setShowProfileMenu(false);
                navigateSnappy("/pg-owner/profile");
              }}
              activeOpacity={0.6}
              style={styles.dropdownOption}
            >
              <Ionicons name="person-outline" size={18} color="#2563EB" />
              <Text style={styles.dropdownOptionText}>My Profile</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setShowProfileMenu(false);
                logout();
              }}
              activeOpacity={0.6}
              style={[styles.dropdownOption, styles.dropdownOptionRose]}
            >
              <Ionicons name="log-out-outline" size={18} color="#DC2626" />
              <Text style={[styles.dropdownOptionText, styles.textRose]}>
                Logout
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      {/* WhatsApp Custom Alert Modal */}
      <Modal
        visible={!!whatsappModalMember}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setWhatsappModalMember(null)}
      >
        <Pressable
          style={styles.waModalBackdrop}
          onPress={() => setWhatsappModalMember(null)}
        >
          <Pressable
            style={styles.waModalSheet}
            onPress={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <View style={styles.waModalHeader}>
              <View style={styles.waModalHeaderLeft}>
                <View style={styles.waIconBadge}>
                  <Ionicons name="logo-whatsapp" size={20} color="#16A34A" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.waModalTitle}>Send WhatsApp Alert</Text>
                  <Text style={styles.waModalSubtitle} numberOfLines={1}>
                    {selectedPgName || "Property"} · Room {whatsappModalMember?.roomNumber}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setWhatsappModalMember(null)}
                style={styles.waCloseBtn}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Member Info Strip */}
            {whatsappModalMember && (
              <View style={styles.waMemberStrip}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.waMemberName}>{whatsappModalMember.displayName}</Text>
                  <Text style={styles.waMemberPhone}>
                    {whatsappModalMember.whatsappNumber || whatsappModalMember.phone || "No phone added"}
                  </Text>
                </View>
                <View style={styles.waTotalDueBadge}>
                  <Text style={styles.waTotalDueLabel}>TOTAL DUE</Text>
                  <Text style={styles.waTotalDueVal}>
                    ₹{whatsappModalMember.totalRemainingAmount.toLocaleString("en-IN")}
                  </Text>
                </View>
              </View>
            )}

            {/* Template Selector */}
            <View style={styles.waTemplateSection}>
              <Text style={styles.waSectionLabel}>SELECT TEMPLATE</Text>
              <View style={styles.waTemplateRow}>
                <TouchableOpacity
                  style={[styles.waTemplateBtn, selectedTemplate === "detailed" && styles.waTemplateBtnActive]}
                  onPress={() => {
                    setSelectedTemplate("detailed");
                    if (whatsappModalMember) {
                      setCustomMessage(generateWhatsAppMessage(whatsappModalMember, "detailed"));
                    }
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.waTemplateBtnText, selectedTemplate === "detailed" && styles.waTemplateBtnTextActive]}>
                    📋 Breakdown
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.waTemplateBtn, selectedTemplate === "urgent" && styles.waTemplateBtnActive]}
                  onPress={() => {
                    setSelectedTemplate("urgent");
                    if (whatsappModalMember) {
                      setCustomMessage(generateWhatsAppMessage(whatsappModalMember, "urgent"));
                    }
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.waTemplateBtnText, selectedTemplate === "urgent" && styles.waTemplateBtnTextActive]}>
                    ⚠️ Urgent
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.waTemplateBtn, selectedTemplate === "standard" && styles.waTemplateBtnActive]}
                  onPress={() => {
                    setSelectedTemplate("standard");
                    if (whatsappModalMember) {
                      setCustomMessage(generateWhatsAppMessage(whatsappModalMember, "standard"));
                    }
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.waTemplateBtnText, selectedTemplate === "standard" && styles.waTemplateBtnTextActive]}>
                    💬 Standard
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Editable Message Field */}
            <View style={styles.waMessageSection}>
              <View style={styles.waMessageLabelRow}>
                <Text style={styles.waSectionLabel}>EDIT MESSAGE BEFORE SENDING</Text>
                <Text style={styles.waMessageHint}>Tap text to customize</Text>
              </View>
              <TextInput
                value={customMessage}
                onChangeText={setCustomMessage}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
                style={styles.waMessageInput}
                placeholder="Type your WhatsApp message..."
                placeholderTextColor="#94A3B8"
              />
            </View>

            {/* Action Buttons */}
            <View style={styles.waActionRow}>
              <TouchableOpacity
                style={styles.waCancelBtn}
                onPress={() => setWhatsappModalMember(null)}
                activeOpacity={0.7}
              >
                <Text style={styles.waCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.waSendBtn}
                onPress={sendCustomWhatsAppMessage}
                activeOpacity={0.8}
              >
                <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
                <Text style={styles.waSendBtnText}>Send on WhatsApp</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 110,
  },
  orgContextBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 18,
  },
  orgContextLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  orgBadgeIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "#DBEAFE",
    alignItems: "center",
    justifyContent: "center",
  },
  orgContextEyebrow: {
    fontSize: 9,
    fontWeight: "800",
    color: "#2563EB",
    letterSpacing: 0.8,
  },
  orgContextName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
    marginTop: 1,
  },
  backToOrgBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  backToOrgText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#2563EB",
  },
  topbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
  },
  brandMark: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#2563EB",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  brandName: {
    fontFamily: Platform.select({ ios: "System", android: "sans-serif" }),
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 0.8,
    color: "#0F172A",
    marginLeft: 10,
  },
  avatarButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontWeight: "800",
    fontSize: 14,
    color: "#2563EB",
  },
  greetingBlock: {
    marginBottom: 20,
  },
  eyebrow: {
    fontSize: 10.5,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: "#2563EB",
    fontWeight: "800",
    marginBottom: 4,
  },
  greeting: {
    fontSize: 26,
    fontWeight: "800",
    color: "#0F172A",
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
    fontWeight: "500",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 16,
    ...Platform.select({
      ios: {
        shadowColor: "#0F172A",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  statGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
  },
  brassAccent: {
    borderTopWidth: 3.5,
    borderTopColor: "#2563EB",
  },
  roseAccent: {
    borderTopWidth: 3.5,
    borderTopColor: "#DC2626",
  },
  sageAccent: {
    borderTopWidth: 3.5,
    borderTopColor: "#059669",
  },
  statLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
    color: "#64748B",
    marginBottom: 8,
  },
  statValue: {
    fontFamily: Platform.select({ ios: "Courier", android: "monospace" }),
    fontWeight: "700",
    fontSize: 23,
    color: "#0F172A",
  },
  statCaption: {
    fontSize: 11.5,
    color: "#64748B",
    marginTop: 4,
    fontWeight: "500",
  },
  expenseCard: {
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 22,
  },
  expenseInfo: {
    flex: 1,
    marginRight: 8,
  },
  badgeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  brassBadge: {
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#DBEAFE",
  },
  sageBadge: {
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#D1FAE5",
  },
  roseBadge: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FEE2E2",
  },
  amberBadge: {
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  section: {
    marginBottom: 22,
  },
  sectionTitle: {
    fontWeight: "700",
    fontSize: 15.5,
    color: "#0F172A",
    marginBottom: 12,
  },
  quickActionGrid: {
    flexDirection: "row",
    gap: 10,
  },
  actionCard: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: "center",
  },
  actionTitle: {
    fontWeight: "700",
    fontSize: 11,
    color: "#0F172A",
    marginTop: 10,
  },
  pillCard: {
    flex: 1,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  pillBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
  },
  pillNum: {
    fontFamily: Platform.select({ ios: "Courier", android: "monospace" }),
    fontWeight: "700",
    fontSize: 19,
    color: "#0F172A",
  },
  pillCap: {
    fontSize: 11.5,
    color: "#64748B",
    fontWeight: "500",
    marginTop: 1,
  },
  listHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  listHeaderAction: {
    fontSize: 12,
    fontWeight: "700",
    color: "#2563EB",
  },
  listContainer: {
    gap: 12,
  },
  emptyCard: {
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 11.5,
    color: "#64748B",
    marginTop: 6,
    fontWeight: "500",
  },
  dueRentCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 16,
    padding: 16,
    ...Platform.select({
      ios: {
        shadowColor: "#0F172A",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.03,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  dueHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dueHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 8,
  },
  dueAvatarImage: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  dueAvatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  dueAvatarText: {
    fontWeight: "700",
    fontSize: 13,
    color: "#FFFFFF",
  },
  dueNameBlock: {
    marginLeft: 12,
    flex: 1,
  },
  dueNameText: {
    fontWeight: "700",
    fontSize: 13.5,
    color: "#0F172A",
  },
  dueRoomText: {
    fontSize: 11.5,
    color: "#64748B",
    marginTop: 1.5,
  },
  dueBadge: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FEE2E2",
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 12,
  },
  dueBadgeText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#DC2626",
    letterSpacing: 0.5,
  },
  dueDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 12,
  },
  dueInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dueInfoLabel: {
    fontSize: 9.5,
    fontWeight: "700",
    textTransform: "uppercase",
    color: "#64748B",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  dueInfoVal: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontWeight: "700",
    fontSize: 13.5,
    color: "#0F172A",
  },
  dueActionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  dueWhatsAppBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#D1FAE5",
  },
  dueCollectBtn: {
    flex: 1,
    backgroundColor: "#0F172A",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  },
  dueCollectBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  viewAllButton: {
    width: "100%",
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 12,
  },
  viewAllText: {
    fontWeight: "700",
    fontSize: 13,
    color: "#2563EB",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
  },
  dropdownMenu: {
    position: "absolute",
    top: 75,
    right: 20,
    width: 220,
    padding: 10,
  },
  dropdownHeader: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dropdownHeaderLabel: {
    fontSize: 9.5,
    fontWeight: "700",
    letterSpacing: 0.8,
    color: "#64748B",
  },
  dropdownHeaderVal: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0F172A",
    marginTop: 2,
  },
  dropdownDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 6,
  },
  dropdownOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
  },
  dropdownOptionText: {
    fontWeight: "700",
    fontSize: 13,
    color: "#0F172A",
  },
  dropdownOptionRose: {
    marginTop: 2,
  },
  textRose: {
    color: "#DC2626",
  },
  dueCyclesBadge: {
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  dueCyclesBadgeText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#475569",
    letterSpacing: 0.5,
  },
  dueBadgeOverdue: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FEE2E2",
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 12,
  },
  dueBadgeOverdueText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#DC2626",
    letterSpacing: 0.5,
  },
  dueBadgePending: {
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FEF3C7",
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 12,
  },
  dueBadgePendingText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#D97706",
    letterSpacing: 0.5,
  },
  dueMonthChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
  },
  dueMonthChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  dueMonthChipOverdue: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  dueMonthChipPending: {
    backgroundColor: "#F8FAFC",
    borderColor: "#E2E8F0",
  },
  dueMonthChipText: {
    fontSize: 10.5,
    fontWeight: "600",
  },
  dueMonthChipTextOverdue: {
    color: "#B91C1C",
  },
  dueMonthChipTextPending: {
    color: "#475569",
  },
  waModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    justifyContent: "flex-end",
  },
  waModalSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: Platform.OS === "ios" ? 36 : 24,
    maxHeight: "88%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 20,
  },
  waModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  waModalHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  waIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  waModalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
  },
  waModalSubtitle: {
    fontSize: 12,
    fontWeight: "500",
    color: "#64748B",
    marginTop: 1,
  },
  waCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  waMemberStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
  },
  waMemberName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  waMemberPhone: {
    fontSize: 11.5,
    color: "#64748B",
    marginTop: 1,
  },
  waTotalDueBadge: {
    alignItems: "flex-end",
  },
  waTotalDueLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "#DC2626",
    letterSpacing: 0.5,
  },
  waTotalDueVal: {
    fontSize: 14,
    fontWeight: "800",
    color: "#DC2626",
  },
  waTemplateSection: {
    marginBottom: 14,
  },
  waSectionLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  waTemplateRow: {
    flexDirection: "row",
    gap: 8,
  },
  waTemplateBtn: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  waTemplateBtnActive: {
    backgroundColor: "#ECFDF5",
    borderColor: "#86EFAC",
  },
  waTemplateBtnText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#475569",
  },
  waTemplateBtnTextActive: {
    color: "#166534",
    fontWeight: "700",
  },
  waMessageSection: {
    marginBottom: 16,
  },
  waMessageLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  waMessageHint: {
    fontSize: 10.5,
    color: "#94A3B8",
    fontStyle: "italic",
  },
  waMessageInput: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    backgroundColor: "#F8FAFC",
    padding: 12,
    fontSize: 12.5,
    lineHeight: 18,
    color: "#0F172A",
    minHeight: 120,
    maxHeight: 160,
  },
  waActionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  waCancelBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  waCancelBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748B",
  },
  waSendBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#16A34A",
    borderRadius: 12,
    paddingVertical: 12,
  },
  waSendBtnText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
