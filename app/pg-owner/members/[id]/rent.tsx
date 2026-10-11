import { Pressable, ScrollView, Text, View, TouchableOpacity, Image, Linking } from "react-native";
import { router, useLocalSearchParams, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LoadingState, ErrorState } from "../../../../src/components/common/ScreenState";
import { AppButton } from "../../../../src/components/ui/AppButton";
import { useMember } from "../../../../src/hooks/use-members";
import { useCreateRent, useMemberRent } from "../../../../src/hooks/use-rents";
import { getApiErrorMessage } from "../../../../src/utils/api-error";
import { formatPeriodDDMMYYYY } from "../../../../src/utils/date";
import { useState, useCallback, useMemo } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../../../src/auth/auth-context";
import WhatsAppEditModal from "../../../../src/components/whatsapp/WhatsAppEditModal";
import SecurityDepositPayModal from "../../../../src/components/members/SecurityDepositPayModal";

export default function MemberRentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { selectedPgName, selectedPgId, user } = useAuth();
  const m = useMember(id);
  const q = useMemberRent(id);
  const create = useCreateRent();
  const [error, setError] = useState("");
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const insets = useSafeAreaInsets();

  useFocusEffect(
    useCallback(() => {
      void q.refetch();
      void m.refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [q.refetch, m.refetch])
  );

  const sortedRents = useMemo(() => {
    if (!Array.isArray(q.data)) return [];

    let list = [...q.data];

    const joinDateStr = m.data?.joiningDate || m.data?.monthStartDate;
    if (joinDateStr) {
      const joinDate = new Date(joinDateStr);
      const startOfJoiningMonth = new Date(joinDate.getFullYear(), joinDate.getMonth(), 1).getTime();

      list = list.filter((r: any) => {
        if (!r.billingPeriodStart) return false;
        const cycleDate = new Date(r.billingPeriodStart).getTime();
        return cycleDate >= startOfJoiningMonth;
      });
    }

    return list.sort(
      (a, b) =>
        new Date(b.billingPeriodStart).getTime() - new Date(a.billingPeriodStart).getTime()
    );
  }, [q.data, m.data?.joiningDate, m.data?.monthStartDate]);

  const mainRents = useMemo(() => {
    return sortedRents.slice(0, 4);
  }, [sortedRents]);

  const totalOutstanding = useMemo(() => {
    return sortedRents.reduce((sum: number, r: any) => sum + (r.remainingAmount || 0), 0);
  }, [sortedRents]);

  const totalPaid = useMemo(() => {
    return sortedRents.reduce((sum: number, r: any) => sum + (r.paidAmount || 0), 0);
  }, [sortedRents]);

  if (m.isPending || q.isPending) return <LoadingState label="Loading rent cycles…" />;
  if (m.isError || !m.data) return <ErrorState message="Unable to load member." />;

  const member = m.data;
  const isCheckedOut = member.status === "CHECKED_OUT";

  const displayRoom =
    typeof member.roomId === "object" && member.roomId !== null && "roomNumber" in member.roomId
      ? (member.roomId as any).roomNumber
      : typeof member.room?.roomNumber === "string"
        ? member.room.roomNumber
        : typeof member.roomId === "string"
          ? member.roomId
          : "—";

  const initials = member.name
    ? member.name
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "M";

  // Avatar background color based on initials
  let avatarBg = "bg-ink-dark";
  const firstChar = member.name ? member.name[0].toUpperCase() : "A";
  if (firstChar >= "A" && firstChar <= "H") {
    avatarBg = "bg-brass";
  } else if (firstChar >= "I" && firstChar <= "P") {
    avatarBg = "bg-sage";
  }

  const handleCall = () => {
    if (member.phone) {
      void Linking.openURL(`tel:${member.phone}`);
    }
  };

  const handleWhatsApp = () => {
    setShowWhatsAppModal(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PAID":
        return { bg: "bg-sage-soft border-sage/10", text: "text-sage" };
      case "PARTIAL":
        return { bg: "bg-amber-soft border-amber/10", text: "text-amber" };
      default:
        return { bg: "bg-rose-soft border-rose/10", text: "text-rose" };
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-bone"
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: (insets.bottom > 0 ? insets.bottom : 0) + 40,
      }}
      keyboardShouldPersistTaps="handled"
    >
      {/* Member Details Header Card */}
      <View className="bg-white rounded-[24px] border border-line p-5 mb-5 shadow-sm items-center">
        {member.photo ? (
          <Image
            source={{ uri: member.photo }}
            className="w-16 h-16 rounded-full border border-line mb-3"
          />
        ) : (
          <View className={`w-16 h-16 rounded-full ${avatarBg} items-center justify-center mb-3`}>
            <Text className="font-fraunces text-white font-bold text-lg">{initials}</Text>
          </View>
        )}

        <Text className="font-fraunces font-bold text-xl text-ink-dark text-center tracking-tight" numberOfLines={1}>
          {member.name}
        </Text>

        <View className="flex-row items-center gap-1.5 mt-1 flex-wrap justify-center">
          <Ionicons name="bed-outline" size={13} color="#3C4257" />
          <Text className="font-inter font-semibold text-ink-soft text-xs">
            Room {displayRoom}
          </Text>
          <Text className="font-inter text-[#8A8776] text-xs">·</Text>
          <Text className="font-inter font-bold text-brass text-xs">
            ₹{member.rentAmount}/mo
          </Text>
          {member.securityDepositStatus === "PENDING" && Number(member.securityDepositAmount || 0) > 0 && (
            <>
              <Text className="font-inter text-[#8A8776] text-xs">·</Text>
              <View className="bg-amber-soft border border-amber/20 px-2 py-0.5 rounded-full flex-row items-center gap-1">
                <Ionicons name="shield-outline" size={10} color="#D97706" />
                <Text numberOfLines={1} className="font-inter font-bold text-[9px] uppercase tracking-tight text-amber">
                  Deposit Due: ₹{Number(member.securityDepositAmount).toLocaleString("en-IN")}
                </Text>
              </View>
            </>
          )}
        </View>

        {/* Call & WhatsApp Actions */}
        <View className="flex-row gap-3 mt-4 w-full border-t border-line/60 pt-4 justify-center">
          <TouchableOpacity
            onPress={handleCall}
            activeOpacity={0.7}
            className="flex-1 flex-row items-center justify-center gap-1.5 bg-bone py-2 rounded-xl border border-line"
          >
            <Ionicons name="call-outline" size={14} color="#14182A" />
            <Text className="font-inter font-bold text-ink-dark text-xs">Call</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleWhatsApp}
            activeOpacity={0.7}
            className="flex-1 flex-row items-center justify-center gap-1.5 bg-wa-soft py-2 rounded-xl border border-wa/10"
          >
            <Ionicons name="logo-whatsapp" size={14} color="#2F7A4D" />
            <Text className="font-inter font-bold text-wa text-xs">WhatsApp</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Global Summary Cards */}
      <View className="flex-row gap-3 mb-5">
        <View className="flex-1 bg-white border border-line rounded-[18px] p-4 relative overflow-hidden shadow-sm">
          <View className="absolute left-0 top-0 bottom-0 w-1 bg-sage" />
          <Text className="font-inter text-[9px] font-bold text-[#8A8776] uppercase tracking-wider mb-1">Total Paid</Text>
          <Text className="font-plex font-bold text-base text-ink-dark">
            ₹{totalPaid.toLocaleString("en-IN")}
          </Text>
        </View>
        <View className="flex-1 bg-white border border-line rounded-[18px] p-4 relative overflow-hidden shadow-sm">
          <View className="absolute left-0 top-0 bottom-0 w-1 bg-rose" />
          <Text className="font-inter text-[9px] font-bold text-[#8A8776] uppercase tracking-wider mb-1">Total Pending</Text>
          <Text className="font-plex font-bold text-base text-ink-dark">
            ₹{totalOutstanding.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      {/* One-time Security Deposit Card */}
      {(member.securityDepositAmount !== undefined && member.securityDepositAmount > 0) ? (
        <View className="bg-white rounded-[20px] border border-line p-4 mb-5 shadow-sm">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2.5 flex-1">
              <View className={`w-9 h-9 rounded-xl items-center justify-center ${
                member.securityDepositStatus === "PAID" ? "bg-[#3F6B52]/10" : "bg-amber-soft"
              }`}>
                <Ionicons
                  name={member.securityDepositStatus === "PAID" ? "shield-checkmark" : "shield-outline"}
                  size={18}
                  color={member.securityDepositStatus === "PAID" ? "#3F6B52" : "#D97706"}
                />
              </View>
              <View className="flex-1">
                <View className="flex-row items-center gap-1.5">
                  <Text className="font-inter font-bold text-xs text-ink-dark">
                    Security Deposit (One-time)
                  </Text>
                  <View className={`px-2 py-0.5 rounded-full ${
                    member.securityDepositStatus === "PAID" ? "bg-[#3F6B52]/10" : "bg-rose-soft"
                  }`}>
                    <Text className={`font-inter text-[9.5px] font-bold uppercase ${
                      member.securityDepositStatus === "PAID" ? "text-[#3F6B52]" : "text-rose"
                    }`}>
                      {member.securityDepositStatus === "PAID" ? "Paid" : "Due"}
                    </Text>
                  </View>
                </View>
                <Text className="font-inter text-[11px] text-ink-soft mt-0.5">
                  ₹{member.securityDepositAmount.toLocaleString("en-IN")} · {
                    member.securityDepositStatus === "PAID"
                      ? `${member.securityDepositPaidDate ? `Paid on ${new Date(member.securityDepositPaidDate).toLocaleDateString()}` : "Paid"} (${member.securityDepositPaymentMethod || "Cash"})`
                      : "One-time deposit due upon joining"
                  }
                </Text>
              </View>
            </View>

            {member.securityDepositStatus === "PENDING" && !isCheckedOut && (
              <TouchableOpacity
                delayPressIn={0}
                onPress={() => setShowDepositModal(true)}
                activeOpacity={0.8}
                className="bg-brass px-3.5 py-2 rounded-xl flex-row items-center gap-1.5 shadow-sm ml-2"
              >
                <Ionicons name="cash-outline" size={14} color="#FFFFFF" />
                <Text className="font-inter font-bold text-white text-xs">Collect</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      ) : null}

      {/* Record Outstanding Rent Button */}
      {totalOutstanding > 0 && (
        <View className="mb-5">
          <TouchableOpacity
            onPress={() => router.push(`/pg-owner/rent/payment?memberId=${id}`)}
            activeOpacity={0.8}
            className="w-full bg-brass py-3.5 rounded-[12px] items-center justify-center active:opacity-90 flex-row gap-2 shadow-sm"
          >
            <Ionicons name="card-outline" size={16} color="#fff" />
            <Text className="text-white font-inter font-bold text-xs">Record Rent Payment</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Billing Cycles Header */}
      <View className="mb-3.5 flex-row justify-between items-center">
        <Text className="font-inter font-bold text-[10px] text-[#8A8776] uppercase tracking-wider ml-0.5">
          Billing Cycles ({sortedRents.length})
        </Text>
        {sortedRents.length === 0 && !isCheckedOut && (
          <TouchableOpacity
            onPress={async () => {
              setError("");
              try {
                await create.mutateAsync(id);
                void q.refetch();
              } catch (e) {
                setError(getApiErrorMessage(e, "Failed to create rent cycle."));
              }
            }}
            disabled={create.isPending}
            className="bg-brass-soft px-3 py-1 rounded-lg border border-line active:bg-bone"
          >
            <Text className="text-brass font-inter font-bold text-[10.5px]">Create Cycle</Text>
          </TouchableOpacity>
        )}
      </View>

      {sortedRents.length === 0 ? (
        <View className="bg-white rounded-[24px] border border-line p-6 items-center shadow-sm">
          <Ionicons name="alert-circle-outline" size={30} color="#8A8776" style={{ opacity: 0.6 }} />
          <Text className="font-fraunces text-base text-ink-dark font-bold mt-2">No Rent Cycle Created</Text>
          <Text className="font-inter text-[#8A8776] text-xs text-center mt-1 mb-4">
            This member does not have any active billing cycles yet.
          </Text>
          {!isCheckedOut && (
            <AppButton
              title="Create First Rent Cycle"
              loading={create.isPending}
              onPress={async () => {
                setError("");
                try {
                  await create.mutateAsync(id);
                  void q.refetch();
                } catch (e) {
                  setError(getApiErrorMessage(e, "Failed to create rent cycle."));
                }
              }}
            />
          )}
        </View>
      ) : (
        <View>
          {mainRents.map((rent: any) => {
            const isPaid = rent.status === "PAID";
            const badge = getStatusBadge(rent.status);
            const cycleMonth = new Date(rent.billingPeriodStart).toLocaleDateString(undefined, { month: "long", year: "numeric" });
            const periodString = formatPeriodDDMMYYYY(rent.billingPeriodStart, rent.billingPeriodEnd);

            return (
              <Pressable
                key={rent._id}
                onPress={() => router.push(`/pg-owner/rent/${rent._id}?memberId=${id}`)}
                className="bg-white rounded-[24px] border border-line p-5 mb-4 shadow-sm active:opacity-95"
              >
                {/* Card Header */}
                <View className="flex-row justify-between items-center mb-3.5">
                  <View className="flex-row items-center gap-3">
                    <View className="bg-brass-soft/40 p-2.5 rounded-xl">
                      <Ionicons name="calendar" size={18} color="#A9782E" />
                    </View>
                    <View>
                      <Text className="font-fraunces font-bold text-ink-dark text-base">{cycleMonth}</Text>
                      <Text className="font-inter text-ink-soft text-[10px] mt-0.5">{periodString}</Text>
                    </View>
                  </View>

                  <View className={`px-2.5 py-0.5 rounded-full border ${badge.bg}`}>
                    <Text className={`font-inter font-bold text-[9px] uppercase tracking-wider ${badge.text}`}>
                      {rent.status === "PAID" ? "Paid" : rent.status === "PARTIAL" ? "Partial" : "Due"}
                    </Text>
                  </View>
                </View>

                {/* Card Details */}
                <View className="flex-row justify-between items-center py-2.5 border-t border-line/40">
                  <View>
                    <Text className="font-inter text-[10px] text-[#8A8776] uppercase tracking-wider">Rent Amount</Text>
                    <Text className="font-plex font-bold text-ink-dark text-sm mt-0.5">₹{rent.rentAmount}</Text>
                  </View>
                  <View className="items-end">
                    <Text className="font-inter text-[10px] text-[#8A8776] uppercase tracking-wider">Pending Balance</Text>
                    <Text className={`font-plex font-bold text-sm mt-0.5 ${rent.remainingAmount > 0 ? "text-rose" : "text-sage"}`}>
                      ₹{rent.remainingAmount}
                    </Text>
                  </View>
                </View>

                {/* Record Payment Button */}
                {!isPaid && (
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation();
                      router.push(`/pg-owner/rent/payment?memberId=${id}&rentId=${rent._id}`);
                    }}
                    activeOpacity={0.8}
                    className="mt-3.5 bg-ink-dark py-3 rounded-xl items-center justify-center active:opacity-90 shadow-sm flex-row gap-2"
                  >
                    <Ionicons name="card-outline" size={14} color="#FFF" />
                    <Text className="text-white font-inter font-bold text-xs">Record payment</Text>
                  </TouchableOpacity>
                )}
              </Pressable>
            );
          })}

          {sortedRents.length > 4 && (
            <TouchableOpacity
              onPress={() => router.push(`/pg-owner/members/${id}/rent-history`)}
              className="w-full py-3.5 bg-white border border-line rounded-[16px] items-center justify-center mt-2 shadow-sm active:bg-bone"
            >
              <Text className="text-brass font-inter font-bold text-xs">View All Cycles ({sortedRents.length})</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {error ? <Text className="font-inter text-rose font-bold text-xs mt-4 text-center">{error}</Text> : null}

      <WhatsAppEditModal
        visible={showWhatsAppModal}
        onClose={() => setShowWhatsAppModal(false)}
        member={{
          memberId: String(id),
          name: member.name || "Member",
          phone: member.phone,
          whatsappNumber: member.whatsappNumber || member.phone,
          roomNumber: displayRoom !== "—" ? String(displayRoom) : undefined,
          totalDue: totalOutstanding,
          cycles: sortedRents.filter((r: any) => r.status !== "PAID" && (r.remainingAmount || 0) > 0),
        }}
        pgName={selectedPgName}
        tenantId={selectedPgId || user?.tenantId}
      />

      <SecurityDepositPayModal
        visible={showDepositModal}
        onClose={() => setShowDepositModal(false)}
        member={{
          _id: member._id,
          name: member.name,
          roomNumber: typeof displayRoom === "string" ? displayRoom : String(displayRoom),
          securityDepositAmount: member.securityDepositAmount,
          phone: member.phone,
        }}
        onSuccess={() => {
          void m.refetch();
        }}
      />
    </ScrollView>
  );
}
