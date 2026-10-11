import React, { useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Switch,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getPgSettings, updatePgSettings } from "../../api/tenants.api";
import { useAuth } from "../../auth/auth-context";
import { useToast } from "../ui/Toast";
import { getApiErrorMessage } from "../../utils/api-error";

export interface PgSettingsModalProps {
  visible: boolean;
  onClose: () => void;
  pgId: string;
  onSuccess?: () => void;
}

export default function PgSettingsModal({
  visible,
  onClose,
  pgId,
  onSuccess,
}: PgSettingsModalProps) {
  const { refreshMe, switchPg } = useAuth();
  const toast = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const [securityDepositEnabled, setSecurityDepositEnabled] = useState(false);
  const [defaultSecurityDepositAmount, setDefaultSecurityDepositAmount] = useState<string>("0");

  useEffect(() => {
    if (visible && pgId) {
      setIsLoading(true);
      setError("");
      getPgSettings(pgId)
        .then((settings) => {
          setSecurityDepositEnabled(settings.securityDepositEnabled ?? false);
          setDefaultSecurityDepositAmount(String(settings.defaultSecurityDepositAmount || 0));
        })
        .catch((err) => {
          setError(getApiErrorMessage(err, "Failed to load security deposit settings."));
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, [visible, pgId]);

  const handleSave = async () => {
    setError("");
    const parsedDeposit = Number(defaultSecurityDepositAmount);
    if (securityDepositEnabled && (isNaN(parsedDeposit) || parsedDeposit < 0)) {
      setError("Please enter a valid deposit amount.");
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updatePgSettings(pgId, {
        securityDepositEnabled,
        defaultSecurityDepositAmount: securityDepositEnabled ? parsedDeposit : 0,
      });

      await refreshMe();
      switchPg(
        updated.id,
        updated.name,
        updated.securityDepositEnabled,
        updated.defaultSecurityDepositAmount,
      );

      toast.show("Security deposit settings saved successfully!", "success");
      onSuccess?.();
      onClose();
    } catch (err: any) {
      setError(getApiErrorMessage(err, "Failed to save security deposit settings."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 justify-end bg-black/50"
      >
        <Pressable className="flex-1" onPress={onClose} />
        <View className="bg-white rounded-t-3xl border-t border-line shadow-2xl max-h-[90%]">
          {/* Header */}
          <View className="px-5 pt-5 pb-3 border-b border-line/60 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2.5">
              <View className="w-10 h-10 rounded-full bg-brass/15 items-center justify-center">
                <Ionicons name="shield-checkmark" size={20} color="#A9782E" />
              </View>
              <View>
                <Text className="font-fraunces text-lg font-bold text-ink-dark">
                  Security Deposit Settings
                </Text>
                <Text className="font-inter text-ink-soft text-xs">
                  Configure default deposit for new members
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              className="w-8 h-8 rounded-full bg-bone items-center justify-center border border-line"
            >
              <Ionicons name="close" size={18} color="#14182A" />
            </TouchableOpacity>
          </View>

          {isLoading ? (
            <View className="py-16 items-center justify-center">
              <ActivityIndicator size="large" color="#A9782E" />
              <Text className="font-inter text-ink-soft text-xs mt-3">
                Loading security deposit settings…
              </Text>
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32 }}
              keyboardShouldPersistTaps="handled"
            >
              {error ? (
                <View className="mb-4 bg-rose-soft border border-rose/30 rounded-xl p-3 flex-row items-center gap-2">
                  <Ionicons name="alert-circle" size={16} color="#DC2626" />
                  <Text className="font-inter text-rose text-xs flex-1">{error}</Text>
                </View>
              ) : null}

              {/* Security Deposit Toggle Card */}
              <View className="bg-bone/70 rounded-2xl p-4 mb-4 border border-line">
                <View className="flex-row items-center justify-between mb-2">
                  <View className="flex-row items-center gap-2">
                    <Ionicons name="shield-outline" size={18} color="#A9782E" />
                    <Text className="font-inter font-bold text-ink-dark text-sm">
                      Enable Security Deposit
                    </Text>
                  </View>
                  <Switch
                    value={securityDepositEnabled}
                    onValueChange={setSecurityDepositEnabled}
                    trackColor={{ false: "#CBD5E1", true: "#A9782E" }}
                    thumbColor="#FFFFFF"
                  />
                </View>
                <Text className="font-inter text-ink-soft text-xs leading-5">
                  When enabled, all newly registered members will automatically have a security deposit assigned.
                </Text>

                {securityDepositEnabled && (
                  <View className="mt-4 pt-3.5 border-t border-line/60">
                    <Text className="font-inter font-bold text-ink-dark text-xs mb-2 uppercase tracking-wider">
                      Predefined Security Deposit (₹) *
                    </Text>
                    <View className="flex-row items-center bg-white rounded-xl border border-line px-3.5 py-3">
                      <Text className="font-plex font-bold text-ink-dark text-base mr-2">₹</Text>
                      <TextInput
                        value={defaultSecurityDepositAmount}
                        onChangeText={setDefaultSecurityDepositAmount}
                        keyboardType="numeric"
                        placeholder="e.g. 5000"
                        placeholderTextColor="#8A8776"
                        className="flex-1 font-plex font-bold text-base text-ink-dark p-0"
                      />
                    </View>

                    <View className="mt-3 bg-brass/10 rounded-xl p-3 flex-row items-start gap-2.5 border border-brass/20">
                      <Ionicons name="information-circle" size={18} color="#A9782E" style={{ marginTop: 1 }} />
                      <Text className="font-inter text-ink-dark text-xs leading-5 flex-1">
                        When you add a new member, the security deposit field will be automatically prefilled with this predefined amount and initially marked as Due (one-time payment).
                      </Text>
                    </View>
                  </View>
                )}
              </View>

              {/* Save Button */}
              <TouchableOpacity
                onPress={handleSave}
                disabled={isSaving}
                activeOpacity={0.85}
                className="bg-brass py-3.5 rounded-xl items-center justify-center shadow-md active:opacity-90 flex-row gap-2 mt-2"
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark-done" size={17} color="#FFFFFF" />
                    <Text className="font-inter font-bold text-white text-sm">
                      Save Security Deposit Settings
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
