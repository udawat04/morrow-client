import { router } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { EmptyState, ErrorState, LoadingState } from "../../../src/components/common/ScreenState";
import { useRooms } from "../../../src/hooks/use-rooms";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function RoomsScreen() {
  const query = useRooms();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "available" | "full">("all");
  const [selectedFloor, setSelectedFloor] = useState<string>("all");
  const [refreshing, setRefreshing] = useState(false);
  const isNavigatingRef = useRef(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await query.refetch();
    } finally {
      setRefreshing(false);
    }
  }, [query]);

  const rooms = useMemo(() => query.data ?? [], [query.data]);

  const availableFloors = useMemo(() => {
    const floorsSet = new Set<string>();
    rooms.forEach((r) => {
      if (r.floor && r.floor.trim()) {
        floorsSet.add(r.floor.trim());
      }
    });
    return Array.from(floorsSet).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true }),
    );
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      const roomNumStr =
        room.roomNumber !== undefined && room.roomNumber !== null
          ? String(room.roomNumber)
          : "";
      const matchSearch = roomNumStr.toLowerCase().includes(search.toLowerCase());
      const isRoomFull = (room.occupiedBeds ?? 0) >= (room.capacity ?? 0);
      const matchFilter =
        filter === "all"
          ? true
          : filter === "available"
          ? !isRoomFull
          : isRoomFull;
      const matchFloor =
        selectedFloor === "all"
          ? true
          : (room.floor?.trim().toLowerCase() === selectedFloor.trim().toLowerCase());

      return matchSearch && matchFilter && matchFloor;
    });
  }, [rooms, search, filter, selectedFloor]);

  if (query.isPending) return <LoadingState label="Loading rooms…" />;
  if (query.isError) {
    return (
      <ErrorState
        message="Unable to load rooms."
        onRetry={() => void query.refetch()}
      />
    );
  }

  // Summary counts
  const totalBeds = rooms.reduce((s, r) => s + (r.capacity ?? 0), 0);
  const occupiedBeds = rooms.reduce((s, r) => s + (r.occupiedBeds ?? 0), 0);
  const vacantBeds = Math.max(0, totalBeds - occupiedBeds);

  const allCount = rooms.length;
  const availableCount = rooms.filter((r) => (r.occupiedBeds ?? 0) < (r.capacity ?? 0)).length;
  const fullCount = rooms.filter((r) => (r.occupiedBeds ?? 0) >= (r.capacity ?? 0)).length;

  const navigateSnappy = (path: string) => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;
    router.push(path as any);
    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 800);
  };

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
        {/* Header Row */}
        <View className="flex-row items-center justify-between mb-5 mt-4">
          <View className="flex-1 mr-4">
            <Text className="font-fraunces font-bold text-3xl text-ink-dark">
              Rooms
            </Text>
            <Text className="font-inter text-xs text-ink-soft mt-1">
              Manage room capacity and stay
            </Text>
          </View>
          <TouchableOpacity
            delayPressIn={0}
            onPress={() => navigateSnappy("/pg-owner/rooms/add")}
            activeOpacity={0.7}
            className="bg-brass px-4 py-2.5 rounded-[12px] flex-row items-center gap-1.5 shadow-sm active:opacity-90"
          >
            <Ionicons name="add" size={15} color="#FFF" />
            <Text className="font-inter font-bold text-white text-xs">
              Add Room
            </Text>
          </TouchableOpacity>
        </View>

        {/* Quick Metrics Overview */}
        <View className="flex-row gap-2.5 mb-4">
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total Beds</Text>
            <Text style={styles.statVal}>{totalBeds}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Occupied</Text>
            <Text style={[styles.statVal, { color: "#2563EB" }]}>{occupiedBeds}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Vacant</Text>
            <Text style={[styles.statVal, { color: "#16A34A" }]}>{vacantBeds}</Text>
          </View>
        </View>

        {/* Search Input */}
        <View className="bg-white border border-line rounded-[16px] px-4 py-3.5 flex-row items-center gap-2.5 shadow-sm mb-3.5">
          <Ionicons name="search-outline" size={16} color="#94A3B8" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search by room number..."
            placeholderTextColor="#94A3B8"
            className="font-inter text-ink-dark text-xs flex-1 p-0"
          />
        </View>

        {/* Floor Filter Bar */}
        {availableFloors.length > 0 && (
          <View className="mb-3.5">
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center gap-1.5">
                <Ionicons name="layers-outline" size={13} color="#8A8776" />
                <Text className="font-inter text-[11px] font-bold text-ink-soft uppercase tracking-wider">
                  Floor Filter
                </Text>
              </View>
              {selectedFloor !== "all" && (
                <TouchableOpacity onPress={() => setSelectedFloor("all")} activeOpacity={0.7}>
                  <Text className="font-inter text-[11px] font-semibold text-brass">Reset</Text>
                </TouchableOpacity>
              )}
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingRight: 4 }}
            >
              <TouchableOpacity
                delayPressIn={0}
                onPress={() => setSelectedFloor("all")}
                activeOpacity={0.7}
                style={[
                  styles.floorChip,
                  selectedFloor === "all" && styles.floorChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.floorChipText,
                    selectedFloor === "all" && styles.floorChipTextActive,
                  ]}
                >
                  All Floors ({rooms.length})
                </Text>
              </TouchableOpacity>
              {availableFloors.map((floor) => {
                const count = rooms.filter(
                  (r) => r.floor?.trim().toLowerCase() === floor.toLowerCase(),
                ).length;
                const isSelected = selectedFloor.toLowerCase() === floor.toLowerCase();
                return (
                  <TouchableOpacity
                    key={floor}
                    delayPressIn={0}
                    onPress={() => setSelectedFloor(isSelected ? "all" : floor)}
                    activeOpacity={0.7}
                    style={[
                      styles.floorChip,
                      isSelected && styles.floorChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.floorChipText,
                        isSelected && styles.floorChipTextActive,
                      ]}
                    >
                      {floor} ({count})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Quick Status Filters */}
        <View className="flex-row gap-2 mb-5">
          <TouchableOpacity
            delayPressIn={0}
            onPress={() => setFilter("all")}
            activeOpacity={0.7}
            style={[styles.filterChip, filter === "all" && styles.filterChipActive]}
          >
            <Text
              style={[
                styles.filterChipText,
                filter === "all" && styles.filterChipTextActive,
              ]}
            >
              All ({allCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            delayPressIn={0}
            onPress={() => setFilter("available")}
            activeOpacity={0.7}
            style={[styles.filterChip, filter === "available" && styles.filterChipActive]}
          >
            <Text
              style={[
                styles.filterChipText,
                filter === "available" && styles.filterChipTextActive,
              ]}
            >
              Available ({availableCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            delayPressIn={0}
            onPress={() => setFilter("full")}
            activeOpacity={0.7}
            style={[styles.filterChip, filter === "full" && styles.filterChipActive]}
          >
            <Text
              style={[
                styles.filterChipText,
                filter === "full" && styles.filterChipTextActive,
              ]}
            >
              Full ({fullCount})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Room Cards List */}
        {filteredRooms.length === 0 ? (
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
              No rooms match the selected criteria.
            </Text>
          </View>
        ) : (
          <View className="gap-3.5">
            {filteredRooms.map((room) => {
              const isFull = (room.occupiedBeds ?? 0) >= (room.capacity ?? 0);
              const vacantCount = Math.max(0, (room.capacity ?? 0) - (room.occupiedBeds ?? 0));
              const occupancyRate = (room.capacity ?? 0) > 0 ? ((room.occupiedBeds ?? 0) / (room.capacity ?? 0)) * 100 : 0;

              return (
                <TouchableOpacity
                  delayPressIn={0}
                  key={room._id}
                  onPress={() => navigateSnappy(`/pg-owner/rooms/${room._id}`)}
                  activeOpacity={0.8}
                  style={styles.roomCard}
                >
                  {/* Top line accent indicator */}
                  <View style={[styles.topAccent, { backgroundColor: isFull ? "#DC2626" : "#16A34A" }]} />

                  <View className="flex-row justify-between items-center mb-3">
                    <View className="flex-row items-center gap-2.5 flex-1">
                      <View
                        style={[
                          styles.roomIcon,
                          isFull && { backgroundColor: "#FEF2F2", borderColor: "#FECDD3" },
                        ]}
                      >
                        <Ionicons
                          name="business-outline"
                          size={16}
                          color={isFull ? "#DC2626" : "#2563EB"}
                        />
                      </View>
                      <View className="flex-1">
                        <Text className="font-inter font-bold text-base text-ink-dark">
                          Room {room.roomNumber}
                        </Text>
                        <Text className="font-inter text-[11px] text-ink-soft font-semibold">
                          {room.floor ? `Floor ${room.floor} · ` : ""}{room.roomType || "Room"}
                        </Text>
                      </View>
                    </View>

                    {/* Vacant badge status */}
                    <View
                      className={`px-2.5 py-1 rounded-full ${
                        isFull ? "bg-rose-soft" : "bg-sage-soft"
                      }`}
                    >
                      <Text
                        className={`font-inter text-[9.5px] font-bold uppercase tracking-wider ${
                          isFull ? "text-rose" : "text-sage"
                        }`}
                      >
                        {isFull ? "Fully Occupied" : `${vacantCount} Bed${vacantCount > 1 ? "s" : ""} Vacant`}
                      </Text>
                    </View>
                  </View>

                  {/* Occupancy Progress Bar */}
                  <View className="mb-3.5">
                    <View className="flex-row justify-between items-center mb-1.5">
                      <Text className="font-inter text-[10px] text-ink-soft font-bold uppercase tracking-wider">
                        Occupancy
                      </Text>
                      <Text className="font-plex font-bold text-ink-dark text-xs">
                        {room.occupiedBeds ?? 0} / {room.capacity ?? 0} beds filled
                      </Text>
                    </View>
                    <View className="h-2 w-full bg-bone rounded-full overflow-hidden border border-line">
                      <View
                        style={{
                          width: `${occupancyRate}%`,
                          backgroundColor: isFull ? "#DC2626" : "#16A34A",
                        }}
                        className="h-full rounded-full"
                      />
                    </View>
                  </View>

                  {/* Footer Stats */}
                  <View className="flex-row justify-between items-center mt-1 pt-3.5 border-t border-line/60">
                    <View>
                      <Text style={styles.footLabel}>Monthly Rent</Text>
                      <Text style={styles.footVal}>₹{(room.defaultRent ?? 0).toLocaleString("en-IN")}</Text>
                    </View>
                    <TouchableOpacity
                      delayPressIn={0}
                      onPress={() => navigateSnappy(`/pg-owner/rooms/${room._id}`)}
                      activeOpacity={0.7}
                      className="bg-bone border border-line px-3 py-1.5 rounded-lg active:bg-white"
                    >
                      <Text className="font-inter font-bold text-ink-dark text-[11px]">
                        Manage Room
                      </Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 16,
    padding: 12,
    shadowColor: "#0F172A",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: "700",
    textTransform: "uppercase",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  statVal: {
    fontFamily: "System",
    fontWeight: "700",
    fontSize: 18,
    color: "#0F172A",
    marginTop: 4,
  },
  filterChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  filterChipActive: {
    backgroundColor: "#0F172A",
    borderColor: "#0F172A",
  },
  filterChipText: {
    fontFamily: "System",
    fontSize: 11.5,
    fontWeight: "700",
    color: "#334155",
  },
  filterChipTextActive: {
    color: "#FFFFFF",
  },
  floorChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
  floorChipActive: {
    backgroundColor: "#0F172A",
    borderColor: "#0F172A",
  },
  floorChipText: {
    fontFamily: "System",
    fontSize: 11.5,
    fontWeight: "600",
    color: "#334155",
  },
  floorChipTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  roomCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 20,
    padding: 18,
    shadowColor: "#0F172A",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
    position: "relative",
    overflow: "hidden",
  },
  topAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3.5,
  },
  roomIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#DBEAFE",
    alignItems: "center",
    justifyContent: "center",
  },
  footLabel: {
    fontSize: 9,
    fontWeight: "700",
    textTransform: "uppercase",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  footVal: {
    fontFamily: "System",
    fontSize: 14,
    fontWeight: "800",
    color: "#2563EB",
    marginTop: 2,
  },
});
