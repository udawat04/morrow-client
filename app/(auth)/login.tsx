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

export default function LoginScreen() {
  const { login } = useAuth();
  const [serverError, setServerError] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const passwordInputRef = useRef<TextInput>(null);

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
      console.log(error)
      setServerError(getApiErrorMessage(error, "Unable to sign in. Please check your credentials."));
    }
  });

  const colorScheme = useColorScheme();
  const logoSource = colorScheme === "dark"
    ? require("../../assets/images/morrow-dark-app-icon.png")
    : require("../../assets/images/morrow-ligh-app-icon.png");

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
          <View className="mb-9 items-center">
            <Image
              source={logoSource}
              className="h-28 w-64 mb-4"
              resizeMode="contain"
            />
            <Text className="font-fraunces text-4xl text-ink">Morrow</Text>
            <Text className="font-inter text-base text-slate mt-2 text-center">Run today , Build tomorrow</Text>
          </View>

          <Field
            control={control}
            name="email"
            label="Email"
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
      <Text className="font-inter font-semibold text-ink mb-2">{label}</Text>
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
              placeholderTextColor="#5B6478"
              secureTextEntry={secureTextEntry}
              keyboardType={keyboardType}
              autoCapitalize={autoCapitalize}
              autoCorrect={false}
              returnKeyType={returnKeyType}
              onSubmitEditing={onSubmitEditing}
              className={`h-14 rounded-2xl border ${
                error ? "border-rust" : "border-slate/30"
              } bg-white pl-4 ${showPasswordToggle ? "pr-12" : "pr-4"} font-inter text-ink`}
            />
            {showPasswordToggle && (
              <Pressable
                onPress={onTogglePasswordVisibility}
                className="absolute right-4 p-1 active:opacity-70"
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={isPasswordVisible ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color="#5B6478"
                />
              </Pressable>
            )}
          </View>
        )}
      />
      {error ? <Text className="font-inter text-xs text-rust mt-1">{error}</Text> : null}
    </View>
  );
}

