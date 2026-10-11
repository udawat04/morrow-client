import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useState, useMemo, useRef, useCallback } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
  Animated,
  Modal,
  TextInput,
  ActivityIndicator,
  Linking,
  Alert,
  Image,
  TouchableOpacity,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../../src/components/common/ScreenState";
import {
  useCurrentRents,
  useRefreshRentStatuses,
  useAddRentPayment,
  useMemberRent,
} from "../../../src/hooks/use-rents";
import { useMember } from "../../../src/hooks/use-members";
import { FormField, Choice } from "../../../src/components/common/FormField";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useEffect } from "react";
import { getApiErrorMessage } from "../../../src/utils/api-error";
import { useToast } from "../../../src/components/ui/Toast";
import { useAuth } from "../../../src/auth/auth-context";
import WhatsAppEditModal, { WhatsAppTargetMember } from "../../../src/components/whatsapp/WhatsAppEditModal";
import SecurityDepositPayModal from "../../../src/components/members/SecurityDepositPayModal";
import {
  WhatsAppLanguage,
  WhatsAppTemplatesConfig,
  DEFAULT_TEMPLATES,
  resolveWhatsAppMessage,
  formatCyclesBreakdown,
  mergeTemplatesWithDefaults,
} from "../../../src/utils/whatsappTemplates";
import { getWhatsAppTemplates } from "../../../src/api/whatsapp-templates.api";

type StatusFilter = "ALL" | "PAID" | "PARTIAL" | "DUE" | "DEPOSIT_DUE";

export default function RentScreen() {
  const { selectedPgName, selectedPgId, user, securityDepositEnabled } = useAuth();
  const q = useCurrentRents();
  const refresh = useRefreshRentStatuses();
  const addPaymentMutation = useAddRentPayment();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const [recordPaymentMemberId, setRecordPaymentMemberId] = useState<string | null>(null);
  const [whatsappMember, setWhatsappMember] = useState<WhatsAppTargetMember | null>(null);
  const [depositModalMember, setDepositModalMember] = useState<{
    _id: string;
    name: string;
    roomNumber?: string;
    securityDepositAmount?: number;
    phone?: string;
  } | null>(null);
  const [defaultLanguage, setDefaultLanguage] = useState<WhatsAppLanguage>("en");
  const [savedTemplates, setSavedTemplates] = useState<WhatsAppTemplatesConfig>(DEFAULT_TEMPLATES);

  // Load saved WhatsApp templates & default language from Profile settings
  useEffect(() => {
    async function loadConfig() {
      try {
        const data = await getWhatsAppTemplates(selectedPgId || user?.tenantId);
        if (data) {
          const tData = data.templates || data;
          setSavedTemplates(mergeTemplatesWithDefaults(tData));
          if (data.defaultLanguage) {
            setDefaultLanguage(data.defaultLanguage);
          }
        }
      } catch (err) {
        // Fallback to defaults
      }
    }
    loadConfig();
  }, [selectedPgId, user?.tenantId]);

  useFocusEffect(
    useCallback(() => {
      void q.refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [q.refetch])
  );

  // Animations & UI state
  const [spinValue] = useState(() => new Animated.Value(0));
  const params = useLocalSearchParams<{ filter?: string }>();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  useEffect(() => {
    if (params.filter) {
      const f = params.filter.toUpperCase();
      if (["ALL", "PAID", "PARTIAL", "DUE", "DEPOSIT_DUE"].includes(f)) {
        setStatusFilter(f as StatusFilter);
      }
    }
  }, [params.filter]);

  const [refreshCaption, setRefreshCaption] = useState("Last updated just now");
  const [swipeRefreshing, setSwipeRefreshing] = useState(false);

  const onSwipeRefresh = useCallback(async () => {
    setSwipeRefreshing(true);
    try {
      await q.refetch();
      setRefreshCaption("Last updated just now");
    } finally {
      setSwipeRefreshing(false);
    }
  }, [q]);

  // Group all rents by memberId
  const groupedRents = useMemo(() => {
    const rawRents = Array.isArray(q.data) ? q.data : [];
    const activeRents = rawRents.filter((r: any) => {
      const member = r.memberId && typeof r.memberId === "object" ? r.memberId : {};
      return member.status !== "CHECKED_OUT";
    });

    const groups: { [memberId: string]: any } = {};

    activeRents.forEach((r: any) => {
      const member = r.memberId && typeof r.memberId === "object" ? r.memberId : {};
      const memberId = member._id;
      if (!memberId) return;

      if (!groups[memberId]) {
        groups[memberId] = {
          _id: memberId,
          member,
          memberId,
          cycles: [],
          totalRentAmount: 0,
          totalPaidAmount: 0,
          totalRemainingAmount: 0,
        };
      }

      groups[memberId].cycles.push(r);
      groups[memberId].totalRentAmount += r.rentAmount || 0;
      groups[memberId].totalPaidAmount += r.paidAmount || 0;
      groups[memberId].totalRemainingAmount += r.remainingAmount || 0;
    });

    return Object.values(groups).map((group: any) => {
      const statuses = group.cycles.map((c: any) => c.status);
      let overallStatus = "PAID";
      if (statuses.some((s: string) => s === "PENDING" || s === "OVERDUE")) {
        overallStatus = "DUE";
      } else if (statuses.some((s: string) => s === "PARTIAL")) {
        overallStatus = "PARTIAL";
      }

      return {
        ...group,
        status: overallStatus,
      };
    });
  }, [q.data]);

  // Calculate 4 Summary Metrics: Total & This Month
  const { totalCollected, totalPending, thisMonthCollected, thisMonthPending } = useMemo(() => {
    const rawRents = Array.isArray(q.data) ? q.data : [];
    const activeRents = rawRents.filter((r: any) => {
      const member = r.memberId && typeof r.memberId === "object" ? r.memberId : {};
      return member.status !== "CHECKED_OUT";
    });

    const now = new Date();
    const currM = now.getMonth();
    const currY = now.getFullYear();

    let totColl = 0;
    let totPend = 0;
    let monthColl = 0;
    let monthPend = 0;

    activeRents.forEach((r: any) => {
      const paid = Number(r.paidAmount || 0);
      const rem = Number(r.remainingAmount || 0);
      totColl += paid;
      totPend += rem;

      if (r.billingPeriodStart) {
        const d = new Date(r.billingPeriodStart);
        if (d.getMonth() === currM && d.getFullYear() === currY) {
          monthColl += paid;
          monthPend += rem;
        }
      }
    });

    return {
      totalCollected: totColl,
      totalPending: totPend,
      thisMonthCollected: monthColl,
      thisMonthPending: monthPend,
    };
  }, [q.data]);

  const collectedTotal = totalCollected;
  const pendingTotal = totalPending;

  // Filter counts
  const allCount = groupedRents.length;
  const paidCount = groupedRents.filter((g) => g.status === "PAID").length;
  const partialCount = groupedRents.filter((g) => g.status === "PARTIAL").length;
  const dueCount = groupedRents.filter((g) => g.status === "DUE").length;

  // Security deposit pending count & total
  const { totalDepositPending, depositDueCount } = useMemo(() => {
    let depPend = 0;
    let count = 0;
    groupedRents.forEach((g: any) => {
      const mem = g.member || {};
      if (mem.securityDepositStatus === "PENDING" && Number(mem.securityDepositAmount || 0) > 0) {
        depPend += Number(mem.securityDepositAmount || 0);
        count++;
      }
    });
    return { totalDepositPending: depPend, depositDueCount: count };
  }, [groupedRents]);

  // Filtered list
  const filteredRents = groupedRents.filter((g) => {
    if (statusFilter === "ALL") return true;
    if (statusFilter === "PAID") return g.status === "PAID";
    if (statusFilter === "PARTIAL") return g.status === "PARTIAL";
    if (statusFilter === "DUE") return g.status === "DUE";
    if (statusFilter === "DEPOSIT_DUE") {
      const mem = g.member || {};
      return mem.securityDepositStatus === "PENDING" && Number(mem.securityDepositAmount || 0) > 0;
    }
    return true;
  });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter]);

  const totalFiltered = filteredRents.length;
  const totalPages = Math.ceil(totalFiltered / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;

  const paginatedRents = useMemo(() => {
    return filteredRents.slice(startIndex, endIndex);
  }, [filteredRents, startIndex, endIndex]);

  // Trigger spin animation and update status
  const handleRefresh = async () => {
    spinValue.setValue(0);
    Animated.timing(spinValue, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();

    try {
      await q.refetch();
      setRefreshCaption("Last updated just now");
    } catch (e) {
      toast.show(getApiErrorMessage(e, "Unable to refresh rent data."), "error");
    }
  };

  // Interpolation for refresh spin
  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  // WhatsApp Alert Button Handler - Directly send message with pre-selected breakdown template in default language
  const triggerWhatsAppReminder = (g: any) => {
    const member = g.member || {};
    const memberName = member.name || "Member";
    const phone = member.whatsappNumber || member.phone || "";

    if (!phone) {
      toast.show(`No phone or WhatsApp number registered for ${memberName}`, "error");
      return;
    }

    const cleanPhone = phone.replace(/\D/g, "");
    const formattedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

    const lang = defaultLanguage || "en";
    const breakdownTemplate = savedTemplates[lang]?.detailed || DEFAULT_TEMPLATES[lang].detailed;

    const roomNumber = member.roomId && typeof member.roomId === "object" ? member.roomId.roomNumber : "";
    const dueAmountNum = Number(g.totalRemainingAmount || 0);
    const amountStr = `₹${dueAmountNum.toLocaleString("en-IN")}`;
    const roomStr = roomNumber
      ? lang === "hi"
        ? `कमरा ${roomNumber}`
        : `Room ${roomNumber}`
      : lang === "hi"
      ? "आपके कमरे"
      : "your room";

    const unpaidCycles = (g.cycles || []).filter(
      (c: any) => c.status !== "PAID" && Number(c.remainingAmount || 0) > 0
    );
    const breakdownStr = formatCyclesBreakdown(unpaidCycles, lang, amountStr);

    const message = resolveWhatsAppMessage(breakdownTemplate, {
      name: memberName,
      pg_name: selectedPgName || user?.name || "PG Quick",
      amount: amountStr,
      room: roomStr,
      breakdown: breakdownStr,
    });

    const appUrl = `whatsapp://send?phone=${formattedPhone}&text=${encodeURIComponent(message)}`;
    const webUrl = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;

    Linking.canOpenURL(appUrl)
      .then((supported) => {
        if (supported) {
          return Linking.openURL(appUrl);
        } else {
          return Linking.openURL(webUrl);
        }
      })
      .catch(() => {
        Linking.openURL(webUrl);
      });

    toast.show(
      `Dispatched alert to ${memberName} (${lang === "hi" ? "Hindi" : "English"})`,
      "success"
    );
  };

  if (q.isPending) return <LoadingState label="Loading rent records…" />;
  if (q.isError) {
    return (
      <ErrorState
        message="Unable to load rent records."
        onRetry={() => void q.refetch()}
      />
    );
  }

  return (
    <View className="flex-1 bg-bone" style={{ paddingTop: insets.top }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: (insets.bottom > 0 ? insets.bottom : 12) + 88,
        }}
        refreshControl={
          <RefreshControl
            refreshing={swipeRefreshing}
            onRefresh={onSwipeRefresh}
            colors={["#2563EB"]}
            tintColor="#2563EB"
          />
        }
      >
        {/* Title Top Bar */}
        <View className="mb-4 mt-4">
          <Text className="font-fraunces font-bold text-3xl text-ink-dark">Rent</Text>
          <Text className="font-inter text-xs text-ink-soft mt-1">Track collections across all members</Text>
        </View>

        {/* Refresh Action */}
        <View className="mb-1">
          <Pressable
            onPress={handleRefresh}
            className="w-full flex-row items-center justify-center gap-2 bg-white border border-line rounded-[13px] py-3.5 shadow-sm active:opacity-90"
          >
            <Animated.View style={{ transform: [{ rotate: spin }] }}>
              <Ionicons name="refresh" size={15} color="#A9782E" />
            </Animated.View>
            <Text className="font-inter font-bold text-ink-dark text-xs">
              {q.isFetching ? "Refreshing..." : "Refresh data"}
            </Text>
          </Pressable>
          <Text className="text-center font-inter text-[10px] text-[#8A8776] mt-2 mb-4 font-medium">
            {refreshCaption}
          </Text>
        </View>

        {/* 4 Summary Cards Grid */}
        <View className="mb-3.5 gap-2.5">
          {/* Row 1: All-Time Totals */}
          <View className="flex-row gap-2.5">
            {/* Total Collected */}
            <View className="flex-1 bg-white border border-line rounded-[16px] p-3 relative overflow-hidden shadow-sm">
              <View className="absolute left-0 top-0 bottom-0 w-1 bg-sage" />
              <View className="flex-row items-center gap-1.5 mb-1">
                <Ionicons name="checkmark-circle-outline" size={13} color="#3F6B52" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  className="font-inter text-[10px] font-bold text-[#8A8776] uppercase tracking-tight flex-1"
                >
                  Total Collected
                </Text>
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                className="font-plex font-bold text-lg text-ink-dark"
              >
                ₹{totalCollected.toLocaleString("en-IN")}
              </Text>
              <Text numberOfLines={1} className="font-inter text-[10px] text-ink-soft mt-0.5">All time total</Text>
            </View>

            {/* Total Pending */}
            <View className="flex-1 bg-white border border-line rounded-[16px] p-3 relative overflow-hidden shadow-sm">
              <View className="absolute left-0 top-0 bottom-0 w-1 bg-rose" />
              <View className="flex-row items-center gap-1.5 mb-1">
                <Ionicons name="alert-circle-outline" size={13} color="#DC2626" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  className="font-inter text-[10px] font-bold text-[#8A8776] uppercase tracking-tight flex-1"
                >
                  Total Pending
                </Text>
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                className="font-plex font-bold text-lg text-ink-dark"
              >
                ₹{totalPending.toLocaleString("en-IN")}
              </Text>
              <Text numberOfLines={1} className="font-inter text-[10px] text-ink-soft mt-0.5">All time pending</Text>
            </View>
          </View>

          {/* Row 2: This Month */}
          <View className="flex-row gap-2.5">
            {/* Month Collected */}
            <View className="flex-1 bg-white border border-line rounded-[16px] p-3 relative overflow-hidden shadow-sm">
              <View className="absolute left-0 top-0 bottom-0 w-1 bg-brass" />
              <View className="flex-row items-center gap-1.5 mb-1">
                <Ionicons name="calendar-outline" size={13} color="#A9782E" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  className="font-inter text-[10px] font-bold text-[#8A8776] uppercase tracking-tight flex-1"
                >
                  Month Coll.
                </Text>
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                className="font-plex font-bold text-lg text-ink-dark"
              >
                ₹{thisMonthCollected.toLocaleString("en-IN")}
              </Text>
              <Text numberOfLines={1} className="font-inter text-[10px] text-ink-soft mt-0.5">Current month</Text>
            </View>

            {/* Month Pending */}
            <View className="flex-1 bg-white border border-line rounded-[16px] p-3 relative overflow-hidden shadow-sm">
              <View className="absolute left-0 top-0 bottom-0 w-1 bg-amber" />
              <View className="flex-row items-center gap-1.5 mb-1">
                <Ionicons name="time-outline" size={13} color="#D97706" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  className="font-inter text-[10px] font-bold text-[#8A8776] uppercase tracking-tight flex-1"
                >
                  Month Pending
                </Text>
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                className="font-plex font-bold text-lg text-ink-dark"
              >
                ₹{thisMonthPending.toLocaleString("en-IN")}
              </Text>
              <Text numberOfLines={1} className="font-inter text-[10px] text-ink-soft mt-0.5">Current month</Text>
            </View>
          </View>
        </View>

        {/* Security Deposit Pending Banner */}
        {depositDueCount > 0 && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setStatusFilter((prev) => (prev === "DEPOSIT_DUE" ? "ALL" : "DEPOSIT_DUE"))}
            className={`mb-4 rounded-[16px] p-3.5 flex-row items-center justify-between border shadow-sm ${
              statusFilter === "DEPOSIT_DUE"
                ? "bg-amber border-amber"
                : "bg-amber-soft border-amber/30"
            }`}
          >
            <View className="flex-row items-center gap-2.5 flex-1 mr-2">
              <View className={`w-8 h-8 rounded-full items-center justify-center ${
                statusFilter === "DEPOSIT_DUE" ? "bg-white/20" : "bg-amber/15"
              }`}>
                <Ionicons
                  name="shield-outline"
                  size={16}
                  color={statusFilter === "DEPOSIT_DUE" ? "#FFFFFF" : "#D97706"}
                />
              </View>
              <View className="flex-1">
                <View className="flex-row items-center gap-1.5 flex-wrap">
                  <Text
                    className={`font-inter font-bold text-xs ${
                      statusFilter === "DEPOSIT_DUE" ? "text-white" : "text-ink-dark"
                    }`}
                    numberOfLines={1}
                  >
                    Security Deposits Due
                  </Text>
                  <View className={`px-2 py-0.5 rounded-full ${
                    statusFilter === "DEPOSIT_DUE" ? "bg-white/20" : "bg-amber"
                  }`}>
                    <Text className="font-inter font-bold text-[9px] text-white uppercase tracking-wider">
                      {depositDueCount} {depositDueCount === 1 ? "Member" : "Members"}
                    </Text>
                  </View>
                </View>
                <Text
                  className={`font-inter text-[11px] mt-0.5 ${
                    statusFilter === "DEPOSIT_DUE" ? "text-white/80" : "text-ink-soft"
                  }`}
                  numberOfLines={1}
                >
                  ₹{totalDepositPending.toLocaleString("en-IN")} total deposit due · {statusFilter === "DEPOSIT_DUE" ? "Showing filtered members" : "Tap to filter"}
                </Text>
              </View>
            </View>
            <Ionicons
              name={statusFilter === "DEPOSIT_DUE" ? "checkmark-circle" : "chevron-forward"}
              size={16}
              color={statusFilter === "DEPOSIT_DUE" ? "#FFFFFF" : "#D97706"}
            />
          </TouchableOpacity>
        )}

        {/* Filters */}
        <View className="mb-4">
          <Text className="font-inter font-bold text-[10px] text-[#A3A092] uppercase tracking-wider mb-2 ml-0.5">Filter by status</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="flex-row gap-2 pb-1"
          >
            {/* All */}
            <Pressable
              onPress={() => setStatusFilter("ALL")}
              className={`px-4 py-2 rounded-full border ${
                statusFilter === "ALL"
                  ? "bg-ink-dark border-ink-dark"
                  : "bg-white border-line"
              }`}
            >
              <Text className={`font-inter font-semibold text-xs ${statusFilter === "ALL" ? "text-white" : "text-ink-soft"}`}>
                All · {allCount}
              </Text>
            </Pressable>

            {/* Paid */}
            <Pressable
              onPress={() => setStatusFilter("PAID")}
              className={`px-4 py-2 rounded-full border ${
                statusFilter === "PAID"
                  ? "bg-sage border-sage"
                  : "bg-white border-line"
              }`}
            >
              <Text className={`font-inter font-semibold text-xs ${statusFilter === "PAID" ? "text-white" : "text-ink-soft"}`}>
                Paid · {paidCount}
              </Text>
            </Pressable>

            {/* Partial */}
            <Pressable
              onPress={() => setStatusFilter("PARTIAL")}
              className={`px-4 py-2 rounded-full border ${
                statusFilter === "PARTIAL"
                  ? "bg-amber border-amber"
                  : "bg-white border-line"
              }`}
            >
              <Text className={`font-inter font-semibold text-xs ${statusFilter === "PARTIAL" ? "text-white" : "text-ink-soft"}`}>
                Partial · {partialCount}
              </Text>
            </Pressable>

            {/* Due */}
            <Pressable
              onPress={() => setStatusFilter("DUE")}
              className={`px-4 py-2 rounded-full border ${
                statusFilter === "DUE"
                  ? "bg-rose border-rose"
                  : "bg-white border-line"
              }`}
            >
              <Text className={`font-inter font-semibold text-xs ${statusFilter === "DUE" ? "text-white" : "text-ink-soft"}`}>
                Due · {dueCount}
              </Text>
            </Pressable>

            {/* Deposit Due filter chip */}
            {depositDueCount > 0 && (
              <Pressable
                onPress={() => setStatusFilter("DEPOSIT_DUE")}
                className={`px-3.5 py-2 rounded-full border flex-row items-center gap-1.5 ${
                  statusFilter === "DEPOSIT_DUE"
                    ? "bg-amber border-amber"
                    : "bg-amber-soft border-amber/30"
                }`}
              >
                <Ionicons
                  name="shield-outline"
                  size={12}
                  color={statusFilter === "DEPOSIT_DUE" ? "#FFFFFF" : "#D97706"}
                />
                <Text
                  className={`font-inter font-semibold text-xs ${
                    statusFilter === "DEPOSIT_DUE" ? "text-white" : "text-amber"
                  }`}
                >
                  Deposit Due · {depositDueCount}
                </Text>
              </Pressable>
            )}
          </ScrollView>
        </View>

        {/* Member Rent List */}
        {groupedRents.length === 0 ? (
          <View
            style={{
              paddingVertical: 40,
              paddingHorizontal: 16,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#FFFFFF",
              borderWidth: 1,
              borderColor: "#E6E3DC",
              borderRadius: 20,
              shadowColor: "#14182A",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.04,
              shadowRadius: 10,
              elevation: 2,
            }}
          >
            <Ionicons name="card-outline" size={40} color="#8A8776" style={{ opacity: 0.6, marginBottom: 8 }} />
            <Text
              style={{
                fontFamily: "System",
                fontSize: 14,
                color: "#3C4257",
                textAlign: "center",
                marginBottom: 16,
              }}
            >
              No current rent records. Rent cycles are created per member.
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/pg-owner/(tabs)/members")}
              activeOpacity={0.7}
              style={{
                backgroundColor: "#A9782E",
                paddingHorizontal: 24,
                paddingVertical: 12,
                borderRadius: 12,
              }}
            >
              <Text style={{ color: "#FFFFFF", fontFamily: "System", fontWeight: "700", fontSize: 12 }}>
                View members
              </Text>
            </TouchableOpacity>
          </View>
        ) : filteredRents.length === 0 ? (
          <View
            style={{
              paddingVertical: 40,
              paddingHorizontal: 16,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#FFFFFF",
              borderWidth: 1,
              borderColor: "#E6E3DC",
              borderRadius: 20,
              shadowColor: "#14182A",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.04,
              shadowRadius: 10,
              elevation: 2,
            }}
          >
            <Text
              style={{
                fontFamily: "System",
                fontSize: 14,
                color: "#8A8776",
                textAlign: "center",
              }}
            >
              No members match this filter criteria.
            </Text>
          </View>
        ) : (
          paginatedRents.map((g: any) => {
            const member = g.member;
            const memberName = member.name || "Member";

            // Initials
            const initials = memberName
              .split(" ")
              .map((n: string) => n[0])
              .join("")
              .toUpperCase()
              .slice(0, 2);

            // Avatar Color based on name hash
            let avatarBg = "bg-ink-dark";
            const firstChar = memberName ? memberName[0].toUpperCase() : "A";
            if (firstChar >= "A" && firstChar <= "H") {
              avatarBg = "bg-brass";
            } else if (firstChar >= "I" && firstChar <= "P") {
              avatarBg = "bg-sage";
            }

            const roomNumber = member.roomId && typeof member.roomId === "object" ? member.roomId.roomNumber : "";
            const roomText = roomNumber ? `Room ${roomNumber}` : "No Room";

            const rentStatus = g.status;
            const remainingAmount = g.totalRemainingAmount;
            const rentAmount = g.totalRentAmount;

            // Status chip styles
            let statusText = "Due";
            let badgeBg = "bg-rose-soft border-rose/10";
            let badgeText = "text-rose";

            if (rentStatus === "PAID") {
              statusText = "Paid";
              badgeBg = "bg-sage-soft border-sage/10";
              badgeText = "text-sage";
            } else if (rentStatus === "PARTIAL") {
              statusText = "Partial";
              badgeBg = "bg-amber-soft border-amber/10";
              badgeText = "text-amber";
            }

            const isPaid = rentStatus === "PAID";

            return (
              <Pressable
                key={g.memberId}
                onPress={() => router.push(`/pg-owner/members/${g.memberId}/rent`)}
                className="bg-white rounded-[20px] border border-line p-5 mb-4 shadow-sm active:opacity-95"
              >
                {/* Top Section */}
                <View className="flex-row items-center justify-between mb-4">
                  <View className="flex-row items-center gap-3 flex-1 mr-2">
                    {member.photo ? (
                      <Image
                        source={{ uri: member.photo }}
                        className="w-10 h-10 rounded-[12px] border border-line"
                      />
                    ) : (
                      <View className={`w-10 h-10 rounded-[12px] ${avatarBg} items-center justify-center`}>
                        <Text className="font-fraunces text-white font-bold text-sm">{initials}</Text>
                      </View>
                    )}
                    <View className="flex-1">
                      <Text className="font-inter font-bold text-ink-dark text-sm" numberOfLines={1}>{memberName}</Text>
                      <Text className="font-inter text-xs text-ink-soft mt-0.5" numberOfLines={1}>{roomText}</Text>
                    </View>
                  </View>
                  <View className="flex-row items-center gap-1.5 flex-wrap justify-end">
                    {member.securityDepositStatus === "PENDING" && Number(member.securityDepositAmount || 0) > 0 && (
                      <View className="px-2 py-0.5 rounded-full border bg-amber-soft border-amber/20 flex-row items-center gap-1">
                        <Ionicons name="shield-outline" size={10} color="#D97706" />
                        <Text numberOfLines={1} className="font-inter font-bold text-[9px] uppercase tracking-tight text-amber">
                          Deposit Due: ₹{Number(member.securityDepositAmount).toLocaleString("en-IN")}
                        </Text>
                      </View>
                    )}
                    <View className={`px-2.5 py-0.5 rounded-full border ${badgeBg}`}>
                      <Text numberOfLines={1} className={`font-inter font-bold text-[10px] uppercase tracking-tight ${badgeText}`}>
                        {statusText}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Details Section */}
                <View className="border-t border-line pt-3 flex-row justify-between items-center">
                  <View>
                    <Text className="font-inter text-[10px] font-bold text-[#8A8776] uppercase tracking-wider">Rent</Text>
                    <Text className="font-plex text-ink-dark font-semibold text-sm mt-1">
                      ₹{(member.rentAmount || 0).toLocaleString("en-IN")}
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="font-inter text-[10px] font-bold text-[#8A8776] uppercase tracking-wider">Total Pending</Text>
                    <Text className={`font-plex font-semibold text-sm mt-1 ${remainingAmount > 0 ? "text-rose" : "text-sage"}`}>
                      ₹{remainingAmount.toLocaleString("en-IN")}
                    </Text>
                  </View>
                </View>

                {/* Security Deposit Status */}
                {(securityDepositEnabled || Number(member.securityDepositAmount || 0) > 0) && (
                  <View
                    className={`mt-3 px-3 py-2.5 rounded-xl border flex-row items-center justify-between ${
                      member.securityDepositStatus === "PAID"
                        ? "bg-sage-soft/60 border-sage/20"
                        : "bg-amber-soft/60 border-amber/20"
                    }`}
                  >
                    <View className="flex-row items-center gap-1.5 flex-1 mr-2">
                      <Ionicons
                        name={member.securityDepositStatus === "PAID" ? "shield-checkmark-outline" : "shield-outline"}
                        size={14}
                        color={member.securityDepositStatus === "PAID" ? "#16A34A" : "#D97706"}
                      />
                      <View>
                        <Text
                          className={`font-inter text-xs font-semibold ${
                            member.securityDepositStatus === "PAID" ? "text-sage" : "text-amber"
                          }`}
                        >
                          Deposit: {member.securityDepositStatus === "PAID" ? "Paid" : "Due"}
                        </Text>
                        <Text
                          className={`font-plex font-bold text-xs ${
                            member.securityDepositStatus === "PAID" ? "text-sage" : "text-amber"
                          }`}
                        >
                          ₹{Number(member.securityDepositAmount || 0).toLocaleString("en-IN")}
                        </Text>
                      </View>
                    </View>

                    {member.securityDepositStatus !== "PAID" && Number(member.securityDepositAmount || 0) > 0 && (
                      <TouchableOpacity
                        delayPressIn={0}
                        onPress={(e) => {
                          e.stopPropagation();
                          setDepositModalMember({
                            _id: g.memberId,
                            name: memberName,
                            roomNumber,
                            securityDepositAmount: Number(member.securityDepositAmount || 0),
                            phone: member.phone,
                          });
                        }}
                        activeOpacity={0.8}
                        className="bg-amber px-3 py-1.5 rounded-lg flex-row items-center gap-1 shadow-sm"
                      >
                        <Ionicons name="cash-outline" size={13} color="#FFFFFF" />
                        <Text className="font-inter font-bold text-white text-[11px]">Collect</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                {/* Actions Section */}
                <View className="flex-row gap-3 mt-4">
                  {isPaid ? (
                    <View className="flex-1 bg-sage-soft rounded-[12px] py-3 items-center justify-center border border-sage/5">
                      <Text className="text-sage font-inter font-bold text-xs">Fully paid</Text>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => setRecordPaymentMemberId(g.memberId)}
                      className="flex-1 bg-ink-dark rounded-[12px] py-3 items-center justify-center active:opacity-90"
                    >
                      <Text className="text-white font-inter font-bold text-xs">Record payment</Text>
                    </Pressable>
                  )}

                  {!isPaid && (
                    <Pressable
                      onPress={() => triggerWhatsAppReminder(g)}
                      className="w-11 h-11 rounded-[12px] bg-wa-soft items-center justify-center active:opacity-80"
                    >
                      <Ionicons name="logo-whatsapp" size={20} color="#2F7A4D" />
                    </Pressable>
                  )}
                </View>
              </Pressable>
            );
          })
        )}

        {/* Pagination Bar */}
        {totalFiltered > 0 && (
          <View className="mt-2 mb-4 p-3.5 bg-white border border-line rounded-[16px] flex-row items-center justify-between shadow-sm">
            <Text className="font-inter text-xs text-ink-soft font-bold">
              Showing {startIndex + 1}-{Math.min(endIndex, totalFiltered)} of {totalFiltered}
            </Text>
            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                activeOpacity={0.6}
                className="w-8 h-8 rounded-lg border border-line bg-bone items-center justify-center active:bg-[#E6E3DC] disabled:opacity-35"
              >
                <Text className="font-inter font-bold text-ink-dark text-sm">‹</Text>
              </TouchableOpacity>
              <Text className="font-plex text-xs font-bold text-ink-dark px-1">
                {currentPage} / {totalPages}
              </Text>
              <TouchableOpacity
                onPress={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                activeOpacity={0.6}
                className="w-8 h-8 rounded-lg border border-line bg-bone items-center justify-center active:bg-[#E6E3DC] disabled:opacity-35"
              >
                <Text className="font-inter font-bold text-ink-dark text-sm">›</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {recordPaymentMemberId && (
        <RecordPaymentModal
          memberId={recordPaymentMemberId}
          onClose={() => setRecordPaymentMemberId(null)}
          onSuccess={() => {
            setRecordPaymentMemberId(null);
            void q.refetch();
          }}
        />
      )}

      <WhatsAppEditModal
        visible={!!whatsappMember}
        onClose={() => setWhatsappMember(null)}
        member={whatsappMember}
        pgName={selectedPgName}
      />

      <SecurityDepositPayModal
        visible={!!depositModalMember}
        onClose={() => setDepositModalMember(null)}
        member={depositModalMember}
        onSuccess={() => {
          setDepositModalMember(null);
          void q.refetch();
        }}
      />
    </View>
  );
}

function RecordPaymentModal({
  memberId,
  onClose,
  onSuccess,
}: {
  memberId: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const memberQuery = useMember(memberId);
  const rentsQuery = useMemberRent(memberId);
  const addPaymentMutation = useAddRentPayment();
  const toast = useToast();

  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "UPI">("CASH");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const sortedCycles = useMemo(() => {
    return Array.isArray(rentsQuery.data)
      ? [...rentsQuery.data].sort(
          (a, b) =>
            new Date(b.billingPeriodStart).getTime() -
            new Date(a.billingPeriodStart).getTime()
        )
      : [];
  }, [rentsQuery.data]);

  // Default selection to oldest unpaid month or latest if all paid
  useEffect(() => {
    if (sortedCycles.length > 0 && !selectedCycleId) {
      const oldestUnpaid = [...sortedCycles]
        .reverse()
        .find((c: any) => c.status !== "PAID" && c.remainingAmount > 0);
      setSelectedCycleId(oldestUnpaid?._id || sortedCycles[0]?._id);
    }
  }, [sortedCycles, selectedCycleId]);

  const selectedCycle = useMemo(() => {
    return sortedCycles.find((c: any) => c._id === selectedCycleId);
  }, [sortedCycles, selectedCycleId]);

  // Prefill amount when cycle changes
  useEffect(() => {
    if (selectedCycle) {
      setAmount(String(selectedCycle.remainingAmount));
    }
  }, [selectedCycle]);

  if (memberQuery.isPending || rentsQuery.isPending) {
    return (
      <Modal visible transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/40">
          <View className="bg-white rounded-t-[32px] p-6 items-center justify-center min-h-[500px]">
            <ActivityIndicator size="large" color="#A9782E" />
            <Text className="font-inter text-xs text-[#8A8776] mt-3">Loading details...</Text>
          </View>
        </View>
      </Modal>
    );
  }

  if (memberQuery.isError || !memberQuery.data) {
    return (
      <Modal visible transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/40">
          <View className="bg-white rounded-t-[32px] p-6 items-center justify-center min-h-[300px]">
            <Text className="font-inter text-xs text-rose mb-4">Failed to load member info.</Text>
            <TouchableOpacity onPress={onClose} className="bg-ink-dark px-4 py-2 rounded-xl">
              <Text className="text-white font-inter font-bold text-xs">Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  const member = memberQuery.data;

  const handleSubmit = async () => {
    setError("");
    if (!selectedCycleId) {
      setError("Please select a billing cycle month.");
      return;
    }

    const numericAmount = Number(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setError("Please enter a valid amount greater than 0.");
      return;
    }

    const outstanding = selectedCycle?.remainingAmount || 0;
    if (numericAmount > outstanding) {
      setError(`Maximum payable amount is ₹${outstanding.toLocaleString("en-IN")}`);
      return;
    }

    setIsSubmitting(true);
    try {
      await addPaymentMutation.mutateAsync({
        rentId: selectedCycleId,
        input: {
          amount: numericAmount,
          paymentMethod,
          note: note || undefined,
        },
      });
toast.show("Rent payment recorded successfully.", "success");
      onSuccess();
    } catch (e) {
      setError(getApiErrorMessage(e, "Unable to record payment."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent={true} onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        {/* Backdrop overlay - clickable to dismiss */}
        <Pressable style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} className="bg-black/40" onPress={onClose} />

        {/* Modal card content sheet */}
        <View style={{ width: "100%" }} className="bg-white rounded-t-[32px] border-t border-line pb-8 max-h-[75%]">
          {/* Header */}
          <View className="flex-row justify-between items-center px-6 pt-5 pb-3 border-b border-line/40">
            <View>
              <Text className="font-fraunces font-bold text-xl text-ink-dark">Record Payment</Text>
              <Text className="font-inter text-[11px] text-ink-soft mt-0.5">
                For {member.name} (Room {member.roomId && typeof member.roomId === "object" ? (member.roomId as any).roomNumber : "—"})
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              className="w-8 h-8 rounded-full bg-bone items-center justify-center border border-line"
            >
              <Ionicons name="close" size={18} color="#14182A" />
            </TouchableOpacity>
          </View>

          <ScrollView style={{ flexShrink: 1 }} className="px-6 py-4" keyboardShouldPersistTaps="handled">
            {/* Select Billing Month */}
            <View className="mb-4">
              <Text className="font-inter font-bold text-[10px] text-[#A3A092] uppercase tracking-wider mb-2 ml-0.5">
                Select Billing Month
              </Text>
              {sortedCycles.length === 0 ? (
                <Text className="font-inter text-slate text-xs italic bg-bone border border-line rounded-xl p-3">
                  No active billing cycles found.
                </Text>
              ) : (
                sortedCycles.map((c: any) => {
                  const isSelected = selectedCycleId === c._id;
                  const cycleMonth = new Date(c.billingPeriodStart).toLocaleDateString(undefined, { month: "long", year: "numeric" });
                  const isPaid = c.status === "PAID";

                  return (
                    <Pressable
                      key={c._id}
                      disabled={isPaid}
                      onPress={() => {
                        setSelectedCycleId(c._id);
                        setError("");
                      }}
                      className={`rounded-xl border p-3 mb-1.5 flex-row justify-between items-center ${
                        isSelected
                          ? "border-brass bg-amber-soft/20"
                          : isPaid
                            ? "border-line opacity-50 bg-[#F5F4F0]"
                            : "border-line bg-white active:bg-bone"
                      }`}
                    >
                      <View className="flex-row items-center gap-2.5">
                        <Ionicons
                          name={isSelected ? "checkbox" : isPaid ? "checkmark-circle" : "square-outline"}
                          size={18}
                          color={isSelected ? "#A9782E" : isPaid ? "#2F7A4D" : "#8A8776"}
                        />
                        <View>
                          <Text className="font-inter font-bold text-ink-dark text-xs">{cycleMonth}</Text>
                          <Text className="font-inter text-[#8A8776] text-[10px] mt-0.5">
                            Rent: ₹{c.rentAmount} · Pending: ₹{c.remainingAmount}
                          </Text>
                        </View>
                      </View>
                      {isPaid && (
                        <View className="bg-sage-soft border border-sage/10 px-2 py-0.5 rounded-full">
                          <Text className="font-inter text-sage text-[8px] uppercase font-bold tracking-wider">Paid</Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })
              )}
            </View>

            {/* Amount Field */}
            <FormField
              label="Payment Amount (₹)"
              placeholder="e.g. 5000"
              value={amount}
              onChangeText={(t) => { setAmount(t); setError(""); }}
              keyboardType="numeric"
            />

            {/* Payment Method */}
            <Text className="font-inter font-bold text-[10px] uppercase tracking-wider text-ink-dark mb-2 ml-0.5">
              Payment Method
            </Text>
            <View className="flex-row gap-2 mb-4">
              <Choice
                label="Cash"
                selected={paymentMethod === "CASH"}
                onPress={() => setPaymentMethod("CASH")}
              />
              <Choice
                label="UPI / Online"
                selected={paymentMethod === "UPI"}
                onPress={() => setPaymentMethod("UPI")}
              />
            </View>

            {/* Notes */}
            <FormField
              label="Transaction Notes"
              placeholder="e.g. Paid first installment"
              multiline
              value={note}
              onChangeText={setNote}
            />

            {error ? (
              <Text className="font-inter text-rose font-bold text-xs mb-4 ml-0.5">{error}</Text>
            ) : null}

            {/* Actions */}
            <View className="flex-row gap-3 mt-2 mb-6">
              <TouchableOpacity
                onPress={onClose}
                className="flex-1 py-3.5 rounded-xl border border-line items-center justify-center bg-white active:bg-bone"
              >
                <Text className="text-ink-soft font-inter font-bold text-xs">Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleSubmit}
                disabled={isSubmitting || !selectedCycleId}
                className="flex-1 bg-brass py-3.5 rounded-xl items-center justify-center flex-row gap-1.5 active:opacity-90 shadow-sm"
              >
                {isSubmitting && <ActivityIndicator size="small" color="#fff" />}
                <Text className="text-white font-inter font-bold text-xs">Confirm Payment</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
