import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { Image, Pressable, Text, TextInput, View, useColorScheme, KeyboardAvoidingView, ScrollView, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppButton } from "../../src/components/ui/AppButton";
import { useAuth } from "../../src/auth/auth-context";
import { getApiErrorMessage } from "../../src/utils/api-error";
import { loginSchema, type LoginFormValues } from "../../src/schemas/auth.schemas";
import { useState, useRef } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useToast } from "../../src/components/ui/Toast";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const [serverError, setServerError] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const passwordInputRef = useRef<TextInput>(null);

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const toast = useToast();

  const submit = handleSubmit(async (values) => {
    setServerError("");
    try {
      await login({ email: values.email.trim(), password: values.password });
      toast.show("Signed in successfully!", "success");
      router.replace("/");
    } catch (error: any) {
      const msg = getApiErrorMessage(error, "Invalid email or password. Please try again.");
      setServerError(msg);
      toast.show(msg, "error");
    }
  });

  const colorScheme = useColorScheme();
  const logoSource = colorScheme === "dark"
    ? require("../../assets/images/pg-quick-dark-appicon.png")
    : require("../../assets/images/pg-quick-light-appicon.png");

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
          <View className="mb-8 items-center">
            <Image
              source={logoSource}
              className="h-24 w-56 mb-3"
              resizeMode="contain"
            />
            <Text className="font-fraunces text-3xl font-bold text-text-heading">PG Quick</Text>
            <Text className="font-inter text-sm text-text-secondary mt-1 text-center">
              Property & Multi-PG Management
            </Text>
          </View>

          <View className="bg-white rounded-3xl p-6 border border-card-border">
            <Field
              control={control}
              name="email"
              label="Email Address"
              placeholder="owner@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              error={errors.email?.message}
              returnKeyType="next"
              onSubmitEditing={() => passwordInputRef.current?.focus()}
            />
            
            <Field
              inputRef={passwordInputRef}
              control={control}
              name="password"
              label="Password"
              placeholder="Enter your password"
              secureTextEntry={!isPasswordVisible}
              error={errors.password?.message}
              returnKeyType="done"
              onSubmitEditing={submit}
              showPasswordToggle={true}
              isPasswordVisible={isPasswordVisible}
              onTogglePasswordVisibility={() => setIsPasswordVisible(!isPasswordVisible)}
            />

            {serverError ? (
              <View className="mb-4 rounded-xl bg-rose-soft border border-rose/20 px-4 py-3 flex-row items-center gap-2">
                <Ionicons name="alert-circle-outline" size={18} color="#DC2626" />
                <Text className="font-inter text-xs text-rose flex-1">{serverError}</Text>
              </View>
            ) : null}

            <AppButton title="Sign In" onPress={submit} variant="blue" loading={isSubmitting} />

            <Pressable className="mt-4 items-center" onPress={() => router.push("/forgot-password")}>
              <Text className="font-inter font-semibold text-xs text-brand-blue">Forgot password?</Text>
            </Pressable>
          </View>

          <View className="flex-row justify-center mt-6 items-center">
            <Text className="font-inter text-xs text-text-secondary">New PG owner? </Text>
            <Pressable onPress={() => router.push("/signup")}>
              <Text className="font-inter font-semibold text-xs text-brand-blue">Create PG Account</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({
  control,
  name,
  label,
  placeholder,
  error,
  secureTextEntry,
  keyboardType,
  autoCapitalize = "sentences",
  returnKeyType,
  onSubmitEditing,
  inputRef,
  showPasswordToggle,
  isPasswordVisible,
  onTogglePasswordVisibility,
}: any) {
  return (
    <View className="mb-4">
      <Text className="font-inter font-semibold text-xs text-text-heading mb-2">{label}</Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { value, onChange, onBlur } }) => (
          <View className="relative justify-center">
            <TextInput
              ref={inputRef}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder={placeholder}
              placeholderTextColor="#94A3B8"
              secureTextEntry={secureTextEntry}
              keyboardType={keyboardType}
              autoCapitalize={autoCapitalize}
              autoCorrect={false}
              returnKeyType={returnKeyType}
              onSubmitEditing={onSubmitEditing}
              className={`h-12 rounded-xl border ${
                error ? "border-rose" : "border-card-border"
              } bg-white pl-3.5 ${showPasswordToggle ? "pr-11" : "pr-3.5"} font-inter text-sm text-text-heading`}
            />
            {showPasswordToggle && (
              <Pressable
                onPress={onTogglePasswordVisibility}
                className="absolute right-3.5 p-1 active:opacity-70"
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={isPasswordVisible ? "eye-off-outline" : "eye-outline"}
                  size={18}
                  color="#64748B"
                />
              </Pressable>
            )}
          </View>
        )}
      />
      {error ? <Text className="font-inter text-xs text-rose mt-1">{error}</Text> : null}
    </View>
  );
}

