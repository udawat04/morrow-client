import { router } from "expo-router";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { EmptyState, ErrorState, LoadingState } from "../../../src/components/common/ScreenState";
import { useMemberHistory } from "../../../src/hooks/use-members";

export default function MemberHistoryScreen() {
  const q = useMemberHistory();

  if (q.isPending) return <LoadingState label="Loading checkout history…" />;
  if (q.isError) {
    return (
      <ErrorState
        message="Unable to load member history."
        onRetry={() => void q.refetch()}
      />
    );
  }

  const data = q.data ?? [];

  return (
    <ScrollView
      className="flex-1 bg-parchment"
      contentContainerClassName="p-5 pb-10"
    >
      {data.length === 0 ? (
        <EmptyState
          title="No checkout history"
          message="Checked-out members will appear here."
        />
      ) : (
        data.map((m) => {
          const displayRoom =
            typeof m.roomId === "object" && m.roomId !== null && "roomNumber" in m.roomId
              ? (m.roomId as any).roomNumber
              : typeof m.room?.roomNumber === "string"
                ? m.room.roomNumber
                : typeof m.roomId === "string"
                  ? m.roomId
                  : "—";

          return (
            <Pressable
              key={m._id}
              onPress={() => router.push(`/pg-owner/members/${m._id}`)}
              className="bg-white rounded-3xl border border-slate/10 p-5 mb-4 shadow-sm flex-row items-center justify-between active:opacity-90"
            >
              <View className="flex-row items-center flex-1 mr-3">
                {m.photo ? (
                  <Image source={{ uri: m.photo }} className="w-12 h-12 rounded-full mr-4 border border-slate/10" />
                ) : (
                  <View className="w-12 h-12 rounded-full bg-slate/5 border border-slate/10 items-center justify-center mr-4">
                    <Ionicons name="person" size={20} color="#5B6478" />
                  </View>
                )}
                <View className="flex-1">
                  <Text className="font-inter font-bold text-ink text-base">
                    {m.name}
                  </Text>
                  <Text className="font-inter text-slate text-xs mt-1">
                    Room {displayRoom}
                  </Text>
                  <View className="flex-row items-center gap-1 mt-1.5">
                    <Ionicons name="exit-outline" size={12} color="#C1502E" />
                    <Text className="font-inter text-rust text-[10px] font-bold">
                      Checked out {m.checkedOutAt ? new Date(m.checkedOutAt).toLocaleDateString() : "—"}
                    </Text>
                  </View>
                </View>
              </View>

              <Ionicons name="chevron-forward" size={16} color="#5B6478" />
            </Pressable>
          );
        })
      )}
    </ScrollView>
  );
}
