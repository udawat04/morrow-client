import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { Pressable, Text, TextInput, View, KeyboardAvoidingView, ScrollView, Platform } from "react-native";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { AppButton } from "../../src/components/ui/AppButton";
import { forgotPassword } from "../../src/api/auth.api";
import { forgotPasswordSchema } from "../../src/schemas/auth.schemas";
import { getApiErrorMessage } from "../../src/utils/api-error";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const [serverError, setServerError] = useState("");
  const [sent, setSent] = useState(false);
  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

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
      style={{ flex: 1, backgroundColor: "#F8FAFC", paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <ScrollView
        className="flex-1 bg-app-bg px-6"
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="py-8">
          <Pressable
            onPress={() => router.back()}
            className="flex-row items-center gap-1.5 mb-6 self-start p-1"
          >
            <Ionicons name="arrow-back" size={18} color="#64748B" />
            <Text className="font-inter font-medium text-sm text-text-secondary">Back</Text>
          </Pressable>

          <View className="bg-white rounded-3xl p-6 border border-card-border">
            <Text className="font-fraunces text-2xl font-bold text-text-heading">Forgot password</Text>
            <Text className="font-inter text-xs text-text-secondary mt-1.5 mb-6">
              Enter your account email and we will send reset instructions if the account exists.
            </Text>

            <Text className="font-inter font-semibold text-xs text-text-heading mb-2">Email Address</Text>
            <Controller
              control={control}
              name="email"
              render={({ field: { value, onChange, onBlur } }) => (
                <TextInput
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder="owner@example.com"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  returnKeyType="done"
                  onSubmitEditing={submit}
                  className="h-12 rounded-xl border border-card-border bg-white px-3.5 font-inter text-sm text-text-heading"
                />
              )}
            />
            {errors.email?.message ? (
              <Text className="font-inter text-xs text-rose mt-1 mb-4">{String(errors.email.message)}</Text>
            ) : (
              <View className="mb-4" />
            )}

            {serverError ? (
              <View className="mb-4 rounded-xl bg-rose-soft border border-rose/20 px-4 py-3 flex-row items-center gap-2">
                <Ionicons name="alert-circle-outline" size={18} color="#DC2626" />
                <Text className="font-inter text-xs text-rose flex-1">{serverError}</Text>
              </View>
            ) : null}

            {sent ? (
              <View className="bg-emerald-soft border border-emerald-accent/20 rounded-xl p-3.5 mb-5 flex-row items-start gap-2.5">
                <Ionicons name="checkmark-circle" size={18} color="#059669" />
                <Text className="font-inter text-xs text-emerald-accent font-medium flex-1">
                  If an account exists with this email, a password reset link has been sent.
                </Text>
              </View>
            ) : null}

            <AppButton title="Send Reset Link" onPress={submit} variant="blue" loading={isSubmitting} />

            <Pressable
              onPress={() => router.push("/reset-password" as any)}
              className="mt-4 items-center flex-row justify-center gap-1"
            >
              <Text className="font-inter text-xs text-text-secondary">Have a reset token?</Text>
              <Text className="font-inter font-semibold text-xs text-brand-blue">Enter Token & Reset Password</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
