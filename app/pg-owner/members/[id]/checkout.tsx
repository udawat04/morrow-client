import { ScrollView, Text, View, TouchableOpacity, ActivityIndicator } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { FormField } from "../../../../src/components/common/FormField";
import { useCheckoutMember, useMember } from "../../../../src/hooks/use-members";
import { getApiErrorMessage } from "../../../../src/utils/api-error";
import { LoadingState, ErrorState } from "../../../../src/components/common/ScreenState";

export default function CheckoutMemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useMember(id);
  const mutation = useCheckoutMember();
  const [error, setError] = useState("");
  const [notes, setNotes] = useState("");

  if (q.isPending) return <LoadingState label="Loading member details…" />;
  if (q.isError || !q.data) return <ErrorState message="Member not found." />;
  
  const m = q.data;

  const handleConfirmCheckout = async () => {
    setError("");
    try {
      await mutation.mutateAsync(id);
      router.replace("/pg-owner/(tabs)/members");
    } catch (err) {
      setError(getApiErrorMessage(err, "Checkout failed."));
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-bone"
      contentContainerClassName="p-5 pb-10"
    >
      <View className="mb-6 mt-4">
        <Text className="font-fraunces text-3xl text-ink-dark font-bold">
          Checkout {m.name}
        </Text>
        <Text className="font-inter text-ink-soft text-xs mt-1">
          Perform a checkout settlement for this member.
        </Text>
      </View>

      {/* Warning Box */}
      <View className="bg-rose-soft border border-rose/10 rounded-[20px] p-5 mb-6 shadow-sm flex-row items-start">
        <View className="mt-0.5 mr-3">
          <Ionicons name="warning-outline" size={22} color="#A8483F" />
        </View>
        <View className="flex-1">
          <Text className="font-fraunces text-rose font-bold text-base mb-1">
            Important Actions
          </Text>
          <Text className="font-inter text-ink-soft text-xs leading-5">
            Checking out {m.name} will immediately vacate their assigned room (Room {typeof m.roomId === "object" && m.roomId !== null && "roomNumber" in m.roomId ? (m.roomId as any).roomNumber : "unassigned"}), mark the room as available, and archive this member. This action is final.
          </Text>
        </View>
      </View>

      <View className="bg-white rounded-[20px] border border-line p-5 mb-6 shadow-sm">
        <FormField
          label="Checkout & Settlement Notes"
          value={notes}
          onChangeText={setNotes}
          placeholder="e.g. Cleared security deposit, reason for leaving…"
          multiline
        />
      </View>

      {error ? <Text className="font-inter text-rose font-semibold mb-4 ml-0.5">{error}</Text> : null}
      
      <View className="flex-row gap-4">
        <TouchableOpacity
          onPress={() => router.back()}
          className="flex-1 py-4 rounded-[12px] border border-line items-center justify-center active:bg-bone"
        >
          <Text className="text-ink-soft font-inter font-bold text-sm">Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleConfirmCheckout}
          disabled={mutation.isPending}
          className="flex-1 bg-rose py-4 rounded-[12px] items-center justify-center active:opacity-90 flex-row gap-2"
        >
          {mutation.isPending && <ActivityIndicator size="small" color="#fff" />}
          <Text className="text-white font-inter font-bold text-sm">Confirm Checkout</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
