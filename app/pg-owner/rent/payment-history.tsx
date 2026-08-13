import { useLocalSearchParams } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useCurrentRents } from "../../../src/hooks/use-rents";
import { LoadingState, ErrorState, EmptyState } from "../../../src/components/common/ScreenState";

export default function RentPaymentHistoryScreen() {
  const { rentId } = useLocalSearchParams<{ rentId?: string }>();
  const q = useCurrentRents();

  if (q.isPending) return <LoadingState />;
  if (q.isError) return <ErrorState message="Unable to load payments." />;

  const rent = (q.data ?? []).find((r) => r._id === rentId);
  const payments = rent?.payments ?? [];

  return (
    <ScrollView className="flex-1 bg-bone" contentContainerClassName="p-5">
      {payments.length === 0 ? (
        <EmptyState title="No payments" message="Payment history will appear here." />
      ) : (
        payments.map((p, i) => (
          <View key={p._id ?? i} className="bg-white rounded-[16px] border border-line p-4 mb-3 shadow-sm">
            <View className="flex-row justify-between">
              <Text className="font-inter font-semibold text-ink-dark">₹{p.amount.toLocaleString("en-IN")}</Text>
              <Text className="font-inter text-ink-soft text-xs font-semibold uppercase">{p.paymentMethod}</Text>
            </View>
            <Text className="font-inter text-xs text-[#8A8776] mt-2">
              {new Date(p.paymentDate).toLocaleString()}
            </Text>
            {p.note ? (
              <Text className="font-inter text-ink-soft text-xs italic mt-1.5">
                Note: {p.note}
              </Text>
            ) : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}
