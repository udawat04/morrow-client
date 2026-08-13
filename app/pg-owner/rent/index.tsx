import { router } from "expo-router";
import { useState, useMemo, useRef } from "react";
import {
  Pressable,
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
} from "../../../src/hooks/use-rents";
import { getApiErrorMessage } from "../../../src/utils/api-error";
import { useToast } from "../../../src/components/ui/Toast";

type StatusFilter = "ALL" | "PAID" | "PARTIAL" | "DUE";

export default function RentScreen() {
  const q = useCurrentRents();
  const refresh = useRefreshRentStatuses();
  const addPaymentMutation = useAddRentPayment();
  const toast = useToast();

  // Animations & UI state
  const spinValue = useRef(new Animated.Value(0)).current;
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [refreshCaption, setRefreshCaption] = useState("Last updated just now");

  // Modal payment form state
  const [selectedRent, setSelectedRent] = useState<any | null>(null);
  const [amountStr, setAmountStr] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "UPI">("CASH");
  const [noteStr, setNoteStr] = useState("");
  const [modalError, setModalError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Trigger spin animation and update status
  const handleRefresh = async () => {
    spinValue.setValue(0);
    Animated.timing(spinValue, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();

    try {
      await refresh.mutateAsync();
      setRefreshCaption("Last updated just now");
    } catch (e) {
      toast.show(getApiErrorMessage(e, "Unable to refresh rent statuses."), "error");
    }
  };

  // Interpolation for refresh spin
  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  // Modal handlers
  const openRecordPaymentModal = (rent: any) => {
    setSelectedRent(rent);
    setAmountStr(String(rent.remainingAmount || 0));
    setPaymentMethod("CASH");
    setNoteStr("");
    setModalError("");
  };

  const closeModal = () => {
    setSelectedRent(null);
  };

  const submitPayment = async () => {
    if (!selectedRent) return;

    setModalError("");
    const amount = Number(amountStr);

    if (isNaN(amount) || amount <= 0) {
      setModalError("Amount must be greater than 0");
      return;
    }

    if (amount > selectedRent.remainingAmount) {
      setModalError(`Maximum payable amount is ₹${selectedRent.remainingAmount}`);
      return;
    }

    setIsSubmitting(true);
    try {
      await addPaymentMutation.mutateAsync({
        rentId: selectedRent._id,
        input: {
          amount,
          paymentMethod,
          note: noteStr.trim() || undefined,
        },
      });
      closeModal();
    } catch (e) {
      setModalError(getApiErrorMessage(e, "Unable to record payment."));
    } finally {
      setIsSubmitting(false);
    }
  };

  // WhatsApp Reminder handler
  const triggerWhatsAppReminder = (r: any) => {
    const member = r.memberId && typeof r.memberId === "object" ? r.memberId : {};
    const memberName = member.name || "Member";
    const phone = member.whatsappNumber || member.phone || "";

    if (!phone) {
      toast.show(`No phone or WhatsApp number registered for ${memberName}`, "error");
      return;
    }

    const cleanPhone = phone.replace(/\D/g, "");
    const formattedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

    const roomNumber = member.roomId && typeof member.roomId === "object" ? member.roomId.roomNumber : "";
    const roomText = roomNumber ? `Room ${roomNumber}` : "your room";
    const pendingAmount = Number(r.remainingAmount || 0).toLocaleString("en-IN");
    const rentAmount = Number(r.rentAmount || 0).toLocaleString("en-IN");

    const message = `Hi ${memberName}, this is a friendly reminder that your rent of ₹${rentAmount} for ${roomText} is pending. Remaining balance: ₹${pendingAmount}. Please pay via UPI or Cash. Thank you!`;

    const url = `whatsapp://send?phone=${formattedPhone}&text=${encodeURIComponent(message)}`;
    Linking.canOpenURL(url).then((supported) => {
      if (supported) {
        void Linking.openURL(url);
      } else {
        void Linking.openURL(`https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`);
      }
    });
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

  const rents = (Array.isArray(q.data) ? q.data : []).filter((r: any) => {
    const member = r.memberId && typeof r.memberId === "object" ? r.memberId : {};
    return member.status !== "CHECKED_OUT";
  });

  // Calculate totals
  const collectedTotal = rents.reduce((sum, r) => sum + (r.paidAmount || 0), 0);
  const pendingTotal = rents.reduce((sum, r) => sum + (r.remainingAmount || 0), 0);

  // Filter counts
  const allCount = rents.length;
  const paidCount = rents.filter((r) => r.status === "PAID").length;
  const partialCount = rents.filter((r) => r.status === "PARTIAL").length;
  const dueCount = rents.filter((r) => r.status === "PENDING" || r.status === "OVERDUE").length;

  // Filtered list
  const filteredRents = rents.filter((r) => {
    if (statusFilter === "ALL") return true;
    if (statusFilter === "PAID") return r.status === "PAID";
    if (statusFilter === "PARTIAL") return r.status === "PARTIAL";
    if (statusFilter === "DUE") return r.status === "PENDING" || r.status === "OVERDUE";
    return true;
  });

  // Modal details resolving
  const selectedRentMember = selectedRent?.memberId && typeof selectedRent.memberId === "object" ? selectedRent.memberId : {};
  const selectedRentMemberName = selectedRentMember.name || "Member";
  const selectedRentRoomNumber = selectedRentMember.roomId && typeof selectedRentMember.roomId === "object" ? selectedRentMember.roomId.roomNumber : "";
  const selectedRentRoomText = selectedRentRoomNumber ? `Room ${selectedRentRoomNumber}` : "No Room Assigned";

  return (
    <View className="flex-1 bg-bone">
      <ScrollView contentContainerClassName="p-5 pb-28">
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
              {refresh.isPending ? "Refreshing..." : "Refresh rent statuses"}
            </Text>
          </Pressable>
          <Text className="text-center font-inter text-[10px] text-[#8A8776] mt-2 mb-4 font-medium">
            {refreshCaption}
          </Text>
        </View>

        {/* Summary Cards */}
        <View className="flex-row gap-3 mb-5">
          {/* Collected */}
          <View className="flex-1 bg-white border border-line rounded-[16px] p-4 relative overflow-hidden shadow-sm">
            <View className="absolute left-0 top-0 bottom-0 w-1 bg-sage" />
            <Text className="font-inter text-[10px] font-bold text-[#8A8776] uppercase tracking-wider mb-1.5">Collected</Text>
            <Text className="font-plex font-semibold text-xl text-ink-dark">
              ₹{collectedTotal.toLocaleString("en-IN")}
            </Text>
          </View>
          {/* Pending */}
          <View className="flex-1 bg-white border border-line rounded-[16px] p-4 relative overflow-hidden shadow-sm">
            <View className="absolute left-0 top-0 bottom-0 w-1 bg-rose" />
            <Text className="font-inter text-[10px] font-bold text-[#8A8776] uppercase tracking-wider mb-1.5">Pending</Text>
            <Text className="font-plex font-semibold text-xl text-ink-dark">
              ₹{pendingTotal.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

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
          </ScrollView>
        </View>

        {/* Member Rent List */}
        {rents.length === 0 ? (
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
          filteredRents.map((r: any) => {
            const member = r.memberId && typeof r.memberId === "object" ? r.memberId : {};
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

            const rentStatus = typeof r?.status === "string" ? r.status : "PENDING";
            const remainingAmount = Number.isFinite(Number(r?.remainingAmount)) ? Number(r.remainingAmount) : 0;
            const rentAmount = Number.isFinite(Number(r?.rentAmount)) ? Number(r.rentAmount) : 0;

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
                key={r._id}
                onPress={() => router.push(`/pg-owner/rent/${r._id}`)}
                className="bg-white rounded-[20px] border border-line p-5 mb-4 shadow-sm active:opacity-95"
              >
                {/* Top Section */}
                <View className="flex-row items-center justify-between mb-4">
                  <View className="flex-row items-center gap-3">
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
                    <View>
                      <Text className="font-inter font-bold text-ink-dark text-sm">{memberName}</Text>
                      <Text className="font-inter text-xs text-ink-soft mt-0.5">{roomText}</Text>
                    </View>
                  </View>
                  <View className={`px-3 py-1 rounded-full border ${badgeBg}`}>
                    <Text className={`font-inter font-bold text-[10px] uppercase tracking-wider ${badgeText}`}>
                      {statusText}
                    </Text>
                  </View>
                </View>

                {/* Details Section */}
                <View className="border-t border-line pt-3 flex-row justify-between items-center">
                  <View>
                    <Text className="font-inter text-[10px] font-bold text-[#8A8776] uppercase tracking-wider">Rent amount</Text>
                    <Text className="font-plex text-ink-dark font-semibold text-sm mt-1">
                      ₹{rentAmount.toLocaleString("en-IN")}
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="font-inter text-[10px] font-bold text-[#8A8776] uppercase tracking-wider">Pending</Text>
                    <Text className={`font-plex font-semibold text-sm mt-1 ${remainingAmount > 0 ? "text-rose" : "text-sage"}`}>
                      ₹{remainingAmount.toLocaleString("en-IN")}
                    </Text>
                  </View>
                </View>

                {/* Actions Section */}
                <View className="flex-row gap-3 mt-4">
                  {isPaid ? (
                    <View className="flex-1 bg-sage-soft rounded-[12px] py-3 items-center justify-center border border-sage/5">
                      <Text className="text-sage font-inter font-bold text-xs">Fully paid</Text>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => openRecordPaymentModal(r)}
                      className="flex-1 bg-ink-dark rounded-[12px] py-3 items-center justify-center active:opacity-90"
                    >
                      <Text className="text-white font-inter font-bold text-xs">Record payment</Text>
                    </Pressable>
                  )}

                  {!isPaid && (
                    <Pressable
                      onPress={() => triggerWhatsAppReminder(r)}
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
      </ScrollView>

      {/* Bottom Sheet Record Payment Modal */}
      <Modal
        visible={!!selectedRent}
        transparent={true}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeModal}
      >
        <View className="flex-1 justify-end bg-black/50">
          <Pressable className="flex-1" onPress={closeModal} />
          <View className="bg-white rounded-t-[32px] p-6 pb-10 max-h-[85%] border-t border-line">
            {/* Modal Drag Handle */}
            <View className="w-9 h-1 bg-line rounded-full mx-auto mb-4" />

            {/* Modal Header */}
            <Text className="font-fraunces font-bold text-xl text-ink-dark">Record payment</Text>
            <Text className="font-inter text-xs text-ink-soft mt-1 mb-5">
              {selectedRentMemberName} · {selectedRentRoomText}
            </Text>

            {/* Amount Field */}
            <Text className="font-inter font-bold text-[10px] text-ink-dark uppercase tracking-wider mb-2 ml-0.5">
              Amount received (₹)
            </Text>
            <TextInput
              className="w-full border border-line rounded-[12px] p-3.5 text-base font-plex text-ink-dark bg-bone mb-4"
              keyboardType="numeric"
              value={amountStr}
              onChangeText={setAmountStr}
              placeholder="e.g. 5000"
              placeholderTextColor="#8A8776"
            />

            {/* Payment Method selector */}
            <Text className="font-inter font-bold text-[10px] text-ink-dark uppercase tracking-wider mb-2 ml-0.5">
              Payment method
            </Text>
            <View className="flex-row gap-2 mb-4">
              <Pressable
                onPress={() => setPaymentMethod("CASH")}
                className={`flex-1 py-3 rounded-[12px] border items-center justify-center ${
                  paymentMethod === "CASH"
                    ? "bg-ink-dark border-ink-dark"
                    : "bg-white border-line"
                }`}
              >
                <Text className={`font-inter font-bold text-xs ${paymentMethod === "CASH" ? "text-white" : "text-ink-soft"}`}>
                  Cash
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setPaymentMethod("UPI")}
                className={`flex-1 py-3 rounded-[12px] border items-center justify-center ${
                  paymentMethod === "UPI"
                    ? "bg-ink-dark border-ink-dark"
                    : "bg-white border-line"
                }`}
              >
                <Text className={`font-inter font-bold text-xs ${paymentMethod === "UPI" ? "text-white" : "text-ink-soft"}`}>
                  UPI / Online
                </Text>
              </Pressable>
            </View>

            {/* Note Field */}
            <Text className="font-inter font-bold text-[10px] text-ink-dark uppercase tracking-wider mb-2 ml-0.5">
              Transaction Notes
            </Text>
            <TextInput
              className="w-full border border-line rounded-[12px] p-3 text-xs font-inter text-ink-dark bg-bone mb-5"
              placeholder="e.g. Paid first installment"
              placeholderTextColor="#8A8776"
              value={noteStr}
              onChangeText={setNoteStr}
              multiline
              numberOfLines={2}
              style={{ textAlignVertical: "top" }}
            />

            {/* Error messaging */}
            {modalError ? (
              <Text className="font-inter text-xs text-rose font-semibold mb-4 ml-0.5">{modalError}</Text>
            ) : null}

            {/* Actions */}
            <Pressable
              onPress={submitPayment}
              disabled={isSubmitting}
              className="w-full bg-brass py-4 rounded-[12px] items-center justify-center mb-3 active:opacity-90 flex-row gap-2"
            >
              {isSubmitting && <ActivityIndicator size="small" color="#fff" />}
              <Text className="text-white font-inter font-bold text-sm">Save payment</Text>
            </Pressable>

            <Pressable onPress={closeModal} className="w-full py-2 items-center justify-center">
              <Text className="text-ink-soft font-inter font-semibold text-sm">Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
