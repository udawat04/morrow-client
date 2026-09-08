import { Alert, Image, Modal, Platform, Pressable, ScrollView, Text, TouchableOpacity, View, ActivityIndicator } from "react-native";
import { useLocalSearchParams, router, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useRef } from "react";
import { EmptyState, ErrorState, LoadingState } from "../../../src/components/common/ScreenState";
import { useDeactivateRoom, useRoom, useRoomMembers, useRooms } from "../../../src/hooks/use-rooms";
import { useUpdateMember } from "../../../src/hooks/use-members";
import { useToast } from "../../../src/components/ui/Toast";

export default function RoomDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const room = useRoom(id);
  const members = useRoomMembers(id);
  const roomsQuery = useRooms();
  const deactivate = useDeactivateRoom();
  const updateMemberMutation = useUpdateMember();
  const toast = useToast();

  const isNavigatingRef = useRef(false);

  // States for shifting a single member
  const [shiftMemberModalOpen, setShiftMemberModalOpen] = useState(false);
  const [targetMember, setTargetMember] = useState<{ _id: string; name: string } | null>(null);
  const [selectedShiftRoomId, setSelectedShiftRoomId] = useState<string | null>(null);

  // States for shifting all members & deleting room
  const [shiftDeleteModalOpen, setShiftDeleteModalOpen] = useState(false);
  const [selectedShiftDeleteRoomId, setSelectedShiftDeleteRoomId] = useState<string | null>(null);
  const [isBulkShifting, setIsBulkShifting] = useState(false);

  if (room.isPending) return <LoadingState label="Loading room details…" />;
  if (room.isError || !room.data) {
    return (
      <ErrorState
        message="Unable to load this room."
        onRetry={() => void room.refetch()}
      />
    );
  }

  const data = room.data;
  const isFull = data.occupiedBeds >= data.capacity;
  const activeOccupants = members.data ?? [];
  const occupantsCount = activeOccupants.length;

  const navigateSnappy = (path: string) => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;
    router.push(path as any);
    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 800);
  };

  const getInitials = (name: string) => {
    if (!name) return "M";
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  };

  const handleSingleMemberShift = async () => {
    if (!targetMember || !selectedShiftRoomId) return;
    try {
      await updateMemberMutation.mutateAsync({
        id: targetMember._id,
        input: { roomId: selectedShiftRoomId } as any,
      });
      setShiftMemberModalOpen(false);
      setTargetMember(null);
      setSelectedShiftRoomId(null);
      void room.refetch();
      void members.refetch();
      void roomsQuery.refetch();
      toast.show(`${targetMember.name} shifted successfully.`, "success");
    } catch (err) {
      toast.show("Failed to shift member.", "error");
    }
  };

  const handleBulkShiftAndDelete = async () => {
    if (!selectedShiftDeleteRoomId) return;
    setIsBulkShifting(true);
    try {
      // Shift all occupants in parallel
      await Promise.all(
        activeOccupants.map((m) =>
          updateMemberMutation.mutateAsync({
            id: m._id,
            input: { roomId: selectedShiftDeleteRoomId } as any,
          })
        )
      );
      // Delete (Deactivate) the room once it is empty
      await deactivate.mutateAsync(id);
      setShiftDeleteModalOpen(false);
      setSelectedShiftDeleteRoomId(null);
      toast.show(`All members shifted and Room ${data.roomNumber} deleted successfully.`, "success");
      router.back();
    } catch (err) {
      toast.show("Failed to shift members and delete room.", "error");
    } finally {
      setIsBulkShifting(false);
    }
  };

  const handleDeletePress = () => {
    if (occupantsCount === 0) {
      Alert.alert(
        "Delete Room",
        `Are you sure you want to delete Room ${data.roomNumber}?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: async () => {
              await deactivate.mutateAsync(id);
              router.back();
            },
          },
        ]
      );
    } else {
      setShiftDeleteModalOpen(true);
      void roomsQuery.refetch();
    }
  };

  return (
    <View className="flex-1 bg-bone">
      <ScrollView contentContainerClassName="p-5 pb-24">
        <Stack.Screen
          options={{
            title: `Room ${data.roomNumber}`,
            headerRight: () => (
              <TouchableOpacity
                delayPressIn={0}
                onPress={() => navigateSnappy(`/pg-owner/rooms/${data._id}/edit`)}
                activeOpacity={0.6}
                className="mr-1 p-2 rounded-full"
              >
                <Ionicons name="create-outline" size={22} color="#14182A" />
              </TouchableOpacity>
            ),
          }}
        />

        {/* Room Header Card */}
        <View className="bg-white rounded-[24px] border border-line p-5 mb-5 shadow-sm relative overflow-hidden">
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3.5, backgroundColor: isFull ? "#A8483F" : "#3F6B52" }} />

          <View className="flex-row justify-between items-center mb-4 mt-1">
            <View className="flex-row items-center gap-2.5">
              <View className="w-9 h-9 rounded-xl bg-brass-soft border border-brass/10 items-center justify-center">
                <Ionicons name="business-outline" size={16} color="#A9782E" />
              </View>
              <View>
                <Text className="font-inter font-bold text-lg text-ink-dark">
                  Room {data.roomNumber}
                </Text>
                <Text className="font-inter text-[11px] text-ink-soft font-semibold">
                  Floor {data.floor || "—"}
                </Text>
              </View>
            </View>

            <View className={`px-2.5 py-0.5 rounded-full ${isFull ? "bg-rose-soft" : "bg-sage-soft"}`}>
              <Text className={`font-inter text-[9.5px] font-bold uppercase tracking-wider ${isFull ? "text-rose" : "text-sage"}`}>
                {isFull ? "Fully Occupied" : `${data.capacity - data.occupiedBeds} Beds Vacant`}
              </Text>
            </View>
          </View>

          <View className="border-t border-line/60 pt-3">
            <Line label="Room Type" value={data.roomType} />
            <Line label="Floor Level" value={data.floor || "—"} />
            <Line label="Capacity" value={`${data.capacity} Bed${data.capacity > 1 ? "s" : ""}`} />
            <Line label="Monthly Rent" value={`₹${(data.defaultRent ?? 0).toLocaleString("en-IN")}`} valueClassName="text-brass font-extrabold" />
          </View>
        </View>

        {/* Room Occupants Header */}
        <View className="flex-row items-center gap-2 mb-3.5 mt-2">
          <Ionicons name="people-outline" size={16} color="#14182A" />
          <Text className="font-fraunces font-bold text-base text-ink-dark tracking-tight">Room Occupants</Text>
        </View>

        {/* Occupants List */}
        {members.isPending ? (
          <LoadingState label="Loading occupants…" />
        ) : members.isError ? (
          <ErrorState
            message="Unable to load occupants."
            onRetry={() => void members.refetch()}
          />
        ) : activeOccupants.length === 0 ? (
          <EmptyState
            title="Room is empty"
            message="No active members are assigned to this room."
          />
        ) : (
          <View className="gap-3">
            {activeOccupants.map((member) => (
              <View
                key={member._id}
                className="bg-white rounded-[18px] border border-line p-4 shadow-sm flex-row items-center justify-between"
              >
                <TouchableOpacity
                  delayPressIn={0}
                  onPress={() => navigateSnappy(`/pg-owner/members/${member._id}`)}
                  activeOpacity={0.7}
                  className="flex-row items-center flex-1 mr-3"
                >
                  {member.photo ? (
                    <Image
                      source={{ uri: member.photo }}
                      className="w-10 h-10 rounded-xl border border-line mr-3"
                    />
                  ) : (
                    <View className="w-10 h-10 rounded-xl bg-brass-soft border border-brass/10 items-center justify-center mr-3">
                      <Text className="font-fraunces font-bold text-brass text-xs">
                        {getInitials(member.name)}
                      </Text>
                    </View>
                  )}
                  <View className="flex-1">
                    <Text className="font-inter font-bold text-ink-dark text-sm" numberOfLines={1}>
                      {member.name}
                    </Text>
                    <Text className="font-inter text-ink-soft text-xs mt-0.5">
                      {member.phone}
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  delayPressIn={0}
                  onPress={async () => {
                    setTargetMember({ _id: member._id, name: member.name });
                    setShiftMemberModalOpen(true);
                    await roomsQuery.refetch();
                  }}
                  activeOpacity={0.655}
                  className="border border-brass/10 bg-brass-soft px-3 py-1.5 rounded-lg active:opacity-90"
                >
                  <Text className="font-inter font-bold text-brass text-xs">
                    Shift Room
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Delete Room button */}
        <View className="mt-8">
          <TouchableOpacity
            onPress={handleDeletePress}
            disabled={deactivate.isPending}
            className="w-full bg-rose py-4 rounded-[12px] items-center justify-center active:opacity-90 shadow-sm"
          >
            <Text className="text-white font-inter font-bold text-sm">Delete Room</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* SHIFT SINGLE MEMBER MODAL */}
      <Modal
        visible={shiftMemberModalOpen}
        transparent={true}
        animationType="slide"
        onRequestClose={() => {
          setShiftMemberModalOpen(false);
          setTargetMember(null);
        }}
      >
        <View className="flex-1 justify-end bg-black/40">
          <View className="bg-white rounded-t-[32px] p-6 max-h-[80%] border-t border-line pb-8">
            {/* Header */}
            <View className="flex-row justify-between items-center mb-4">
              <Text className="font-fraunces font-bold text-xl text-ink-dark">Shift Member</Text>
              <TouchableOpacity
                delayPressIn={0}
                onPress={() => {
                  setShiftMemberModalOpen(false);
                  setTargetMember(null);
                }}
                activeOpacity={0.7}
                className="w-8 h-8 rounded-full bg-bone items-center justify-center border border-line"
              >
                <Ionicons name="close" size={18} color="#14182A" />
              </TouchableOpacity>
            </View>

            <Text className="font-inter text-ink-soft text-xs mb-4 leading-5">
              Select a new room to assign <Text className="font-bold text-ink-dark">{targetMember?.name}</Text>. Only rooms with available capacity are shown.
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
                (roomsQuery.data ?? [])
                  .filter((room) => room._id !== id && room.status === "AVAILABLE" && room.occupiedBeds < room.capacity)
                  .map((room) => {
                    const isSelected = selectedShiftRoomId === room._id;
                    const statusText = `${room.capacity - room.occupiedBeds} bed(s) vacant`;

                    return (
                      <TouchableOpacity
                        delayPressIn={0}
                        key={room._id}
                        onPress={() => setSelectedShiftRoomId(room._id)}
                        activeOpacity={0.6}
                        className={`p-3.5 rounded-xl border mb-2 flex-row justify-between items-center ${
                          isSelected
                            ? "bg-brass-soft/40 border-brass"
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
                            isSelected ? "text-brass" : "text-sage"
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
                onPress={() => {
                  setShiftMemberModalOpen(false);
                  setTargetMember(null);
                }}
                activeOpacity={0.6}
                className="flex-1 h-12 rounded-xl items-center justify-center border border-line bg-transparent"
              >
                <Text className="font-inter font-bold text-ink-soft">Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                disabled={!selectedShiftRoomId || updateMemberMutation.isPending}
                onPress={handleSingleMemberShift}
                activeOpacity={0.7}
                className={`flex-1 h-12 rounded-xl items-center justify-center flex-row gap-2 ${
                  !selectedShiftRoomId
                    ? "bg-[#E6E3DC] opacity-40"
                    : "bg-brass active:opacity-90"
                }`}
              >
                {updateMemberMutation.isPending && <ActivityIndicator size="small" color="#fff" />}
                <Text className="font-inter font-bold text-white text-sm">Shift Member</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* SHIFT ALL & DELETE MODAL */}
      <Modal
        visible={shiftDeleteModalOpen}
        transparent={true}
        animationType="slide"
        onRequestClose={() => {
          if (!isBulkShifting) {
            setShiftDeleteModalOpen(false);
          }
        }}
      >
        <View className="flex-1 justify-end bg-black/40">
          <View className="bg-white rounded-t-[32px] p-6 max-h-[80%] border-t border-line pb-8">
            {/* Header */}
            <View className="flex-row justify-between items-center mb-4">
              <Text className="font-fraunces font-bold text-xl text-ink-dark">Shift & Delete</Text>
              <TouchableOpacity
                disabled={isBulkShifting}
                delayPressIn={0}
                onPress={() => setShiftDeleteModalOpen(false)}
                activeOpacity={0.7}
                className="w-8 h-8 rounded-full bg-bone items-center justify-center border border-line"
              >
                <Ionicons name="close" size={18} color="#14182A" />
              </TouchableOpacity>
            </View>

            <Text className="font-inter text-ink-soft text-xs mb-4 leading-5">
              Room {data.roomNumber} is occupied by <Text className="font-bold text-ink-dark">{occupantsCount}</Text> member(s). Select a room with at least <Text className="font-bold text-ink-dark">{occupantsCount}</Text> vacant beds to shift all occupants before deletion.
            </Text>

            {/* Target Rooms List */}
            <ScrollView className="mb-6 max-h-80">
              {roomsQuery.isPending ? (
                <LoadingState label="Loading rooms…" />
              ) : roomsQuery.isError ? (
                <Text className="font-inter text-xs text-rose text-center py-4">Unable to load rooms.</Text>
              ) : (() => {
                const targetRooms = (roomsQuery.data ?? []).filter(
                  (room) =>
                    room._id !== id &&
                    room.status === "AVAILABLE" &&
                    room.capacity - room.occupiedBeds >= occupantsCount
                );

                if (targetRooms.length === 0) {
                  return (
                    <View className="p-4 bg-amber-soft border border-amber/10 rounded-xl flex-row items-start gap-2">
                      <Ionicons name="warning-outline" size={16} color="#D97706" style={{ marginTop: 2 }} />
                      <Text className="font-inter text-xs text-amber leading-5 font-semibold flex-1">
                        No single room has enough vacant beds ({occupantsCount}) to shift all occupants together. Please shift members individually first using the {"\"Shift Room\""} button next to their name.
                      </Text>
                    </View>
                  );
                }

                return targetRooms.map((room) => {
                  const isSelected = selectedShiftDeleteRoomId === room._id;
                  const statusText = `${room.capacity - room.occupiedBeds} beds vacant`;

                  return (
                    <TouchableOpacity
                      disabled={isBulkShifting}
                      delayPressIn={0}
                      key={room._id}
                      onPress={() => setSelectedShiftDeleteRoomId(room._id)}
                      activeOpacity={0.6}
                      className={`p-3.5 rounded-xl border mb-2 flex-row justify-between items-center ${
                        isSelected
                          ? "bg-brass-soft/40 border-brass"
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
                          isSelected ? "text-brass" : "text-sage"
                        }`}
                      >
                        {statusText}
                      </Text>
                    </TouchableOpacity>
                  );
                });
              })()}
            </ScrollView>

            {/* Actions */}
            <View className="flex-row gap-4">
              <TouchableOpacity
                disabled={isBulkShifting}
                delayPressIn={0}
                onPress={() => setShiftDeleteModalOpen(false)}
                activeOpacity={0.6}
                className="flex-1 h-12 rounded-xl items-center justify-center border border-line bg-transparent"
              >
                <Text className="font-inter font-bold text-ink-soft">Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                disabled={!selectedShiftDeleteRoomId || isBulkShifting}
                onPress={handleBulkShiftAndDelete}
                activeOpacity={0.7}
                className={`flex-1 h-12 rounded-xl items-center justify-center flex-row gap-2 ${
                  !selectedShiftDeleteRoomId || isBulkShifting
                    ? "bg-[#E6E3DC] opacity-40"
                    : "bg-brass active:opacity-90"
                }`}
              >
                {isBulkShifting && <ActivityIndicator size="small" color="#fff" />}
                <Text className="font-inter font-bold text-white text-sm">Shift & Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Line({
  label,
  value,
  valueClassName = "text-ink-dark font-semibold",
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <View className="flex-row justify-between items-center py-2.5 border-b border-line/30 last:border-b-0">
      <Text className="font-inter text-xs text-ink-soft font-semibold">{label}</Text>
      <Text className={`font-inter text-xs ${valueClassName}`}>{value}</Text>
    </View>
  );
}
