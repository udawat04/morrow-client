import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { Image, Pressable, Text, TextInput, View, useColorScheme } from "react-native";
import { AppButton } from "../../src/components/ui/AppButton";
import { useAuth } from "../../src/auth/auth-context";
import { getApiErrorMessage } from "../../src/utils/api-error";
import { loginSchema, type LoginFormValues } from "../../src/schemas/auth.schemas";
import { useState } from "react";

export default function LoginScreen() {
  const { login } = useAuth();
  const [serverError, setServerError] = useState("");
  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const submit = handleSubmit(async (values) => {
    setServerError("");
    try {
      await login({ email: values.email.trim(), password: values.password });
      router.replace("/");
    } catch (error) {
      setServerError(getApiErrorMessage(error, "Unable to sign in. Please check your credentials."));
    }
  });

  const colorScheme = useColorScheme();
  const logoSource = colorScheme === "dark"
    ? require("../../assets/images/morrow-dark-logo.png")
    : require("../../assets/images/morrow-light-logo.png");

  return (
    <View className="flex-1 bg-parchment px-6 justify-center">
      <View className="mb-9 items-center">
        <Image
          source={logoSource}
          className="h-20 w-52 mb-4"
          resizeMode="contain"
        />
        <Text className="font-fraunces text-4xl text-ink">Morrow</Text>
        <Text className="font-inter text-base text-slate mt-2 text-center">Run today , Build tomorrow</Text>
      </View>

      <Field control={control} name="email" label="Email" placeholder="owner@example.com" keyboardType="email-address" autoCapitalize="none" error={errors.email?.message} />
      <Field control={control} name="password" label="Password" placeholder="Enter your password" secureTextEntry error={errors.password?.message} />

      {serverError ? <View className="mb-4 rounded-xl bg-rust/10 px-4 py-3"><Text className="font-inter text-rust">{serverError}</Text></View> : null}

      <AppButton title="Sign In" onPress={submit} loading={isSubmitting} />

      <Pressable className="mt-5 items-center" onPress={() => router.push("/forgot-password")}>
        <Text className="font-inter font-semibold text-gold">Forgot password?</Text>
      </Pressable>

      <View className="flex-row justify-center mt-6">
        <Text className="font-inter text-slate">New PG owner? </Text>
        <Pressable onPress={() => router.push("/signup")}><Text className="font-inter font-semibold text-gold">Create PG</Text></Pressable>
      </View>
    </View>
  );
}

function Field({ control, name, label, placeholder, error, secureTextEntry, keyboardType, autoCapitalize = "sentences" }: any) {
  return (
    <View className="mb-4">
      <Text className="font-inter font-semibold text-ink mb-2">{label}</Text>
      <Controller control={control} name={name} render={({ field: { value, onChange, onBlur } }) => (
        <TextInput value={value} onChangeText={onChange} onBlur={onBlur} placeholder={placeholder} placeholderTextColor="#5B6478" secureTextEntry={secureTextEntry} keyboardType={keyboardType} autoCapitalize={autoCapitalize} autoCorrect={false} className={`h-14 rounded-2xl border ${error ? "border-rust" : "border-slate/30"} bg-white px-4 font-inter text-ink`} />
      )} />
      {error ? <Text className="font-inter text-xs text-rust mt-1">{error}</Text> : null}
    </View>
  );
}
