import { zodResolver } from "@hookform/resolvers/zod";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from "react-native";
import { useState, useRef, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { sendRegistrationOtp, signup, signupOrganization } from "../../src/api/auth.api";
import { getPublicPlans, type PlanItem } from "../../src/api/plans.api";
import {
  signupSchema,
  signupOrganizationSchema,
  type SignupFormValues,
  type SignupOrganizationFormValues,
} from "../../src/schemas/auth.schemas";
import type { LocalImage } from "../../src/types/auth.types";
import { getApiErrorMessage } from "../../src/utils/api-error";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useToast } from "../../src/components/ui/Toast";

// Fallback plans with complete rich features
const DEFAULT_SINGLE_PLANS: PlanItem[] = [
  {
    _id: "p1",
    name: "Free Trial (1 Month)",
    code: "single_free",
    type: "SINGLE_PG",
    price: 0,
    billingPeriod: "TRIAL",
    description: "1-Month full trial for independent PG owners. Account locks after 30 days.",
    maxMembers: 25,
    maxRooms: 10,
    isPopular: false,
    features: {
      rentManagement: true,
      expenses: true,
      reports: true,
      whatsappReminders: true,
      auditVisibility: false,
    },
  },
  {
    _id: "p2",
    name: "Starter (1 Month)",
    code: "single_basic",
    type: "SINGLE_PG",
    price: 499,
    billingPeriod: "MONTHLY",
    description: "Standard monthly plan for growing single PGs",
    maxMembers: 75,
    maxRooms: 30,
    isPopular: false,
    features: {
      rentManagement: true,
      expenses: true,
      reports: true,
      whatsappReminders: true,
      auditVisibility: false,
    },
  },
  {
    _id: "p3",
    name: "Pro (3 Months)",
    code: "single_pro_3m",
    type: "SINGLE_PG",
    price: 1299,
    billingPeriod: "QUARTERLY",
    description: "3-Month discounted plan with priority features and audit visibility",
    maxMembers: 250,
    maxRooms: 100,
    isPopular: true,
    features: {
      rentManagement: true,
      expenses: true,
      reports: true,
      whatsappReminders: true,
      auditVisibility: true,
    },
  },
];

const DEFAULT_ORG_PLANS: PlanItem[] = [
  {
    _id: "o1",
    name: "Org Free Trial (1 Month)",
    code: "org_free",
    type: "ORGANIZATION",
    price: 0,
    billingPeriod: "TRIAL",
    description: "1-Month full trial for multi-property operators. Locks after 30 days.",
    maxPgs: 2,
    maxMembers: 50,
    maxRooms: 20,
    isPopular: false,
    features: {
      multiplePgs: true,
      managerAccounts: true,
      reports: true,
      whatsappReminders: true,
      customBranding: false,
    },
  },
  {
    _id: "o2",
    name: "Growth (1 Month)",
    code: "org_growth",
    type: "ORGANIZATION",
    price: 1499,
    billingPeriod: "MONTHLY",
    description: "Up to 5 PG branches with centralized oversight (1 Month)",
    maxPgs: 5,
    maxMembers: 250,
    maxRooms: 100,
    isPopular: false,
    features: {
      multiplePgs: true,
      managerAccounts: true,
      reports: true,
      whatsappReminders: true,
      customBranding: false,
    },
  },
  {
    _id: "o3",
    name: "Business (3 Months)",
    code: "org_business_3m",
    type: "ORGANIZATION",
    price: 3999,
    billingPeriod: "QUARTERLY",
    description: "3-Month discounted plan for multi-branch PG networks",
    maxPgs: 15,
    maxMembers: 750,
    maxRooms: 300,
    isPopular: true,
    features: {
      multiplePgs: true,
      managerAccounts: true,
      reports: true,
      whatsappReminders: true,
      customBranding: true,
    },
  },
];

export default function SignupScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [mode, setMode] = useState<"SINGLE_PG" | "ORGANIZATION">("SINGLE_PG");
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [tenantPhoto, setTenantPhoto] = useState<LocalImage | undefined>();
  const [serverError, setServerError] = useState("");
  const [isLocating, setIsLocating] = useState(false);

  // Password Visibility States
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);

  // Dynamic Plans State
  const [plans, setPlans] = useState<PlanItem[]>(DEFAULT_SINGLE_PLANS);
  const [loadingPlans, setLoadingPlans] = useState(false);

  // OTP Modal State
  const [isOtpModalVisible, setIsOtpModalVisible] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [resendCooldown, setResendCooldown] = useState(45);
  const [pendingValues, setPendingValues] = useState<SignupFormValues | SignupOrganizationFormValues | null>(null);

  // Single PG Form
  const singlePgForm = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      pgName: "",
      pgAddress: "",
      gateOpeningTime: "06:00 AM",
      gateClosingTime: "10:30 PM",
      rentStartDay: 1,
      rentEndDay: 5,
      ownerName: "",
      ownerEmail: "",
      ownerPhone: "",
      password: "",
      confirmPassword: "",
      ownerLivesInPG: true,
      securityDepositEnabled: false,
      planCode: "single_basic",
    },
    mode: "onTouched",
  });

  // Organization Form
  const orgForm = useForm<SignupOrganizationFormValues>({
    resolver: zodResolver(signupOrganizationSchema),
    defaultValues: {
      orgName: "",
      firstPgName: "",
      firstPgAddress: "",
      gateOpeningTime: "06:00 AM",
      gateClosingTime: "10:30 PM",
      rentStartDay: 1,
      rentEndDay: 5,
      ownerName: "",
      ownerEmail: "",
      ownerPhone: "",
      password: "",
      confirmPassword: "",
      ownerLivesInPG: false,
      securityDepositEnabled: false,
      planCode: "org_growth",
    },
    mode: "onTouched",
  });

  // Fetch plans on mount and on mode change
  useEffect(() => {
    let isMounted = true;
    async function loadPlans() {
      setLoadingPlans(true);
      try {
        const fetched = await getPublicPlans(mode);
        if (isMounted && Array.isArray(fetched) && fetched.length > 0) {
          setPlans(fetched);
          const popularOrFirst = fetched.find((p) => p.isPopular) || fetched[0];
          if (popularOrFirst) {
            if (mode === "SINGLE_PG") singlePgForm.setValue("planCode", popularOrFirst.code);
            else orgForm.setValue("planCode", popularOrFirst.code);
          }
        } else if (isMounted) {
          setPlans(mode === "SINGLE_PG" ? DEFAULT_SINGLE_PLANS : DEFAULT_ORG_PLANS);
        }
      } catch {
        if (isMounted) {
          setPlans(mode === "SINGLE_PG" ? DEFAULT_SINGLE_PLANS : DEFAULT_ORG_PLANS);
        }
      } finally {
        if (isMounted) setLoadingPlans(false);
      }
    }
    loadPlans();
    return () => {
      isMounted = false;
    };
  }, [mode]);

  // Resend OTP countdown timer
  useEffect(() => {
    let timer: any;
    if (isOtpModalVisible && resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isOtpModalVisible, resendCooldown]);

  const singleOwnerLives = singlePgForm.watch("ownerLivesInPG");
  const singleDepositEnabled = singlePgForm.watch("securityDepositEnabled");
  const singlePlanCode = singlePgForm.watch("planCode");
  const singleLat = singlePgForm.watch("latitude");
  const singleLng = singlePgForm.watch("longitude");

  const orgOwnerLives = orgForm.watch("ownerLivesInPG");
  const orgDepositEnabled = orgForm.watch("securityDepositEnabled");
  const orgPlanCode = orgForm.watch("planCode");
  const orgLat = orgForm.watch("latitude");
  const orgLng = orgForm.watch("longitude");

  // Pick photo
  async function pickTenantPhoto() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast.show("Please allow photo access to upload your PG photo.", "error");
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

  // Auto-detect GPS Coordinates
  async function handleAutoDetectLocation() {
    setIsLocating(true);
    try {
      if (!Location || typeof Location.requestForegroundPermissionsAsync !== "function") {
        toast.show("GPS auto-detect requires a full app build. Please type coordinates manually.", "info");
        return;
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        toast.show("Location permission denied. You can enter coordinates manually.", "error");
        return;
      }

      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const lat = Number(loc.coords.latitude.toFixed(6));
      const lng = Number(loc.coords.longitude.toFixed(6));

      if (mode === "SINGLE_PG") {
        singlePgForm.setValue("latitude", lat, { shouldDirty: true, shouldValidate: true });
        singlePgForm.setValue("longitude", lng, { shouldDirty: true, shouldValidate: true });
      } else {
        orgForm.setValue("latitude", lat, { shouldDirty: true, shouldValidate: true });
        orgForm.setValue("longitude", lng, { shouldDirty: true, shouldValidate: true });
      }

      toast.show(`Coordinates detected: ${lat}, ${lng}`, "success");
    } catch {
      toast.show("Could not fetch current GPS location. Please enter manually.", "error");
    } finally {
      setIsLocating(false);
    }
  }

  // Step 1 Validation -> Proceed to Step 2
  async function handleProceedStep1() {
    setServerError("");
    const form = mode === "SINGLE_PG" ? singlePgForm : orgForm;
    const valid = await form.trigger([
      "ownerName",
      "ownerEmail",
      "ownerPhone",
      "password",
      "confirmPassword",
    ]);
    if (valid) {
      setStep(2);
    } else {
      toast.show("Please fill in all owner details correctly.", "error");
    }
  }

  // Step 2 Validation -> Proceed to Step 3
  async function handleProceedStep2() {
    setServerError("");
    const form = mode === "SINGLE_PG" ? singlePgForm : orgForm;
    const fieldsToValidate =
      mode === "SINGLE_PG"
        ? (["pgName", "pgAddress", "rentStartDay", "rentEndDay"] as const)
        : (["orgName", "firstPgName", "firstPgAddress", "rentStartDay", "rentEndDay"] as const);

    const valid = await form.trigger(fieldsToValidate as any);
    if (valid) {
      setStep(3);
    } else {
      toast.show("Please fill in all required property details.", "error");
    }
  }

  // Step 3: Final Submit - Requests OTP
  const submitSingle = singlePgForm.handleSubmit(async (values: SignupFormValues) => {
    setServerError("");
    try {
      await sendRegistrationOtp(values.ownerEmail, values.ownerName);
      setPendingValues(values);
      setOtpCode(""); // Keep empty so user must type code from email
      setOtpError("");
      setResendCooldown(45);
      setIsOtpModalVisible(true);
      toast.show(`Verification code sent to ${values.ownerEmail}`, "info");
    } catch (error: any) {
      const msg = getApiErrorMessage(error, "Unable to send verification code. Please try again.");
      setServerError(msg);
      toast.show(msg, "error");
    }
  });

  const submitOrg = orgForm.handleSubmit(async (values: SignupOrganizationFormValues) => {
    setServerError("");
    try {
      await sendRegistrationOtp(values.ownerEmail, values.ownerName);
      setPendingValues(values);
      setOtpCode(""); // Keep empty so user must type code from email
      setOtpError("");
      setResendCooldown(45);
      setIsOtpModalVisible(true);
      toast.show(`Verification code sent to ${values.ownerEmail}`, "info");
    } catch (error: any) {
      const msg = getApiErrorMessage(error, "Unable to send verification code. Please try again.");
      setServerError(msg);
      toast.show(msg, "error");
    }
  });

  // Verify OTP and complete account creation
  async function handleConfirmOtp() {
    if (otpCode.trim().length !== 6) {
      setOtpError("Please enter the complete 6-digit verification code.");
      return;
    }
    setOtpLoading(true);
    setOtpError("");
    try {
      if (mode === "SINGLE_PG") {
        await signup({ ...(pendingValues as SignupFormValues), otp: otpCode.trim(), tenantPhoto });
        setIsOtpModalVisible(false);
        toast.show("PG account created successfully! Welcome to PG Quick.", "success");
        setTimeout(() => {
          router.replace("/login");
        }, 1200);
      } else {
        await signupOrganization({
          ...(pendingValues as SignupOrganizationFormValues),
          otp: otpCode.trim(),
          tenantPhoto,
        });
        setIsOtpModalVisible(false);
        toast.show("Organization created successfully! Welcome to PG Quick.", "success");
        setTimeout(() => {
          router.replace("/login");
        }, 1200);
      }
    } catch (error) {
      const msg = getApiErrorMessage(error, "Verification failed. Please check your code.");
      setOtpError(msg);
      toast.show(msg, "error");
    } finally {
      setOtpLoading(false);
    }
  }

  async function handleResendOtp() {
    if (!pendingValues || resendCooldown > 0) return;
    try {
      await sendRegistrationOtp(pendingValues.ownerEmail, pendingValues.ownerName);
      setResendCooldown(45);
      setOtpError("");
      toast.show(`A new verification code was sent to ${pendingValues.ownerEmail}`, "info");
    } catch (error) {
      const msg = getApiErrorMessage(error, "Failed to resend code.");
      setOtpError(msg);
      toast.show(msg, "error");
    }
  }

  const isSubmitting =
    mode === "SINGLE_PG"
      ? singlePgForm.formState.isSubmitting
      : orgForm.formState.isSubmitting;

  const currentValues = mode === "SINGLE_PG" ? singlePgForm.getValues() : orgForm.getValues();
  const selectedPlan = plans.find(
    (p) => p.code === (mode === "SINGLE_PG" ? singlePlanCode : orgPlanCode),
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: "#F8FAFC", paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <ScrollView
        className="flex-1 bg-parchment"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Navigation & Header */}
        <Pressable
          onPress={() => {
            if (step > 1) setStep((s) => (s - 1) as 1 | 2);
            else router.back();
          }}
          className="flex-row items-center mb-4 self-start py-1 px-2 -ml-2 rounded-lg active:opacity-70"
        >
          <Ionicons name="arrow-back" size={20} color="#64748B" />
          <Text className="font-inter font-medium text-slate ml-1">
            {step === 1 ? "Back to Login" : `Back to Step ${step - 1}`}
          </Text>
        </Pressable>

        <Text className="font-fraunces text-3xl text-ink font-bold">Create your account</Text>
        <Text className="font-inter text-xs text-slate mt-1 mb-5">
          {step === 1 && "Step 1: Setup owner credentials and authentication"}
          {step === 2 && "Step 2: Add property details, timings & location"}
          {step === 3 && "Step 3: Select subscription plan & verify account"}
        </Text>

        {/* Step Progress Bar */}
        <View className="mb-6">
          <View className="flex-row items-center justify-between mb-2">
            <StepBadge
              stepNum={1}
              label="Account"
              isActive={step === 1}
              isCompleted={step > 1}
              onPress={() => setStep(1)}
            />
            <View className={`flex-1 h-0.5 mx-2 ${step > 1 ? "bg-ink" : "bg-slate/20"}`} />
            <StepBadge
              stepNum={2}
              label="Property"
              isActive={step === 2}
              isCompleted={step > 2}
              onPress={() => {
                if (step > 2) setStep(2);
              }}
            />
            <View className={`flex-1 h-0.5 mx-2 ${step > 2 ? "bg-ink" : "bg-slate/20"}`} />
            <StepBadge
              stepNum={3}
              label="Plan & Verify"
              isActive={step === 3}
              isCompleted={false}
            />
          </View>
        </View>

        {/* Mode Selector (Single PG vs Organization) - Editable on Step 1 */}
        {step === 1 && (
          <View className="flex-row bg-slate/10 p-1 rounded-2xl mb-6 border border-slate/20">
            <Pressable
              onPress={() => {
                setMode("SINGLE_PG");
                setServerError("");
              }}
              className={`flex-1 py-2.5 rounded-xl items-center justify-center ${
                mode === "SINGLE_PG" ? "bg-ink" : ""
              }`}
            >
              <Text
                className={`font-inter font-semibold text-xs ${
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
              className={`flex-1 py-2.5 rounded-xl items-center justify-center ${
                mode === "ORGANIZATION" ? "bg-ink" : ""
              }`}
            >
              <Text
                className={`font-inter font-semibold text-xs ${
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
                Multi-Branch Chain
              </Text>
            </Pressable>
          </View>
        )}

        {/* ================= STEP 1: OWNER DETAILS ================= */}
        {step === 1 && (
          <View>
            <View className="bg-white rounded-3xl p-5 border border-slate/20 mb-5">
              <Text className="font-fraunces text-lg text-ink font-semibold mb-4">
                Owner / Administrator Information
              </Text>

              <Field
                control={mode === "SINGLE_PG" ? singlePgForm.control : orgForm.control}
                name="ownerName"
                label="Full Name *"
                placeholder="e.g. Ramesh Kumar"
                error={
                  mode === "SINGLE_PG"
                    ? singlePgForm.formState.errors.ownerName?.message
                    : orgForm.formState.errors.ownerName?.message
                }
              />

              <Field
                control={mode === "SINGLE_PG" ? singlePgForm.control : orgForm.control}
                name="ownerEmail"
                label="Email Address (Used for OTP Verification) *"
                placeholder="owner@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                error={
                  mode === "SINGLE_PG"
                    ? singlePgForm.formState.errors.ownerEmail?.message
                    : orgForm.formState.errors.ownerEmail?.message
                }
              />

              <Field
                control={mode === "SINGLE_PG" ? singlePgForm.control : orgForm.control}
                name="ownerPhone"
                label="Mobile Phone Number *"
                placeholder="10-digit mobile number"
                keyboardType="phone-pad"
                error={
                  mode === "SINGLE_PG"
                    ? singlePgForm.formState.errors.ownerPhone?.message
                    : orgForm.formState.errors.ownerPhone?.message
                }
              />

              <Field
                control={mode === "SINGLE_PG" ? singlePgForm.control : orgForm.control}
                name="password"
                label="Password (min 8 characters) *"
                placeholder="Create a strong password"
                secureTextEntry={!isPasswordVisible}
                showPasswordToggle={true}
                isPasswordVisible={isPasswordVisible}
                onTogglePasswordVisibility={() => setIsPasswordVisible(!isPasswordVisible)}
                error={
                  mode === "SINGLE_PG"
                    ? singlePgForm.formState.errors.password?.message
                    : orgForm.formState.errors.password?.message
                }
              />

              <Field
                control={mode === "SINGLE_PG" ? singlePgForm.control : orgForm.control}
                name="confirmPassword"
                label="Confirm Password *"
                placeholder="Re-enter password"
                secureTextEntry={!isConfirmPasswordVisible}
                showPasswordToggle={true}
                isPasswordVisible={isConfirmPasswordVisible}
                onTogglePasswordVisibility={() => setIsConfirmPasswordVisible(!isConfirmPasswordVisible)}
                error={
                  mode === "SINGLE_PG"
                    ? singlePgForm.formState.errors.confirmPassword?.message
                    : orgForm.formState.errors.confirmPassword?.message
                }
              />
            </View>

            <Pressable
              onPress={handleProceedStep1}
              className="h-14 rounded-2xl bg-ink items-center justify-center flex-row active:opacity-90"
            >
              <Text className="font-inter font-semibold text-parchment text-base mr-2">
                Continue to Property Details
              </Text>
              <Ionicons name="arrow-forward" size={18} color="#FAF7F1" />
            </Pressable>
          </View>
        )}

        {/* ================= STEP 2: PROPERTY DETAILS ================= */}
        {step === 2 && (
          <View>
            <View className="bg-white rounded-3xl p-5 border border-slate/20 mb-5">
              <Text className="font-fraunces text-lg text-ink font-semibold mb-3">
                {mode === "SINGLE_PG" ? "Property & Operations" : "Organization & Primary PG"}
              </Text>

              {mode === "ORGANIZATION" && (
                <Field
                  control={orgForm.control}
                  name="orgName"
                  label="Organization / Brand Name *"
                  placeholder="e.g. Royal Stays Living Spaces"
                  error={orgForm.formState.errors.orgName?.message}
                />
              )}

              <Field
                control={mode === "SINGLE_PG" ? singlePgForm.control : orgForm.control}
                name={mode === "SINGLE_PG" ? "pgName" : "firstPgName"}
                label={mode === "SINGLE_PG" ? "PG Property Name *" : "First PG Branch Name *"}
                placeholder="e.g. Royal Stays - Block A"
                error={
                  mode === "SINGLE_PG"
                    ? singlePgForm.formState.errors.pgName?.message
                    : orgForm.formState.errors.firstPgName?.message
                }
              />

              <Field
                control={mode === "SINGLE_PG" ? singlePgForm.control : orgForm.control}
                name={mode === "SINGLE_PG" ? "pgAddress" : "firstPgAddress"}
                label="Full Property Address *"
                placeholder="Street address, landmark, area & city"
                multiline
                error={
                  mode === "SINGLE_PG"
                    ? singlePgForm.formState.errors.pgAddress?.message
                    : orgForm.formState.errors.firstPgAddress?.message
                }
              />

              {/* Property Photo */}
              <Text className="font-inter font-semibold text-xs text-ink mb-1.5">Property Photo (Optional)</Text>
              <Pressable
                onPress={pickTenantPhoto}
                className="rounded-2xl border border-slate/20 bg-white overflow-hidden mb-4 active:opacity-90"
              >
                {tenantPhoto ? (
                  <View className="relative">
                    <Image source={{ uri: tenantPhoto.uri }} className="h-40 w-full" resizeMode="cover" />
                    <Pressable
                      onPress={() => setTenantPhoto(undefined)}
                      className="absolute top-3 right-3 bg-black/60 px-3 py-1.5 rounded-full flex-row items-center"
                    >
                      <Ionicons name="trash-outline" size={14} color="#FFF" />
                      <Text className="text-white text-xs font-inter ml-1">Remove</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View className="h-24 items-center justify-center bg-slate/5 border-dashed border border-slate/25 rounded-2xl">
                    <Ionicons name="camera-outline" size={24} color="#64748B" />
                    <Text className="font-inter font-semibold text-xs text-ink mt-1">Upload PG Photo</Text>
                    <Text className="font-inter text-[10px] text-slate">JPEG, PNG or WebP</Text>
                  </View>
                )}
              </Pressable>

              {/* Geo Coordinates with Auto-detect button */}
              <View className="p-3.5 bg-slate/5 rounded-2xl border border-slate/20 mb-4">
                <View className="flex-row items-center justify-between mb-2">
                  <View className="flex-row items-center">
                    <Ionicons name="location" size={16} color="#1B2A4C" />
                    <Text className="font-inter font-semibold text-xs text-ink ml-1.5">
                      GPS Coordinates
                    </Text>
                  </View>
                  <Pressable
                    onPress={handleAutoDetectLocation}
                    disabled={isLocating}
                    className="flex-row items-center bg-gold/15 px-3 py-1.5 rounded-xl border border-gold/30 active:opacity-75"
                  >
                    {isLocating ? (
                      <ActivityIndicator size="small" color="#C89B3C" />
                    ) : (
                      <>
                        <Ionicons name="navigate" size={13} color="#C89B3C" />
                        <Text className="font-inter font-semibold text-[11px] text-gold ml-1">
                          Auto-Detect GPS
                        </Text>
                      </>
                    )}
                  </Pressable>
                </View>

                <Text className="font-inter text-[11px] text-slate mb-3">
                  Allows tenants and maps to find your exact PG location.
                </Text>

                <View className="flex-row gap-3">
                  <View className="flex-1">
                    <Field
                      control={mode === "SINGLE_PG" ? singlePgForm.control : orgForm.control}
                      name="latitude"
                      label="Latitude"
                      placeholder="e.g. 12.9716"
                      keyboardType="decimal-pad"
                    />
                  </View>
                  <View className="flex-1">
                    <Field
                      control={mode === "SINGLE_PG" ? singlePgForm.control : orgForm.control}
                      name="longitude"
                      label="Longitude"
                      placeholder="e.g. 77.5946"
                      keyboardType="decimal-pad"
                    />
                  </View>
                </View>
              </View>

              {/* Gate Timings */}
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Field
                    control={mode === "SINGLE_PG" ? singlePgForm.control : orgForm.control}
                    name="gateOpeningTime"
                    label="Gate Opens"
                    placeholder="06:00 AM"
                  />
                </View>
                <View className="flex-1">
                  <Field
                    control={mode === "SINGLE_PG" ? singlePgForm.control : orgForm.control}
                    name="gateClosingTime"
                    label="Gate Closes"
                    placeholder="10:30 PM"
                  />
                </View>
              </View>

              {/* Rent Cycle Payment Window */}
              <View className="p-3.5 bg-slate/5 rounded-2xl border border-slate/20 mb-4">
                <View className="flex-row items-center mb-1">
                  <Ionicons name="calendar-outline" size={16} color="#1B2A4C" />
                  <Text className="font-inter font-semibold text-xs text-ink ml-1.5">
                    Monthly Rent Cycle Window
                  </Text>
                </View>
                <Text className="font-inter text-[11px] text-slate mb-3">
                  Due dates for members (e.g. 1st to 5th of every month).
                </Text>
                <View className="flex-row gap-3">
                  <View className="flex-1">
                    <Field
                      control={mode === "SINGLE_PG" ? singlePgForm.control : orgForm.control}
                      name="rentStartDay"
                      label="Start Day (1-31)"
                      placeholder="1"
                      keyboardType="number-pad"
                      error={
                        mode === "SINGLE_PG"
                          ? singlePgForm.formState.errors.rentStartDay?.message
                          : orgForm.formState.errors.rentStartDay?.message
                      }
                    />
                  </View>
                  <View className="flex-1">
                    <Field
                      control={mode === "SINGLE_PG" ? singlePgForm.control : orgForm.control}
                      name="rentEndDay"
                      label="End Day (1-31)"
                      placeholder="5"
                      keyboardType="number-pad"
                      error={
                        mode === "SINGLE_PG"
                          ? singlePgForm.formState.errors.rentEndDay?.message
                          : orgForm.formState.errors.rentEndDay?.message
                      }
                    />
                  </View>
                </View>
              </View>

              {/* Single PG: Owner lives inside PG */}
              {mode === "SINGLE_PG" && (
                <View className="mb-4">
                  <Text className="font-inter font-semibold text-xs text-ink mb-1.5">
                    Do you live inside this PG property?
                  </Text>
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
                </View>
              )}

              {/* Security Deposit Toggle */}
              <View>
                <Text className="font-inter font-semibold text-xs text-ink mb-1">
                  Security Deposit Tracking
                </Text>
                <Text className="font-inter text-[11px] text-slate mb-2">
                  Enable collection and tracking of member security deposits.
                </Text>
                <View className="flex-row gap-3">
                  <Choice
                    label="Enabled"
                    selected={Boolean(mode === "SINGLE_PG" ? singleDepositEnabled : orgDepositEnabled)}
                    onPress={() => {
                      if (mode === "SINGLE_PG") singlePgForm.setValue("securityDepositEnabled", true);
                      else orgForm.setValue("securityDepositEnabled", true);
                    }}
                  />
                  <Choice
                    label="Disabled"
                    selected={!Boolean(mode === "SINGLE_PG" ? singleDepositEnabled : orgDepositEnabled)}
                    onPress={() => {
                      if (mode === "SINGLE_PG") singlePgForm.setValue("securityDepositEnabled", false);
                      else orgForm.setValue("securityDepositEnabled", false);
                    }}
                  />
                </View>
              </View>
            </View>

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setStep(1)}
                style={{ flex: 1 }}
                className="h-14 rounded-2xl bg-white border border-slate/25 items-center justify-center active:opacity-80 px-3"
              >
                <Text className="font-inter font-semibold text-ink text-sm">← Back</Text>
              </Pressable>
              <Pressable
                onPress={handleProceedStep2}
                style={{ flex: 2 }}
                className="h-14 rounded-2xl bg-ink items-center justify-center flex-row active:opacity-90 px-4"
              >
                <Text className="font-inter font-semibold text-parchment text-sm mr-2" numberOfLines={1}>
                  Continue to Plan
                </Text>
                <Ionicons name="arrow-forward" size={16} color="#FAF7F1" />
              </Pressable>
            </View>
          </View>
        )}

        {/* ================= STEP 3: PLANS & COMPLETE ================= */}
        {step === 3 && (
          <View>
            <View className="mb-4">
              <Text className="font-fraunces text-xl text-ink font-bold mb-1">
                Choose Subscription Plan
              </Text>
              <Text className="font-inter text-xs text-slate">
                Select the tier that fits your capacity. You can upgrade anytime.
              </Text>
            </View>

            {loadingPlans ? (
              <ActivityIndicator size="small" color="#1B2A4C" className="my-6" />
            ) : (
              <View className="gap-3.5 mb-6">
                {plans.map((p) => {
                  const isSelected =
                    (mode === "SINGLE_PG" ? singlePlanCode : orgPlanCode) === p.code;
                  return (
                    <RichPlanCard
                      key={p.code}
                      plan={p}
                      isSelected={isSelected}
                      onSelect={() => {
                        if (mode === "SINGLE_PG") singlePgForm.setValue("planCode", p.code);
                        else orgForm.setValue("planCode", p.code);
                      }}
                    />
                  );
                })}
              </View>
            )}

            {/* Registration Summary Card */}
            <View className="bg-white rounded-3xl p-5 border border-slate/20 mb-6">
              <Text className="font-inter font-bold text-xs uppercase tracking-wider text-slate mb-3">
                Registration Summary
              </Text>
              <SummaryRow label="Account Type" value={mode === "SINGLE_PG" ? "Single PG" : "Organization"} />
              <SummaryRow label="Owner" value={currentValues.ownerName} />
              <SummaryRow label="Email (Verification)" value={currentValues.ownerEmail} />
              <SummaryRow
                label="Property Name"
                value={(currentValues as any).pgName || (currentValues as any).firstPgName}
              />
              <SummaryRow
                label="Selected Plan"
                value={`${selectedPlan?.name || "Standard"} (${selectedPlan?.price === 0 ? "Free" : `₹${selectedPlan?.price}/mo`})`}
                highlight
              />
            </View>

            {serverError ? (
              <View className="bg-rust/10 rounded-2xl px-4 py-3 mb-5 border border-rust/20 flex-row items-center gap-2">
                <Ionicons name="alert-circle-outline" size={18} color="#C94A29" />
                <Text className="font-inter text-rust text-xs flex-1">{serverError}</Text>
              </View>
            ) : null}

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setStep(2)}
                style={{ flex: 1 }}
                className="h-14 rounded-2xl bg-white border border-slate/25 items-center justify-center active:opacity-80 px-3"
              >
                <Text className="font-inter font-semibold text-ink text-sm">← Back</Text>
              </Pressable>
              <Pressable
                disabled={isSubmitting}
                onPress={mode === "SINGLE_PG" ? submitSingle : submitOrg}
                style={{ flex: 2 }}
                className={`h-14 rounded-2xl items-center justify-center px-4 ${
                  isSubmitting ? "bg-ink/60" : "bg-ink active:opacity-90"
                }`}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FAF7F1" />
                ) : (
                  <Text className="font-inter font-semibold text-parchment text-sm" numberOfLines={1}>
                    Verify & Create Account
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        )}

        <View className="flex-row justify-center mt-6 items-center">
          <Text className="font-inter text-xs text-slate">Already have an account? </Text>
          <Pressable onPress={() => router.replace("/login")}>
            <Text className="font-inter font-semibold text-xs text-gold">Sign in</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Modern, Secure OTP Verification Modal */}
      <Modal
        visible={isOtpModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOtpModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1 bg-black/65 items-center justify-center p-5"
        >
          <View className="bg-white w-full max-w-sm rounded-3xl p-6 border border-slate/10">
            <View className="items-center mb-4">
              <View className="w-14 h-14 rounded-2xl bg-gold/15 items-center justify-center mb-3">
                <Ionicons name="mail-open-outline" size={28} color="#C89B3C" />
              </View>
              <Text className="font-fraunces text-2xl text-ink text-center font-bold">
                Verify Email Address
              </Text>
              <Text className="font-inter text-xs text-slate text-center mt-1">
                Enter the 6-digit code dispatched to
              </Text>
              <View className="bg-slate/10 px-3 py-1 rounded-full mt-1.5">
                <Text className="font-inter font-semibold text-xs text-ink">
                  {pendingValues?.ownerEmail}
                </Text>
              </View>
            </View>

            {otpError ? (
              <View className="bg-rust/10 p-3 rounded-xl mb-4 flex-row items-center gap-2 border border-rust/20">
                <Ionicons name="warning-outline" size={16} color="#C94A29" />
                <Text className="font-inter text-xs text-rust flex-1">{otpError}</Text>
              </View>
            ) : null}

            {/* OTP 6-Digit Display & Input */}
            <View className="relative mb-5">
              <TextInput
                value={otpCode}
                onChangeText={(text) => {
                  setOtpCode(text.replace(/\D/g, "").slice(0, 6));
                  setOtpError("");
                }}
                placeholder=""
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
                className="absolute inset-0 opacity-0 z-10 text-transparent"
              />
              <View className="flex-row justify-between gap-2">
                {[0, 1, 2, 3, 4, 5].map((idx) => {
                  const digit = otpCode[idx] || "";
                  const isCurrent = otpCode.length === idx;
                  return (
                    <View
                      key={idx}
                      className={`flex-1 h-13 py-3 rounded-xl items-center justify-center border-2 ${
                        isCurrent
                          ? "border-gold bg-gold/5"
                          : digit
                          ? "border-ink bg-slate/5"
                          : "border-slate/20 bg-slate/5"
                      }`}
                    >
                      <Text className="font-inter text-xl font-bold text-ink">
                        {digit}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            <Pressable
              onPress={handleConfirmOtp}
              disabled={otpLoading || otpCode.trim().length !== 6}
              className={`h-13 py-3.5 rounded-xl items-center justify-center mb-3 ${
                otpLoading || otpCode.trim().length !== 6 ? "bg-ink/50" : "bg-ink active:opacity-90"
              }`}
            >
              {otpLoading ? (
                <ActivityIndicator color="#F4EFEA" />
              ) : (
                <Text className="font-inter font-bold text-parchment text-sm">
                  Verify & Finish Registration
                </Text>
              )}
            </Pressable>

            {/* Resend & Change Email footer */}
            <View className="flex-row items-center justify-between mt-2 pt-3 border-t border-slate/10">
              <Pressable
                onPress={() => setIsOtpModalVisible(false)}
                disabled={otpLoading}
                className="py-1.5 px-2 active:opacity-70"
              >
                <Text className="font-inter text-xs text-slate">Change details</Text>
              </Pressable>

              <Pressable
                onPress={handleResendOtp}
                disabled={otpLoading || resendCooldown > 0}
                className="py-1.5 px-2 active:opacity-70 flex-row items-center"
              >
                {resendCooldown > 0 ? (
                  <Text className="font-inter text-xs text-slate">
                    Resend in {resendCooldown}s
                  </Text>
                ) : (
                  <Text className="font-inter text-xs font-semibold text-gold">
                    Resend Code
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function StepBadge({
  stepNum,
  label,
  isActive,
  isCompleted,
  onPress,
}: {
  stepNum: number;
  label: string;
  isActive: boolean;
  isCompleted: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress || (!isActive && !isCompleted)}
      className="items-center"
    >
      <View
        className={`w-7 h-7 rounded-full items-center justify-center mb-1 ${
          isCompleted
            ? "bg-ink"
            : isActive
            ? "bg-gold"
            : "bg-slate/15 border border-slate/30"
        }`}
      >
        {isCompleted ? (
          <Ionicons name="checkmark" size={14} color="#FAF7F1" />
        ) : (
          <Text
            className={`font-inter text-xs font-bold ${
              isActive ? "text-ink" : "text-slate"
            }`}
          >
            {stepNum}
          </Text>
        )}
      </View>
      <Text
        className={`font-inter text-[11px] font-semibold ${
          isActive ? "text-ink" : isCompleted ? "text-slate" : "text-slate/60"
        }`}
      >
        {label}
      </Text>
    </Pressable>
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
  showPasswordToggle = false,
  isPasswordVisible = false,
  onTogglePasswordVisibility,
}: any) {
  return (
    <View className="mb-3.5">
      <Text className="font-inter font-semibold text-xs text-ink mb-1.5">{label}</Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { value, onChange, onBlur } }) => (
          <View className="relative justify-center">
            <TextInput
              value={value !== undefined && value !== null ? String(value) : ""}
              onChangeText={(text) => {
                if (keyboardType === "number-pad") {
                  const num = text === "" ? undefined : Number(text.replace(/\D/g, ""));
                  onChange(num);
                } else if (keyboardType === "decimal-pad") {
                  const clean = text.replace(/[^0-9.]/g, "");
                  const num = clean === "" ? undefined : Number(clean);
                  onChange(isNaN(num as any) ? undefined : num);
                } else {
                  onChange(text);
                }
              }}
              onBlur={onBlur}
              placeholder={placeholder}
              placeholderTextColor="#94A3B8"
              multiline={multiline}
              secureTextEntry={secureTextEntry}
              keyboardType={keyboardType}
              autoCapitalize={autoCapitalize}
              autoCorrect={false}
              textAlignVertical={multiline ? "top" : "center"}
              className={`rounded-xl border ${
                error ? "border-rust" : "border-slate/25"
              } bg-white pl-3.5 ${showPasswordToggle ? "pr-11" : "pr-3.5"} font-inter text-sm text-ink ${
                multiline ? "min-h-[85px] py-3" : "h-12"
              }`}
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
      {error ? <Text className="font-inter text-[11px] text-rust mt-1">{error}</Text> : null}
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
      className={`flex-1 h-11 rounded-xl items-center justify-center border ${
        selected ? "bg-ink border-ink" : "bg-white border-slate/25"
      }`}
    >
      <Text className={`font-inter font-semibold text-xs ${selected ? "text-parchment" : "text-ink"}`}>
        {label}
      </Text>
    </Pressable>
  );
}

function RichPlanCard({
  plan,
  isSelected,
  onSelect,
}: {
  plan: PlanItem;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <Pressable
      onPress={onSelect}
      className={`p-4 rounded-3xl border-2 transition-all ${
        isSelected
          ? "border-gold bg-gold/5"
          : "border-slate/20 bg-white"
      }`}
    >
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-row items-center gap-2">
          <Text className="font-inter font-bold text-base text-ink">{plan.name}</Text>
          {plan.isPopular && (
            <View className="bg-gold/25 px-2 py-0.5 rounded-full">
              <Text className="font-inter text-[10px] font-bold text-gold">RECOMMENDED</Text>
            </View>
          )}
        </View>
        <View
          className={`w-6 h-6 rounded-full items-center justify-center border-2 ${
            isSelected ? "border-gold bg-gold" : "border-slate/30 bg-white"
          }`}
        >
          {isSelected && <Ionicons name="checkmark" size={14} color="#FFF" />}
        </View>
      </View>

      <Text className="font-inter text-xs text-slate mb-3">{plan.description}</Text>

      {/* Feature highlights */}
      <View className="gap-1.5 mb-3 pt-2 border-t border-slate/10">
        <PlanFeature text={plan.maxMembers ? `Up to ${plan.maxMembers} members capacity` : "Flexible members"} />
        {plan.maxRooms && <PlanFeature text={`Up to ${plan.maxRooms} rooms`} />}
        {plan.maxPgs && <PlanFeature text={`Manage up to ${plan.maxPgs} PG branches`} />}
        <PlanFeature text="Rent tracking & payment histories" />
        {plan.price > 0 && <PlanFeature text="WhatsApp notifications & exports" />}
      </View>

      <View className="flex-row items-baseline justify-between pt-2 border-t border-slate/10">
        <View className="flex-row items-baseline">
          <Text className="font-fraunces text-2xl font-bold text-ink">
            {plan.price === 0 ? "Free" : `₹${plan.price}`}
          </Text>
          {plan.price > 0 && (
            <Text className="font-inter text-xs text-slate ml-1">/ month</Text>
          )}
        </View>
        <Text className={`font-inter text-xs font-semibold ${isSelected ? "text-gold" : "text-slate"}`}>
          {isSelected ? "Selected Tier" : "Tap to Select"}
        </Text>
      </View>
    </Pressable>
  );
}

function PlanFeature({ text }: { text: string }) {
  return (
    <View className="flex-row items-center gap-1.5">
      <Ionicons name="checkmark-circle" size={14} color="#22C55E" />
      <Text className="font-inter text-xs text-ink/80">{text}</Text>
    </View>
  );
}

function SummaryRow({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value?: string;
  highlight?: boolean;
}) {
  return (
    <View className="flex-row items-center justify-between py-1.5 border-b border-slate/10 last:border-b-0">
      <Text className="font-inter text-xs text-slate">{label}</Text>
      <Text
        className={`font-inter text-xs font-semibold ${
          highlight ? "text-gold font-bold" : "text-ink"
        }`}
        numberOfLines={1}
      >
        {value || "-"}
      </Text>
    </View>
  );
}
