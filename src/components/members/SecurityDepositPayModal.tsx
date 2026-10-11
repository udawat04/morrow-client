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
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { usePaySecurityDeposit } from "../../hooks/use-members";
import { useToast } from "../ui/Toast";
import { getApiErrorMessage } from "../../utils/api-error";

export interface SecurityDepositPayModalProps {
  visible: boolean;
  onClose: () => void;
  member: {
    _id: string;
    name: string;
    roomNumber?: string;
    securityDepositAmount?: number;
    phone?: string;
  } | null;
  onSuccess?: () => void;
}

export default function SecurityDepositPayModal({
  visible,
  onClose,
  member,
  onSuccess,
}: SecurityDepositPayModalProps) {
  const [amount, setAmount] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "UPI">("CASH");
  const [note, setNote] = useState<string>("");
  const [error, setError] = useState<string>("");

  const payMutation = usePaySecurityDeposit();
  const toast = useToast();

  useEffect(() => {
    if (member && visible) {
      setAmount(String(member.securityDepositAmount || 0));
      setPaymentMethod("CASH");
      setNote("");
      setError("");
    }
  }, [member, visible]);

  if (!member) return null;

  const handleSubmit = async () => {
    setError("");
    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount < 0) {
      setError("Please enter a valid amount.");
      return;
    }

    try {
      await payMutation.mutateAsync({
        id: member._id,
        input: {
          amount: parsedAmount,
          paymentMethod,
          paymentDate: new Date(),
          note: note.trim() || undefined,
        },
      });

      toast.show(
        `Security deposit of ₹${parsedAmount.toLocaleString("en-IN")} recorded as Paid!`,
        "success"
      );
      onSuccess?.();
      onClose();
    } catch (err: any) {
      setError(getApiErrorMessage(err, "Failed to record security deposit payment."));
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 justify-end bg-black/50"
      >
        <Pressable className="flex-1" onPress={onClose} />
        <View className="bg-white rounded-t-3xl border-t border-line shadow-2xl max-h-[85%]">
          {/* Header */}
          <View className="px-5 pt-5 pb-3 border-b border-line/60 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2.5">
              <View className="w-9 h-9 rounded-full bg-brass/15 items-center justify-center">
                <Ionicons name="shield-checkmark" size={18} color="#A9782E" />
              </View>
              <View>
                <Text className="font-fraunces text-lg font-bold text-ink-dark">
                  Record Security Deposit
                </Text>
                <Text className="font-inter text-ink-soft text-xs">
                  One-time security deposit collection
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

          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Member Info Card */}
            <View className="bg-bone/70 rounded-2xl p-3.5 mb-4 border border-line flex-row items-center justify-between">
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-full bg-brass items-center justify-center">
                  <Text className="font-fraunces font-bold text-white text-sm">
                    {member.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View>
                  <Text className="font-fraunces font-bold text-ink-dark text-sm">
                    {member.name}
                  </Text>
                  <Text className="font-inter text-ink-soft text-xs mt-0.5">
                    {member.roomNumber ? `Room ${member.roomNumber}` : member.phone || "Member"}
                  </Text>
                </View>
              </View>
              <View className="bg-amber-soft px-2.5 py-1 rounded-full border border-amber/20">
                <Text className="font-inter font-bold text-amber text-[10.5px]">
                  Pending Due
                </Text>
              </View>
            </View>

            {/* Error Banner */}
            {error ? (
              <View className="mb-4 bg-rose-soft/80 border border-rose/30 rounded-xl p-3 flex-row items-center gap-2">
                <Ionicons name="alert-circle" size={16} color="#DC2626" />
                <Text className="font-inter text-rose text-xs flex-1">{error}</Text>
              </View>
            ) : null}

            {/* Amount Input */}
            <View className="mb-4">
              <Text className="font-inter font-bold text-ink-dark text-xs mb-1.5 uppercase tracking-wider">
                Deposit Amount (₹) *
              </Text>
              <View className="flex-row items-center bg-bone rounded-xl border border-line px-3.5 py-2.5 focus:border-brass">
                <Text className="font-plex font-bold text-ink-dark text-base mr-2">₹</Text>
                <TextInput
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#8A8776"
                  className="flex-1 font-plex font-bold text-base text-ink-dark p-0"
                />
              </View>
              <Text className="font-inter text-[#8A8776] text-[11px] mt-1 ml-1">
                One-time deposit to be held until checkout.
              </Text>
            </View>

            {/* Payment Method Selector */}
            <View className="mb-4">
              <Text className="font-inter font-bold text-ink-dark text-xs mb-1.5 uppercase tracking-wider">
                Payment Method *
              </Text>
              <View className="flex-row gap-3">
                <TouchableOpacity
                  onPress={() => setPaymentMethod("CASH")}
                  activeOpacity={0.8}
                  className={`flex-1 py-3 rounded-xl border flex-row items-center justify-center gap-2 ${
                    paymentMethod === "CASH"
                      ? "bg-brass border-brass shadow-sm"
                      : "bg-bone border-line"
                  }`}
                >
                  <Ionicons
                    name="cash-outline"
                    size={16}
                    color={paymentMethod === "CASH" ? "#FFFFFF" : "#14182A"}
                  />
                  <Text
                    className={`font-inter font-bold text-xs ${
                      paymentMethod === "CASH" ? "text-white" : "text-ink-dark"
                    }`}
                  >
                    Cash
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setPaymentMethod("UPI")}
                  activeOpacity={0.8}
                  className={`flex-1 py-3 rounded-xl border flex-row items-center justify-center gap-2 ${
                    paymentMethod === "UPI"
                      ? "bg-brass border-brass shadow-sm"
                      : "bg-bone border-line"
                  }`}
                >
                  <Ionicons
                    name="phone-portrait-outline"
                    size={16}
                    color={paymentMethod === "UPI" ? "#FFFFFF" : "#14182A"}
                  />
                  <Text
                    className={`font-inter font-bold text-xs ${
                      paymentMethod === "UPI" ? "text-white" : "text-ink-dark"
                    }`}
                  >
                    UPI / Online
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Optional Note Input */}
            <View className="mb-5">
              <Text className="font-inter font-bold text-ink-dark text-xs mb-1.5 uppercase tracking-wider">
                Payment Note (Optional)
              </Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="e.g. Paid in cash at reception / GPay Ref #1234"
                placeholderTextColor="#8A8776"
                className="bg-bone rounded-xl border border-line px-3.5 py-2.5 font-inter text-xs text-ink-dark"
              />
            </View>

            {/* Submit Action */}
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={payMutation.isPending}
              activeOpacity={0.85}
              className="bg-brass py-3.5 rounded-xl items-center justify-center shadow-md active:opacity-90 flex-row gap-2"
            >
              {payMutation.isPending ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={17} color="#FFFFFF" />
                  <Text className="font-inter font-bold text-white text-sm">
                    Mark as Paid (₹{Number(amount || 0).toLocaleString("en-IN")})
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
