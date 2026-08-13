import { zodResolver } from "@hookform/resolvers/zod";
import { router, useLocalSearchParams } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { ScrollView, Text, View, TouchableOpacity, ActivityIndicator } from "react-native";
import { useState } from "react";
import { z } from "zod";
import { FormField, Choice } from "../../../src/components/common/FormField";
import { useAddRentPayment } from "../../../src/hooks/use-rents";
import { getApiErrorMessage } from "../../../src/utils/api-error";
import { useToast } from "../../../src/components/ui/Toast";

const schema = z.object({
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  paymentMethod: z.enum(["CASH", "UPI"]),
  note: z.string().max(500).optional(),
});

export default function RentPaymentScreen() {
  const { rentId } = useLocalSearchParams<{ rentId: string }>();
  const mutation = useAddRentPayment();
  const toast = useToast();
  const [error, setError] = useState("");
  
  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { amount: 0, paymentMethod: "CASH" as const, note: "" },
  });

  const method = watch("paymentMethod");

  const submit = handleSubmit(async (v) => {
    setError("");
    try {
      await mutation.mutateAsync({
        rentId,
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

  return (
    <ScrollView
      className="flex-1 bg-bone"
      contentContainerClassName="p-5 pb-10"
    >
      <View className="mb-6 mt-4">
        <Text className="font-fraunces text-3xl text-ink-dark font-bold">Record Payment</Text>
        <Text className="font-inter text-ink-soft text-xs mt-1">
          Log a transaction towards this rent cycle.
        </Text>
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
          disabled={isSubmitting || mutation.isPending}
          activeOpacity={0.8}
          className="flex-1 bg-brass py-4 rounded-[12px] items-center justify-center flex-row gap-2 active:opacity-90 shadow-sm"
        >
          {(isSubmitting || mutation.isPending) && <ActivityIndicator size="small" color="#fff" />}
          <Text className="text-white font-inter font-bold text-sm">Confirm Payment</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
