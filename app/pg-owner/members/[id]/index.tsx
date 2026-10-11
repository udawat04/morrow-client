import { Image, Pressable, ScrollView, Text, View, Linking, Modal, Alert, TouchableOpacity, ActivityIndicator } from "react-native";
import { router, useLocalSearchParams, Stack, useFocusEffect } from "expo-router";
import { useState, useRef, useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import { LoadingState, ErrorState } from "../../../../src/components/common/ScreenState";
import { AppButton } from "../../../../src/components/ui/AppButton";
import { useMember, useUpdateMember } from "../../../../src/hooks/use-members";
import { useMemberRent } from "../../../../src/hooks/use-rents";
import { useRooms } from "../../../../src/hooks/use-rooms";
import { useToast } from "../../../../src/components/ui/Toast";
import { formatDateDDMMYYYY } from "../../../../src/utils/date";
import { useAuth } from "../../../../src/auth/auth-context";
import SecurityDepositPayModal from "../../../../src/components/members/SecurityDepositPayModal";

export default function MemberDetailScreen() {
  const { securityDepositEnabled } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useMember(id);
  const rentQuery = useMemberRent(id);
  const roomsQuery = useRooms();
  const updateMutation = useUpdateMember();
  const toast = useToast();

  const [viewerImage, setViewerImage] = useState<string | undefined>(undefined);
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [depositModalOpen, setDepositModalOpen] = useState(false);
  const [selectedShiftRoomId, setSelectedShiftRoomId] = useState<string | undefined>(undefined);
  const isNavigatingRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      void q.refetch();
      void rentQuery.refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [q.refetch, rentQuery.refetch])
  );

  if (q.isPending) return <LoadingState label="Loading details…" />;
  if (q.isError || !q.data) {
    return (
      <ErrorState
        message="Unable to load member details."
        onRetry={() => void q.refetch()}
      />
    );
  }

  const m = q.data;
  const isCheckedOut = m.status === "CHECKED_OUT";

  const rentsList = (rentQuery.data as any[]) || [];

  const hasUnpaidRent = rentsList.length > 0
    ? rentsList.some((r) => r.status !== "PAID" && r.remainingAmount > 0)
    : m.rentAmount > 0;

  const totalUnpaid = rentsList.reduce((sum, r) => sum + (r.status !== "PAID" ? r.remainingAmount : 0), 0);

  const isOverdue = rentsList.some((r) => r.status === "OVERDUE");

  const firstPendingStatus = rentsList.find((r) => r.status !== "PAID")?.status ?? "Pending";

  const displayRoom =
    typeof m.roomId === "object" && m.roomId !== null && "roomNumber" in m.roomId
      ? (m.roomId as any).roomNumber
      : typeof m.room?.roomNumber === "string"
        ? m.room.roomNumber
        : typeof m.roomId === "string"
          ? m.roomId
          : "—";

  const getInitials = (name: string) => {
    if (!name) return "M";
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  };

  const handleCall = () => {
    if (m.phone) {
      void Linking.openURL(`tel:${m.phone}`);
    }
  };

  const handleWhatsApp = () => {
    if (m.whatsappNumber) {
      const cleanNum = m.whatsappNumber.replace(/\D/g, "");
      const finalNum = cleanNum.length === 10 ? `91${cleanNum}` : cleanNum;
      void Linking.openURL(`https://wa.me/${finalNum}`);
    }
  };

  const handleDownload = () => {
    if (viewerImage) {
      void Linking.openURL(viewerImage);
    }
  };

  const navigateSnappy = (path: string) => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;
    router.push(path as any);
    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 800);
  };

  const handleConfirmShift = async () => {
    if (!selectedShiftRoomId) return;
    try {
      await updateMutation.mutateAsync({
        id: m._id,
        input: { roomId: selectedShiftRoomId } as any,
      });
      setShiftModalOpen(false);
      setSelectedShiftRoomId(undefined);
      toast.show("Member room shifted successfully.", "success");
    } catch (err) {
      toast.show("Failed to shift member room.", "error");
    }
  };

  return (
    <View className="flex-1 bg-bone">
      <ScrollView contentContainerClassName="p-5 pb-24">
        <Stack.Screen
          options={{
            title: "Member Details",
            headerRight: () => (
              <TouchableOpacity
                delayPressIn={0}
                onPress={() => navigateSnappy(`/pg-owner/members/${m._id}/edit`)}
                activeOpacity={0.6}
                className="mr-1 p-2 rounded-full"
              >
                <Ionicons name="create-outline" size={22} color="#14182A" />
              </TouchableOpacity>
            ),
          }}
        />

        {/* ImageViewer Modal */}
        <Modal
          visible={!!viewerImage}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setViewerImage(undefined)}
        >
          <View className="flex-1 bg-white justify-between py-12 px-6">
            <View className="flex-row justify-between items-center z-10">
              <TouchableOpacity
                delayPressIn={0}
                onPress={handleDownload}
                activeOpacity={0.7}
                className="flex-row items-center gap-2 bg-ink-dark px-4 py-2.5 rounded-xl border border-line"
              >
                <Ionicons name="download-outline" size={18} color="#FFF" />
                <Text className="font-inter font-bold text-white text-xs">Save / Download</Text>
              </TouchableOpacity>

              <TouchableOpacity
                delayPressIn={0}
                onPress={() => setViewerImage(undefined)}
                activeOpacity={0.7}
                className="w-10 h-10 rounded-full bg-ink-dark items-center justify-center border border-line"
              >
                <Ionicons name="close" size={20} color="#FFF" />
              </TouchableOpacity>
            </View>

            {viewerImage ? (
              <View className="flex-1 justify-center items-center my-6">
                <Image
                  source={{ uri: viewerImage }}
                  className="w-full h-full"
                  resizeMode="contain"
                />
              </View>
            ) : null}

            <Text className="font-inter text-ink-soft/60 text-[10px] text-center uppercase tracking-widest">
              Opens image link to save or download to your device
            </Text>
          </View>
        </Modal>

        {/* Profile Card Summary */}
        <View className="bg-white rounded-[20px] border border-line p-5 mb-5 shadow-sm items-center">
          {m.photo ? (
            <Pressable onPress={() => setViewerImage(m.photo)}>
              <Image
                source={{ uri: m.photo }}
                className="w-24 h-24 rounded-full border border-line mb-4"
              />
            </Pressable>
          ) : (
            <View className="w-24 h-24 rounded-full bg-brass-soft border border-brass/10 items-center justify-center mb-4">
              <Text className="font-inter font-extrabold text-brass text-2xl">
                {getInitials(m.name)}
              </Text>
            </View>
          )}

          <Text className="font-fraunces font-bold text-2xl text-ink-dark text-center tracking-tight">
            {m.name}
          </Text>

          <View className="flex-row items-center gap-1.5 mt-1.5">
            <Ionicons name="bed-outline" size={14} color="#3C4257" />
            <Text className="font-inter font-semibold text-ink-soft text-sm">
              Room {displayRoom}
            </Text>
            <Text className="font-inter text-[#8A8776] text-sm">·</Text>
            <Text className="font-inter font-bold text-brass text-sm">
              ₹{m.rentAmount}/mo
            </Text>
          </View>

          {/* Status Badges Row */}
          <View className="flex-row items-center gap-2.5 mt-3">
            <View
              className={`px-3 py-0.5 rounded-full border flex-row items-center gap-1 ${
                isCheckedOut
                  ? "bg-rose-soft border-rose/10"
                  : "bg-sage-soft border-sage/10"
              }`}
            >
              <View
                className={`w-1.5 h-1.5 rounded-full ${
                  isCheckedOut ? "bg-rose" : "bg-sage"
                }`}
              />
              <Text
                className={`font-inter text-[10px] font-bold uppercase tracking-wider ${
                  isCheckedOut ? "text-rose" : "text-sage"
                }`}
              >
                {isCheckedOut ? "Archived" : "Active"}
              </Text>
            </View>

            {/* Status Badges Row */}
            <View className="flex-row items-center gap-2 flex-wrap justify-center">
              {isCheckedOut ? (
                <View className="bg-rose-soft border border-rose/10 px-2.5 py-0.5 rounded-full">
                  <Text className="font-inter text-rose text-[10px] font-bold uppercase tracking-wider">Checked Out</Text>
                </View>
              ) : !hasUnpaidRent ? (
                <View className="bg-sage-soft border border-sage/10 px-2.5 py-0.5 rounded-full">
                  <Text className="font-inter text-sage text-[10px] font-bold uppercase tracking-wider">Rent Paid</Text>
                </View>
              ) : isOverdue ? (
                <View className="bg-rose-soft border border-rose/10 px-2.5 py-0.5 rounded-full">
                  <Text className="font-inter text-rose text-[10px] font-bold uppercase tracking-wider">Rent Overdue</Text>
                </View>
              ) : (
                <View className="bg-amber-soft border border-amber/10 px-2.5 py-0.5 rounded-full">
                  <Text className="font-inter text-amber text-[10px] font-bold uppercase tracking-wider">
                    {firstPendingStatus}
                  </Text>
                </View>
              )}

              {/* Deposit Badge */}
              {m.securityDepositStatus === "PENDING" && Number(m.securityDepositAmount || 0) > 0 && !isCheckedOut && (
                <View className="bg-amber-soft border border-amber/20 px-2.5 py-0.5 rounded-full flex-row items-center gap-1">
                  <Ionicons name="shield-outline" size={11} color="#D97706" />
                  <Text numberOfLines={1} className="font-inter text-amber text-[10px] font-bold uppercase tracking-tight">
                    Deposit Due: ₹{Number(m.securityDepositAmount).toLocaleString("en-IN")}
                  </Text>
                </View>
              )}
              {m.securityDepositStatus === "PAID" && Number(m.securityDepositAmount || 0) > 0 && (
                <View className="bg-sage-soft/60 border border-sage/20 px-2.5 py-0.5 rounded-full flex-row items-center gap-1">
                  <Ionicons name="shield-checkmark" size={11} color="#3F6B52" />
                  <Text numberOfLines={1} className="font-inter text-sage text-[10px] font-bold uppercase tracking-tight">
                    Deposit Paid
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Call & WhatsApp Actions */}
          <View className="flex-row gap-4 mt-6 w-full border-t border-line pt-5 justify-center">
            <TouchableOpacity
              delayPressIn={0}
              onPress={handleCall}
              activeOpacity={0.7}
              className="flex-row items-center gap-2 bg-bone px-4 py-2.5 rounded-xl border border-line"
            >
              <Ionicons name="call-outline" size={15} color="#14182A" />
              <Text className="font-inter font-bold text-ink-dark text-xs">Call</Text>
            </TouchableOpacity>

            <TouchableOpacity
              delayPressIn={0}
              onPress={handleWhatsApp}
              activeOpacity={0.7}
              className="flex-row items-center gap-2 bg-wa-soft px-4 py-2.5 rounded-xl border border-wa/10"
            >
              <Ionicons name="logo-whatsapp" size={15} color="#2F7A4D" />
              <Text className="font-inter font-bold text-wa text-xs">WhatsApp</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Detailed Sections */}
        <View className="gap-4">
          <View className="bg-white rounded-[20px] border border-line p-5 shadow-sm">
            <Text className="font-fraunces font-bold text-base text-ink-dark mb-4">
              Stay & Accommodation
            </Text>
            
            <DetailRow label="Room Number" value={`Room ${displayRoom}`} icon="bed-outline" />
            <DetailRow label="Monthly Rent" value={`₹${m.rentAmount}`} icon="cash-outline" />
            {(securityDepositEnabled || (m.securityDepositAmount !== undefined && m.securityDepositAmount > 0)) ? (
              <DetailRow
                label="Security Deposit (One-time)"
                value={`₹${m.securityDepositAmount ?? 0} · ${m.securityDepositStatus === "PAID" ? "Paid" : "Due"}`}
                icon="shield-checkmark-outline"
              />
            ) : null}
            {m.securityDepositStatus === "PENDING" && (m.securityDepositAmount ?? 0) > 0 && !isCheckedOut ? (
              <View className="mt-2 mb-3 bg-amber-soft/40 border border-amber/20 rounded-xl p-3 flex-row items-center justify-between">
                <View className="flex-1 mr-3">
                  <View className="flex-row items-center gap-1.5 mb-0.5">
                    <Ionicons name="shield-outline" size={14} color="#D97706" />
                    <Text className="font-inter font-bold text-xs text-ink-dark">
                      Deposit Due: ₹{m.securityDepositAmount}
                    </Text>
                  </View>
                  <Text className="font-inter text-[11px] text-ink-soft">
                    One-time security deposit is pending
                  </Text>
                </View>
                <TouchableOpacity
                  delayPressIn={0}
                  onPress={() => setDepositModalOpen(true)}
                  activeOpacity={0.8}
                  className="bg-amber px-3.5 py-2 rounded-lg flex-row items-center gap-1 shadow-sm"
                >
                  <Ionicons name="cash-outline" size={13} color="#FFFFFF" />
                  <Text className="font-inter font-bold text-white text-xs">Collect</Text>
                </TouchableOpacity>
              </View>
            ) : null}
            {m.securityDepositStatus === "PAID" && (m.securityDepositAmount ?? 0) > 0 ? (
              <View className="mt-2 mb-3 bg-[#3F6B52]/10 border border-[#3F6B52]/20 rounded-xl p-3 flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <Ionicons name="shield-checkmark" size={16} color="#3F6B52" />
                  <View>
                    <Text className="font-inter font-bold text-xs text-[#3F6B52]">
                      Security Deposit Paid · ₹{m.securityDepositAmount}
                    </Text>
                    <Text className="font-inter text-[11px] text-ink-soft">
                      {m.securityDepositPaidDate ? `Paid ${formatDateDDMMYYYY(m.securityDepositPaidDate)}` : "Paid"} · {m.securityDepositPaymentMethod || "Cash"}
                    </Text>
                  </View>
                </View>
                <View className="bg-[#3F6B52] px-2 py-0.5 rounded-full">
                  <Text className="font-inter text-[10px] font-bold text-white uppercase">Paid</Text>
                </View>
              </View>
            ) : null}
            <DetailRow label="Joining Date" value={formatDateDDMMYYYY(m.joiningDate)} icon="calendar-outline" />
            <DetailRow label="Stay Commitment" value={m.stayType} icon="time-outline" />
            {m.stayType === "DAYS" && m.stayDays ? (
              <DetailRow label="Stay Days" value={`${m.stayDays} Days`} icon="hourglass-outline" />
            ) : null}
            {m.stayType === "MONTHS" && m.stayMonths ? (
              <DetailRow label="Stay Months" value={`${m.stayMonths} Month(s)`} icon="hourglass-outline" />
            ) : null}
          </View>

          <View className="bg-white rounded-[20px] border border-line p-5 shadow-sm">
            <Text className="font-fraunces font-bold text-base text-ink-dark mb-4">
              Personal & Contact Information
            </Text>

            <DetailRow label="Phone Number" value={m.phone} icon="call-outline" />
            <DetailRow label="WhatsApp Number" value={m.whatsappNumber} icon="logo-whatsapp" />
            {m.email ? (
              <DetailRow label="Email Address" value={m.email} icon="mail-outline" />
            ) : null}
            <DetailRow label="Permanent Address" value={m.address} icon="location-outline" />
          </View>

          <View className="bg-white rounded-[20px] border border-line p-5 shadow-sm">
            <Text className="font-fraunces font-bold text-base text-ink-dark mb-4">
              Occupation Details
            </Text>
            <DetailRow label="Occupation Type" value={m.occupationType} icon="briefcase-outline" />

            {m.occupationType === "JOB" && m.jobDetails ? (
              <>
                <View className="h-[1px] bg-line/50 my-2" />
                <DetailRow label="Company Name" value={m.jobDetails.companyName || "—"} icon="business-outline" />
                <DetailRow label="Designation" value={m.jobDetails.jobType || "—"} icon="ribbon-outline" />
                <DetailRow label="Office Address" value={m.jobDetails.address || "—"} icon="location-outline" />
              </>
            ) : null}

            {m.occupationType === "COLLEGE" && m.collegeDetails ? (
              <>
                <View className="h-[1px] bg-line/50 my-2" />
                <DetailRow label="College Name" value={m.collegeDetails.collegeName || "—"} icon="school-outline" />
                <DetailRow label="Degree / Course" value={m.collegeDetails.degree || "—"} icon="document-text-outline" />
                <DetailRow label="College Address" value={m.collegeDetails.address || "—"} icon="location-outline" />
              </>
            ) : null}
          </View>

          {(m.aadhaarNumber || m.aadhaarCardPhoto || m.aadhaarCardFrontPhoto || m.aadhaarCardBackPhoto) ? (
            <View className="bg-white rounded-[20px] border border-line p-5 shadow-sm">
              <Text className="font-fraunces font-bold text-base text-ink-dark mb-4">
                Aadhaar Verification
              </Text>

              {m.aadhaarNumber ? (
                <View className="mb-4 bg-bone border border-line p-3.5 rounded-xl flex-row items-center gap-2.5">
                  <Ionicons name="card-outline" size={18} color="#8A8776" />
                  <Text className="font-inter text-ink-soft text-xs">Aadhaar No:</Text>
                  <Text className="font-mono font-bold text-ink-dark text-sm tracking-widest flex-1">
                    {m.aadhaarNumber}
                  </Text>
                </View>
              ) : null}

              <View className="flex-row gap-3">
                {(m.aadhaarCardFrontPhoto || m.aadhaarCardPhoto) ? (
                  <View className="flex-1 bg-bone border border-line rounded-[18px] overflow-hidden p-2.5">
                    <Text className="font-inter text-ink-soft text-[10px] font-bold uppercase tracking-wider mb-2.5 text-center">
                      Front Side
                    </Text>
                    <Pressable onPress={() => setViewerImage(m.aadhaarCardFrontPhoto || m.aadhaarCardPhoto)}>
                      <Image
                        source={{ uri: m.aadhaarCardFrontPhoto || m.aadhaarCardPhoto }}
                        className="w-full h-32 rounded-xl bg-white border border-line"
                        resizeMode="contain"
                      />
                    </Pressable>
                  </View>
                ) : null}

                {m.aadhaarCardBackPhoto ? (
                  <View className="flex-1 bg-bone border border-line rounded-[18px] overflow-hidden p-2.5">
                    <Text className="font-inter text-ink-soft text-[10px] font-bold uppercase tracking-wider mb-2.5 text-center">
                      Back Side
                    </Text>
                    <Pressable onPress={() => setViewerImage(m.aadhaarCardBackPhoto)}>
                      <Image
                        source={{ uri: m.aadhaarCardBackPhoto }}
                        className="w-full h-32 rounded-xl bg-white border border-line"
                        resizeMode="cover"
                      />
                    </Pressable>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* Warning Box */}
          {hasUnpaidRent && !isCheckedOut ? (
            <View className="bg-rose-soft border border-rose/10 rounded-[20px] p-5 flex-row items-start shadow-sm mt-2">
              <View className="mt-0.5 mr-3">
                <Ionicons name="alert-circle-outline" size={22} color="#A8483F" />
              </View>
              <View className="flex-1">
                <Text className="font-inter font-bold text-rose text-sm mb-1">
                  Outstanding Balance Warning
                </Text>
                <Text className="font-inter text-ink-soft text-xs leading-5">
                  Checkout is currently blocked. This member has an unpaid rent balance of ₹{totalUnpaid.toLocaleString("en-IN")} due.
                </Text>
              </View>
            </View>
          ) : null}

          {/* Action CTA Group */}
          <View className="gap-3 mt-4">
            {!isCheckedOut ? (
              <>
                <Pressable
                  onPress={() => navigateSnappy(`/pg-owner/members/${m._id}/rent`)}
                  className="w-full bg-brass py-4 rounded-[12px] items-center justify-center active:opacity-90 shadow-sm"
                >
                  <Text className="text-white font-inter font-bold text-sm">Manage Rent Cycles</Text>
                </Pressable>

                <Pressable
                  onPress={() => setShiftModalOpen(true)}
                  className="w-full bg-white border border-line py-4 rounded-[12px] items-center justify-center active:opacity-90"
                >
                  <Text className="text-ink-dark font-inter font-bold text-sm">Shift Room</Text>
                </Pressable>

                <Pressable
                  onPress={() => navigateSnappy(`/pg-owner/members/${m._id}/edit`)}
                  className="w-full bg-white border border-line py-4 rounded-[12px] items-center justify-center active:opacity-90"
                >
                  <Text className="text-ink-dark font-inter font-bold text-sm">Edit Member Details</Text>
                </Pressable>

                <Pressable
                  disabled={hasUnpaidRent}
                  onPress={() => navigateSnappy(`/pg-owner/members/${m._id}/checkout`)}
                  className={`w-full py-4 rounded-[12px] items-center justify-center border ${
                    hasUnpaidRent
                      ? "bg-bone border-line opacity-40"
                      : "bg-rose border-rose active:opacity-90"
                  }`}
                >
                  <Text className={`font-inter font-bold text-sm ${hasUnpaidRent ? "text-[#8A8776]" : "text-white"}`}>
                    Checkout Member
                  </Text>
                </Pressable>
              </>
            ) : (
              <View className="bg-white border border-line rounded-[20px] p-5 items-center">
                <Ionicons name="exit-outline" size={32} color="#A8483F" />
                <Text className="font-fraunces font-bold text-ink-dark text-base mt-2">Checked Out</Text>
                <Text className="font-inter text-ink-soft text-xs text-center mt-1">
                  This member was checked out on {m.checkedOutAt ? formatDateDDMMYYYY(m.checkedOutAt) : "unknown date"}.
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* SHIFT ROOM MODAL */}
        <Modal
          visible={shiftModalOpen}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShiftModalOpen(false)}
        >
          <View className="flex-1 justify-end bg-black/40">
            <View className="bg-white rounded-t-[32px] p-6 max-h-[80%] border-t border-line pb-8">
              {/* Header */}
              <View className="flex-row justify-between items-center mb-4">
                <Text className="font-fraunces font-bold text-xl text-ink-dark">Shift Room</Text>
                <TouchableOpacity
                  delayPressIn={0}
                  onPress={() => setShiftModalOpen(false)}
                  activeOpacity={0.7}
                  className="w-8 h-8 rounded-full bg-bone items-center justify-center border border-line"
                >
                  <Ionicons name="close" size={18} color="#14182A" />
                </TouchableOpacity>
              </View>

              <Text className="font-inter text-ink-soft text-xs mb-4 leading-5">
                Select a new room to assign <Text className="font-bold text-ink-dark">{m.name}</Text>. Only rooms with available capacity are shown.
              </Text>

              {/* Rooms List */}
              <ScrollView className="mb-6 max-h-80">
                {roomsQuery.isPending ? (
                  <LoadingState label="Loading rooms…" />
                ) : roomsQuery.isError ? (
                  <Text className="font-inter text-xs text-rose text-center py-4">Unable to load rooms.</Text>
                ) : (roomsQuery.data ?? []).length === 0 ? (
                  <Text className="font-inter text-xs text-ink-soft text-center py-4">No rooms available.</Text>
                ) : (
                  (roomsQuery.data ?? []).map((room) => {
                    const isFull = room.availableBeds === 0;
                    const isSelected = selectedShiftRoomId === room._id;
                    const currentRoomId = typeof m.roomId === "object" && m.roomId !== null && "_id" in m.roomId
                      ? (m.roomId as any)._id
                      : m.roomId;
                    
                    const isCurrentRoom = currentRoomId === room._id;
                    const statusText = isFull
                      ? "Full"
                      : room.occupiedBeds === 0
                        ? "Vacant"
                        : `${room.occupiedBeds}/${room.capacity} beds filled`;

                    if (isCurrentRoom) return null;

                    return (
                      <TouchableOpacity
                        delayPressIn={0}
                        key={room._id}
                        disabled={isFull}
                        onPress={() => setSelectedShiftRoomId(room._id)}
                        activeOpacity={0.6}
                        className={`p-3.5 rounded-xl border mb-2 flex-row justify-between items-center ${
                          isSelected
                            ? "bg-brass-soft/40 border-brass"
                            : isFull
                              ? "bg-[#E6E3DC]/40 border-line opacity-45"
                              : "bg-white border-line active:bg-bone"
                        }`}
                      >
                        <View className="flex-row items-center gap-2">
                          <Ionicons
                            name="bed-outline"
                            size={16}
                            color={isSelected ? "#A9782E" : "#14182A"}
                          />
                          <Text
                            className={`font-inter text-xs ${
                              isSelected ? "font-bold text-brass" : "font-semibold text-ink-dark"
                            }`}
                          >
                            Room {room.roomNumber} (Floor {room.floor})
                          </Text>
                        </View>
                        <Text
                          className={`font-inter text-[10px] font-bold uppercase tracking-wider ${
                            isSelected
                              ? "text-brass"
                              : isFull
                                ? "text-[#8A8776]"
                                : "text-sage"
                          }`}
                        >
                          {statusText}
                        </Text>
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>

              {/* Actions */}
              <View className="flex-row gap-4">
                <TouchableOpacity
                  delayPressIn={0}
                  onPress={() => setShiftModalOpen(false)}
                  activeOpacity={0.6}
                  className="flex-1 h-12 rounded-xl items-center justify-center border border-line bg-transparent"
                >
                  <Text className="font-inter font-bold text-ink-soft">Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={!selectedShiftRoomId || updateMutation.isPending}
                  onPress={handleConfirmShift}
                  activeOpacity={0.7}
                  className={`flex-1 h-12 rounded-xl items-center justify-center flex-row gap-2 ${
                    !selectedShiftRoomId
                      ? "bg-[#E6E3DC] opacity-40"
                      : "bg-brass active:opacity-90"
                  }`}
                >
                  {updateMutation.isPending && <ActivityIndicator size="small" color="#fff" />}
                  <Text className="font-inter font-bold text-white text-sm">Shift Room</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <SecurityDepositPayModal
          visible={depositModalOpen}
          onClose={() => setDepositModalOpen(false)}
          member={{
            _id: m._id,
            name: m.name,
            roomNumber: typeof displayRoom === "string" ? displayRoom : String(displayRoom),
            securityDepositAmount: m.securityDepositAmount,
            phone: m.phone,
          }}
          onSuccess={() => {
            void q.refetch();
          }}
        />
      </ScrollView>
    </View>
  );
}

function DetailRow({ label, value, icon }: { label: string; value: string; icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <View className="flex-row items-center py-3 border-b border-line/40 last:border-b-0">
      <View className="mr-3">
        <Ionicons name={icon} size={16} color="#8A8776" />
      </View>
      <View className="flex-1">
        <Text className="font-inter text-[9.5px] text-[#8A8776] font-bold uppercase tracking-wider">{label}</Text>
        <Text className="font-inter font-semibold text-ink-dark mt-0.5 text-xs">{value}</Text>
      </View>
    </View>
  );
}
