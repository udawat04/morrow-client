import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, Text, View, Pressable, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  ErrorState,
  LoadingState,
} from "../../../src/components/common/ScreenState";
import { useCurrentRents, useMemberRent } from "../../../src/hooks/use-rents";
import { formatDateDDMMYYYY, formatPeriodDDMMYYYY } from "../../../src/utils/date";

export default function RentDetailScreen() {
  const { id, memberId } = useLocalSearchParams<{ id: string; memberId?: string }>();
  const q = useCurrentRents();
  const mq = useMemberRent(memberId || "");

  if (q.isPending || (memberId && mq.isPending)) return <LoadingState label="Loading details…" />;

  const rent =
    (Array.isArray(q.data) ? q.data : []).find((x) => x._id === id) ||
    (memberId && Array.isArray(mq.data) ? mq.data : []).find((x) => x._id === id);
  if (!rent) return <ErrorState message="Rent record not found." />;

  // Resolve member details
  const member = (rent.memberId && typeof rent.memberId === "object" ? rent.memberId : (rent.member || {})) as any;
  const rentMemberName = member.name || "Rent Cycle";

  const rentStatus = typeof rent?.status === "string" ? rent.status : "PENDING";
  const rentAmount = Number.isFinite(Number(rent?.rentAmount)) ? Number(rent.rentAmount) : 0;
  const paidAmount = Number.isFinite(Number(rent?.paidAmount)) ? Number(rent.paidAmount) : 0;
  const remainingAmount = Number.isFinite(Number(rent?.remainingAmount)) ? Number(rent.remainingAmount) : 0;
  const payments = Array.isArray(rent?.payments) ? rent.payments : [];

  // Status Styling Badge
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

  return (
    <View className="flex-1 bg-bone">
      <ScrollView contentContainerClassName="p-5 pb-24" keyboardShouldPersistTaps="handled">
        {/* Top Header */}
        <View className="flex-row justify-between items-center mb-6 mt-4">
          <Text className="font-fraunces text-3xl text-ink-dark flex-1 mr-2">{rentMemberName}</Text>
          <View className={`px-4 py-1.5 rounded-full border ${badgeBg}`}>
            <Text className={`font-inter font-bold text-xs uppercase tracking-wider ${badgeText}`}>
              {statusText}
            </Text>
          </View>
        </View>

        {/* Rent Summary Details Card */}
        <View className="bg-white rounded-[24px] border border-line p-6 mb-6 shadow-sm">
          <Text className="font-fraunces text-lg text-ink-dark mb-4 border-b border-line/60 pb-2">Rent Details</Text>
          <Line
            label="Rent Cycle Period"
            value={formatPeriodDDMMYYYY(rent.billingPeriodStart, rent.billingPeriodEnd)}
          />
          <Line
            label="Total Rent Due"
            value={`₹${rentAmount.toLocaleString("en-IN")}`}
          />
          <Line
            label="Total Rent Paid"
            value={`₹${paidAmount.toLocaleString("en-IN")}`}
            valueClassName="text-sage font-semibold"
          />
          <Line
            label="Remaining Balance"
            value={`₹${remainingAmount.toLocaleString("en-IN")}`}
            valueClassName={remainingAmount > 0 ? "text-rose font-bold" : "text-sage font-bold"}
          />
        </View>

        {/* Redirect to payment page passing rentId parameter */}
        {rentStatus !== "PAID" && (
          <View className="mb-6">
            <Pressable
              onPress={() => {
                router.push(`/pg-owner/rent/payment?rentId=${rent._id}&memberId=${member._id}`);
              }}
              className="w-full bg-brass py-4 rounded-[12px] items-center justify-center active:opacity-90 shadow-sm"
            >
              <Text className="text-white font-inter font-bold text-sm">Record Rent Payment</Text>
            </Pressable>
          </View>
        )}

        {/* Payment History Section */}
        <View className="mb-5">
          <View className="flex-row items-center gap-2 mb-4">
            <Ionicons name="receipt-outline" size={20} color="#14182A" />
            <Text className="font-fraunces text-xl text-ink-dark">Payment History</Text>
          </View>

          {payments.length === 0 ? (
            <View className="bg-white rounded-[24px] border border-line p-6 items-center justify-center shadow-sm">
              <Ionicons name="card-outline" size={32} color="#8A8776" style={{ opacity: 0.4, marginBottom: 8 }} />
              <Text className="font-inter text-ink-soft text-sm text-center">
                No payments have been recorded for this cycle yet.
              </Text>
            </View>
          ) : (
            [...payments].reverse().map((p, i) => (
              <View
                key={p._id ?? i}
                className="bg-white rounded-[16px] border border-line p-4 mb-3 shadow-sm flex-row justify-between items-center"
              >
                <View className="flex-1 mr-3">
                  <View className="flex-row items-baseline gap-1.5">
                    <Text className="font-plex font-bold text-ink-dark text-base">₹{p.amount.toLocaleString("en-IN")}</Text>
                    <Text className="font-inter text-xs text-ink-soft">via {p.paymentMethod}</Text>
                  </View>
                  <Text className="font-inter text-[#8A8776] text-xs mt-1">
                    Paid on {formatDateDDMMYYYY(p.paymentDate)} at {new Date(p.paymentDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </Text>
                  {p.note ? (
                    <View className="bg-bone rounded-[8px] p-2 mt-2 border border-line/30">
                      <Text className="font-inter text-ink-soft text-xs italic">
                        Note: {p.note}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Ionicons name="checkmark-circle" size={24} color="#3F6B52" />
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function Line({ label, value, valueClassName = "text-ink-dark font-semibold" }: { label: string; value: string; valueClassName?: string }) {
  return (
    <View className="flex-row justify-between items-center py-2.5 border-b border-line/30 last:border-b-0">
      <Text className="font-inter text-xs text-ink-soft">{label}</Text>
      <Text className={`font-inter text-xs ${valueClassName}`}>{value}</Text>
    </View>
  );
}
