import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../../src/components/common/ScreenState";
import { useMembers, useMemberHistory } from "../../../src/hooks/use-members";
import { useCurrentRents } from "../../../src/hooks/use-rents";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type MemberTab = "ACTIVE" | "HISTORY";

export default function MembersListScreen() {
  const activeQuery = useMembers();
  const historyQuery = useMemberHistory();
  const rentsQuery = useCurrentRents();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        activeQuery.refetch(),
        historyQuery.refetch(),
        rentsQuery.refetch(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [activeQuery, historyQuery, rentsQuery]);

  // Refetch when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      void activeQuery.refetch();
      void historyQuery.refetch();
      void rentsQuery.refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  // Navigation & Tabs state
  const isNavigatingRef = useRef(false);
  const [activeTab, setActiveTab] = useState<MemberTab>("ACTIVE");
  const [search, setSearch] = useState("");

  // Filters (Applied to Active Tab only)
  const [selectedRoom, setSelectedRoom] = useState("all");
  const [selectedRentStatus, setSelectedRentStatus] = useState("all");
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [showRentModal, setShowRentModal] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const isLoading = activeQuery.isPending || historyQuery.isPending || rentsQuery.isPending;
  const isError = activeQuery.isError || historyQuery.isError || rentsQuery.isError;

  // Safely extract active and history member arrays (supports both raw arrays and paginated { members: [...] } responses)
  const rawActive = activeQuery.data;
  const activeMembers: any[] = useMemo(() => {
    if (Array.isArray(rawActive)) return rawActive;
    if (rawActive && Array.isArray((rawActive as any).members)) return (rawActive as any).members;
    return [];
  }, [rawActive]);

  const rawHistory = historyQuery.data;
  const historyMembers: any[] = useMemo(() => {
    if (Array.isArray(rawHistory)) return rawHistory;
    if (rawHistory && Array.isArray((rawHistory as any).members)) return (rawHistory as any).members;
    return [];
  }, [rawHistory]);

  // Rent status lookup map
  const rentsMap = useMemo(() => {
    const map: Record<string, any> = {};
    if (Array.isArray(rentsQuery.data)) {
      rentsQuery.data.forEach((r) => {
        const mId =
          typeof r.memberId === "object" && r.memberId !== null && "_id" in r.memberId
            ? (r.memberId as any)._id
            : r.memberId;
        if (mId) {
          map[mId] = r;
        }
      });
    }
    return map;
  }, [rentsQuery.data]);

  // Unique rooms from active members for dropdown selection
  const uniqueRooms = useMemo(() => {
    const roomsSet = new Set<string>();
    activeMembers.forEach((m) => {
      const displayRoom =
        typeof m.roomId === "object" && m.roomId !== null && "roomNumber" in m.roomId
          ? (m.roomId as any).roomNumber
          : typeof m.room?.roomNumber === "string"
            ? m.room.roomNumber
            : typeof m.roomId === "string"
              ? m.roomId
              : "";
      if (displayRoom) roomsSet.add(displayRoom);
    });
    return ["all", ...Array.from(roomsSet).sort()];
  }, [activeMembers]);

  // Active Tab Filter Logic
  const filteredActiveMembers = useMemo(() => {
    return activeMembers.filter((m) => {
      const displayRoom =
        typeof m.roomId === "object" && m.roomId !== null && "roomNumber" in m.roomId
          ? (m.roomId as any).roomNumber
          : typeof m.room?.roomNumber === "string"
            ? m.room.roomNumber
            : typeof m.roomId === "string"
              ? m.roomId
              : "";

      // 1. Search filter
      const haystack = `${m.name ?? ""} ${m.phone ?? ""} ${m.whatsappNumber ?? ""} ${displayRoom}`.toLowerCase();
      const matchSearch = haystack.includes(search.toLowerCase().trim());

      // 2. Room filter
      let matchRoom = true;
      if (selectedRoom !== "all") {
        matchRoom = displayRoom === selectedRoom;
      }

      // 3. Rent Status filter
      let matchRent = true;
      if (selectedRentStatus !== "all") {
        const rentRecord = rentsMap[m._id];
        const hasUnpaidRent = rentRecord
          ? (rentRecord.status !== "PAID" && rentRecord.remainingAmount > 0)
          : false;
        if (selectedRentStatus === "paid") {
          matchRent = !hasUnpaidRent;
        } else if (selectedRentStatus === "pending") {
          matchRent = hasUnpaidRent;
        }
      }

      return matchSearch && matchRoom && matchRent;
    });
  }, [activeMembers, search, selectedRoom, selectedRentStatus, rentsMap]);

  // History Tab Filter Logic
  const filteredHistoryMembers = useMemo(() => {
    return historyMembers.filter((m) => {
      const displayRoom =
        typeof m.roomId === "object" && m.roomId !== null && "roomNumber" in m.roomId
          ? (m.roomId as any).roomNumber
          : typeof m.room?.roomNumber === "string"
            ? m.room.roomNumber
            : typeof m.roomId === "string"
              ? m.roomId
              : "";

      // Search filter
      const haystack = `${m.name ?? ""} ${m.phone ?? ""} ${m.whatsappNumber ?? ""} ${displayRoom}`.toLowerCase();
      return haystack.includes(search.toLowerCase().trim());
    });
  }, [historyMembers, search]);

  // Reset page when filters or tab switches
  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
    }, 0);
    return () => clearTimeout(timer);
  }, [search, selectedRoom, selectedRentStatus, activeTab]);

  // Resolve counts
  const activeCount = activeMembers.length;
  const historyCount = historyMembers.length;

  // Active list or History list selection
  const currentFilteredList = activeTab === "ACTIVE" ? filteredActiveMembers : filteredHistoryMembers;
  const totalFiltered = currentFilteredList.length;
  const totalPages = Math.ceil(totalFiltered / itemsPerPage) || 1;

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;

  const paginatedMembers = useMemo(() => {
    return currentFilteredList.slice(startIndex, endIndex);
  }, [currentFilteredList, startIndex, endIndex]);

  const navigateSnappy = (path: string) => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;
    router.push(path as any);
    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 800);
  };

  // Dynamic Avatar Initials & Color scheme helper
  const getInitials = (name: string) => {
    if (!name) return "M";
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  };

  const getAvatarBgColor = (name: string) => {
    const firstChar = name ? name[0].toUpperCase() : "A";
    if (firstChar >= "A" && firstChar <= "H") {
      return "bg-brass";
    } else if (firstChar >= "I" && firstChar <= "P") {
      return "bg-sage";
    }
    return "bg-ink-dark";
  };

  if (isLoading) return <LoadingState label="Loading members…" />;
  if (isError) {
    return (
      <ErrorState
        message="Unable to load members."
        onRetry={() => {
          void activeQuery.refetch();
          void historyQuery.refetch();
          void rentsQuery.refetch();
        }}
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
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#2563EB"]}
            tintColor="#2563EB"
          />
        }
      >
        {/* Page Header */}
        <View className="flex-row items-center justify-between mb-5 mt-4">
          <View className="flex-1 mr-4">
            <Text className="font-fraunces font-bold text-3xl text-ink-dark">
              Members
            </Text>
            <Text className="font-inter text-xs text-ink-soft mt-1">
              Manage stays and archive previous members
            </Text>
          </View>

          <TouchableOpacity
            delayPressIn={0}
            onPress={() => navigateSnappy("/pg-owner/members/add")}
            activeOpacity={0.8}
            className="bg-brass px-4 py-2.5 rounded-[12px] flex-row items-center gap-1.5 shadow-sm active:opacity-90"
          >
            <Ionicons name="add" size={15} color="#FFF" />
            <Text className="font-inter font-bold text-white text-xs">
              Add Member
            </Text>
          </TouchableOpacity>
        </View>

        {/* Segmented Top Tabs */}
        <View className="flex-row bg-white border border-line rounded-[16px] p-1 mb-5">
          <Pressable
            onPress={() => setActiveTab("ACTIVE")}
            className={`flex-1 py-3 rounded-[12px] items-center ${
              activeTab === "ACTIVE" ? "bg-ink-dark" : "bg-transparent"
            }`}
          >
            <Text className={`font-inter font-bold text-xs ${activeTab === "ACTIVE" ? "text-white" : "text-ink-soft"}`}>
              Active ({activeCount})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab("HISTORY")}
            className={`flex-1 py-3 rounded-[12px] items-center ${
              activeTab === "HISTORY" ? "bg-ink-dark" : "bg-transparent"
            }`}
          >
            <Text className={`font-inter font-bold text-xs ${activeTab === "HISTORY" ? "text-white" : "text-ink-soft"}`}>
              History ({historyCount})
            </Text>
          </Pressable>
        </View>

        {/* Search Bar */}
        <View className="bg-white border border-line rounded-[16px] px-4 py-3.5 flex-row items-center gap-2.5 shadow-sm mb-4">
          <Ionicons name="search-outline" size={16} color="#8A8776" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={activeTab === "ACTIVE" ? "Search active member by name or room..." : "Search checkout history..."}
            placeholderTextColor="#8A8776"
            className="flex-1 font-inter text-ink-dark text-xs p-0"
          />
        </View>

        {/* Filters Dropdown (Active Tab only) */}
        {activeTab === "ACTIVE" && (
          <View className="bg-white border border-line rounded-[20px] p-5 mb-5 shadow-sm">
            <View className="flex-row justify-between items-center mb-3.5">
              <Text className="font-inter font-bold text-[10px] tracking-wider text-ink-dark uppercase">
                Filter Options
              </Text>
              {(selectedRoom !== "all" || selectedRentStatus !== "all" || search !== "") ? (
                <TouchableOpacity
                  onPress={() => {
                    setSelectedRoom("all");
                    setSelectedRentStatus("all");
                    setSearch("");
                  }}
                  activeOpacity={0.6}
                >
                  <Text className="font-inter font-bold text-[10px] text-rose">
                    Clear Filters
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <View className="flex-row gap-3">
              {/* Room Select Dropdown */}
              <View className="flex-1">
                <Text className="font-inter font-bold text-[9px] tracking-wider text-[#8A8776] uppercase mb-1.5">
                  Select Room
                </Text>
                <TouchableOpacity
                  onPress={() => setShowRoomModal(true)}
                  activeOpacity={0.7}
                  className="bg-bone border border-line rounded-[12px] px-3.5 py-2.5 flex-row justify-between items-center"
                >
                  <Text className="font-inter font-bold text-xs text-ink-dark">
                    {selectedRoom === "all" ? "All Rooms" : `Room ${selectedRoom}`}
                  </Text>
                  <Ionicons name="chevron-down" size={12} color="#14182A" />
                </TouchableOpacity>
              </View>

              {/* Rent Status Dropdown */}
              <View className="flex-1">
                <Text className="font-inter font-bold text-[9px] tracking-wider text-[#8A8776] uppercase mb-1.5">
                  Rent Status
                </Text>
                <TouchableOpacity
                  onPress={() => setShowRentModal(true)}
                  activeOpacity={0.7}
                  className="bg-bone border border-line rounded-[12px] px-3.5 py-2.5 flex-row justify-between items-center"
                >
                  <Text className="font-inter font-bold text-xs text-ink-dark">
                    {selectedRentStatus === "all"
                      ? "All Status"
                      : selectedRentStatus === "paid"
                        ? "Paid"
                        : "Pending"}
                  </Text>
                  <Ionicons name="chevron-down" size={12} color="#14182A" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* Member Cards List */}
        <View className="gap-4">
          {totalFiltered === 0 ? (
            <View
              style={{
                paddingVertical: 48,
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
                  color: "#3C4257",
                  fontSize: 14,
                  fontWeight: "600",
                }}
              >
                No members match the criteria.
              </Text>
            </View>
          ) : (
            paginatedMembers.map((member, index) => {
              const safeMember = member && typeof member === "object" ? member : ({} as any);
              const displayName = safeMember.name || "Member";
              const isCheckedOut = safeMember.status === "CHECKED_OUT";

              const displayRoom =
                typeof safeMember.roomId === "object" && safeMember.roomId !== null && "roomNumber" in safeMember.roomId
                  ? (safeMember.roomId as any).roomNumber
                  : typeof safeMember.room?.roomNumber === "string"
                    ? safeMember.room.roomNumber
                    : typeof safeMember.roomId === "string"
                      ? safeMember.roomId
                      : "—";

              const displayRent = Number.isFinite(Number(safeMember.rentAmount))
                ? Number(safeMember.rentAmount)
                : 0;

              const occupationStr = safeMember.occupationType || "OTHER";

              // Rent status indicator
              const rentRecord = rentsMap[safeMember._id];
              const hasUnpaidRent = rentRecord
                ? (rentRecord.status !== "PAID" && rentRecord.remainingAmount > 0)
                : (displayRent > 0);
              const isCheckoutDisabled = isCheckedOut || hasUnpaidRent;

              let rentStatusText = "Paid";
              if (isCheckedOut) {
                rentStatusText = "Checked Out";
              } else if (rentRecord) {
                if (hasUnpaidRent) {
                  rentStatusText = rentRecord.status;
                } else {
                  rentStatusText = "Paid";
                }
              } else if (displayRent > 0) {
                rentStatusText = "PENDING";
              }

              const avatarBg = getAvatarBgColor(displayName);

              return (
                <TouchableOpacity
                  delayPressIn={0}
                  key={safeMember._id || displayName}
                  onPress={() => navigateSnappy(`/pg-owner/members/${safeMember._id}`)}
                  activeOpacity={0.8}
                  className="bg-white border border-line rounded-[20px] p-5 shadow-sm"
                >
                  {/* Top Row */}
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1 mr-2">
                      {safeMember.photo ? (
                        <Image
                          source={{ uri: safeMember.photo }}
                          className="w-11 h-11 rounded-[12px] mr-3 border border-line"
                        />
                      ) : (
                        <View className={`w-11 h-11 rounded-[12px] items-center justify-center mr-3 ${avatarBg}`}>
                          <Text className="font-fraunces font-bold text-white text-sm">
                            {getInitials(displayName)}
                          </Text>
                        </View>
                      )}
                      <View className="flex-1">
                        <Text className="font-inter font-bold text-sm text-ink-dark" numberOfLines={1}>
                          {displayName}
                        </Text>
                        <Text className="font-inter text-xs text-ink-soft mt-0.5" numberOfLines={1}>
                          Room {displayRoom} · <Text className="font-plex text-ink-dark font-bold">₹{displayRent.toLocaleString("en-IN")}</Text>/mo
                        </Text>
                      </View>
                    </View>

                    {/* Status Badge */}
                    <View
                      className={`px-3 py-0.5 rounded-full border ${
                        isCheckedOut
                          ? "bg-rose-soft border-rose/10"
                          : "bg-sage-soft border-sage/10"
                      }`}
                    >
                      <Text
                        className={`font-inter text-[10px] font-bold uppercase tracking-wider ${
                          isCheckedOut ? "text-rose" : "text-sage"
                        }`}
                      >
                        {isCheckedOut ? "Archived" : "Active"}
                      </Text>
                    </View>
                  </View>

                  {/* Details Block */}
                  <View className="flex-row justify-between items-center bg-bone rounded-[12px] p-3 my-4 border border-line flex-wrap gap-2">
                    <View className="flex-row items-center gap-1">
                      <Ionicons
                        name={isCheckedOut ? "log-out-outline" : "calendar-outline"}
                        size={12}
                        color="#64748B"
                      />
                      <Text className="font-inter font-semibold text-[10.5px] text-ink-soft" numberOfLines={1}>
                        {isCheckedOut
                          ? `Out: ${safeMember.checkedOutAt ? new Date(safeMember.checkedOutAt).toLocaleDateString() : "—"}`
                          : `In: ${safeMember.joiningDate ? new Date(safeMember.joiningDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : "—"}`}
                      </Text>
                    </View>

                    {safeMember.phone ? (
                      <View className="flex-row items-center gap-1">
                        <Ionicons name="call-outline" size={12} color="#64748B" />
                        <Text className="font-inter font-semibold text-[10.5px] text-ink-soft" numberOfLines={1}>
                          {safeMember.phone}
                        </Text>
                      </View>
                    ) : null}

                    <View className="flex-row items-center gap-1">
                      <Ionicons name="briefcase-outline" size={12} color="#64748B" />
                      <Text className="font-inter font-semibold text-[10.5px] text-ink-soft uppercase tracking-wider" numberOfLines={1}>
                        {occupationStr === "JOB" ? "Job" : occupationStr === "COLLEGE" ? "College" : "Other"}
                      </Text>
                    </View>
                  </View>

                  {/* Divider */}
                  <View className="h-[1px] bg-line mb-3.5" />

                  {/* Footer */}
                  <View className="flex-row items-center justify-between">
                    {/* Status chips */}
                    <View className="flex-row items-center gap-1.5 flex-wrap flex-1 mr-2">
                      {isCheckedOut ? (
                        <View className="bg-rose-soft border border-rose/10 px-2.5 py-0.5 rounded-[8px]">
                          <Text className="font-inter text-rose text-[9px] font-bold uppercase tracking-wider">Checked Out</Text>
                        </View>
                      ) : rentStatusText === "Paid" ? (
                        <View className="bg-sage-soft border border-sage/10 px-2.5 py-0.5 rounded-[8px]">
                          <Text className="font-inter text-sage text-[9px] font-bold uppercase tracking-wider">Rent Paid</Text>
                        </View>
                      ) : rentStatusText === "PARTIAL" ? (
                        <View className="bg-amber-soft border border-amber/10 px-2.5 py-0.5 rounded-[8px]">
                          <Text className="font-inter text-amber text-[9px] font-bold uppercase tracking-wider">Partial Rent</Text>
                        </View>
                      ) : (
                        <View className="bg-rose-soft border border-rose/10 px-2.5 py-0.5 rounded-[8px]">
                          <Text className="font-inter text-rose text-[9px] font-bold uppercase tracking-wider font-semibold">Rent Due</Text>
                        </View>
                      )}

                      {/* Security Deposit Badge */}
                      {safeMember.securityDepositStatus === "PENDING" && Number(safeMember.securityDepositAmount || 0) > 0 && !isCheckedOut && (
                        <View className="bg-amber-soft border border-amber/20 px-2.5 py-0.5 rounded-[8px] flex-row items-center gap-1">
                          <Ionicons name="shield-outline" size={10} color="#D97706" />
                          <Text numberOfLines={1} className="font-inter text-amber text-[9px] font-bold uppercase tracking-tight">
                            Deposit Due: ₹{Number(safeMember.securityDepositAmount).toLocaleString("en-IN")}
                          </Text>
                        </View>
                      )}
                      {safeMember.securityDepositStatus === "PAID" && Number(safeMember.securityDepositAmount || 0) > 0 && !isCheckedOut && (
                        <View className="bg-sage-soft/60 border border-sage/20 px-2 py-0.5 rounded-[8px] flex-row items-center gap-1">
                          <Ionicons name="shield-checkmark" size={10} color="#3F6B52" />
                          <Text numberOfLines={1} className="font-inter text-sage text-[9px] font-bold uppercase tracking-tight">
                            Deposit Paid
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* Checkout CTA */}
                    {!isCheckedOut && (
                      isCheckoutDisabled ? (
                        <View className="border border-line px-3 py-1.5 rounded-[12px] opacity-40">
                          <Text className="text-[#8A8776] font-inter font-bold text-xs">
                            Checkout
                          </Text>
                        </View>
                      ) : (
                        <TouchableOpacity
                          delayPressIn={0}
                          onPress={(e) => {
                            e.stopPropagation();
                            navigateSnappy(`/pg-owner/members/${safeMember._id}/checkout`);
                          }}
                          activeOpacity={0.7}
                          className="border border-rose px-3 py-1.5 rounded-[12px] active:bg-rose-soft/50"
                        >
                          <Text className="text-rose font-inter font-bold text-xs">
                            Checkout
                          </Text>
                        </TouchableOpacity>
                      )
                    )}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Pagination Bar */}
        {totalFiltered > 0 && (
          <View className="mt-5 p-3.5 bg-white border border-line rounded-[16px] flex-row items-center justify-between shadow-sm">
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

      {/* Select Room Filter Modal */}
      <Modal
        visible={showRoomModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowRoomModal(false)}
      >
        <Pressable
          className="flex-1 bg-black/40 items-center justify-center p-6"
          onPress={() => setShowRoomModal(false)}
        >
          <View className="bg-white border border-line rounded-[24px] p-5 w-full max-w-sm shadow-xl max-h-[70%]">
            <Text className="font-fraunces font-bold text-base text-ink-dark mb-3.5">
              Select Room Filter
            </Text>
            <ScrollView className="mb-2">
              {uniqueRooms.map((room) => (
                <TouchableOpacity
                  key={room}
                  onPress={() => {
                    setSelectedRoom(room);
                    setShowRoomModal(false);
                  }}
                  activeOpacity={0.6}
                  className={`py-3 px-4 rounded-xl mb-1.5 flex-row justify-between items-center ${
                    selectedRoom === room ? "bg-brass-soft/40" : "active:bg-bone"
                  }`}
                >
                  <Text className={`font-inter text-xs ${selectedRoom === room ? "font-bold text-brass" : "font-semibold text-ink-dark"}`}>
                    {room === "all" ? "All Rooms" : `Room ${room}`}
                  </Text>
                  {selectedRoom === room && <Ionicons name="checkmark" size={14} color="#A9782E" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              onPress={() => setShowRoomModal(false)}
              className="mt-2 bg-ink-dark py-3.5 rounded-xl active:opacity-90"
            >
              <Text className="font-inter font-bold text-center text-white text-xs">
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      {/* Select Rent Status Filter Modal */}
      <Modal
        visible={showRentModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowRentModal(false)}
      >
        <Pressable
          className="flex-1 bg-black/40 items-center justify-center p-6"
          onPress={() => setShowRentModal(false)}
        >
          <View className="bg-white border border-line rounded-[24px] p-5 w-full max-w-sm shadow-xl">
            <Text className="font-fraunces font-bold text-base text-ink-dark mb-3.5">
              Select Rent Status
            </Text>
            <View className="mb-2">
              {["all", "paid", "pending"].map((status) => (
                <TouchableOpacity
                  key={status}
                  onPress={() => {
                    setSelectedRentStatus(status);
                    setShowRentModal(false);
                  }}
                  activeOpacity={0.6}
                  className={`py-3 px-4 rounded-xl mb-1.5 flex-row justify-between items-center ${
                    selectedRentStatus === status ? "bg-brass-soft/40" : "active:bg-bone"
                  }`}
                >
                  <Text className={`font-inter text-xs ${selectedRentStatus === status ? "font-bold text-brass" : "font-semibold text-ink-dark"}`}>
                    {status === "all" ? "All Status" : status === "paid" ? "Paid" : "Pending"}
                  </Text>
                  {selectedRentStatus === status && <Ionicons name="checkmark" size={14} color="#A9782E" />}
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              onPress={() => setShowRentModal(false)}
              className="mt-2 bg-ink-dark py-3.5 rounded-xl active:opacity-90"
            >
              <Text className="font-inter font-bold text-center text-white text-xs">
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}
