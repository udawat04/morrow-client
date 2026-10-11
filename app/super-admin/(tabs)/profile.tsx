import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "../../../src/auth/auth-context";
import {
  requestSuperAdminOtp,
  verifySuperAdminOtpAndUpdate,
} from "../../../src/api/super-admin";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useToast } from "../../../src/components/ui/Toast";

export default function SuperAdminProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const toast = useToast();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.warn("Logout error:", err);
    } finally {
      router.replace("/login");
    }
  };

  // OTP Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [changeType, setChangeType] = useState<"EMAIL" | "PASSWORD">("PASSWORD");
  const [step, setStep] = useState<"REQUEST" | "VERIFY">("REQUEST");

  // Inputs
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");

  const [isLoading, setIsLoading] = useState(false);

  const openChangeModal = (type: "EMAIL" | "PASSWORD") => {
    setChangeType(type);
    setStep("REQUEST");
    setNewEmail("");
    setNewPassword("");
    setConfirmPassword("");
    setOtpCode("");
    setModalOpen(true);
  };

  const handleRequestOtp = async () => {
    if (changeType === "EMAIL" && !newEmail.trim()) {
      toast.show("Please enter your new email address.", "error");
      return;
    }

    if (changeType === "PASSWORD") {
      if (!newPassword || newPassword.length < 8) {
        toast.show("Password must contain at least 8 characters.", "error");
        return;
      }
      if (newPassword !== confirmPassword) {
        toast.show("Passwords do not match.", "error");
        return;
      }
    }

    setIsLoading(true);
    try {
      const targetVal = changeType === "EMAIL" ? newEmail.trim() : undefined;
      await requestSuperAdminOtp({ type: changeType, targetValue: targetVal });
      toast.show("OTP verification code sent to your registered email.", "success");
      setStep("VERIFY");
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to request OTP code.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode || otpCode.length !== 6) {
      toast.show("Please enter the 6-digit OTP code.", "error");
      return;
    }

    setIsLoading(true);
    try {
      await verifySuperAdminOtpAndUpdate({
        type: changeType,
        otp: otpCode.trim(),
        newEmail: changeType === "EMAIL" ? newEmail.trim() : undefined,
        newPassword: changeType === "PASSWORD" ? newPassword : undefined,
      });

      toast.show(
        changeType === "EMAIL" ? "Super Admin email updated successfully!" : "Super Admin password updated!",
        "success"
      );
      setModalOpen(false);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Invalid or expired OTP code.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-app-bg" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: (insets.bottom > 0 ? insets.bottom : 12) + 96,
        }}
      >
        {/* Header */}
        <View className="mb-5">
          <Text className="font-inter font-bold text-xs uppercase tracking-widest text-text-secondary">
            Account & Security
          </Text>
          <Text className="font-fraunces text-3xl font-bold text-text-heading mt-0.5">
            Admin Profile
          </Text>
          <Text className="font-inter text-xs text-text-secondary mt-1">
            Super Administrator authentication credentials, OTP verification, and access controls.
          </Text>
        </View>

        {/* Profile Card */}
        <View className="bg-white rounded-3xl p-5 border border-card-border mb-5 shadow-xs">
          <View className="flex-row items-center gap-4 mb-4">
            <View className="w-14 h-14 rounded-2xl bg-brand-navy items-center justify-center">
              <Ionicons name="shield-checkmark" size={28} color="#FFFFFF" />
            </View>
            <View className="flex-1 min-w-0">
              <Text className="font-inter font-bold text-lg text-text-heading" numberOfLines={1}>
                {user?.name || "Super Administrator"}
              </Text>
              <Text className="font-inter text-xs text-text-secondary mt-0.5" numberOfLines={1}>
                {user?.email || "admin@example.com"}
              </Text>
              <View className="bg-indigo-soft px-2.5 py-0.5 rounded-full border border-indigo-border self-start mt-1.5">
                <Text className="font-inter text-[10px] font-bold text-indigo-accent">
                  SUPER ADMIN LEVEL
                </Text>
              </View>
            </View>
          </View>

          <View className="pt-3 border-t border-card-border flex-row justify-between">
            <Text className="font-inter text-xs text-text-secondary">Security Protocol</Text>
            <Text className="font-inter font-bold text-xs text-emerald-accent">2FA OTP Enabled</Text>
          </View>
        </View>

        {/* Security Actions */}
        <View className="bg-white rounded-3xl p-5 border border-card-border mb-5 shadow-xs gap-3">
          <Text className="font-fraunces text-lg font-bold text-text-heading mb-1">
            Credential Management
          </Text>

          {/* Change Password */}
          <Pressable
            onPress={() => openChangeModal("PASSWORD")}
            className="flex-row items-center justify-between p-3.5 rounded-2xl bg-app-bg border border-card-border active:bg-slate-100"
          >
            <View className="flex-row items-center gap-3 flex-1 min-w-0 pr-2">
              <View className="w-10 h-10 rounded-xl bg-brand-blue-light items-center justify-center">
                <Ionicons name="key-outline" size={20} color="#2563EB" />
              </View>
              <View className="flex-1 min-w-0">
                <Text className="font-inter font-bold text-sm text-text-heading">Change Password</Text>
                <Text className="font-inter text-xs text-text-secondary mt-0.5">Update master login password with OTP</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
          </Pressable>

          {/* Change Email */}
          <Pressable
            onPress={() => openChangeModal("EMAIL")}
            className="flex-row items-center justify-between p-3.5 rounded-2xl bg-app-bg border border-card-border active:bg-slate-100"
          >
            <View className="flex-row items-center gap-3 flex-1 min-w-0 pr-2">
              <View className="w-10 h-10 rounded-xl bg-indigo-soft items-center justify-center">
                <Ionicons name="mail-outline" size={20} color="#4F46E5" />
              </View>
              <View className="flex-1 min-w-0">
                <Text className="font-inter font-bold text-sm text-text-heading">Update Admin Email</Text>
                <Text className="font-inter text-xs text-text-secondary mt-0.5">Transfer super admin email with OTP</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
          </Pressable>
        </View>

        {/* Logout Button */}
        <Pressable
          onPress={handleLogout}
          className="h-12 rounded-2xl bg-rose-soft border border-rose-border items-center justify-center flex-row gap-2 active:opacity-90 shadow-xs"
        >
          <Ionicons name="log-out-outline" size={18} color="#E11D48" />
          <Text className="font-inter font-bold text-xs text-rose-accent">Log Out of Super Admin</Text>
        </Pressable>
      </ScrollView>

      {/* OTP MODAL */}
      <Modal visible={modalOpen} animationType="fade" transparent>
        <View className="flex-1 bg-black/40 items-center justify-center px-6">
          <View className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-xl border border-card-border">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="font-fraunces text-xl font-bold text-text-heading">
                {changeType === "PASSWORD" ? "Change Password" : "Update Email"}
              </Text>
              <Pressable
                onPress={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center"
              >
                <Ionicons name="close" size={18} color="#0F172A" />
              </Pressable>
            </View>

            {step === "REQUEST" ? (
              <>
                <Text className="font-inter text-xs text-text-secondary mb-3">
                  Enter your new credentials below. A 6-digit OTP will be dispatched to verify your identity.
                </Text>

                {changeType === "EMAIL" ? (
                  <View className="mb-4">
                    <Text className="font-inter font-semibold text-text-heading text-xs mb-1">New Email Address</Text>
                    <TextInput
                      placeholder="admin@newdomain.com"
                      placeholderTextColor="#94A3B8"
                      value={newEmail}
                      onChangeText={setNewEmail}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      className="bg-app-bg rounded-xl border border-card-border p-3 font-inter text-text-heading text-xs"
                    />
                  </View>
                ) : (
                  <>
                    <View className="mb-3">
                      <Text className="font-inter font-semibold text-text-heading text-xs mb-1">New Password</Text>
                      <TextInput
                        placeholder="At least 8 characters"
                        placeholderTextColor="#94A3B8"
                        value={newPassword}
                        onChangeText={setNewPassword}
                        secureTextEntry
                        className="bg-app-bg rounded-xl border border-card-border p-3 font-inter text-text-heading text-xs"
                      />
                    </View>
                    <View className="mb-4">
                      <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Confirm New Password</Text>
                      <TextInput
                        placeholder="Re-type new password"
                        placeholderTextColor="#94A3B8"
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        secureTextEntry
                        className="bg-app-bg rounded-xl border border-card-border p-3 font-inter text-text-heading text-xs"
                      />
                    </View>
                  </>
                )}

                <Pressable
                  disabled={isLoading}
                  onPress={handleRequestOtp}
                  className="h-11 rounded-2xl bg-brand-navy items-center justify-center active:bg-brand-navy-hover shadow-xs"
                >
                  {isLoading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text className="font-inter font-bold text-xs text-white">Send OTP Code</Text>
                  )}
                </Pressable>
              </>
            ) : (
              <>
                <Text className="font-inter text-xs text-text-secondary mb-3">
                  A 6-digit verification code has been dispatched. Enter it below to confirm:
                </Text>

                <TextInput
                  placeholder="000000"
                  placeholderTextColor="#94A3B8"
                  value={otpCode}
                  onChangeText={setOtpCode}
                  keyboardType="number-pad"
                  maxLength={6}
                  className="bg-app-bg rounded-2xl border border-card-border p-3 font-mono text-center text-text-heading text-lg tracking-widest mb-4 font-bold"
                />

                <View className="flex-row gap-2">
                  <Pressable
                    onPress={() => setStep("REQUEST")}
                    className="flex-1 h-11 rounded-2xl border border-card-border items-center justify-center"
                  >
                    <Text className="font-inter font-semibold text-xs text-text-secondary">Back</Text>
                  </Pressable>
                  <Pressable
                    disabled={isLoading}
                    onPress={handleVerifyOtp}
                    className="flex-1 h-11 rounded-2xl bg-emerald-accent items-center justify-center active:opacity-90 shadow-xs"
                  >
                    {isLoading ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <Text className="font-inter font-bold text-xs text-white">Verify & Save</Text>
                    )}
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}
