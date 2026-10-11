import { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  getSuperAdminPlans,
  createSuperAdminPlan,
  updateSuperAdminPlan,
  updateSuperAdminPlanStatus,
} from "../../../src/api/super-admin";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useToast } from "../../../src/components/ui/Toast";

export default function SuperAdminPlansScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const [plans, setPlans] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [planTypeFilter, setPlanTypeFilter] = useState<"ALL" | "SINGLE_PG" | "ORGANIZATION">("ALL");

  // Create / Edit Plan Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  // Form fields
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [type, setType] = useState<"SINGLE_PG" | "ORGANIZATION">("SINGLE_PG");
  const [price, setPrice] = useState("");
  const [durationMonths, setDurationMonths] = useState("1");
  const [billingPeriod, setBillingPeriod] = useState<string>("MONTHLY");
  const [isTrial, setIsTrial] = useState(false);
  const [maxPgs, setMaxPgs] = useState("1");
  const [maxMembers, setMaxMembers] = useState("50");
  const [maxRooms, setMaxRooms] = useState("20");
  const [maxManagers, setMaxManagers] = useState("2");
  const [isSaving, setIsSaving] = useState(false);

  const loadPlans = useCallback(async () => {
    try {
      const data = await getSuperAdminPlans();
      setPlans(Array.isArray(data) ? data : []);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to load subscription plans.", "error");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const onRefresh = () => {
    setRefreshing(true);
    loadPlans();
  };

  const openCreateModal = () => {
    setIsEditing(false);
    setSelectedPlanId(null);
    setName("");
    setCode("");
    setType("SINGLE_PG");
    setPrice("499");
    setDurationMonths("1");
    setBillingPeriod("MONTHLY");
    setIsTrial(false);
    setMaxPgs("1");
    setMaxMembers("50");
    setMaxRooms("20");
    setMaxManagers("2");
    setModalOpen(true);
  };

  const openEditModal = (p: any) => {
    setIsEditing(true);
    setSelectedPlanId(p.id || p._id);
    setName(p.name || "");
    setCode(p.code || "");
    setType(p.type || "SINGLE_PG");
    setPrice(String(p.price ?? 0));
    setDurationMonths(String(p.durationMonths || (p.billingPeriod === "QUARTERLY" ? 3 : 1)));
    setBillingPeriod(p.billingPeriod || "MONTHLY");
    setIsTrial(Boolean(p.isTrial));
    setMaxPgs(String(p.maxPgs ?? 1));
    setMaxMembers(String(p.maxMembers ?? 50));
    setMaxRooms(String(p.maxRooms ?? 20));
    setMaxManagers(String(p.maxManagers ?? 2));
    setModalOpen(true);
  };

  const handleTogglePlanStatus = async (plan: any) => {
    const nextStatus = !plan.isActive;
    try {
      await updateSuperAdminPlanStatus(plan.id || plan._id, nextStatus);
      toast.show(`Plan '${plan.name}' is now ${nextStatus ? "Active" : "Archived"}.`, "success");
      loadPlans();
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Could not change plan status.", "error");
    }
  };

  const handleSavePlan = async () => {
    if (!name.trim() || (!isEditing && !code.trim())) {
      toast.show("Please enter both plan name and unique code.", "error");
      return;
    }

    setIsSaving(true);
    try {
      const parsedDuration = parseInt(durationMonths, 10) || 1;
      const parsedPrice = isTrial ? 0 : parseFloat(price) || 0;

      const payload: any = {
        name: name.trim(),
        price: parsedPrice,
        durationMonths: parsedDuration,
        billingPeriod: isTrial ? "TRIAL" : parsedDuration === 3 ? "QUARTERLY" : "MONTHLY",
        isTrial,
        maxPgs: type === "ORGANIZATION" ? parseInt(maxPgs, 10) || 1 : 1,
        maxMembers: parseInt(maxMembers, 10) || 50,
        maxRooms: parseInt(maxRooms, 10) || 20,
        maxManagers: parseInt(maxManagers, 10) || 1,
        features: {
          expenses: true,
          rentManagement: true,
          whatsappReminders: true,
          reports: true,
          advancedReports: type === "ORGANIZATION",
          managerAccounts: type === "ORGANIZATION",
          multiplePgs: type === "ORGANIZATION",
          export: true,
        },
      };

      if (isEditing && selectedPlanId) {
        await updateSuperAdminPlan(selectedPlanId, payload);
        toast.show("Subscription plan updated successfully!", "success");
      } else {
        payload.code = code.trim().toLowerCase();
        payload.type = type;
        payload.isActive = true;
        await createSuperAdminPlan(payload);
        toast.show("New subscription plan created!", "success");
      }

      setModalOpen(false);
      loadPlans();
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to save plan.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const filteredPlans = plans.filter((p) => {
    if (planTypeFilter === "ALL") return true;
    return p.type === planTypeFilter;
  });

  return (
    <View className="flex-1 bg-app-bg" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: (insets.bottom > 0 ? insets.bottom : 12) + 96,
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#2563EB"]} />}
      >
        {/* Top Header */}
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-1 pr-3">
            <Text className="font-inter font-bold text-xs uppercase tracking-widest text-text-secondary">
              Monetization & Quotas
            </Text>
            <Text className="font-fraunces text-3xl font-bold text-text-heading mt-0.5">
              Plans & Capacity
            </Text>
          </View>
          <Pressable
            onPress={openCreateModal}
            className="px-4 py-2.5 rounded-2xl bg-brand-navy items-center justify-center flex-row gap-1.5 shadow-xs active:bg-brand-navy-hover shrink-0"
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text className="font-inter font-bold text-xs text-white">Create Plan</Text>
          </Pressable>
        </View>

        {/* Quick link banner to Payment Approvals */}
        <Pressable
          onPress={() => router.push("/super-admin/approvals" as any)}
          className="bg-brand-blue-light border border-brand-blue-soft rounded-2xl p-4 mb-5 flex-row items-center justify-between shadow-xs active:opacity-90"
        >
          <View className="flex-row items-center gap-3 flex-1 min-w-0 pr-2">
            <View className="w-10 h-10 rounded-2xl bg-brand-blue items-center justify-center">
              <Ionicons name="checkmark-done-circle" size={22} color="#FFFFFF" />
            </View>
            <View className="flex-1 min-w-0">
              <Text className="font-inter font-bold text-text-heading text-sm" numberOfLines={1}>
                Subscriber Payment Approvals
              </Text>
              <Text className="font-inter text-text-secondary text-xs mt-0.5" numberOfLines={1}>
                Review pending plan upgrades, trial conversions & transaction proofs.
              </Text>
            </View>
          </View>
          <Ionicons name="arrow-forward" size={18} color="#2563EB" />
        </Pressable>

        {/* Plan Type Filters */}
        <View className="flex-row gap-2 mb-5">
          <FilterTab
            label={`All Plans (${plans.length})`}
            active={planTypeFilter === "ALL"}
            onPress={() => setPlanTypeFilter("ALL")}
          />
          <FilterTab
            label="Single PG"
            active={planTypeFilter === "SINGLE_PG"}
            onPress={() => setPlanTypeFilter("SINGLE_PG")}
          />
          <FilterTab
            label="Organization"
            active={planTypeFilter === "ORGANIZATION"}
            onPress={() => setPlanTypeFilter("ORGANIZATION")}
          />
        </View>

        {/* Plans List */}
        {isLoading ? (
          <View className="py-16 items-center">
            <ActivityIndicator size="large" color="#2563EB" />
            <Text className="font-inter text-xs text-text-secondary mt-2">Loading pricing plans...</Text>
          </View>
        ) : filteredPlans.length === 0 ? (
          <View className="bg-white rounded-3xl p-8 border border-card-border items-center shadow-xs">
            <View className="w-14 h-14 rounded-2xl bg-brand-blue-light items-center justify-center mb-3">
              <Ionicons name="pricetag-outline" size={28} color="#2563EB" />
            </View>
            <Text className="font-fraunces text-lg font-bold text-text-heading text-center">
              No Plans Configured
            </Text>
            <Text className="font-inter text-xs text-text-secondary text-center mt-1">
              Click &quot;Create Plan&quot; above to add a new subscription tier.
            </Text>
          </View>
        ) : (
          <View className="gap-4 mb-6">
            {filteredPlans.map((plan) => {
              const isOrg = plan.type === "ORGANIZATION";
              const isTrialPlan = plan.isTrial || plan.price === 0;

              return (
                <View
                  key={plan.id || plan._id}
                  className={`bg-white rounded-3xl p-5 border shadow-xs ${
                    plan.isActive ? "border-card-border" : "border-slate-200 opacity-60 bg-slate-50/50"
                  }`}
                >
                  {/* Plan Top Header */}
                  <View className="flex-row items-start justify-between mb-3">
                    <View className="flex-1 pr-2 min-w-0">
                      <View className="flex-row items-center gap-2 flex-wrap mb-1">
                        <Text className="font-inter font-bold text-base text-text-heading shrink" numberOfLines={1}>
                          {plan.name}
                        </Text>
                        <View
                          className={`px-2 py-0.5 rounded-md ${
                            isOrg
                              ? "bg-indigo-soft border border-indigo-border"
                              : "bg-brand-blue-light border border-brand-blue-soft"
                          }`}
                        >
                          <Text
                            className={`font-inter text-[10px] font-bold ${
                              isOrg ? "text-indigo-accent" : "text-brand-blue"
                            }`}
                          >
                            {isOrg ? "Organization" : "Single PG"}
                          </Text>
                        </View>
                        {isTrialPlan ? (
                          <View className="bg-amber-soft border border-amber-border px-2 py-0.5 rounded-md">
                            <Text className="font-inter text-[10px] font-bold text-amber-accent">Free Trial</Text>
                          </View>
                        ) : null}
                      </View>

                      <Text className="font-mono text-[11px] text-text-muted">
                        code: {plan.code} • {plan.durationMonths || (plan.billingPeriod === "QUARTERLY" ? 3 : 1)} Month(s)
                      </Text>
                    </View>

                    {/* Price Tag */}
                    <View className="items-end shrink-0">
                      <Text className="font-fraunces font-bold text-2xl text-text-heading">
                        {isTrialPlan ? "FREE" : `₹${(plan.price ?? 0).toLocaleString("en-IN")}`}
                      </Text>
                      <Text className="font-inter text-[10px] text-text-secondary">
                        /{plan.durationMonths === 3 ? "quarter" : "month"}
                      </Text>
                    </View>
                  </View>

                  {/* Quotas Grid */}
                  <View className="bg-app-bg rounded-2xl p-3.5 border border-card-border my-2 flex-row flex-wrap justify-between gap-y-2">
                    {isOrg && (
                      <View className="w-[48%]">
                        <Text className="font-inter text-[11px] text-text-secondary">Max Properties</Text>
                        <Text className="font-inter font-bold text-sm text-text-heading">{plan.maxPgs ?? "Unlimited"}</Text>
                      </View>
                    )}
                    <View className="w-[48%]">
                      <Text className="font-inter text-[11px] text-text-secondary">Max Tenants</Text>
                      <Text className="font-inter font-bold text-sm text-text-heading">{plan.maxMembers ?? 50}</Text>
                    </View>
                    <View className="w-[48%]">
                      <Text className="font-inter text-[11px] text-text-secondary">Max Rooms</Text>
                      <Text className="font-inter font-bold text-sm text-text-heading">{plan.maxRooms ?? 20}</Text>
                    </View>
                    <View className="w-[48%]">
                      <Text className="font-inter text-[11px] text-text-secondary">Max Managers</Text>
                      <Text className="font-inter font-bold text-sm text-text-heading">{plan.maxManagers ?? 1}</Text>
                    </View>
                  </View>

                  {/* Real Action Buttons */}
                  <View className="flex-row gap-2 mt-2 pt-2 border-t border-card-border">
                    <Pressable
                      onPress={() => openEditModal(plan)}
                      className="flex-1 h-10 rounded-xl bg-slate-100 border border-card-border items-center justify-center flex-row gap-1.5 active:bg-slate-200"
                    >
                      <Ionicons name="create-outline" size={16} color="#0F172A" />
                      <Text className="font-inter font-bold text-xs text-text-heading">Edit Plan</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => handleTogglePlanStatus(plan)}
                      className={`px-4 h-10 rounded-xl border items-center justify-center flex-row gap-1.5 ${
                        plan.isActive
                          ? "bg-rose-soft border-rose-border"
                          : "bg-emerald-soft border-emerald-border"
                      }`}
                    >
                      <Ionicons
                        name={plan.isActive ? "archive-outline" : "checkmark-circle-outline"}
                        size={15}
                        color={plan.isActive ? "#E11D48" : "#059669"}
                      />
                      <Text
                        className={`font-inter font-bold text-xs ${
                          plan.isActive ? "text-rose-accent" : "text-emerald-accent"
                        }`}
                      >
                        {plan.isActive ? "Archive" : "Activate"}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* CREATE / EDIT PLAN MODAL */}
      <Modal visible={modalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-black/40 justify-end">
          <View className="bg-white rounded-t-3xl p-6 max-h-[88%] shadow-xl border-t border-card-border">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="font-fraunces text-2xl font-bold text-text-heading">
                {isEditing ? "Edit Plan & Quotas" : "Create Plan"}
              </Text>
              <Pressable
                onPress={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center"
              >
                <Ionicons name="close" size={18} color="#0F172A" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} className="mb-2">
              <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Plan Name *</Text>
              <TextInput
                placeholder="e.g. Starter (1 Month) or Growth (3 Months)"
                placeholderTextColor="#94A3B8"
                value={name}
                onChangeText={setName}
                className="bg-app-bg rounded-xl border border-card-border px-3.5 py-2.5 font-inter text-text-heading text-xs mb-3"
              />

              {!isEditing && (
                <>
                  <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Unique Code *</Text>
                  <TextInput
                    placeholder="e.g. single_starter_1m"
                    placeholderTextColor="#94A3B8"
                    value={code}
                    onChangeText={setCode}
                    autoCapitalize="none"
                    className="bg-app-bg rounded-xl border border-card-border px-3.5 py-2.5 font-mono text-text-heading text-xs mb-3"
                  />

                  <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Target Account Type *</Text>
                  <View className="flex-row gap-2 mb-3">
                    <Pressable
                      onPress={() => setType("SINGLE_PG")}
                      className={`flex-1 py-2.5 rounded-xl border items-center ${
                        type === "SINGLE_PG"
                          ? "bg-brand-blue border-brand-blue"
                          : "bg-app-bg border-card-border"
                      }`}
                    >
                      <Text className={`font-inter text-xs font-bold ${type === "SINGLE_PG" ? "text-white" : "text-text-secondary"}`}>
                        Single PG
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setType("ORGANIZATION")}
                      className={`flex-1 py-2.5 rounded-xl border items-center ${
                        type === "ORGANIZATION"
                          ? "bg-indigo-accent border-indigo-accent"
                          : "bg-app-bg border-card-border"
                      }`}
                    >
                      <Text className={`font-inter text-xs font-bold ${type === "ORGANIZATION" ? "text-white" : "text-text-secondary"}`}>
                        Organization
                      </Text>
                    </Pressable>
                  </View>
                </>
              )}

              {/* Price & Duration */}
              <View className="flex-row gap-3 mb-3">
                <View className="flex-1">
                  <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Price (₹) *</Text>
                  <TextInput
                    placeholder="499"
                    placeholderTextColor="#94A3B8"
                    value={price}
                    onChangeText={setPrice}
                    keyboardType="numeric"
                    editable={!isTrial}
                    className="bg-app-bg rounded-xl border border-card-border px-3.5 py-2.5 font-inter text-text-heading text-xs"
                  />
                </View>
                <View className="flex-1">
                  <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Duration (Months) *</Text>
                  <TextInput
                    placeholder="1 or 3"
                    placeholderTextColor="#94A3B8"
                    value={durationMonths}
                    onChangeText={setDurationMonths}
                    keyboardType="numeric"
                    className="bg-app-bg rounded-xl border border-card-border px-3.5 py-2.5 font-inter text-text-heading text-xs"
                  />
                </View>
              </View>

              {/* Free Trial Toggle */}
              <Pressable
                onPress={() => setIsTrial(!isTrial)}
                className="flex-row items-center gap-2 mb-3 bg-app-bg p-3 rounded-xl border border-card-border"
              >
                <Ionicons
                  name={isTrial ? "checkbox" : "square-outline"}
                  size={20}
                  color={isTrial ? "#2563EB" : "#94A3B8"}
                />
                <View>
                  <Text className="font-inter font-semibold text-xs text-text-heading">1-Month Free Trial Plan</Text>
                  <Text className="font-inter text-[10px] text-text-secondary">Price ₹0, accounts locked upon expiry</Text>
                </View>
              </Pressable>

              {/* Resource Quotas */}
              {type === "ORGANIZATION" ? (
                <View className="mb-3">
                  <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Max Properties</Text>
                  <TextInput
                    placeholder="5"
                    placeholderTextColor="#94A3B8"
                    value={maxPgs}
                    onChangeText={setMaxPgs}
                    keyboardType="numeric"
                    className="bg-app-bg rounded-xl border border-card-border px-3.5 py-2.5 font-inter text-text-heading text-xs"
                  />
                </View>
              ) : null}

              <View className="flex-row gap-3 mb-3">
                <View className="flex-1">
                  <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Max Tenants</Text>
                  <TextInput
                    placeholder="50"
                    placeholderTextColor="#94A3B8"
                    value={maxMembers}
                    onChangeText={setMaxMembers}
                    keyboardType="numeric"
                    className="bg-app-bg rounded-xl border border-card-border px-3.5 py-2.5 font-inter text-text-heading text-xs"
                  />
                </View>
                <View className="flex-1">
                  <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Max Rooms</Text>
                  <TextInput
                    placeholder="20"
                    placeholderTextColor="#94A3B8"
                    value={maxRooms}
                    onChangeText={setMaxRooms}
                    keyboardType="numeric"
                    className="bg-app-bg rounded-xl border border-card-border px-3.5 py-2.5 font-inter text-text-heading text-xs"
                  />
                </View>
              </View>

              <Pressable
                disabled={isSaving}
                onPress={handleSavePlan}
                className="h-11 rounded-2xl bg-brand-navy items-center justify-center mt-3 shadow-xs active:bg-brand-navy-hover"
              >
                {isSaving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text className="font-inter font-bold text-xs text-white">
                    {isEditing ? "Save Plan Changes" : "Create Plan"}
                  </Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function FilterTab({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`px-3.5 py-2 rounded-xl border ${
        active
          ? "bg-brand-blue border-brand-blue shadow-xs"
          : "bg-white border-card-border"
      }`}
    >
      <Text
        className={`font-inter text-xs font-semibold ${
          active ? "text-white" : "text-text-secondary"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
