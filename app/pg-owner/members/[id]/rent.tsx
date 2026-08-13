import { Pressable, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LoadingState, ErrorState, EmptyState } from "../../../../src/components/common/ScreenState";
import { AppButton } from "../../../../src/components/ui/AppButton";
import { useMember } from "../../../../src/hooks/use-members";
import { useCreateRent, useMemberRent } from "../../../../src/hooks/use-rents";
import { getApiErrorMessage } from "../../../../src/utils/api-error";
import { useState } from "react";

export default function MemberRentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const m = useMember(id);
  const q = useMemberRent(id);
  const create = useCreateRent();
  const [error, setError] = useState("");

  if (m.isPending || q.isPending) return <LoadingState label="Loading rent cycles…" />;
  if (m.isError || !m.data) return <ErrorState message="Unable to load member." />;

  const rent = q.data;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PAID":
        return { bg: "bg-emerald-50 border-emerald-100", text: "text-emerald-700" };
      case "PARTIAL":
        return { bg: "bg-amber-50 border-amber-100", text: "text-amber-700" };
      default:
        return { bg: "bg-rose-50 border-rose-100", text: "text-rust" };
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-parchment"
      contentContainerClassName="p-5 pb-10"
    >
      <View className="mb-6">
        <Text className="font-fraunces text-3xl text-ink font-bold">
          {m.data.name}'s Rent
        </Text>
        <Text className="font-inter text-slate text-sm mt-1">
          Current cycle rent collection.
        </Text>
      </View>

      {q.isError ? (
        <View className="bg-white rounded-3xl border border-slate/10 p-6 items-center shadow-sm">
          <Ionicons name="alert-circle-outline" size={32} color="#5B6478" />
          <Text className="font-fraunces text-lg text-ink font-bold mt-2">No Rent Cycle Created</Text>
          <Text className="font-inter text-slate text-xs text-center mt-1 mb-5">
            This member does not have an active billing cycle for the current month yet.
          </Text>
          <AppButton
            title="Create Rent Cycle"
            loading={create.isPending}
            onPress={async () => {
              setError("");
              try {
                await create.mutateAsync(id);
                q.refetch();
              } catch (e) {
                setError(getApiErrorMessage(e, "Failed to create rent cycle."));
              }
            }}
          />
        </View>
      ) : rent ? (
        <>
          <View className="bg-white rounded-3xl border border-slate/10 p-6 mb-6 shadow-sm">
            <View className="flex-row justify-between items-center mb-5 border-b border-slate/5 pb-4">
              <Text className="font-fraunces text-lg text-ink font-bold">Billing Cycle Status</Text>
              <View className={`px-3 py-1 rounded-full border ${getStatusBadge(rent.status).bg}`}>
                <Text className={`font-inter font-bold text-xs ${getStatusBadge(rent.status).text}`}>
                  {rent.status}
                </Text>
              </View>
            </View>

            <View className="flex-row justify-between items-center py-3 border-b border-slate/5">
              <Text className="font-inter text-sm text-slate">Rent Amount</Text>
              <Text className="font-plex font-bold text-ink text-lg">₹{rent.rentAmount}</Text>
            </View>

            <View className="flex-row justify-between items-center py-3 border-b border-slate/5">
              <Text className="font-inter text-sm text-slate">Paid Amount</Text>
              <Text className="font-plex font-bold text-emerald-600 text-lg">₹{rent.rentAmount - rent.remainingAmount}</Text>
            </View>

            <View className="flex-row justify-between items-center py-3">
              <Text className="font-inter text-sm text-slate">Outstanding Balance</Text>
              <Text className={`font-plex font-bold text-lg ${rent.remainingAmount > 0 ? "text-rust" : "text-emerald-700"}`}>
                ₹{rent.remainingAmount}
              </Text>
            </View>
          </View>

          {rent.remainingAmount > 0 ? (
            <AppButton
              title="Record Rent Payment"
              variant="gold"
              onPress={() => router.push(`/pg-owner/rent/payment?rentId=${rent._id}`)}
            />
          ) : (
            <View className="bg-emerald-50 border border-emerald-100 rounded-3xl p-5 items-center flex-row gap-3">
              <Ionicons name="checkmark-circle" size={24} color="#2E8B57" />
              <Text className="font-inter text-xs text-emerald-800 font-bold flex-1">
                This cycle is fully settled. No pending balance remains.
              </Text>
            </View>
          )}
        </>
      ) : null}

      {error ? <Text className="font-inter text-rust mt-4">{error}</Text> : null}
    </ScrollView>
  );
}
