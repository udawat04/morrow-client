import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../../src/auth/auth-context";
import {
  requestSuperAdminOtp,
  verifySuperAdminOtpAndUpdate,
} from "../../../src/api/super-admin";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function SuperAdminProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();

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
      Alert.alert("Required", "Please enter your new email address.");
      return;
    }

    if (changeType === "PASSWORD") {
      if (!newPassword || newPassword.length < 8) {
        Alert.alert("Password Requirements", "Password must contain at least 8 characters.");
        return;
      }
      if (newPassword !== confirmPassword) {
        Alert.alert("Password Mismatch", "Passwords do not match.");
        return;
      }
    }

    setIsLoading(true);
    try {
      const res = await requestSuperAdminOtp({
        type: changeType,
        targetValue: changeType === "EMAIL" ? newEmail.trim() : user?.email,
      });
      Alert.alert("Security OTP Sent", res.message || "A 6-digit OTP code has been dispatched to your email.");
      setStep("VERIFY");
    } catch (err: any) {
      Alert.alert("OTP Request Failed", err?.response?.data?.message || "Failed to send OTP.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyAndUpdate = async () => {
    if (!otpCode.trim() || otpCode.trim().length < 6) {
      Alert.alert("Invalid Code", "Please enter the complete 6-digit OTP code.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await verifySuperAdminOtpAndUpdate({
        type: changeType,
        otp: otpCode.trim(),
        newEmail: changeType === "EMAIL" ? newEmail.trim() : undefined,
        newPassword: changeType === "PASSWORD" ? newPassword : undefined,
      });
      Alert.alert(
        "Credentials Updated",
        res.message || "Credentials successfully updated. Please log in again.",
        [{ text: "OK", onPress: () => logout() }],
      );
      setModalOpen(false);
    } catch (err: any) {
      Alert.alert("Verification Failed", err?.response?.data?.message || "Invalid OTP code.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-parchment" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: (insets.bottom > 0 ? insets.bottom : 12) + 88,
        }}
      >
      {/* Header */}
      <View className="mb-6">
        <Text className="font-inter font-bold text-xs uppercase tracking-widest text-slate">
          Security Settings
        </Text>
        <Text className="font-fraunces text-3xl text-ink mt-1">Super Admin Account</Text>
      </View>

      {/* Profile Card */}
      <View className="bg-white rounded-3xl p-5 border border-slate/15 mb-6 shadow-sm">
        <View className="flex-row items-center gap-4 mb-4">
          <View className="w-16 h-16 rounded-full bg-ink items-center justify-center">
            <Text className="font-fraunces text-2xl text-gold font-bold">SA</Text>
          </View>
          <View className="flex-1">
            <Text className="font-fraunces text-xl text-ink font-bold">{user?.name || "Super Admin"}</Text>
            <Text className="font-inter text-slate text-xs mt-0.5">{user?.email}</Text>
            <View className="bg-gold/15 px-2.5 py-0.5 rounded-full self-start mt-2 border border-gold/30">
              <Text className="font-inter font-bold text-[10px] text-gold uppercase tracking-wider">
                Full Platform Authority
              </Text>
            </View>
          </View>
        </View>

        <View className="pt-3 border-t border-slate/10 gap-2">
          <View className="flex-row justify-between">
            <Text className="font-inter text-xs text-slate">Role</Text>
            <Text className="font-inter font-bold text-xs text-ink">{user?.role}</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="font-inter text-xs text-slate">Status</Text>
            <Text className="font-inter font-bold text-xs text-forest">{user?.status || "ACTIVE"}</Text>
          </View>
        </View>
      </View>

      {/* Security Actions Section */}
      <View className="bg-white rounded-3xl p-5 border border-slate/15 mb-6 shadow-sm">
        <Text className="font-fraunces text-lg text-ink mb-1">Sensitive Credential Changes</Text>
        <Text className="font-inter text-slate text-xs leading-5 mb-4">
          For platform security, email and password modifications require two-factor OTP verification.
        </Text>

        <View className="gap-3">
          <Pressable
            onPress={() => openChangeModal("PASSWORD")}
            className="flex-row items-center justify-between p-4 rounded-2xl bg-parchment border border-slate/15"
          >
            <View className="flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-full bg-ink/5 items-center justify-center">
                <Ionicons name="key-outline" size={20} color="#1B2A4C" />
              </View>
              <View>
                <Text className="font-inter font-bold text-sm text-ink">Change Password</Text>
                <Text className="font-inter text-[11px] text-slate">Update master login password with OTP</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#5B6478" />
          </Pressable>

          <Pressable
            onPress={() => openChangeModal("EMAIL")}
            className="flex-row items-center justify-between p-4 rounded-2xl bg-parchment border border-slate/15"
          >
            <View className="flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-full bg-ink/5 items-center justify-center">
                <Ionicons name="mail-outline" size={20} color="#1B2A4C" />
              </View>
              <View>
                <Text className="font-inter font-bold text-sm text-ink">Update Primary Email</Text>
                <Text className="font-inter text-[11px] text-slate">Change Super Admin address with OTP</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#5B6478" />
          </Pressable>
        </View>
      </View>

      {/* Logout */}
      <Pressable
        onPress={logout}
        className="h-14 rounded-2xl bg-rust/10 border border-rust/30 items-center justify-center flex-row gap-2"
      >
        <Ionicons name="log-out-outline" size={20} color="#C1502E" />
        <Text className="font-inter font-bold text-sm text-rust">Sign Out of Super Admin</Text>
      </Pressable>

      {/* OTP Credential Modal */}
      <Modal visible={modalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-ink/50 justify-end">
          <View className="bg-parchment rounded-t-3xl p-6">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="font-fraunces text-2xl text-ink">
                {changeType === "PASSWORD" ? "Change Password" : "Update Primary Email"}
              </Text>
              <Pressable
                onPress={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate/10 items-center justify-center"
              >
                <Ionicons name="close" size={20} color="#1B2A4C" />
              </Pressable>
            </View>

            {step === "REQUEST" ? (
              <>
                <Text className="font-inter text-slate text-xs mb-4">
                  Step 1: Enter your new credentials. A verification code will be sent to your current registered email
                  ({user?.email}).
                </Text>

                {changeType === "EMAIL" ? (
                  <View className="mb-4">
                    <Text className="font-inter font-semibold text-ink text-xs mb-1.5">New Email Address</Text>
                    <TextInput
                      placeholder="admin@brand.com"
                      placeholderTextColor="#5B6478"
                      value={newEmail}
                      onChangeText={setNewEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      className="bg-white rounded-xl border border-slate/25 px-4 py-3 font-inter text-ink text-sm"
                    />
                  </View>
                ) : (
                  <>
                    <View className="mb-3">
                      <Text className="font-inter font-semibold text-ink text-xs mb-1.5">New Password</Text>
                      <TextInput
                        placeholder="At least 8 characters"
                        placeholderTextColor="#5B6478"
                        value={newPassword}
                        onChangeText={setNewPassword}
                        secureTextEntry
                        className="bg-white rounded-xl border border-slate/25 px-4 py-3 font-inter text-ink text-sm"
                      />
                    </View>

                    <View className="mb-4">
                      <Text className="font-inter font-semibold text-ink text-xs mb-1.5">Confirm New Password</Text>
                      <TextInput
                        placeholder="Re-enter new password"
                        placeholderTextColor="#5B6478"
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        secureTextEntry
                        className="bg-white rounded-xl border border-slate/25 px-4 py-3 font-inter text-ink text-sm"
                      />
                    </View>
                  </>
                )}

                <Pressable
                  disabled={isLoading}
                  onPress={handleRequestOtp}
                  className="h-12 rounded-2xl bg-ink items-center justify-center shadow-sm"
                >
                  {isLoading ? (
                    <ActivityIndicator color="#FAF7F1" />
                  ) : (
                    <Text className="font-inter font-bold text-sm text-parchment">Send Verification OTP</Text>
                  )}
                </Pressable>
              </>
            ) : (
              <>
                <Text className="font-inter text-slate text-xs mb-4">
                  Step 2: Enter the 6-digit OTP code sent to your registered email ({user?.email}).
                </Text>

                <View className="mb-4">
                  <Text className="font-inter font-semibold text-ink text-xs mb-1.5">6-Digit Security Code</Text>
                  <TextInput
                    placeholder="123456"
                    placeholderTextColor="#5B6478"
                    value={otpCode}
                    onChangeText={setOtpCode}
                    keyboardType="numeric"
                    maxLength={6}
                    className="bg-white rounded-xl border border-slate/30 px-4 py-3 font-mono text-ink text-xl text-center tracking-widest font-bold"
                  />
                </View>

                <View className="flex-row gap-3">
                  <Pressable
                    onPress={() => setStep("REQUEST")}
                    className="flex-1 h-12 rounded-xl bg-white border border-slate/30 items-center justify-center"
                  >
                    <Text className="font-inter font-semibold text-sm text-ink">Back</Text>
                  </Pressable>

                  <Pressable
                    disabled={isLoading}
                    onPress={handleVerifyAndUpdate}
                    className="flex-1 h-12 rounded-xl bg-ink items-center justify-center"
                  >
                    {isLoading ? (
                      <ActivityIndicator color="#FAF7F1" />
                    ) : (
                      <Text className="font-inter font-bold text-sm text-parchment">Verify & Update</Text>
                    )}
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
    </View>
  );
}
