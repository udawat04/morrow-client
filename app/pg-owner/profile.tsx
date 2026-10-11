import { useState, useEffect, useCallback } from "react";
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
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../src/auth/auth-context";
import { convertFromSinglePg } from "../../src/api/organization.api";
import { deactivateAccount } from "../../src/api/auth.api";
import {
  getMySubscription,
  getPublicPlans,
  selectPlan,
  type PlanItem,
  type MySubscriptionResponse,
} from "../../src/api/plans.api";
import WhatsAppTemplateEditorModal from "../../src/components/whatsapp/WhatsAppTemplateEditorModal";
import PgSettingsModal from "../../src/components/profile/PgSettingsModal";

export default function ProfileScreen() {
  const { user, selectedPgId, selectedPgName, switchPg, refreshMe, logout } = useAuth();
  const insets = useSafeAreaInsets();

  // Subscription state
  const [subscriptionData, setSubscriptionData] = useState<MySubscriptionResponse | null>(null);
  const [loadingSub, setLoadingSub] = useState(false);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [selectingPlanId, setSelectingPlanId] = useState<string | null>(null);

  // Modals state
  const [pgSettingsModalOpen, setPgSettingsModalOpen] = useState(false);
  const [whatsappTemplatesModalOpen, setWhatsappTemplatesModalOpen] = useState(false);
  const [convertModalOpen, setConvertModalOpen] = useState(false);
  const [orgName, setOrgName] = useState("");
  const [isConverting, setIsConverting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadSubscription = useCallback(async () => {
    if (user?.role !== "PG_OWNER") return;
    setLoadingSub(true);
    try {
      const res = await getMySubscription();
      setSubscriptionData(res);
    } catch {
      // Ignore
    } finally {
      setLoadingSub(false);
    }
  }, [user]);

  const loadAvailablePlans = useCallback(async () => {
    if (user?.role !== "PG_OWNER") return;
    try {
      const list = await getPublicPlans("SINGLE_PG");
      const paidOnly = list.filter((p) => p.price > 0);
      setPlans(paidOnly.length > 0 ? paidOnly : list);
    } catch {
      // Ignore
    }
  }, [user]);

  useEffect(() => {
    loadSubscription();
    loadAvailablePlans();
  }, [loadSubscription, loadAvailablePlans]);

  const handleChoosePlan = async (plan: PlanItem) => {
    setSelectingPlanId(plan._id);
    try {
      await selectPlan(plan._id);
      Alert.alert(
        "Plan Selection Submitted",
        `Your request for '${plan.name}' (₹${plan.price}) has been sent to Super Admin. As soon as approved, your plan will activate!`,
      );
      setUpgradeModalOpen(false);
      loadSubscription();
    } catch (err: any) {
      Alert.alert("Selection Failed", err?.response?.data?.message || "Could not select plan.");
    } finally {
      setSelectingPlanId(null);
    }
  };

  const handleConvert = async () => {
    if (!orgName.trim()) {
      Alert.alert("Required", "Please enter an Organization / Brand name.");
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

  const confirmDeleteAccount = () => {
    Alert.alert(
      "Delete Account",
      "Are you sure you want to permanently delete your account? All your properties, tenant records, room data, and billing history will be permanently deleted. This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Account",
          style: "destructive",
          onPress: handleDeleteAccount,
        },
      ],
    );
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await deactivateAccount();
      Alert.alert(
        "Account Deleted",
        "Your account and data have been successfully deleted.",
      );
      await logout();
    } catch (err: any) {
      Alert.alert("Delete Failed", err?.response?.data?.message || "Failed to delete account. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  const roleLabel =
    user?.role === "ORGANIZATION_OWNER"
      ? "Organization Owner"
      : user?.role === "PG_MANAGER"
      ? "PG Manager"
      : "PG Owner";

  const initials = (user?.name || "O").trim().slice(0, 2).toUpperCase();

  return (
    <View className="flex-1 bg-bone" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: (insets.bottom > 0 ? insets.bottom : 16) + 84,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header Card */}
        <View className="bg-white rounded-[28px] border border-line p-6 mb-5 shadow-sm items-center relative overflow-hidden">
          {/* Decorative subtle background circle */}
          <View className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-brass/5" />

          {/* Monogram Avatar */}
          <View className="w-20 h-20 rounded-[22px] bg-ink-dark items-center justify-center border-2 border-brass/40 shadow-sm mb-3.5">
            <Text className="font-fraunces text-2xl font-bold text-brass">
              {initials}
            </Text>
          </View>

          {/* Name & Role */}
          <Text className="font-fraunces text-2xl font-bold text-ink-dark text-center tracking-tight">
            {user?.name || "Property Owner"}
          </Text>

          <View className="flex-row items-center gap-2 mt-2 flex-wrap justify-center">
            <View className="bg-brass/10 border border-brass/25 px-3 py-1 rounded-full">
              <Text className="font-inter text-brass text-[11px] uppercase tracking-wider font-bold">
                {roleLabel}
              </Text>
            </View>

            {selectedPgName && (
              <View className="bg-bone border border-line px-3 py-1 rounded-full flex-row items-center gap-1.5">
                <Ionicons name="business-outline" size={12} color="#14182A" />
                <Text className="font-inter text-ink-dark text-[11px] font-semibold" numberOfLines={1}>
                  {selectedPgName}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Organization Owner Context Banner (if applicable) */}
        {user?.role === "ORGANIZATION_OWNER" ? (
          <TouchableOpacity
            delayPressIn={0}
            onPress={() => {
              switchPg(null);
              router.replace("/organization" as any);
            }}
            activeOpacity={0.8}
            className="bg-ink-dark rounded-[22px] p-4 mb-5 flex-row items-center justify-between shadow-sm border border-line"
          >
            <View className="flex-row items-center gap-3 flex-1 mr-2">
              <View className="w-10 h-10 rounded-xl bg-brass/20 items-center justify-center">
                <Ionicons name="business" size={20} color="#C89B3C" />
              </View>
              <View className="flex-1">
                <Text className="font-inter font-bold text-sm text-white">
                  Organization Dashboard
                </Text>
                <Text className="font-inter text-[#A3A092] text-xs mt-0.5">
                  Portfolio overview & manager control
                </Text>
              </View>
            </View>
            <Ionicons name="arrow-forward" size={18} color="#C89B3C" />
          </TouchableOpacity>
        ) : null}

        {/* Account Contact Details Card */}
        <View className="bg-white rounded-[24px] border border-line p-5 mb-5 shadow-sm">
          <Text className="font-fraunces font-bold text-sm text-ink-dark mb-3">
            Account Information
          </Text>

          <View className="flex-row items-center justify-between py-2.5 border-b border-line/60">
            <View className="flex-row items-center gap-2.5 flex-1 mr-2">
              <View className="w-8 h-8 rounded-lg bg-bone items-center justify-center border border-line">
                <Ionicons name="mail-outline" size={15} color="#14182A" />
              </View>
              <View className="flex-1">
                <Text className="font-inter text-[10px] font-bold uppercase tracking-wider text-[#8A8776]">Email Address</Text>
                <Text className="font-inter font-semibold text-xs text-ink-dark mt-0.5" numberOfLines={1}>
                  {user?.email || "—"}
                </Text>
              </View>
            </View>
            <View className="bg-sage-soft/70 border border-sage/20 px-2 py-0.5 rounded-full">
              <Text className="font-inter text-[9.5px] font-bold text-sage uppercase">Verified</Text>
            </View>
          </View>

          {user?.phone ? (
            <View className="flex-row items-center justify-between pt-2.5">
              <View className="flex-row items-center gap-2.5 flex-1">
                <View className="w-8 h-8 rounded-lg bg-bone items-center justify-center border border-line">
                  <Ionicons name="call-outline" size={15} color="#14182A" />
                </View>
                <View>
                  <Text className="font-inter text-[10px] font-bold uppercase tracking-wider text-[#8A8776]">Phone Number</Text>
                  <Text className="font-inter font-semibold text-xs text-ink-dark mt-0.5">
                    {user.phone}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}
        </View>

        {/* Active Subscription & Quota Usage (Single PGs) */}
        {user?.role === "PG_OWNER" && (
          <View className="bg-white rounded-[24px] border border-line p-5 mb-5 shadow-sm">
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-2.5">
                <View className="w-8 h-8 rounded-lg bg-brass/10 border border-brass/25 items-center justify-center">
                  <Ionicons name="sparkles" size={16} color="#C89B3C" />
                </View>
                <View>
                  <Text className="font-fraunces font-bold text-sm text-ink-dark">
                    Active Plan & Quota Usage
                  </Text>
                  <Text className="font-inter text-[10px] text-[#8A8776]">
                    Single PG capacity limits & validity
                  </Text>
                </View>
              </View>

              {subscriptionData && (
                <View
                  className={`px-2.5 py-0.5 rounded-full border ${
                    subscriptionData.isPendingApproval
                      ? "bg-amber-soft border-amber-border"
                      : subscriptionData.status === "ACTIVE"
                      ? "bg-emerald-soft border-emerald-border"
                      : subscriptionData.status === "TRIAL"
                      ? "bg-brass/10 border-brass/25"
                      : "bg-rose-soft border-rose-border"
                  }`}
                >
                  <Text
                    className={`font-inter text-[9.5px] font-bold ${
                      subscriptionData.isPendingApproval
                        ? "text-amber-accent"
                        : subscriptionData.status === "ACTIVE"
                        ? "text-emerald-accent"
                        : subscriptionData.status === "TRIAL"
                        ? "text-brass"
                        : "text-rose-accent"
                    }`}
                  >
                    {subscriptionData.isPendingApproval
                      ? "Approval Pending"
                      : subscriptionData.daysRemaining !== null
                      ? `${subscriptionData.daysRemaining}d left`
                      : subscriptionData.status}
                  </Text>
                </View>
              )}
            </View>

            {loadingSub ? (
              <View className="py-4 items-center">
                <ActivityIndicator size="small" color="#C89B3C" />
              </View>
            ) : subscriptionData ? (
              <View>
                {/* Plan Header Info */}
                <View className="bg-bone rounded-[16px] p-3.5 border border-line mb-3">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1 mr-2">
                      <View className="flex-row items-center gap-1.5 flex-wrap">
                        <Text className="font-inter font-bold text-xs text-ink-dark">
                          {subscriptionData.plan?.name || "1-Month Free Trial"}
                        </Text>
                        {subscriptionData.isTrial && (
                          <View className="bg-amber-100 border border-amber-300 px-1 py-0.2 rounded">
                            <Text className="font-inter text-[8.5px] font-bold text-amber-800">FREE TRIAL</Text>
                          </View>
                        )}
                      </View>
                      <Text className="font-inter text-[11px] text-[#8A8776] mt-0.5">
                        {subscriptionData.plan?.price === 0 || subscriptionData.isTrial
                          ? "Free 30-Day Evaluation"
                          : `₹${subscriptionData.plan?.price} / ${subscriptionData.plan?.billingPeriod?.toLowerCase() || "mo"}`}
                      </Text>
                    </View>

                    <View className="items-end">
                      <Text className="font-fraunces font-bold text-base text-ink-dark">
                        {subscriptionData.daysRemaining}
                      </Text>
                      <Text className="font-inter text-[9.5px] text-[#8A8776]">Days Left</Text>
                    </View>
                  </View>
                </View>

                {/* Live Quota Progress Bars */}
                <View className="gap-2.5 mb-3.5">
                  {/* Tenants Quota */}
                  <View className="bg-bone/60 p-2.5 rounded-xl border border-line">
                    <View className="flex-row justify-between items-center mb-1">
                      <View className="flex-row items-center gap-1.5">
                        <Ionicons name="people" size={12} color="#14182A" />
                        <Text className="font-inter text-[11px] font-medium text-ink-dark">
                          Tenants Used:{" "}
                          <Text className="font-bold text-ink-dark">
                            {subscriptionData.usage?.membersUsed ?? 0}
                          </Text>
                          {" / "}{subscriptionData.usage?.membersLimit ?? 50}
                        </Text>
                      </View>
                      <Text
                        className={`font-inter text-[10px] font-bold ${
                          (subscriptionData.usage?.membersPercent ?? 0) >= 90
                            ? "text-rose-600"
                            : (subscriptionData.usage?.membersPercent ?? 0) >= 75
                            ? "text-amber-600"
                            : "text-brass"
                        }`}
                      >
                        {subscriptionData.usage?.membersPercent ?? 0}%
                      </Text>
                    </View>
                    <View className="h-1.5 w-full bg-line rounded-full overflow-hidden">
                      <View
                        className={`h-full rounded-full ${
                          (subscriptionData.usage?.membersPercent ?? 0) >= 90
                            ? "bg-rose-500"
                            : (subscriptionData.usage?.membersPercent ?? 0) >= 75
                            ? "bg-amber-500"
                            : "bg-brass"
                        }`}
                        style={{ width: `${Math.min(100, subscriptionData.usage?.membersPercent ?? 0)}%` }}
                      />
                    </View>
                    <Text className="font-inter text-[9.5px] text-[#8A8776] mt-1">
                      {Math.max(0, (subscriptionData.usage?.membersLimit ?? 50) - (subscriptionData.usage?.membersUsed ?? 0))} tenant slots available
                    </Text>
                  </View>

                  {/* Rooms Quota */}
                  <View className="bg-bone/60 p-2.5 rounded-xl border border-line">
                    <View className="flex-row justify-between items-center mb-1">
                      <View className="flex-row items-center gap-1.5">
                        <Ionicons name="bed" size={12} color="#14182A" />
                        <Text className="font-inter text-[11px] font-medium text-ink-dark">
                          Rooms Used:{" "}
                          <Text className="font-bold text-ink-dark">
                            {subscriptionData.usage?.roomsUsed ?? 0}
                          </Text>
                          {" / "}{subscriptionData.usage?.roomsLimit ?? 20}
                        </Text>
                      </View>
                      <Text
                        className={`font-inter text-[10px] font-bold ${
                          (subscriptionData.usage?.roomsPercent ?? 0) >= 90
                            ? "text-rose-600"
                            : (subscriptionData.usage?.roomsPercent ?? 0) >= 75
                            ? "text-amber-600"
                            : "text-sage"
                        }`}
                      >
                        {subscriptionData.usage?.roomsPercent ?? 0}%
                      </Text>
                    </View>
                    <View className="h-1.5 w-full bg-line rounded-full overflow-hidden">
                      <View
                        className={`h-full rounded-full ${
                          (subscriptionData.usage?.roomsPercent ?? 0) >= 90
                            ? "bg-rose-500"
                            : (subscriptionData.usage?.roomsPercent ?? 0) >= 75
                            ? "bg-amber-500"
                            : "bg-sage"
                        }`}
                        style={{ width: `${Math.min(100, subscriptionData.usage?.roomsPercent ?? 0)}%` }}
                      />
                    </View>
                    <Text className="font-inter text-[9.5px] text-[#8A8776] mt-1">
                      {Math.max(0, (subscriptionData.usage?.roomsLimit ?? 20) - (subscriptionData.usage?.roomsUsed ?? 0))} room slots available
                    </Text>
                  </View>
                </View>

                {/* Upgrade / Change Plan Trigger */}
                <TouchableOpacity
                  onPress={() => router.push("/pg-owner/plans" as any)}
                  activeOpacity={0.8}
                  className="h-11 rounded-xl bg-ink-dark items-center justify-center flex-row gap-2 px-3 border border-line"
                >
                  <Ionicons name="sparkles-outline" size={14} color="#C89B3C" />
                  <Text className="font-inter font-bold text-xs text-brass">
                    {subscriptionData.isPendingApproval ? "Check / Switch Plan Request" : "Upgrade or Extend Plan"}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        )}

        {/* Property & Operations Section */}
        <Text className="font-inter font-bold text-[10px] uppercase tracking-wider text-[#8A8776] mb-2.5 ml-1">
          Property Management
        </Text>
        <View className="bg-white rounded-[24px] border border-line p-2 mb-5 shadow-sm">
          <MenuRow
            title="Security Deposit Settings"
            description="Predefine deposit amount for new members"
            icon="shield-checkmark-outline"
            iconBg="bg-amber-soft"
            iconColor="#D97706"
            onPress={() => setPgSettingsModalOpen(true)}
          />
          <MenuRow
            title="Rooms & Beds"
            description="Manage room capacity and bed vacancies"
            icon="bed-outline"
            iconBg="bg-blue-50"
            iconColor="#2563EB"
            onPress={() => router.push("/pg-owner/(tabs)/rooms")}
          />
          <MenuRow
            title="Expense Categories"
            description="Edit and configure spending categories"
            icon="folder-open-outline"
            iconBg="bg-purple-50"
            iconColor="#7C3AED"
            onPress={() => router.push("/pg-owner/expenses/categories")}
          />
          <MenuRow
            title="Expense Products"
            description="Frequently purchased items catalog"
            icon="pricetags-outline"
            iconBg="bg-emerald-50"
            iconColor="#059669"
            onPress={() => router.push("/pg-owner/expenses/products")}
          />
          <MenuRow
            title="WhatsApp Reminder Templates"
            description="Custom rent reminder messages & language"
            icon="logo-whatsapp"
            iconBg="bg-[#E8F8EE]"
            iconColor="#2F7A4D"
            isLast={user?.role !== "PG_OWNER"}
            onPress={() => setWhatsappTemplatesModalOpen(true)}
          />

          {/* Upgrade Option for Single PG Owners */}
          {user?.role === "PG_OWNER" ? (
            <MenuRow
              title="Upgrade to Multi-PG Organization"
              description="Manage 2+ properties and add staff managers"
              icon="trending-up-outline"
              iconBg="bg-brass/10"
              iconColor="#A9782E"
              isLast={true}
              onPress={() => {
                setOrgName("");
                setConvertModalOpen(true);
              }}
            />
          ) : null}
        </View>

        {/* Account Deletion (Google Play Store Compliant) */}
        <Text className="font-inter font-bold text-[10px] uppercase tracking-wider text-[#8A8776] mb-2.5 ml-1">
          Account Actions
        </Text>
        <View className="bg-white rounded-[24px] border border-line p-2 mb-4 shadow-sm">
          <MenuRow
            title="Delete Account"
            description="Permanently delete your account and all associated data"
            icon="trash-outline"
            iconBg="bg-rose-soft"
            iconColor="#DC2626"
            isDestructive={true}
            isLast={true}
            onPress={confirmDeleteAccount}
          />
        </View>

        {/* Sign Out Button */}
        <TouchableOpacity
          delayPressIn={0}
          onPress={logout}
          activeOpacity={0.7}
          className="h-13 bg-white rounded-2xl border border-line flex-row items-center justify-center gap-2 shadow-xs active:bg-bone py-3.5 mb-6"
        >
          <Ionicons name="log-out-outline" size={17} color="#14182A" />
          <Text className="font-inter font-bold text-ink-dark text-xs">
            Sign Out
          </Text>
        </TouchableOpacity>

        {/* App Version Info */}
        <Text className="font-inter text-[10.5px] text-[#A3A092] text-center mb-4">
          PG Quick v1.0.0 • Cloud PG & Hostel Management
        </Text>

        {/* Convert to Organization Modal */}
        <Modal visible={convertModalOpen} animationType="slide" transparent>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ flex: 1 }}
          >
            <View className="flex-1 bg-black/50 justify-end">
              <View className="bg-white rounded-t-3xl p-6 border-t border-line">
                <View className="flex-row items-center justify-between mb-3">
                  <Text className="font-fraunces text-2xl text-ink-dark font-bold">
                    Convert to Organization
                  </Text>
                  <TouchableOpacity
                    onPress={() => setConvertModalOpen(false)}
                    className="w-8 h-8 rounded-full bg-bone items-center justify-center border border-line"
                  >
                    <Ionicons name="close" size={18} color="#14182A" />
                  </TouchableOpacity>
                </View>

                <Text className="font-inter text-ink-soft text-xs leading-5 mb-4">
                  Upgrading to an Organization allows you to manage multiple properties under one unified brand, invite PG Managers, and view consolidated revenue reports. All existing records remain intact!
                </Text>

                <Text className="font-inter font-bold text-ink-dark text-xs mb-1.5 uppercase tracking-wider">
                  Organization / Brand Name *
                </Text>
                <TextInput
                  placeholder="e.g. Royal Living Stays"
                  placeholderTextColor="#8A8776"
                  value={orgName}
                  onChangeText={setOrgName}
                  className="bg-bone rounded-xl border border-line px-4 py-3 font-inter text-ink-dark text-sm mb-4"
                />

                <View className="flex-row gap-3">
                  <TouchableOpacity
                    onPress={() => setConvertModalOpen(false)}
                    activeOpacity={0.7}
                    className="flex-1 h-12 rounded-xl bg-bone border border-line items-center justify-center"
                  >
                    <Text className="font-inter font-bold text-xs text-ink-soft">Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    disabled={isConverting}
                    onPress={handleConvert}
                    activeOpacity={0.8}
                    className="flex-1 h-12 rounded-xl bg-brass items-center justify-center shadow-sm"
                  >
                    {isConverting ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <Text className="font-inter font-bold text-xs text-white">Convert Now</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* WhatsApp Templates Modal */}
        <WhatsAppTemplateEditorModal
          visible={whatsappTemplatesModalOpen}
          onClose={() => setWhatsappTemplatesModalOpen(false)}
          tenantId={selectedPgId || user?.tenantId}
          pgName={selectedPgName || user?.name}
        />

        {/* Security Deposit Settings Modal */}
        <PgSettingsModal
          visible={pgSettingsModalOpen}
          onClose={() => setPgSettingsModalOpen(false)}
          pgId={selectedPgId || user?.tenantId || ""}
        />

        {/* Plan Upgrade / Selection Modal */}
        <Modal visible={upgradeModalOpen} animationType="slide" transparent>
          <View className="flex-1 bg-ink-dark/60 justify-end">
            <View className="bg-bone rounded-t-[32px] p-6 max-h-[82%] border-t border-line">
              <View className="flex-row items-center justify-between mb-4">
                <View>
                  <Text className="font-fraunces text-2xl font-bold text-ink-dark">Select a Plan</Text>
                  <Text className="font-inter text-xs text-[#8A8776] mt-0.5">
                    Choose a capacity tier for your PG
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setUpgradeModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-bone border border-line items-center justify-center"
                >
                  <Ionicons name="close" size={18} color="#14182A" />
                </TouchableOpacity>
              </View>

              <ScrollView className="mb-4" showsVerticalScrollIndicator={false}>
                <View className="gap-3.5 pb-4">
                  {plans.length === 0 ? (
                    <View className="py-8 items-center">
                      <Text className="font-inter text-xs text-[#8A8776]">No plans available right now.</Text>
                    </View>
                  ) : (
                    plans.map((p) => {
                      const isSelected = subscriptionData?.plan?._id === p._id || subscriptionData?.plan?.code === p.code;
                      return (
                        <View
                          key={p._id}
                          className={`p-4 rounded-2xl border ${
                            isSelected
                              ? "bg-brass/5 border-brass"
                              : "bg-white border-line shadow-xs"
                          }`}
                        >
                          <View className="flex-row justify-between items-start mb-2">
                            <View className="flex-1 mr-2">
                              <View className="flex-row items-center gap-2">
                                <Text className="font-inter font-bold text-base text-ink-dark">
                                  {p.name}
                                </Text>
                                {isSelected ? (
                                  <View className="bg-brass/15 px-2 py-0.5 rounded-full">
                                    <Text className="font-inter text-[9.5px] font-bold text-brass uppercase">Current</Text>
                                  </View>
                                ) : null}
                              </View>
                              <Text className="font-inter text-xs text-[#8A8776] mt-0.5">
                                {p.description || `Includes ${p.maxMembers || 50} tenants, ${p.maxRooms || 20} rooms`}
                              </Text>
                            </View>
                            <Text className="font-fraunces font-bold text-lg text-ink-dark">
                              ₹{Number(p.price).toLocaleString("en-IN")}
                              <Text className="font-inter text-xs text-[#8A8776] font-normal">/{p.billingPeriod?.toLowerCase() || "mo"}</Text>
                            </Text>
                          </View>

                          <View className="flex-row gap-4 py-2 border-y border-line/50 my-2">
                            <View className="flex-row items-center gap-1.5">
                              <Ionicons name="people-outline" size={13} color="#8A8776" />
                              <Text className="font-inter text-xs text-ink-dark font-medium">
                                Max {p.maxMembers || 50} Tenants
                              </Text>
                            </View>
                            <View className="flex-row items-center gap-1.5">
                              <Ionicons name="bed-outline" size={13} color="#8A8776" />
                              <Text className="font-inter text-xs text-ink-dark font-medium">
                                Max {p.maxRooms || 20} Rooms
                              </Text>
                            </View>
                          </View>

                          <TouchableOpacity
                            disabled={selectingPlanId === p._id}
                            onPress={() => handleChoosePlan(p)}
                            className="h-10 rounded-xl bg-ink-dark items-center justify-center flex-row gap-2 mt-1"
                          >
                            {selectingPlanId === p._id ? (
                              <ActivityIndicator color="#FAF7F1" size="small" />
                            ) : (
                              <>
                                <Ionicons name="card-outline" size={14} color="#C89B3C" />
                                <Text className="font-inter font-bold text-xs text-brass">
                                  Select & Request Approval
                                </Text>
                              </>
                            )}
                          </TouchableOpacity>
                        </View>
                      );
                    })
                  )}
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </View>
  );
}

function MenuRow({
  title,
  description,
  icon,
  iconBg = "bg-bone",
  iconColor = "#14182A",
  isDestructive = false,
  isLast = false,
  onPress,
}: {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconBg?: string;
  iconColor?: string;
  isDestructive?: boolean;
  isLast?: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      delayPressIn={0}
      onPress={onPress}
      activeOpacity={0.7}
      className={`p-3.5 flex-row items-center justify-between ${
        !isLast ? "border-b border-line/50" : ""
      }`}
    >
      <View className="flex-row items-center flex-1 mr-3">
        <View className={`w-9 h-9 rounded-xl ${iconBg} items-center justify-center mr-3 border border-line/40`}>
          <Ionicons name={icon} size={17} color={iconColor} />
        </View>
        <View className="flex-1">
          <Text
            className={`font-inter font-bold text-xs ${
              isDestructive ? "text-rose" : "text-ink-dark"
            }`}
          >
            {title}
          </Text>
          <Text className="font-inter text-ink-soft text-[11px] mt-0.5" numberOfLines={1}>
            {description}
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={15} color={isDestructive ? "#DC2626" : "#8A8776"} />
    </TouchableOpacity>
  );
}
