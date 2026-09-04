import { zodResolver } from "@hookform/resolvers/zod";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState, useRef } from "react";
import { signup, signupOrganization } from "../../src/api/auth.api";
import {
  signupSchema,
  signupOrganizationSchema,
  type SignupFormValues,
  type SignupOrganizationFormValues,
} from "../../src/schemas/auth.schemas";
import type { LocalImage } from "../../src/types/auth.types";
import { getApiErrorMessage } from "../../src/utils/api-error";

export default function SignupScreen() {
  const [mode, setMode] = useState<"SINGLE_PG" | "ORGANIZATION">("SINGLE_PG");
  const [tenantPhoto, setTenantPhoto] = useState<LocalImage | undefined>();
  const [serverError, setServerError] = useState("");

  const pgAddressRef = useRef<TextInput>(null);
  const ownerNameRef = useRef<TextInput>(null);
  const ownerEmailRef = useRef<TextInput>(null);
  const ownerPhoneRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  // Form for Single PG
  const singlePgForm = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      pgName: "",
      pgAddress: "",
      gateOpeningTime: "",
      gateClosingTime: "",
      ownerName: "",
      ownerEmail: "",
      ownerPhone: "",
      password: "",
      ownerLivesInPG: true,
    },
  });

  // Form for Organization
  const orgForm = useForm<SignupOrganizationFormValues>({
    resolver: zodResolver(signupOrganizationSchema),
    defaultValues: {
      orgName: "",
      firstPgName: "",
      firstPgAddress: "",
      gateOpeningTime: "",
      gateClosingTime: "",
      ownerName: "",
      ownerEmail: "",
      ownerPhone: "",
      password: "",
      ownerLivesInPG: false,
    },
  });

  const singleOwnerLives = singlePgForm.watch("ownerLivesInPG");
  const orgOwnerLives = orgForm.watch("ownerLivesInPG");

  async function pickTenantPhoto() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission required", "Allow photo access to upload your PG photo.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.85,
    });

    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setTenantPhoto({
      uri: asset.uri,
      name: asset.fileName ?? `pg-${Date.now()}.jpg`,
      type: asset.mimeType ?? "image/jpeg",
    });
  }

  const submitSingle = singlePgForm.handleSubmit(async (values: SignupFormValues) => {
    setServerError("");
    try {
      await signup({ ...values, tenantPhoto });
      Alert.alert("PG created", "Your PG owner account was created successfully.", [
        { text: "Sign in", onPress: () => router.replace("/login") },
      ]);
    } catch (error) {
      setServerError(getApiErrorMessage(error, "Unable to create the PG. Please try again."));
    }
  });

  const submitOrg = orgForm.handleSubmit(async (values: SignupOrganizationFormValues) => {
    setServerError("");
    try {
      await signupOrganization({ ...values, tenantPhoto });
      Alert.alert(
        "Organization created",
        "Your Organization and first PG property were created successfully.",
        [{ text: "Sign in", onPress: () => router.replace("/login") }],
      );
    } catch (error) {
      setServerError(getApiErrorMessage(error, "Unable to create organization. Please try again."));
    }
  });

  const isSubmitting =
    mode === "SINGLE_PG"
      ? singlePgForm.formState.isSubmitting
      : orgForm.formState.isSubmitting;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <ScrollView
        className="flex-1 bg-parchment"
        contentContainerClassName="px-6 pt-16 pb-12"
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={() => router.back()} className="mb-6">
          <Text className="font-inter text-slate">← Back</Text>
        </Pressable>

        <Text className="font-fraunces text-4xl text-ink">Create your account</Text>
        <Text className="font-inter text-base text-slate mt-2 mb-6">
          Manage one property or an entire multi-PG network.
        </Text>

        {/* Mode Selector */}
        <View className="flex-row bg-slate/10 p-1.5 rounded-2xl mb-8 border border-slate/20">
          <Pressable
            onPress={() => {
              setMode("SINGLE_PG");
              setServerError("");
            }}
            className={`flex-1 py-3 rounded-xl items-center justify-center ${
              mode === "SINGLE_PG" ? "bg-ink shadow-sm" : ""
            }`}
          >
            <Text
              className={`font-inter font-semibold text-sm ${
                mode === "SINGLE_PG" ? "text-parchment" : "text-ink"
              }`}
            >
              Single PG
            </Text>
            <Text
              className={`font-inter text-[10px] mt-0.5 ${
                mode === "SINGLE_PG" ? "text-gold" : "text-slate"
              }`}
            >
              1 Property
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setMode("ORGANIZATION");
              setServerError("");
            }}
            className={`flex-1 py-3 rounded-xl items-center justify-center ${
              mode === "ORGANIZATION" ? "bg-ink shadow-sm" : ""
            }`}
          >
            <Text
              className={`font-inter font-semibold text-sm ${
                mode === "ORGANIZATION" ? "text-parchment" : "text-ink"
              }`}
            >
              Organization
            </Text>
            <Text
              className={`font-inter text-[10px] mt-0.5 ${
                mode === "ORGANIZATION" ? "text-gold" : "text-slate"
              }`}
            >
              Multiple Properties
            </Text>
          </Pressable>
        </View>

        {mode === "SINGLE_PG" ? (
          // ================= SINGLE PG FORM =================
          <>
            <Section title="PG details">
              <Field
                control={singlePgForm.control}
                name="pgName"
                label="PG name"
                placeholder="Enter PG name"
                error={singlePgForm.formState.errors.pgName?.message}
                returnKeyType="next"
                onSubmitEditing={() => pgAddressRef.current?.focus()}
              />
              <Field
                inputRef={pgAddressRef}
                control={singlePgForm.control}
                name="pgAddress"
                label="Address"
                placeholder="Enter PG address"
                multiline
                error={singlePgForm.formState.errors.pgAddress?.message}
              />
              <Text className="font-inter font-semibold text-ink mb-2">PG photo</Text>
              <Pressable
                onPress={pickTenantPhoto}
                className="rounded-2xl border border-slate/20 bg-white overflow-hidden mb-4"
              >
                {tenantPhoto ? (
                  <Image source={{ uri: tenantPhoto.uri }} className="h-48 w-full" resizeMode="cover" />
                ) : (
                  <View className="h-32 items-center justify-center">
                    <Text className="font-inter font-semibold text-ink">Choose PG photo</Text>
                    <Text className="font-inter text-xs text-slate mt-1">JPEG, PNG or WebP</Text>
                  </View>
                )}
              </Pressable>
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Field
                    control={singlePgForm.control}
                    name="gateOpeningTime"
                    label="Gate opens"
                    placeholder="08:00"
                    error={singlePgForm.formState.errors.gateOpeningTime?.message}
                    returnKeyType="next"
                    onSubmitEditing={() => ownerNameRef.current?.focus()}
                  />
                </View>
                <View className="flex-1">
                  <Field
                    control={singlePgForm.control}
                    name="gateClosingTime"
                    label="Gate closes"
                    placeholder="22:00"
                    error={singlePgForm.formState.errors.gateClosingTime?.message}
                    returnKeyType="next"
                    onSubmitEditing={() => ownerNameRef.current?.focus()}
                  />
                </View>
              </View>
            </Section>

            <Section title="Owner details">
              <Field
                inputRef={ownerNameRef}
                control={singlePgForm.control}
                name="ownerName"
                label="Full name"
                placeholder="Enter owner name"
                error={singlePgForm.formState.errors.ownerName?.message}
                returnKeyType="next"
                onSubmitEditing={() => ownerEmailRef.current?.focus()}
              />
              <Field
                inputRef={ownerEmailRef}
                control={singlePgForm.control}
                name="ownerEmail"
                label="Email"
                placeholder="owner@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                error={singlePgForm.formState.errors.ownerEmail?.message}
                returnKeyType="next"
                onSubmitEditing={() => ownerPhoneRef.current?.focus()}
              />
              <Field
                inputRef={ownerPhoneRef}
                control={singlePgForm.control}
                name="ownerPhone"
                label="Phone"
                placeholder="Enter phone number"
                keyboardType="phone-pad"
                error={singlePgForm.formState.errors.ownerPhone?.message}
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
              <Field
                inputRef={passwordRef}
                control={singlePgForm.control}
                name="password"
                label="Password"
                placeholder="Create password"
                secureTextEntry
                error={singlePgForm.formState.errors.password?.message}
                returnKeyType="done"
                onSubmitEditing={submitSingle}
              />

              <Text className="font-inter font-semibold text-ink mb-3">Do you live in this PG?</Text>
              <View className="flex-row gap-3">
                <Choice
                  label="Yes"
                  selected={singleOwnerLives}
                  onPress={() => singlePgForm.setValue("ownerLivesInPG", true, { shouldDirty: true })}
                />
                <Choice
                  label="No"
                  selected={!singleOwnerLives}
                  onPress={() => singlePgForm.setValue("ownerLivesInPG", false, { shouldDirty: true })}
                />
              </View>
            </Section>
          </>
        ) : (
          // ================= ORGANIZATION FORM =================
          <>
            <Section title="Organization details">
              <Field
                control={orgForm.control}
                name="orgName"
                label="Organization / Brand name"
                placeholder="e.g. Royal Stays Living"
                error={orgForm.formState.errors.orgName?.message}
                returnKeyType="next"
              />
            </Section>

            <Section title="First PG property">
              <Field
                control={orgForm.control}
                name="firstPgName"
                label="Primary PG name"
                placeholder="e.g. Royal Stays - Block A"
                error={orgForm.formState.errors.firstPgName?.message}
                returnKeyType="next"
              />
              <Field
                control={orgForm.control}
                name="firstPgAddress"
                label="Property address"
                placeholder="Enter full address"
                multiline
                error={orgForm.formState.errors.firstPgAddress?.message}
              />
              <Text className="font-inter font-semibold text-ink mb-2">PG photo (Optional)</Text>
              <Pressable
                onPress={pickTenantPhoto}
                className="rounded-2xl border border-slate/20 bg-white overflow-hidden mb-4"
              >
                {tenantPhoto ? (
                  <Image source={{ uri: tenantPhoto.uri }} className="h-48 w-full" resizeMode="cover" />
                ) : (
                  <View className="h-32 items-center justify-center">
                    <Text className="font-inter font-semibold text-ink">Choose PG photo</Text>
                    <Text className="font-inter text-xs text-slate mt-1">JPEG, PNG or WebP</Text>
                  </View>
                )}
              </Pressable>
            </Section>

            <Section title="Owner / Organization admin">
              <Field
                control={orgForm.control}
                name="ownerName"
                label="Owner full name"
                placeholder="Enter owner name"
                error={orgForm.formState.errors.ownerName?.message}
                returnKeyType="next"
              />
              <Field
                control={orgForm.control}
                name="ownerEmail"
                label="Owner email"
                placeholder="admin@brand.com"
                keyboardType="email-address"
                autoCapitalize="none"
                error={orgForm.formState.errors.ownerEmail?.message}
                returnKeyType="next"
              />
              <Field
                control={orgForm.control}
                name="ownerPhone"
                label="Phone number"
                placeholder="Enter phone number"
                keyboardType="phone-pad"
                error={orgForm.formState.errors.ownerPhone?.message}
                returnKeyType="next"
              />
              <Field
                control={orgForm.control}
                name="password"
                label="Password"
                placeholder="Create secure password"
                secureTextEntry
                error={orgForm.formState.errors.password?.message}
                returnKeyType="done"
                onSubmitEditing={submitOrg}
              />
            </Section>
          </>
        )}

        {serverError ? (
          <View className="bg-rust/10 rounded-2xl px-4 py-3 mb-5 border border-rust/20">
            <Text className="font-inter text-rust text-sm">{serverError}</Text>
          </View>
        ) : null}

        <Pressable
          disabled={isSubmitting}
          onPress={mode === "SINGLE_PG" ? submitSingle : submitOrg}
          className={`h-14 rounded-2xl items-center justify-center ${
            isSubmitting ? "bg-ink/50" : "bg-ink"
          }`}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FAF7F1" />
          ) : (
            <Text className="font-inter font-semibold text-parchment text-base">
              {mode === "SINGLE_PG" ? "Create Single PG" : "Create Organization"}
            </Text>
          )}
        </Pressable>

        <View className="flex-row justify-center mt-6">
          <Text className="font-inter text-slate">Already have an account? </Text>
          <Pressable onPress={() => router.replace("/login")}>
            <Text className="font-inter font-semibold text-gold">Sign in</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="mb-8">
      <Text className="font-fraunces text-xl text-ink mb-4">{title}</Text>
      {children}
    </View>
  );
}

function Field({
  control,
  name,
  label,
  placeholder,
  error,
  multiline = false,
  secureTextEntry = false,
  keyboardType = "default",
  autoCapitalize = "sentences",
  returnKeyType,
  onSubmitEditing,
  inputRef,
}: any) {
  return (
    <View className="mb-4">
      <Text className="font-inter font-semibold text-ink mb-2">{label}</Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { value, onChange, onBlur } }) => (
          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            placeholder={placeholder}
            placeholderTextColor="#5B6478"
            multiline={multiline}
            secureTextEntry={secureTextEntry}
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize}
            autoCorrect={false}
            returnKeyType={returnKeyType}
            onSubmitEditing={onSubmitEditing}
            textAlignVertical={multiline ? "top" : "center"}
            className={`rounded-2xl border ${
              error ? "border-rust" : "border-slate/30"
            } bg-white px-4 font-inter text-ink ${
              multiline ? "min-h-[110px] py-4" : "h-14"
            }`}
          />
        )}
      />
      {error ? <Text className="font-inter text-xs text-rust mt-1">{error}</Text> : null}
    </View>
  );
}

function Choice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`flex-1 h-12 rounded-xl items-center justify-center border ${
        selected ? "bg-ink border-ink" : "bg-white border-slate/30"
      }`}
    >
      <Text className={`font-inter font-semibold ${selected ? "text-parchment" : "text-ink"}`}>
        {label}
      </Text>
    </Pressable>
  );
}
