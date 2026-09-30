import { zodResolver } from "@hookform/resolvers/zod";
import { router, useLocalSearchParams } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { Text, TextInput, View, Pressable, KeyboardAvoidingView, ScrollView, Platform } from "react-native";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { AppButton } from "../../src/components/ui/AppButton";
import { resetPassword } from "../../src/api/auth.api";
import { resetPasswordSchema } from "../../src/schemas/auth.schemas";
import { getApiErrorMessage } from "../../src/utils/api-error";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function ResetPasswordScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ token?: string }>();
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState(false);
  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token: params.token ?? "", newPassword: "", confirmPassword: "" },
  });

  const submit = handleSubmit(async (values) => {
    setServerError("");
    try {
      await resetPassword(values);
      setSuccess(true);
    } catch (error) {
      setServerError(getApiErrorMessage(error, "Unable to reset password."));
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
            <Text className="font-fraunces text-2xl font-bold text-text-heading">Reset Password</Text>
            <Text className="font-inter text-xs text-text-secondary mt-1.5 mb-6">
              Choose a new password for your PG management account.
            </Text>

            <Text className="font-inter font-semibold text-xs text-text-heading mb-2">Reset Token</Text>
            <Controller
              control={control}
              name="token"
              render={({ field: { value, onChange } }) => (
                <TextInput
                  value={value}
                  onChangeText={onChange}
                  placeholder="Enter reset token from email"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                  className="h-12 rounded-xl border border-card-border bg-white px-3.5 font-inter text-sm text-text-heading mb-3"
                />
              )}
            />

            <Text className="font-inter font-semibold text-xs text-text-heading mb-2">New Password</Text>
            <Controller
              control={control}
              name="newPassword"
              render={({ field: { value, onChange } }) => (
                <TextInput
                  value={value}
                  onChangeText={onChange}
                  placeholder="Enter new password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry
                  className="h-12 rounded-xl border border-card-border bg-white px-3.5 font-inter text-sm text-text-heading mb-3"
                />
              )}
            />

            <Text className="font-inter font-semibold text-xs text-text-heading mb-2">Confirm New Password</Text>
            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { value, onChange } }) => (
                <TextInput
                  value={value}
                  onChangeText={onChange}
                  placeholder="Re-enter new password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry
                  className="h-12 rounded-xl border border-card-border bg-white px-3.5 font-inter text-sm text-text-heading mb-4"
                />
              )}
            />

            {Object.values(errors).map((error, index) => (
              <Text key={index} className="font-inter text-xs text-rose mb-1">
                {String(error?.message ?? "")}
              </Text>
            ))}

            {serverError ? (
              <View className="mb-4 rounded-xl bg-rose-soft border border-rose/20 px-4 py-3 flex-row items-center gap-2">
                <Ionicons name="alert-circle-outline" size={18} color="#DC2626" />
                <Text className="font-inter text-xs text-rose flex-1">{serverError}</Text>
              </View>
            ) : null}

            {success ? (
              <View className="bg-emerald-soft border border-emerald-accent/20 rounded-xl p-3.5 mb-5 flex-row items-center gap-2.5">
                <Ionicons name="checkmark-circle" size={18} color="#059669" />
                <Text className="font-inter text-xs text-emerald-accent font-medium flex-1">
                  Password reset successful. You can sign in now with your new credentials.
                </Text>
              </View>
            ) : null}

            <AppButton title="Reset Password" onPress={submit} variant="blue" loading={isSubmitting} />

            {success ? (
              <Pressable
                onPress={() => router.replace("/login")}
                className="mt-4 items-center flex-row justify-center gap-1"
              >
                <Text className="font-inter font-semibold text-xs text-brand-blue">Proceed to Sign In</Text>
                <Ionicons name="arrow-forward" size={14} color="#2563EB" />
              </Pressable>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
