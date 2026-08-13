import { zodResolver } from "@hookform/resolvers/zod";
import { router, useLocalSearchParams } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { Text, TextInput, View, Pressable } from "react-native";
import { useState } from "react";
import { AppButton } from "../../src/components/ui/AppButton";
import { resetPassword } from "../../src/api/auth.api";
import { resetPasswordSchema } from "../../src/schemas/auth.schemas";
import { getApiErrorMessage } from "../../src/utils/api-error";

export default function ResetPasswordScreen() {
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
    <View className="flex-1 bg-parchment px-6 justify-center">
      <Pressable onPress={() => router.back()} className="mb-7"><Text className="font-inter text-slate">← Back</Text></Pressable>
      <Text className="font-fraunces text-4xl text-ink">Reset password</Text>
      <Text className="font-inter text-slate mt-2 mb-7">Choose a new password for your PG owner account.</Text>
      <Controller control={control} name="token" render={({ field: { value, onChange } }) => <TextInput value={value} onChangeText={onChange} placeholder="Reset token" placeholderTextColor="#5B6478" autoCapitalize="none" className="h-14 rounded-2xl border border-slate/30 bg-white px-4 font-inter text-ink mb-3" />} />
      <Controller control={control} name="newPassword" render={({ field: { value, onChange } }) => <TextInput value={value} onChangeText={onChange} placeholder="New password" placeholderTextColor="#5B6478" secureTextEntry className="h-14 rounded-2xl border border-slate/30 bg-white px-4 font-inter text-ink mb-3" />} />
      <Controller control={control} name="confirmPassword" render={({ field: { value, onChange } }) => <TextInput value={value} onChangeText={onChange} placeholder="Confirm new password" placeholderTextColor="#5B6478" secureTextEntry className="h-14 rounded-2xl border border-slate/30 bg-white px-4 font-inter text-ink mb-4" />} />
      {Object.values(errors).map((error, index) => <Text key={index} className="font-inter text-xs text-rust mb-1">{String(error?.message ?? "")}</Text>)}
      {serverError ? <Text className="font-inter text-rust mb-4">{serverError}</Text> : null}
      {success ? <View className="bg-ledger/10 rounded-2xl p-4 mb-5"><Text className="font-inter text-ledger">Password reset successful. You can sign in now.</Text></View> : null}
      <AppButton title="Reset password" onPress={submit} loading={isSubmitting} />
      {success ? <Pressable onPress={() => router.replace("/login")} className="mt-5 items-center"><Text className="font-inter font-semibold text-gold">Go to sign in</Text></Pressable> : null}
    </View>
  );
}
