import { zodResolver } from "@hookform/resolvers/zod";
import { router, useLocalSearchParams } from "expo-router";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ScrollView, Text, View, TouchableOpacity, ActivityIndicator, Pressable, KeyboardAvoidingView, Platform } from "react-native";
import { useState, useMemo, useEffect } from "react";
import { z } from "zod";
import { Ionicons } from "@expo/vector-icons";
import { FormField, Choice } from "../../../src/components/common/FormField";
import { useAddRentPayment, useMemberRent } from "../../../src/hooks/use-rents";
import { useMember } from "../../../src/hooks/use-members";
import { getApiErrorMessage } from "../../../src/utils/api-error";
import { useToast } from "../../../src/components/ui/Toast";
import { LoadingState, ErrorState } from "../../../src/components/common/ScreenState";

const schema = z.object({
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  paymentMethod: z.enum(["CASH", "UPI"]),
  note: z.string().max(500).optional(),
});

export default function RentPaymentScreen() {
  const { memberId, rentId } = useLocalSearchParams<{ memberId: string; rentId?: string }>();
  const mutation = useAddRentPayment();
  const toast = useToast();
  const [error, setError] = useState("");

  const memberQuery = useMember(memberId);
  const rentsQuery = useMemberRent(memberId);
  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(rentId || null);

  const sortedCycles = useMemo(() => {
    if (!Array.isArray(rentsQuery.data)) return [];

    let list = [...rentsQuery.data];

    const joinDateStr = memberQuery.data?.joiningDate || memberQuery.data?.monthStartDate;
    if (joinDateStr) {
      const joinDate = new Date(joinDateStr);
      const startOfJoiningMonth = new Date(joinDate.getFullYear(), joinDate.getMonth(), 1).getTime();

      list = list.filter((cycle: any) => {
        if (!cycle.billingPeriodStart) return false;
        const cycleDate = new Date(cycle.billingPeriodStart).getTime();
        return cycleDate >= startOfJoiningMonth;
      });
    }

    return list.sort(
      (a, b) =>
        new Date(b.billingPeriodStart).getTime() - new Date(a.billingPeriodStart).getTime()
    );
  }, [rentsQuery.data, memberQuery.data?.joiningDate, memberQuery.data?.monthStartDate]);

  // Default selection to oldest unpaid month or latest if all paid (within joining month onwards)
  useEffect(() => {
    if (sortedCycles.length > 0) {
      const exists = sortedCycles.some((c: any) => c._id === selectedCycleId);
      if (!selectedCycleId || !exists) {
        const oldestUnpaid = [...sortedCycles].reverse().find((c: any) => c.status !== "PAID" && c.remainingAmount > 0);
        setSelectedCycleId(oldestUnpaid?._id || sortedCycles[0]?._id);
      }
    }
  }, [sortedCycles, selectedCycleId]);

  const selectedCycle = useMemo(() => {
    return sortedCycles.find((c: any) => c._id === selectedCycleId);
  }, [sortedCycles, selectedCycleId]);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { amount: 0, paymentMethod: "CASH" as const, note: "" },
  });

  // Automatically prefill amount when cycle changes
  useEffect(() => {
    if (selectedCycle) {
      setValue("amount", selectedCycle.remainingAmount);
    }
  }, [selectedCycle, setValue]);

  const method = useWatch({ control, name: "paymentMethod" });

  const submit = handleSubmit(async (v) => {
    setError("");
    if (!selectedCycleId) {
      setError("Please select a billing cycle month.");
      return;
    }

    const outstanding = selectedCycle?.remainingAmount || 0;
    if (v.amount > outstanding) {
      setError(`Maximum payable amount is ₹${outstanding.toLocaleString("en-IN")}`);
      return;
    }

    try {
      await mutation.mutateAsync({
        rentId: selectedCycleId,
        input: {
          amount: v.amount,
          paymentMethod: v.paymentMethod,
          note: v.note || undefined,
        },
      });
      toast.show("Rent payment recorded successfully.", "success");
      router.back();
    } catch (e) {
      setError(getApiErrorMessage(e, "Unable to record payment."));
    }
  });

  if (memberQuery.isPending || rentsQuery.isPending) return <LoadingState label="Loading details…" />;
  if (memberQuery.isError || rentsQuery.isError || !memberQuery.data) return <ErrorState message="Unable to load payment details." />;

  const member = memberQuery.data;

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <ScrollView
        className="flex-1 bg-bone"
        contentContainerClassName="p-5 pb-24"
        keyboardShouldPersistTaps="handled"
      >
      <View className="mb-6 mt-4">
        <Text className="font-fraunces text-3xl text-ink-dark font-bold">Record Payment</Text>
        <Text className="font-inter text-ink-soft text-xs mt-1">
          Select month and log transaction for {member.name}.
        </Text>
      </View>

      {/* Select Billing Month */}
      <View className="mb-5">
        <Text className="font-inter font-bold text-[10px] text-[#A3A092] uppercase tracking-wider mb-2.5 ml-0.5">
          Select Month
        </Text>
        {sortedCycles.length === 0 ? (
          <Text className="font-inter text-slate text-xs italic bg-white border border-line rounded-2xl p-4">
            No active billing cycles found.
          </Text>
        ) : (
          sortedCycles.map((c: any) => {
            const isSelected = selectedCycleId === c._id;
            const cycleMonth = new Date(c.billingPeriodStart).toLocaleDateString(undefined, { month: "long", year: "numeric" });
            const isPaid = c.status === "PAID";

            return (
              <Pressable
                key={c._id}
                onPress={() => {
                  if (!isPaid) {
                    setSelectedCycleId(c._id);
                    setError("");
                  }
                }}
                className={`bg-white rounded-2xl border p-4 mb-2 flex-row justify-between items-center ${
                  isSelected
                    ? "border-brass bg-amber-soft/20"
                    : isPaid
                      ? "border-line opacity-50"
                      : "border-line active:bg-bone"
                }`}
              >
                <View className="flex-row items-center gap-3">
                  <Ionicons
                    name={isSelected ? "checkbox" : isPaid ? "checkmark-circle" : "square-outline"}
                    size={20}
                    color={isSelected ? "#A9782E" : isPaid ? "#2F7A4D" : "#8A8776"}
                  />
                  <View>
                    <Text className="font-inter font-bold text-ink-dark text-sm">{cycleMonth}</Text>
                    <Text className="font-inter text-slate text-[10px] mt-0.5">
                      Rent: ₹{c.rentAmount} · Pending: ₹{c.remainingAmount}
                    </Text>
                  </View>
                </View>
                {isPaid && (
                  <View className="bg-sage-soft border border-sage/10 px-2.5 py-0.5 rounded-full">
                    <Text className="font-inter text-sage text-[9px] uppercase font-bold tracking-wider">Paid</Text>
                  </View>
                )}
              </Pressable>
            );
          })
        )}
      </View>

      <View className="bg-white rounded-[20px] border border-line p-5 mb-6 shadow-sm">
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <FormField
              label="Payment Amount (₹)"
              placeholder="e.g. 5000"
              value={String(field.value || "")}
              onChangeText={field.onChange}
              keyboardType="numeric"
              error={errors.amount?.message}
            />
          )}
        />

        <Text className="font-inter font-bold text-[11px] uppercase tracking-wider text-ink-dark mb-2.5 ml-0.5">
          Payment Method
        </Text>
        <View className="flex-row gap-2 mb-5">
          <Choice
            label="Cash"
            selected={method === "CASH"}
            onPress={() => setValue("paymentMethod", "CASH")}
          />
          <Choice
            label="UPI / Online"
            selected={method === "UPI"}
            onPress={() => setValue("paymentMethod", "UPI")}
          />
        </View>

        <Controller
          control={control}
          name="note"
          render={({ field }) => (
            <FormField
              label="Transaction Notes"
              placeholder="e.g. Paid first installment"
              multiline
              value={field.value}
              onChangeText={field.onChange}
            />
          )}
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
          onPress={submit}
          disabled={isSubmitting || mutation.isPending || !selectedCycleId}
          activeOpacity={0.8}
          className="flex-1 bg-brass py-4 rounded-[12px] items-center justify-center flex-row gap-2 active:opacity-90 shadow-sm"
        >
          {(isSubmitting || mutation.isPending) && <ActivityIndicator size="small" color="#fff" />}
          <Text className="text-white font-inter font-bold text-sm">Confirm Payment</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}
