import { Alert, ScrollView, Text, View, StyleSheet, Platform, TouchableOpacity } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useExpenseHistory, useDeleteExpense, useRequestEditExpense } from "../../../src/hooks/use-expenses";
import { LoadingState, ErrorState } from "../../../src/components/common/ScreenState";
import { AppButton } from "../../../src/components/ui/AppButton";
import { useToast } from "../../../src/components/ui/Toast";

export default function ExpenseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useExpenseHistory();
  const del = useDeleteExpense();
  const requestEdit = useRequestEditExpense();
  const toast = useToast();

  if (q.isPending) return <LoadingState label="Loading details…" />;
  if (q.isError) return <ErrorState message="Unable to load expense." />;

  const e = (q.data ?? []).find((x) => x._id === id);
  if (!e) return <ErrorState message="Expense not found." />;

  const isToday = new Date(e.expenseDate).toDateString() === new Date().toDateString();
  const status = e.editRequestStatus || "NONE";

  const cashItems = e.items.filter((item) => item.paymentMethod === "CASH");
  const upiItems = e.items.filter((item) => item.paymentMethod === "UPI");

  return (
    <View className="flex-1 bg-bone">
      <ScrollView
        contentContainerClassName="p-5 pb-10"
        keyboardShouldPersistTaps="handled"
      >

        <View className="mb-6 mt-2">
          <Text className="font-fraunces text-3xl text-ink-dark font-bold">Expense Details</Text>
          <Text className="font-inter text-ink-soft text-xs mt-1">
            Date: {new Date(e.expenseDate).toLocaleDateString(undefined, {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </Text>
        </View>

        {/* Main card */}
        <View className="bg-white rounded-[20px] border border-line p-6 mb-6 shadow-sm">
          <Text className="font-inter text-ink-soft text-[10px] uppercase tracking-wider font-bold">
            Total Spent
          </Text>
          <Text style={styles.detailAmt}>
            ₹{e.totalAmount.toLocaleString("en-IN")}
          </Text>

          {/* Payment Method Badges */}
          <View className="flex-row flex-wrap items-center gap-2 mt-4 border-t border-line/60 pt-3.5 mb-2">
            {cashItems.length > 0 ? (
              <View className="px-2.5 py-1 rounded-[8px] bg-bone border border-line flex-row items-center gap-1">
                <Ionicons name="cash-outline" size={12} color="#2F7A4D" />
                <Text className="font-inter text-wa text-[10px] font-bold uppercase">
                  {cashItems.length} Cash
                </Text>
              </View>
            ) : null}
            {upiItems.length > 0 ? (
              <View className="px-2.5 py-1 rounded-[8px] bg-bone border border-line flex-row items-center gap-1">
                <Ionicons name="phone-portrait-outline" size={12} color="#A9782E" />
                <Text className="font-inter text-brass text-[10px] font-bold uppercase">
                  {upiItems.length} UPI
                </Text>
              </View>
            ) : null}
          </View>

          {e.items.map((item, index) => (
            <View
              key={item._id ?? index}
              className="border-t border-line/40 pt-3.5 mt-3.5 flex-row justify-between items-center"
            >
              <View className="flex-1 mr-3">
                <Text className="font-inter font-bold text-ink-dark text-sm">
                  {item.productName}
                </Text>
                <Text className="font-inter text-xs text-ink-soft mt-0.5">
                  Category: {item.categoryName ?? "Uncategorized"} • {item.paymentMethod === "CASH" ? "Cash" : "UPI"}
                </Text>
              </View>
              <Text style={styles.itemAmt}>
                ₹{(item.price ?? 0).toLocaleString("en-IN")}
              </Text>
            </View>
          ))}
        </View>

        {e.note ? (
          <View className="bg-white rounded-[20px] border border-line p-5 mb-6 shadow-sm">
            <Text className="font-inter text-[10px] text-ink-soft uppercase tracking-wider font-bold mb-1.5">
              Note
            </Text>
            <Text className="font-inter text-ink-dark text-sm leading-relaxed">
              {e.note}
            </Text>
          </View>
        ) : null}

        <View className="gap-3">
          {isToday ? (
            <>
              <AppButton
                title="Edit Expense"
                variant="outline"
                onPress={() => router.push(`/pg-owner/expenses/edit?id=${e._id}`)}
              />
              <AppButton
                title="Delete Expense"
                variant="danger"
                loading={del.isPending}
                onPress={() =>
                  Alert.alert("Delete expense", "Delete today's expense record?", [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Delete",
                      style: "destructive",
                      onPress: async () => {
                        await del.mutateAsync(e._id);
                        router.back();
                      },
                    },
                  ])
                }
              />
            </>
          ) : (
            <View className="mt-2">
              {status === "NONE" || status === "REJECTED" ? (
                <View>
                  {status === "REJECTED" ? (
                    <Text className="font-inter text-rose text-center font-bold text-xs mb-3">
                      Your previous request was rejected. You can submit again.
                    </Text>
                  ) : (
                    <Text className="font-inter text-ink-soft text-center text-xs mb-3 leading-relaxed">
                      Previous-day expenses are locked. You can request edit permission.
                    </Text>
                  )}
                  <AppButton
                    title="Request Edit Permission from Super Admin"
                    loading={requestEdit.isPending}
                    onPress={async () => {
                      try {
                        await requestEdit.mutateAsync(e._id);
                        toast.show("Edit request submitted to Super Admin.", "success");
                      } catch (err) {
                        toast.show("Unable to submit request.", "error");
                      }
                    }}
                  />
                </View>
              ) : status === "PENDING" ? (
                <View className="bg-bone border border-line rounded-[16px] p-4 flex-row items-center gap-3">
                  <Ionicons name="time-outline" size={20} color="#A9782E" />
                  <Text className="font-inter text-xs text-ink-soft font-bold flex-1 leading-relaxed">
                    Edit request is pending approval. Please wait for Super Admin action.
                  </Text>
                </View>
              ) : status === "APPROVED" ? (
                <View>
                  <View className="bg-wa-soft border border-[#C5E1D0] rounded-[16px] p-4 flex-row items-center gap-3 mb-4">
                    <Ionicons name="checkmark-circle-outline" size={20} color="#2F7A4D" />
                    <Text className="font-inter text-xs text-wa font-bold flex-1 leading-relaxed">
                      Super Admin approved request. One-time edit permission granted.
                    </Text>
                  </View>
                  <AppButton
                    title="Edit Expense"
                    onPress={() => router.push(`/pg-owner/expenses/edit?id=${e._id}`)}
                  />
                </View>
              ) : null}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  detailAmt: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontWeight: "700",
    fontSize: 32,
    color: "#14182A",
    marginTop: 4,
  },
  itemAmt: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontWeight: "600",
    fontSize: 14.5,
    color: "#14182A",
  },
});
