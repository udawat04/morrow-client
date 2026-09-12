import { useState } from "react";
import { router } from "expo-router";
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
import { useAuth } from "../../src/auth/auth-context";
import { convertFromSinglePg, requestPgDeletion } from "../../src/api/organization.api";
import WhatsAppTemplateEditorModal from "../../src/components/whatsapp/WhatsAppTemplateEditorModal";

export default function ProfileScreen() {
  const { user, selectedPgId, selectedPgName, switchPg, refreshMe, logout } = useAuth();

  // WhatsApp Templates Modal
  const [whatsappTemplatesModalOpen, setWhatsappTemplatesModalOpen] = useState(false);

  // Convert to Org Modal
  const [convertModalOpen, setConvertModalOpen] = useState(false);
  const [orgName, setOrgName] = useState("");
  const [isConverting, setIsConverting] = useState(false);

  // Deletion Request Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteReason, setDeleteReason] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConvert = async () => {
    if (!orgName.trim()) {
      Alert.alert("Required", "Please enter an Organization/Brand name.");
      return;
    }

    setIsConverting(true);
    try {
      await convertFromSinglePg({ orgName: orgName.trim() });
      Alert.alert(
        "Conversion Successful",
        `Your PG has been upgraded into Organization '${orgName}'. You can now add multiple properties and assign managers!`,
        [
          {
            text: "Go to Organization Dashboard",
            onPress: async () => {
              await refreshMe();
              switchPg(null);
              router.replace("/organization" as any);
            },
          },
        ],
      );
      setConvertModalOpen(false);
    } catch (err: any) {
      Alert.alert("Conversion Failed", err?.response?.data?.message || "Failed to convert account.");
    } finally {
      setIsConverting(false);
    }
  };

  const handleRequestDeletion = async () => {
    const targetPgId = selectedPgId || user?.tenantId;
    if (!targetPgId) {
      Alert.alert("Error", "No active PG selected.");
      return;
    }

    if (!deleteReason.trim() || deleteReason.trim().length < 5) {
      Alert.alert("Reason Required", "Please provide a detailed reason for requesting PG deletion.");
      return;
    }

    setIsDeleting(true);
    try {
      await requestPgDeletion(targetPgId, deleteReason.trim());
      Alert.alert(
        "Deletion Requested",
        "Your deletion request has been submitted to the Super Admin. The property will remain active until approved and deactivated.",
      );
      setDeleteModalOpen(false);
      setDeleteReason("");
    } catch (err: any) {
      Alert.alert("Request Failed", err?.response?.data?.message || "Failed to submit deletion request.");
    } finally {
      setIsDeleting(false);
    }
  };

  const roleLabel =
    user?.role === "ORGANIZATION_OWNER"
      ? "Organization Owner"
      : user?.role === "PG_MANAGER"
      ? "PG Manager"
      : "Single PG Owner";

  return (
    <ScrollView className="flex-1 bg-parchment" contentContainerClassName="p-5 pb-20">
      {/* Header Profile Card */}
      <View className="items-center mb-6 pt-4">
        <View className="w-24 h-24 rounded-full bg-ink items-center justify-center border-2 border-slate/10 shadow-sm">
          <Text className="font-fraunces text-3xl font-bold text-parchment">
            {(user?.name || "O").charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text className="font-fraunces text-2xl text-ink font-bold mt-4">
          {user?.name || "Owner"}
        </Text>
        <View className="bg-gold/15 px-3 py-1 rounded-full mt-1.5 border border-gold/30">
          <Text className="font-inter text-gold text-xs uppercase tracking-wider font-bold">
            {roleLabel}
          </Text>
        </View>
      </View>

      {/* Organization Owner Context Banner */}
      {user?.role === "ORGANIZATION_OWNER" ? (
        <Pressable
          onPress={() => {
            switchPg(null);
            router.replace("/organization" as any);
          }}
          className="bg-ink rounded-3xl p-4 mb-6 flex-row items-center justify-between shadow-sm"
        >
          <View className="flex-row items-center gap-3">
            <View className="w-10 h-10 rounded-full bg-gold/20 items-center justify-center">
              <Ionicons name="business" size={20} color="#C89B3C" />
            </View>
            <View>
              <Text className="font-inter font-bold text-sm text-parchment">
                Organization Dashboard
              </Text>
              <Text className="font-inter text-slate text-xs mt-0.5">
                Switch to Portfolio & Multi-PG Overview
              </Text>
            </View>
          </View>
          <Ionicons name="arrow-forward" size={18} color="#FAF7F1" />
        </Pressable>
      ) : null}

      {/* Contact Details */}
      <View className="bg-white rounded-3xl border border-slate/10 p-5 mb-6 shadow-sm">
        <Text className="font-fraunces text-base text-ink mb-3 border-b border-slate/5 pb-2">
          Account Information
        </Text>
        <View className="flex-row items-center gap-3 py-2">
          <Ionicons name="mail-outline" size={18} color="#5B6478" />
          <Text className="font-inter text-ink text-sm flex-1">{user?.email}</Text>
        </View>
        {user?.phone ? (
          <View className="flex-row items-center gap-3 py-2">
            <Ionicons name="call-outline" size={18} color="#5B6478" />
            <Text className="font-inter text-ink text-sm flex-1">{user.phone}</Text>
          </View>
        ) : null}
      </View>

      {/* Property Operations Navigation */}
      <View className="bg-white rounded-3xl border border-slate/10 p-2 mb-6 shadow-sm">
        <MenuRow
          title="Rooms & Beds"
          description="Manage room capacity and occupancy"
          icon="business-outline"
          onPress={() => router.push("/pg-owner/(tabs)/rooms")}
        />
        <MenuRow
          title="Expense Categories"
          description="Edit and view spending categories"
          icon="folder-open-outline"
          onPress={() => router.push("/pg-owner/expenses/categories")}
        />
        <MenuRow
          title="Expense Products"
          description="Frequently purchased items catalog"
          icon="pricetags-outline"
          onPress={() => router.push("/pg-owner/expenses/products")}
        />
        <MenuRow
          title="WhatsApp Reminder Templates"
          description="Customize reminder messages & default language"
          icon="logo-whatsapp"
          onPress={() => setWhatsappTemplatesModalOpen(true)}
        />

        {/* Upgrade / Convert Option for Single PG Owners */}
        {user?.role === "PG_OWNER" ? (
          <MenuRow
            title="Upgrade to Multi-PG Organization"
            description="Manage 2+ properties and add staff managers"
            icon="trending-up-outline"
            onPress={() => {
              setOrgName("");
              setConvertModalOpen(true);
            }}
          />
        ) : null}

        {/* Request Deletion Option for Owners */}
        {user?.role === "PG_OWNER" || user?.role === "ORGANIZATION_OWNER" ? (
          <MenuRow
            title="Request PG Deletion"
            description="Submit property deletion request for review"
            icon="trash-outline"
            onPress={() => {
              setDeleteReason("");
              setDeleteModalOpen(true);
            }}
          />
        ) : null}
      </View>

      {/* Logout */}
      <Pressable
        onPress={logout}
        className="h-14 rounded-2xl border border-rust/35 flex-row items-center justify-center gap-2 active:bg-rose-50"
      >
        <Ionicons name="log-out-outline" size={18} color="#C1502E" />
        <Text className="font-inter font-bold text-rust text-sm">Logout Account</Text>
      </Pressable>

      {/* Convert to Organization Modal */}
      <Modal visible={convertModalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-ink/50 justify-end">
          <View className="bg-parchment rounded-t-3xl p-6">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="font-fraunces text-2xl text-ink">Convert to Organization</Text>
              <Pressable
                onPress={() => setConvertModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate/10 items-center justify-center"
              >
                <Ionicons name="close" size={20} color="#1B2A4C" />
              </Pressable>
            </View>

            <Text className="font-inter text-slate text-xs leading-5 mb-4">
              Upgrading to an Organization allows you to manage multiple properties under one unified brand, invite PG
              Managers, and view consolidated revenue reports. All existing tenant and room records remain intact!
            </Text>

            <Text className="font-inter font-semibold text-ink text-xs mb-1.5">Organization / Brand Name *</Text>
            <TextInput
              placeholder="e.g. Royal Stays Living"
              placeholderTextColor="#5B6478"
              value={orgName}
              onChangeText={setOrgName}
              className="bg-white rounded-xl border border-slate/25 px-4 py-3 font-inter text-ink text-sm mb-4"
            />

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setConvertModalOpen(false)}
                className="flex-1 h-12 rounded-xl bg-white border border-slate/30 items-center justify-center"
              >
                <Text className="font-inter font-semibold text-sm text-ink">Cancel</Text>
              </Pressable>

              <Pressable
                disabled={isConverting}
                onPress={handleConvert}
                className="flex-1 h-12 rounded-xl bg-ink items-center justify-center shadow-sm"
              >
                {isConverting ? (
                  <ActivityIndicator color="#FAF7F1" />
                ) : (
                  <Text className="font-inter font-bold text-sm text-parchment">Convert Now</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Request Deletion Modal */}
      <Modal visible={deleteModalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-ink/50 justify-end">
          <View className="bg-parchment rounded-t-3xl p-6">
            <View className="flex-row items-center gap-2 mb-2">
              <Ionicons name="trash-outline" size={22} color="#C1502E" />
              <Text className="font-fraunces text-2xl text-rust">Request PG Deletion</Text>
            </View>

            <Text className="font-inter text-slate text-xs mb-4">
              Submit a formal deletion request for this PG. A Super Admin must review and approve this before permanent
              removal.
            </Text>

            <Text className="font-inter font-semibold text-ink text-xs mb-1.5">Reason for Deletion *</Text>
            <TextInput
              placeholder="Please explain why this PG is being deleted..."
              placeholderTextColor="#5B6478"
              value={deleteReason}
              onChangeText={setDeleteReason}
              multiline
              numberOfLines={3}
              className="bg-white rounded-xl border border-slate/25 p-3.5 font-inter text-ink text-sm min-h-[90px] mb-4"
              textAlignVertical="top"
            />

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setDeleteModalOpen(false)}
                className="flex-1 h-12 rounded-xl bg-white border border-slate/30 items-center justify-center"
              >
                <Text className="font-inter font-semibold text-sm text-ink">Cancel</Text>
              </Pressable>

              <Pressable
                disabled={isDeleting}
                onPress={handleRequestDeletion}
                className="flex-1 h-12 rounded-xl bg-rust items-center justify-center shadow-sm"
              >
                {isDeleting ? (
                  <ActivityIndicator color="#FAF7F1" />
                ) : (
                  <Text className="font-inter font-bold text-sm text-parchment">Submit Request</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <WhatsAppTemplateEditorModal
        visible={whatsappTemplatesModalOpen}
        onClose={() => setWhatsappTemplatesModalOpen(false)}
        tenantId={selectedPgId || user?.tenantId}
        pgName={selectedPgName || user?.name}
      />
    </ScrollView>
  );
}

function MenuRow({
  title,
  description,
  icon,
  onPress,
}: {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="p-4 flex-row items-center justify-between border-b border-slate/5 last:border-b-0 active:opacity-85"
    >
      <View className="flex-row items-center flex-1 mr-3">
        <View className="w-9 h-9 rounded-xl bg-slate-50 border border-slate/10 items-center justify-center mr-3">
          <Ionicons name={icon} size={18} color="#1B2A4C" />
        </View>
        <View className="flex-1">
          <Text className="font-inter font-bold text-ink text-sm">{title}</Text>
          <Text className="font-inter text-slate text-xs mt-0.5" numberOfLines={1}>
            {description}
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#5B6478" />
    </Pressable>
  );
}
