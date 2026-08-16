import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { Pressable, Text, TextInput, View, KeyboardAvoidingView, ScrollView, Platform } from "react-native";
import { useState } from "react";
import { AppButton } from "../../src/components/ui/AppButton";
import { forgotPassword } from "../../src/api/auth.api";
import { forgotPasswordSchema } from "../../src/schemas/auth.schemas";
import { getApiErrorMessage } from "../../src/utils/api-error";

export default function ForgotPasswordScreen() {
  const [serverError, setServerError] = useState("");
  const [sent, setSent] = useState(false);
  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });

  const submit = handleSubmit(async (values) => {
    setServerError("");
    try {
      await forgotPassword(values);
      setSent(true);
    } catch (error) {
      setServerError(getApiErrorMessage(error, "Unable to send the reset request."));
    }
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <ScrollView
        className="flex-1 bg-parchment px-6"
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="py-8">
          <Pressable onPress={() => router.back()} className="mb-7"><Text className="font-inter text-slate">← Back</Text></Pressable>
          <Text className="font-fraunces text-4xl text-ink">Forgot password</Text>
          <Text className="font-inter text-slate mt-2 mb-7">Enter your account email and we{"'ll"} send reset instructions if the account exists.</Text>

          <Text className="font-inter font-semibold text-ink mb-2">Email</Text>
          <Controller
            control={control}
            name="email"
            render={({ field: { value, onChange, onBlur } }) => (
              <TextInput
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder="owner@example.com"
                placeholderTextColor="#5B6478"
                autoCapitalize="none"
                keyboardType="email-address"
                returnKeyType="done"
                onSubmitEditing={submit}
                className="h-14 rounded-2xl border border-slate/30 bg-white px-4 font-inter text-ink"
              />
            )}
          />
          {errors.email?.message ? <Text className="font-inter text-xs text-rust mt-1 mb-4">{String(errors.email.message)}</Text> : <View className="mb-4" />}

          {serverError ? <Text className="font-inter text-rust mb-4">{serverError}</Text> : null}
          {sent ? <View className="bg-ledger/10 rounded-2xl p-4 mb-5"><Text className="font-inter text-ledger">If the account exists, reset instructions have been sent.</Text></View> : null}

          <AppButton title="Send reset link" onPress={submit} loading={isSubmitting} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
