import { router } from "expo-router";
import { useRef, useState } from "react";
import {
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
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

export default function PGOwnerDashboard() {
  const { user, logout, selectedPgName, switchPg } = useAuth();
  const members = useMembers();
  const rents = useCurrentRents();
  const expense = useTodayExpense();
  const toast = useToast();
  const insets = useSafeAreaInsets();

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const isNavigatingRef = useRef(false);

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

  const sendWhatsAppReminder = (r: any) => {
    const memberObj = typeof r.memberId === "object" && r.memberId !== null ? (r.memberId as any) : null;
    const displayName = memberObj?.name || "Member";
    const phone = memberObj?.whatsappNumber || memberObj?.phone || "";

    if (!phone) {
      toast.show(`WhatsApp or phone number is not available for ${displayName}.`, "error");
      return;
    }

    let cleanPhone = phone.replace(/[^0-9]/g, "");
    if (cleanPhone.length === 10) {
      cleanPhone = "91" + cleanPhone; // Default to India country code
    }

    const message = `Hi ${displayName}, this is a friendly reminder that your rent balance of ₹${r.remainingAmount} is pending. Please pay at your earliest convenience. Thank you!`;
    const url = `whatsapp://send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`;
    const webUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

    Linking.openURL(url).catch(() => {
      Linking.openURL(webUrl).catch(() => {
        toast.show("Could not launch WhatsApp or web browser.", "error");
      });
    });
  };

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
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 88 }]}>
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
              {activeRents.filter((r) => r.status !== "PAID" && r.remainingAmount > 0).length} Due
            </Text>
          </View>

          <View style={styles.listContainer}>
            {(() => {
              const dueRents = activeRents.filter(
                (r) => r.status !== "PAID" && r.remainingAmount > 0
              );
              if (dueRents.length === 0) {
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
              return dueRents.slice(0, 5).map((r) => {
                const memberObj = typeof r.memberId === "object" && r.memberId !== null ? (r.memberId as any) : null;
                const displayName = memberObj?.name || "Member";
                const roomNo = memberObj && typeof memberObj.roomId === "object" && memberObj.roomId !== null
                  ? memberObj.roomId.roomNumber
                  : memberObj?.room?.roomNumber || "—";

                const initials = getInitials(displayName);
                const avatarBg = getAvatarBg(displayName);

                const formattedDueDate = r.billingPeriodStart
                  ? `Due ${formatShortDate(r.billingPeriodStart)}`
                  : "";

                const rentAmountVal = Number(r.rentAmount || 0);
                const remainingAmountVal = Number(r.remainingAmount || 0);

                return (
                  <TouchableOpacity
                    delayPressIn={0}
                    key={r._id}
                    onPress={() => navigateSnappy(`/pg-owner/rent/${r._id}`)}
                    activeOpacity={0.8}
                    style={styles.dueRentCard}
                  >
                    {/* Header Row */}
                    <View style={styles.dueHeaderRow}>
                      <View style={styles.dueHeaderLeft}>
                        {memberObj?.photo ? (
                          <Image
                            source={{ uri: memberObj.photo }}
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
                            Room {roomNo} {formattedDueDate ? `· ${formattedDueDate}` : ""}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.dueBadge}>
                        <Text style={styles.dueBadgeText}>DUE</Text>
                      </View>
                    </View>

                    {/* Divider Line */}
                    <View style={styles.dueDivider} />

                    {/* Rent Summary Info */}
                    <View style={styles.dueInfoRow}>
                      <View>
                        <Text style={styles.dueInfoLabel}>Rent Amount</Text>
                        <Text style={styles.dueInfoVal}>₹{rentAmountVal.toLocaleString("en-IN")}</Text>
                      </View>
                      <View style={{ alignItems: "flex-end" }}>
                        <Text style={styles.dueInfoLabel}>Pending</Text>
                        <Text style={[styles.dueInfoVal, { color: "#DC2626" }]}>₹{remainingAmountVal.toLocaleString("en-IN")}</Text>
                      </View>
                    </View>

                    {/* Action buttons row */}
                    <View style={styles.dueActionRow}>
                      <TouchableOpacity
                        onPress={() => navigateSnappy(`/pg-owner/rent/${r._id}`)}
                        activeOpacity={0.7}
                        style={styles.dueCollectBtn}
                      >
                        <Text style={styles.dueCollectBtnText}>Collect Payment</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => sendWhatsAppReminder(r)}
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
});
