import React, { useEffect, useState, useCallback } from "react";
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
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  getSuperAdminOrganizations,
  getSuperAdminOrganizationById,
  updateSuperAdminOrganizationStatus,
  getSuperAdminTenants,
  updateSuperAdminTenantStatus,
  getSuperAdminPgDeletionRequests,
  rejectSuperAdminPgDeletionRequest,
  deactivateSuperAdminPgForDeletion,
  permanentDeleteSuperAdminPg,
} from "../../api/super-admin";
import { useToast } from "../ui/Toast";

interface UnifiedPropertiesScreenProps {
  defaultTab?: "ORGS" | "PGS" | "DELETIONS";
}

export function UnifiedPropertiesScreen({ defaultTab = "ORGS" }: UnifiedPropertiesScreenProps) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const params = useLocalSearchParams<{ tab?: string }>();

  // Determine initial tab from params or prop
  const initialTab = (
    params.tab === "PGS" || params.tab === "pgs"
      ? "PGS"
      : params.tab === "DELETIONS" || params.tab === "deletions"
      ? "DELETIONS"
      : params.tab === "ORGS" || params.tab === "orgs"
      ? "ORGS"
      : defaultTab
  ) as "ORGS" | "PGS" | "DELETIONS";

  const [activeTab, setActiveTab] = useState<"ORGS" | "PGS" | "DELETIONS">(initialTab);

  // ==========================================
  // 1. ORGANIZATIONS STATE
  // ==========================================
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [orgsPagination, setOrgsPagination] = useState<any>(null);
  const [orgsPage, setOrgsPage] = useState(1);
  const [orgsSearch, setOrgsSearch] = useState("");
  const [orgsStatusFilter, setOrgsStatusFilter] = useState<string | undefined>(undefined);
  const [loadingOrgs, setLoadingOrgs] = useState(true);

  // Selected Org Details Modal
  const [selectedOrg, setSelectedOrg] = useState<any | null>(null);
  const [isOrgModalOpen, setIsOrgModalOpen] = useState(false);
  const [loadingOrgDetails, setLoadingOrgDetails] = useState(false);

  // ==========================================
  // 2. PGS STATE
  // ==========================================
  const [tenants, setTenants] = useState<any[]>([]);
  const [pgsPagination, setPgsPagination] = useState<any>(null);
  const [pgsPage, setPgsPage] = useState(1);
  const [pgsSearch, setPgsSearch] = useState("");
  const [pgsTypeFilter, setPgsTypeFilter] = useState<"ALL" | "SINGLE" | "ORG">("ALL");
  const [pgsStatusFilter, setPgsStatusFilter] = useState<string | undefined>(undefined);
  const [loadingPgs, setLoadingPgs] = useState(true);

  // ==========================================
  // 3. DELETIONS STATE
  // ==========================================
  const [requests, setRequests] = useState<any[]>([]);
  const [requestsPagination, setRequestsPagination] = useState<any>(null);
  const [requestsPage, setRequestsPage] = useState(1);
  const [requestStatusFilter, setRequestStatusFilter] = useState<string | undefined>("PENDING");
  const [loadingRequests, setLoadingRequests] = useState(true);

  // Reject Modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);

  // Permanent Delete Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  // Pull to refresh
  const [refreshing, setRefreshing] = useState(false);

  // ==========================================
  // DATA LOADERS
  // ==========================================
  const loadOrgs = useCallback(async (targetPage = 1) => {
    try {
      const res = await getSuperAdminOrganizations({
        page: targetPage,
        limit: 15,
        search: orgsSearch.trim() || undefined,
        status: orgsStatusFilter,
      });
      setOrganizations(res.data || []);
      setOrgsPagination(res.pagination);
      setOrgsPage(targetPage);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to load organizations.", "error");
    } finally {
      setLoadingOrgs(false);
    }
  }, [orgsSearch, orgsStatusFilter]);

  const loadPgs = useCallback(async (targetPage = 1) => {
    try {
      const res = await getSuperAdminTenants({
        page: targetPage,
        limit: 15,
        search: pgsSearch.trim() || undefined,
        status: pgsStatusFilter,
      });
      setTenants(res.data || []);
      setPgsPagination(res.pagination);
      setPgsPage(targetPage);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to load properties.", "error");
    } finally {
      setLoadingPgs(false);
    }
  }, [pgsSearch, pgsStatusFilter]);

  const loadRequests = useCallback(async (targetPage = 1) => {
    try {
      const res = await getSuperAdminPgDeletionRequests({
        page: targetPage,
        limit: 15,
        status: requestStatusFilter,
      });
      setRequests(res.data || []);
      setRequestsPagination(res.pagination);
      setRequestsPage(targetPage);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to load deletion requests.", "error");
    } finally {
      setLoadingRequests(false);
    }
  }, [requestStatusFilter]);

  const loadAll = useCallback(async () => {
    await Promise.all([loadOrgs(1), loadPgs(1), loadRequests(1)]);
    setRefreshing(false);
  }, [loadOrgs, loadPgs, loadRequests]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const onRefresh = () => {
    setRefreshing(true);
    if (activeTab === "ORGS") {
      loadOrgs(orgsPage).finally(() => setRefreshing(false));
    } else if (activeTab === "PGS") {
      loadPgs(pgsPage).finally(() => setRefreshing(false));
    } else {
      loadRequests(requestsPage).finally(() => setRefreshing(false));
    }
  };

  // ==========================================
  // ACTIONS: ORGANIZATIONS
  // ==========================================
  const openOrgDetails = async (orgId: string) => {
    setIsOrgModalOpen(true);
    setLoadingOrgDetails(true);
    try {
      const details = await getSuperAdminOrganizationById(orgId);
      setSelectedOrg(details);
    } catch {
      toast.show("Unable to load organization details.", "error");
      setIsOrgModalOpen(false);
    } finally {
      setLoadingOrgDetails(false);
    }
  };

  const changeOrgStatus = async (org: any, nextStatus: "ACTIVE" | "SUSPENDED" | "DEACTIVATED") => {
    try {
      await updateSuperAdminOrganizationStatus(org.id || org._id, nextStatus);
      toast.show(`Organization '${org.name}' is now ${nextStatus}.`, "success");
      loadOrgs(orgsPage);
      if (selectedOrg) {
        setSelectedOrg({ ...selectedOrg, status: nextStatus });
      }
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Could not update organization status.", "error");
    }
  };

  const changeOrgPgStatus = async (pg: any, nextStatus: "ACTIVE" | "SUSPENDED" | "DEACTIVATED") => {
    try {
      await updateSuperAdminTenantStatus(pg.id || pg._id, nextStatus);
      toast.show(`Property '${pg.name}' set to ${nextStatus}.`, "success");
      if (selectedOrg && selectedOrg.pgs) {
        const updatedPgs = selectedOrg.pgs.map((p: any) =>
          (p.id === pg.id || p._id === pg._id) ? { ...p, status: nextStatus } : p
        );
        setSelectedOrg({ ...selectedOrg, pgs: updatedPgs });
      }
      loadPgs(pgsPage);
      loadOrgs(orgsPage);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Could not update property status.", "error");
    }
  };

  // ==========================================
  // ACTIONS: PGS
  // ==========================================
  const changePgStatus = async (tenant: any, nextStatus: "ACTIVE" | "SUSPENDED" | "DEACTIVATED") => {
    try {
      await updateSuperAdminTenantStatus(tenant.id || tenant._id, nextStatus);
      toast.show(`Property '${tenant.name}' set to ${nextStatus}.`, "success");
      loadPgs(pgsPage);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Could not update property status.", "error");
    }
  };

  // Filtered PGs by Single vs Org
  const filteredTenants = tenants.filter((t) => {
    if (pgsTypeFilter === "SINGLE") return Boolean(t.isSinglePg);
    if (pgsTypeFilter === "ORG") return !t.isSinglePg;
    return true;
  });

  // ==========================================
  // ACTIONS: DELETIONS
  // ==========================================
  const handleDeactivateForDeletion = async (request: any) => {
    try {
      await deactivateSuperAdminPgForDeletion(request.id || request._id);
      toast.show(`Property '${request.tenantName}' deactivated for deletion.`, "success");
      loadRequests(requestsPage);
      loadPgs(pgsPage);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to deactivate property.", "error");
    }
  };

  const openRejectModal = (request: any) => {
    setSelectedRequest(request);
    setRejectionReason("");
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!selectedRequest) return;
    if (!rejectionReason.trim()) {
      toast.show("Please enter a rejection reason.", "error");
      return;
    }
    setIsRejecting(true);
    try {
      await rejectSuperAdminPgDeletionRequest(selectedRequest.id || selectedRequest._id, rejectionReason.trim());
      toast.show("Deletion request rejected.", "info");
      setRejectModalOpen(false);
      setSelectedRequest(null);
      setRejectionReason("");
      loadRequests(requestsPage);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to reject deletion request.", "error");
    } finally {
      setIsRejecting(false);
    }
  };

  const openPermanentDeleteModal = (request: any) => {
    setSelectedRequest(request);
    setDeleteConfirmationText("");
    setDeleteModalOpen(true);
  };

  const handleConfirmPermanentDelete = async () => {
    if (!selectedRequest) return;
    if (deleteConfirmationText.trim() !== selectedRequest.tenantName) {
      toast.show(`Type exact name "${selectedRequest.tenantName}" to confirm.`, "error");
      return;
    }
    setIsDeleting(true);
    try {
      await permanentDeleteSuperAdminPg(
        selectedRequest.id || selectedRequest._id,
        deleteConfirmationText.trim(),
      );
      toast.show(`Property '${selectedRequest.tenantName}' permanently deleted.`, "info");
      setDeleteModalOpen(false);
      setSelectedRequest(null);
      setDeleteConfirmationText("");
      loadRequests(requestsPage);
      loadPgs(pgsPage);
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to permanently delete property.", "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const pendingDeletionsCount = requests.filter((r) => r.status === "PENDING").length;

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
        <View className="mb-4">
          <Text className="font-inter font-bold text-xs uppercase tracking-widest text-text-secondary">
            Enterprise Directory
          </Text>
          <Text className="font-fraunces text-3xl font-bold text-text-heading mt-0.5">
            Properties & Orgs
          </Text>
          <Text className="font-inter text-xs text-text-secondary mt-1">
            Manage multi-property organizations, single PGs, and deletion approval requests in one unified console.
          </Text>
        </View>

        {/* Unified 3-Segment Top Switcher */}
        <View className="flex-row bg-slate-200/70 p-1 rounded-2xl mb-5">
          <Pressable
            onPress={() => setActiveTab("ORGS")}
            className={`flex-1 py-2.5 rounded-xl items-center justify-center flex-row gap-1.5 ${
              activeTab === "ORGS" ? "bg-white shadow-xs" : ""
            }`}
          >
            <Ionicons
              name={activeTab === "ORGS" ? "business" : "business-outline"}
              size={15}
              color={activeTab === "ORGS" ? "#2563EB" : "#64748B"}
            />
            <Text
              className={`font-inter text-xs font-bold ${
                activeTab === "ORGS" ? "text-brand-blue" : "text-text-secondary"
              }`}
              numberOfLines={1}
            >
              Organizations ({organizations.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab("PGS")}
            className={`flex-1 py-2.5 rounded-xl items-center justify-center flex-row gap-1.5 ${
              activeTab === "PGS" ? "bg-white shadow-xs" : ""
            }`}
          >
            <Ionicons
              name={activeTab === "PGS" ? "home" : "home-outline"}
              size={15}
              color={activeTab === "PGS" ? "#2563EB" : "#64748B"}
            />
            <Text
              className={`font-inter text-xs font-bold ${
                activeTab === "PGS" ? "text-brand-blue" : "text-text-secondary"
              }`}
              numberOfLines={1}
            >
              PGs ({tenants.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab("DELETIONS")}
            className={`flex-1 py-2.5 rounded-xl items-center justify-center flex-row gap-1.5 ${
              activeTab === "DELETIONS" ? "bg-white shadow-xs" : ""
            }`}
          >
            <Ionicons
              name={activeTab === "DELETIONS" ? "trash" : "trash-outline"}
              size={15}
              color={activeTab === "DELETIONS" ? "#E11D48" : "#64748B"}
            />
            <Text
              className={`font-inter text-xs font-bold ${
                activeTab === "DELETIONS" ? "text-rose-accent" : "text-text-secondary"
              }`}
              numberOfLines={1}
            >
              Deletions
            </Text>
            {pendingDeletionsCount > 0 ? (
              <View className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
            ) : null}
          </Pressable>
        </View>

        {/* ========================================================================= */}
        {/* TAB 1: ORGANIZATIONS */}
        {/* ========================================================================= */}
        {activeTab === "ORGS" && (
          <View>
            {/* Search Bar */}
            <View className="bg-white rounded-2xl border border-card-border px-4 py-2.5 flex-row items-center gap-3 mb-4 shadow-xs">
              <Ionicons name="search-outline" size={18} color="#64748B" />
              <TextInput
                placeholder="Search organizations by name, owner, phone..."
                placeholderTextColor="#94A3B8"
                value={orgsSearch}
                onChangeText={setOrgsSearch}
                onSubmitEditing={() => loadOrgs(1)}
                returnKeyType="search"
                className="flex-1 font-inter text-text-heading text-xs py-1"
              />
              {orgsSearch ? (
                <Pressable onPress={() => setOrgsSearch("")}>
                  <Ionicons name="close-circle" size={18} color="#94A3B8" />
                </Pressable>
              ) : null}
            </View>

            {/* Status Filters */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
              <View className="flex-row gap-2">
                {[
                  { id: undefined, label: "All Statuses" },
                  { id: "ACTIVE", label: "Active" },
                  { id: "SUSPENDED", label: "Suspended" },
                  { id: "DEACTIVATED", label: "Deactivated" },
                ].map((f) => (
                  <Pressable
                    key={String(f.id)}
                    onPress={() => setOrgsStatusFilter(f.id)}
                    className={`px-3.5 py-2 rounded-xl border ${
                      orgsStatusFilter === f.id
                        ? "bg-brand-blue border-brand-blue shadow-xs"
                        : "bg-white border-card-border"
                    }`}
                  >
                    <Text
                      className={`font-inter text-xs font-semibold ${
                        orgsStatusFilter === f.id ? "text-white" : "text-text-secondary"
                      }`}
                    >
                      {f.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            {/* Organizations List */}
            {loadingOrgs ? (
              <View className="py-16 items-center">
                <ActivityIndicator size="large" color="#2563EB" />
                <Text className="font-inter text-xs text-text-secondary mt-2">Loading organizations...</Text>
              </View>
            ) : organizations.length === 0 ? (
              <View className="bg-white rounded-3xl p-8 border border-card-border items-center shadow-xs">
                <View className="w-14 h-14 rounded-2xl bg-indigo-soft items-center justify-center mb-3">
                  <Ionicons name="business-outline" size={28} color="#4F46E5" />
                </View>
                <Text className="font-fraunces text-lg font-bold text-text-heading text-center">
                  No Organizations Found
                </Text>
                <Text className="font-inter text-xs text-text-secondary text-center mt-1">
                  Adjust your search or filter criteria.
                </Text>
              </View>
            ) : (
              <View className="gap-3.5 mb-6">
                {organizations.map((org) => {
                  const isActive = org.status === "ACTIVE";
                  const isSuspended = org.status === "SUSPENDED";
                  const isDeactivated = org.status === "DEACTIVATED";

                  return (
                    <View
                      key={org.id || org._id}
                      className="bg-white rounded-3xl p-5 border border-card-border shadow-xs"
                    >
                      {/* Org Header */}
                      <View className="flex-row items-start justify-between mb-2">
                        <View className="flex-1 pr-2 min-w-0">
                          <View className="flex-row items-center gap-2 flex-wrap mb-1">
                            <Text className="font-inter font-bold text-base text-text-heading shrink" numberOfLines={1}>
                              {org.name}
                            </Text>
                            <View className="bg-indigo-soft px-2 py-0.5 rounded-md border border-indigo-border shrink-0">
                              <Text className="font-inter text-[10px] font-bold text-indigo-accent">
                                Organization
                              </Text>
                            </View>
                          </View>
                          <Text className="font-inter text-xs text-text-secondary" numberOfLines={1}>
                            Owner: <Text className="font-semibold text-text-heading">{org.ownerName || "Unassigned"}</Text>
                            {org.ownerPhone ? ` • ${org.ownerPhone}` : ""}
                          </Text>
                          {org.ownerEmail ? (
                            <Text className="font-inter text-[11px] text-text-muted mt-0.5" numberOfLines={1}>
                              {org.ownerEmail}
                            </Text>
                          ) : null}
                        </View>

                        {/* Status Badge */}
                        <View
                          className={`px-2.5 py-0.5 rounded-full border shrink-0 ${
                            isActive
                              ? "bg-emerald-soft border-emerald-border"
                              : isSuspended
                              ? "bg-amber-soft border-amber-border"
                              : "bg-rose-soft border-rose-border"
                          }`}
                        >
                          <Text
                            className={`font-inter text-[10px] font-bold ${
                              isActive
                                ? "text-emerald-accent"
                                : isSuspended
                                ? "text-amber-accent"
                                : "text-rose-accent"
                            }`}
                          >
                            {org.status}
                          </Text>
                        </View>
                      </View>

                      {/* Quotas & Capacity Metrics */}
                      <View className="bg-app-bg rounded-2xl p-3 border border-card-border my-2 flex-row justify-between items-center">
                        <View>
                          <Text className="font-inter text-[10px] text-text-muted">Managed Properties</Text>
                          <Text className="font-inter font-bold text-xs text-text-heading">
                            {org.activePgsCount ?? org.pgCount ?? 0} Active / {org.totalPgsCount ?? org.pgCount ?? 0} Total PGs
                          </Text>
                        </View>
                        <View className="items-end">
                          <Text className="font-inter text-[10px] text-text-muted">Subscription Plan</Text>
                          <Text className="font-inter font-bold text-xs text-brand-blue">
                            {org.subscription?.planName || org.planName || "Trial / Standard"}
                          </Text>
                        </View>
                      </View>

                      {/* Real Action Buttons */}
                      <View className="flex-row gap-2 mt-2 pt-2 border-t border-card-border">
                        <Pressable
                          onPress={() => openOrgDetails(org.id || org._id)}
                          className="flex-[1.5] h-10 rounded-xl bg-slate-100 border border-card-border items-center justify-center flex-row gap-1.5 active:bg-slate-200 px-2"
                        >
                          <Ionicons name="business-outline" size={15} color="#0F172A" />
                          <Text className="font-inter font-bold text-xs text-text-heading" numberOfLines={1}>
                            View Child PGs
                          </Text>
                        </Pressable>

                        <Pressable
                          onPress={() => changeOrgStatus(org, isActive ? "DEACTIVATED" : "ACTIVE")}
                          className={`flex-1 h-10 rounded-xl items-center justify-center flex-row gap-1.5 border px-2 ${
                            isActive
                              ? "bg-rose-soft border-rose-border active:opacity-90"
                              : "bg-emerald-accent border-emerald-accent active:opacity-90"
                          }`}
                        >
                          <Ionicons
                            name={isActive ? "ban-outline" : "checkmark-circle-outline"}
                            size={15}
                            color={isActive ? "#E11D48" : "#FFFFFF"}
                          />
                          <Text
                            className={`font-inter font-bold text-xs ${
                              isActive ? "text-rose-accent" : "text-white"
                            }`}
                            numberOfLines={1}
                          >
                            {isActive ? "Deactivate" : "Activate"}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Organizations Pagination */}
            {orgsPagination && orgsPagination.totalPages > 1 ? (
              <View className="flex-row items-center justify-between bg-white rounded-2xl p-3 border border-card-border mb-6 shadow-xs">
                <Pressable
                  disabled={!orgsPagination.hasPreviousPage}
                  onPress={() => loadOrgs(orgsPage - 1)}
                  className={`px-4 py-2 rounded-xl ${
                    orgsPagination.hasPreviousPage ? "bg-brand-navy" : "bg-slate-100 opacity-50"
                  }`}
                >
                  <Text className={`font-inter font-bold text-xs ${orgsPagination.hasPreviousPage ? "text-white" : "text-text-muted"}`}>
                    Previous
                  </Text>
                </Pressable>

                <Text className="font-inter font-semibold text-xs text-text-secondary">
                  Page {orgsPagination.page} of {orgsPagination.totalPages}
                </Text>

                <Pressable
                  disabled={!orgsPagination.hasNextPage}
                  onPress={() => loadOrgs(orgsPage + 1)}
                  className={`px-4 py-2 rounded-xl ${
                    orgsPagination.hasNextPage ? "bg-brand-navy" : "bg-slate-100 opacity-50"
                  }`}
                >
                  <Text className={`font-inter font-bold text-xs ${orgsPagination.hasNextPage ? "text-white" : "text-text-muted"}`}>
                    Next
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: PGS (SINGLE & ORG BRANCHES) */}
        {/* ========================================================================= */}
        {activeTab === "PGS" && (
          <View>
            {/* Search Bar */}
            <View className="bg-white rounded-2xl border border-card-border px-4 py-2.5 flex-row items-center gap-3 mb-4 shadow-xs">
              <Ionicons name="search-outline" size={18} color="#64748B" />
              <TextInput
                placeholder="Search properties by name, owner, city, phone..."
                placeholderTextColor="#94A3B8"
                value={pgsSearch}
                onChangeText={setPgsSearch}
                onSubmitEditing={() => loadPgs(1)}
                returnKeyType="search"
                className="flex-1 font-inter text-text-heading text-xs py-1"
              />
              {pgsSearch ? (
                <Pressable onPress={() => setPgsSearch("")}>
                  <Ionicons name="close-circle" size={18} color="#94A3B8" />
                </Pressable>
              ) : null}
            </View>

            {/* Type Filters & Status Filters */}
            <View className="gap-2.5 mb-4">
              <View className="flex-row gap-2">
                {[
                  { id: "ALL", label: "All Properties" },
                  { id: "SINGLE", label: "Single PGs" },
                  { id: "ORG", label: "Org PGs" },
                ].map((tf) => (
                  <Pressable
                    key={tf.id}
                    onPress={() => setPgsTypeFilter(tf.id as any)}
                    className={`flex-1 py-2 rounded-xl items-center border ${
                      pgsTypeFilter === tf.id
                        ? "bg-brand-navy border-brand-navy shadow-xs"
                        : "bg-white border-card-border"
                    }`}
                  >
                    <Text
                      className={`font-inter text-xs font-semibold ${
                        pgsTypeFilter === tf.id ? "text-white" : "text-text-secondary"
                      }`}
                      numberOfLines={1}
                    >
                      {tf.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row gap-2">
                  {[
                    { id: undefined, label: "All Statuses" },
                    { id: "ACTIVE", label: "Active" },
                    { id: "SUSPENDED", label: "Suspended" },
                    { id: "DEACTIVATED", label: "Deactivated" },
                  ].map((sf) => (
                    <Pressable
                      key={String(sf.id)}
                      onPress={() => setPgsStatusFilter(sf.id)}
                      className={`px-3.5 py-1.5 rounded-xl border ${
                        pgsStatusFilter === sf.id
                          ? "bg-brand-blue border-brand-blue shadow-xs"
                          : "bg-white border-card-border"
                      }`}
                    >
                      <Text
                        className={`font-inter text-xs font-semibold ${
                          pgsStatusFilter === sf.id ? "text-white" : "text-text-secondary"
                        }`}
                      >
                        {sf.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            </View>

            {/* Properties List */}
            {loadingPgs ? (
              <View className="py-16 items-center">
                <ActivityIndicator size="large" color="#2563EB" />
                <Text className="font-inter text-xs text-text-secondary mt-2">Loading properties...</Text>
              </View>
            ) : filteredTenants.length === 0 ? (
              <View className="bg-white rounded-3xl p-8 border border-card-border items-center shadow-xs">
                <View className="w-14 h-14 rounded-2xl bg-brand-blue-light items-center justify-center mb-3">
                  <Ionicons name="home-outline" size={28} color="#2563EB" />
                </View>
                <Text className="font-fraunces text-lg font-bold text-text-heading text-center">
                  No Properties Found
                </Text>
                <Text className="font-inter text-xs text-text-secondary text-center mt-1">
                  Adjust your search query or filter tags.
                </Text>
              </View>
            ) : (
              <View className="gap-3.5 mb-6">
                {filteredTenants.map((t) => {
                  const isSingle = Boolean(t.isSinglePg);
                  const isActive = t.status === "ACTIVE";
                  const isSuspended = t.status === "SUSPENDED";
                  const isDeactivated = t.status === "DEACTIVATED";

                  return (
                    <View
                      key={t.id || t._id}
                      className="bg-white rounded-3xl p-5 border border-card-border shadow-xs"
                    >
                      {/* Property Header */}
                      <View className="flex-row items-start justify-between mb-2">
                        <View className="flex-1 pr-2 min-w-0">
                          <View className="flex-row items-center gap-2 flex-wrap mb-1">
                            <Text className="font-inter font-bold text-base text-text-heading shrink" numberOfLines={1}>
                              {t.name}
                            </Text>
                            <View
                              className={`px-2 py-0.5 rounded-md border shrink-0 ${
                                isSingle
                                  ? "bg-brand-blue-light border-brand-blue-soft"
                                  : "bg-indigo-soft border-indigo-border"
                              }`}
                            >
                              <Text
                                className={`font-inter text-[10px] font-bold ${
                                  isSingle ? "text-brand-blue" : "text-indigo-accent"
                                }`}
                                numberOfLines={1}
                              >
                                {isSingle ? "Single PG" : `Org: ${t.organizationName || "Multi-PG"}`}
                              </Text>
                            </View>
                          </View>
                          <Text className="font-inter text-xs text-text-secondary" numberOfLines={1}>
                            Owner: <Text className="font-semibold text-text-heading">{t.ownerName}</Text> • {t.ownerPhone}
                          </Text>
                          {t.address ? (
                            <Text className="font-inter text-[11px] text-text-muted mt-0.5" numberOfLines={1}>
                              {t.address}
                            </Text>
                          ) : null}
                        </View>

                        {/* Status Badge */}
                        <View
                          className={`px-2.5 py-0.5 rounded-full border shrink-0 ${
                            isActive
                              ? "bg-emerald-soft border-emerald-border"
                              : isSuspended
                              ? "bg-amber-soft border-amber-border"
                              : "bg-rose-soft border-rose-border"
                          }`}
                        >
                          <Text
                            className={`font-inter text-[10px] font-bold ${
                              isActive
                                ? "text-emerald-accent"
                                : isSuspended
                                ? "text-amber-accent"
                                : "text-rose-accent"
                            }`}
                          >
                            {t.status}
                          </Text>
                        </View>
                      </View>

                      {/* Capacity Metrics Row */}
                      <View className="bg-app-bg rounded-2xl p-3 border border-card-border my-2 flex-row justify-between items-center">
                        <View className="flex-row items-center gap-1.5">
                          <Ionicons name="people-outline" size={14} color="#64748B" />
                          <Text className="font-inter text-xs text-text-heading font-semibold">
                            {t.activeMembersCount ?? t.memberCount ?? 0} Tenants
                          </Text>
                        </View>
                        <View className="flex-row items-center gap-1.5">
                          <Ionicons name="bed-outline" size={14} color="#64748B" />
                          <Text className="font-inter text-xs text-text-heading font-semibold">
                            {t.totalRoomsCount ?? t.roomCount ?? 0} Rooms
                          </Text>
                        </View>
                        <View className="flex-row items-center gap-1.5">
                          <Ionicons name="cash-outline" size={14} color="#059669" />
                          <Text className="font-inter text-xs text-emerald-accent font-semibold">
                            ₹{(t.monthlyRentCollected ?? 0).toLocaleString("en-IN")}/mo
                          </Text>
                        </View>
                      </View>

                      {/* Single PG Active Subscription Plan & Quota Usage */}
                      {isSingle && t.subscription && (
                        <View className="bg-slate-50/90 rounded-2xl p-3 border border-slate-200/80 mb-2 mt-1">
                          {/* Plan Pill & Status */}
                          <View className="flex-row items-center justify-between mb-2">
                            <View className="flex-row items-center gap-2 flex-1 mr-2 min-w-0">
                              <View className="w-6 h-6 rounded-lg bg-brand-blue/10 items-center justify-center shrink-0">
                                <Ionicons name="sparkles" size={12} color="#2563EB" />
                              </View>
                              <View className="flex-1 min-w-0">
                                <View className="flex-row items-center gap-1.5 flex-wrap">
                                  <Text className="font-inter font-bold text-xs text-text-heading" numberOfLines={1}>
                                    {t.subscription.planName}
                                  </Text>
                                  {t.subscription.isTrial ? (
                                    <View className="bg-amber-100 border border-amber-300 px-1 rounded shrink-0">
                                      <Text className="font-inter text-[8.5px] font-bold text-amber-800">TRIAL</Text>
                                    </View>
                                  ) : null}
                                </View>
                                <Text className="font-inter text-[10px] text-text-muted" numberOfLines={1}>
                                  {t.subscription.planPrice === 0
                                    ? "Free 30-Day Access"
                                    : `₹${Number(t.subscription.planPrice).toLocaleString("en-IN")}/${(t.subscription.billingPeriod || "MONTHLY").toLowerCase()}`}
                                </Text>
                              </View>
                            </View>

                            {/* Days Left / Status Pill */}
                            <View
                              className={`px-2 py-0.5 rounded-full border shrink-0 ${
                                t.subscription.isPendingApproval
                                  ? "bg-amber-50 border-amber-200"
                                  : t.subscription.status === "ACTIVE"
                                  ? "bg-emerald-50 border-emerald-200"
                                  : t.subscription.status === "TRIAL"
                                  ? "bg-blue-50 border-blue-200"
                                  : "bg-rose-50 border-rose-200"
                              }`}
                            >
                              <Text
                                className={`font-inter text-[9.5px] font-bold ${
                                  t.subscription.isPendingApproval
                                    ? "text-amber-700"
                                    : t.subscription.status === "ACTIVE"
                                    ? "text-emerald-700"
                                    : t.subscription.status === "TRIAL"
                                    ? "text-brand-blue"
                                    : "text-rose-700"
                                }`}
                                numberOfLines={1}
                              >
                                {t.subscription.isPendingApproval
                                  ? "Pending Approval"
                                  : t.subscription.daysLeft !== null
                                  ? `${t.subscription.daysLeft}d left`
                                  : t.subscription.status}
                              </Text>
                            </View>
                          </View>

                          {/* Quota Progress Bars */}
                          <View className="bg-white rounded-xl p-2 border border-slate-200/60 gap-2">
                            {/* Tenants Quota */}
                            <View>
                              <View className="flex-row justify-between items-center mb-0.5">
                                <View className="flex-row items-center gap-1">
                                  <Ionicons name="people" size={11} color="#64748B" />
                                  <Text className="font-inter text-[10px] text-text-secondary">
                                    Tenants:{" "}
                                    <Text className="font-bold text-text-heading">
                                      {t.subscription.usage?.membersUsed ?? 0}
                                    </Text>
                                    {" / "}{t.subscription.usage?.membersLimit ?? 50}
                                  </Text>
                                </View>
                                <Text
                                  className={`font-inter text-[10px] font-bold ${
                                    (t.subscription.usage?.membersPercent ?? 0) >= 90
                                      ? "text-rose-600"
                                      : (t.subscription.usage?.membersPercent ?? 0) >= 75
                                      ? "text-amber-600"
                                      : "text-brand-blue"
                                  }`}
                                >
                                  {t.subscription.usage?.membersPercent ?? 0}%
                                </Text>
                              </View>
                              <View className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                <View
                                  className={`h-full rounded-full ${
                                    (t.subscription.usage?.membersPercent ?? 0) >= 90
                                      ? "bg-rose-500"
                                      : (t.subscription.usage?.membersPercent ?? 0) >= 75
                                      ? "bg-amber-500"
                                      : "bg-brand-blue"
                                  }`}
                                  style={{ width: `${Math.min(100, t.subscription.usage?.membersPercent ?? 0)}%` }}
                                />
                              </View>
                            </View>

                            {/* Rooms Quota */}
                            <View>
                              <View className="flex-row justify-between items-center mb-0.5">
                                <View className="flex-row items-center gap-1">
                                  <Ionicons name="bed" size={11} color="#64748B" />
                                  <Text className="font-inter text-[10px] text-text-secondary">
                                    Rooms:{" "}
                                    <Text className="font-bold text-text-heading">
                                      {t.subscription.usage?.roomsUsed ?? 0}
                                    </Text>
                                    {" / "}{t.subscription.usage?.roomsLimit ?? 20}
                                  </Text>
                                </View>
                                <Text
                                  className={`font-inter text-[10px] font-bold ${
                                    (t.subscription.usage?.roomsPercent ?? 0) >= 90
                                      ? "text-rose-600"
                                      : (t.subscription.usage?.roomsPercent ?? 0) >= 75
                                      ? "text-amber-600"
                                      : "text-emerald-600"
                                  }`}
                                >
                                  {t.subscription.usage?.roomsPercent ?? 0}%
                                </Text>
                              </View>
                              <View className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                <View
                                  className={`h-full rounded-full ${
                                    (t.subscription.usage?.roomsPercent ?? 0) >= 90
                                      ? "bg-rose-500"
                                      : (t.subscription.usage?.roomsPercent ?? 0) >= 75
                                      ? "bg-amber-500"
                                      : "bg-emerald-500"
                                  }`}
                                  style={{ width: `${Math.min(100, t.subscription.usage?.roomsPercent ?? 0)}%` }}
                                />
                              </View>
                            </View>
                          </View>
                        </View>
                      )}

                      {/* Real Action Buttons */}
                      <View className="flex-row gap-2 mt-2 pt-2 border-t border-card-border">
                        <Pressable
                          onPress={() => router.push(`/super-admin/pgs/${t.id || t._id}` as any)}
                          className="flex-[1.4] h-10 rounded-xl bg-slate-100 border border-card-border items-center justify-center flex-row gap-1.5 active:bg-slate-200 px-2"
                        >
                          <Ionicons name="eye-outline" size={15} color="#0F172A" />
                          <Text className="font-inter font-bold text-xs text-text-heading" numberOfLines={1}>
                            View Property
                          </Text>
                        </Pressable>

                        <Pressable
                          disabled={isActive}
                          onPress={() => changePgStatus(t, "ACTIVE")}
                          className={`flex-1 h-10 rounded-xl items-center justify-center flex-row gap-1 border px-1 ${
                            isActive
                              ? "bg-slate-100 border-slate-200 opacity-50"
                              : "bg-emerald-accent border-emerald-accent active:opacity-90"
                          }`}
                        >
                          <Ionicons name="checkmark-circle-outline" size={14} color={isActive ? "#94A3B8" : "#FFFFFF"} />
                          <Text className={`font-inter font-bold text-xs ${isActive ? "text-text-muted" : "text-white"}`} numberOfLines={1}>
                            Activate
                          </Text>
                        </Pressable>

                        <Pressable
                          disabled={isSuspended}
                          onPress={() => changePgStatus(t, "SUSPENDED")}
                          className={`flex-1 h-10 rounded-xl items-center justify-center flex-row gap-1 border px-1 ${
                            isSuspended
                              ? "bg-slate-100 border-slate-200 opacity-50"
                              : "bg-amber-soft border-amber-border active:opacity-90"
                          }`}
                        >
                          <Ionicons name="pause-circle-outline" size={14} color={isSuspended ? "#94A3B8" : "#D97706"} />
                          <Text className={`font-inter font-bold text-xs ${isSuspended ? "text-text-muted" : "text-amber-accent"}`} numberOfLines={1}>
                            Suspend
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {/* PGs Pagination */}
            {pgsPagination && pgsPagination.totalPages > 1 ? (
              <View className="flex-row items-center justify-between bg-white rounded-2xl p-3 border border-card-border mb-6 shadow-xs">
                <Pressable
                  disabled={!pgsPagination.hasPreviousPage}
                  onPress={() => loadPgs(pgsPage - 1)}
                  className={`px-4 py-2 rounded-xl ${
                    pgsPagination.hasPreviousPage ? "bg-brand-navy" : "bg-slate-100 opacity-50"
                  }`}
                >
                  <Text className={`font-inter font-bold text-xs ${pgsPagination.hasPreviousPage ? "text-white" : "text-text-muted"}`}>
                    Previous
                  </Text>
                </Pressable>

                <Text className="font-inter font-semibold text-xs text-text-secondary">
                  Page {pgsPagination.page} of {pgsPagination.totalPages}
                </Text>

                <Pressable
                  disabled={!pgsPagination.hasNextPage}
                  onPress={() => loadPgs(pgsPage + 1)}
                  className={`px-4 py-2 rounded-xl ${
                    pgsPagination.hasNextPage ? "bg-brand-navy" : "bg-slate-100 opacity-50"
                  }`}
                >
                  <Text className={`font-inter font-bold text-xs ${pgsPagination.hasNextPage ? "text-white" : "text-text-muted"}`}>
                    Next
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: DELETION REQUESTS */}
        {/* ========================================================================= */}
        {activeTab === "DELETIONS" && (
          <View>
            {/* Filter pills */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
              <View className="flex-row gap-2">
                {[
                  { id: "PENDING", label: `Pending (${pendingDeletionsCount})` },
                  { id: "APPROVED", label: "Approved" },
                  { id: "REJECTED", label: "Rejected" },
                  { id: undefined, label: "All Requests" },
                ].map((f) => (
                  <Pressable
                    key={String(f.id)}
                    onPress={() => setRequestStatusFilter(f.id)}
                    className={`px-3.5 py-2 rounded-xl border ${
                      requestStatusFilter === f.id
                        ? "bg-rose-600 border-rose-600 shadow-xs"
                        : "bg-white border-card-border"
                    }`}
                  >
                    <Text
                      className={`font-inter text-xs font-semibold ${
                        requestStatusFilter === f.id ? "text-white" : "text-text-secondary"
                      }`}
                    >
                      {f.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            {/* Deletions List */}
            {loadingRequests ? (
              <View className="py-16 items-center">
                <ActivityIndicator size="large" color="#E11D48" />
                <Text className="font-inter text-xs text-text-secondary mt-2">Loading deletion requests...</Text>
              </View>
            ) : requests.length === 0 ? (
              <View className="bg-white rounded-3xl p-8 border border-card-border items-center shadow-xs">
                <View className="w-14 h-14 rounded-2xl bg-emerald-soft items-center justify-center mb-3">
                  <Ionicons name="checkmark-done-circle-outline" size={28} color="#059669" />
                </View>
                <Text className="font-fraunces text-lg font-bold text-text-heading text-center">
                  No Deletion Requests
                </Text>
                <Text className="font-inter text-xs text-text-secondary text-center mt-1">
                  There are no property deletion requests matching this status filter.
                </Text>
              </View>
            ) : (
              <View className="gap-3.5 mb-6">
                {requests.map((req) => {
                  const isPending = req.status === "PENDING";
                  const isApproved = req.status === "APPROVED";
                  const isRejected = req.status === "REJECTED";

                  return (
                    <View
                      key={req.id || req._id}
                      className="bg-white rounded-3xl p-5 border border-rose-200 bg-rose-50/15 shadow-xs"
                    >
                      {/* Header */}
                      <View className="flex-row items-start justify-between mb-2">
                        <View className="flex-1 pr-2 min-w-0">
                          <Text className="font-inter font-bold text-base text-text-heading shrink" numberOfLines={1}>
                            {req.tenantName}
                          </Text>
                          <Text className="font-inter text-xs text-text-secondary mt-0.5" numberOfLines={1}>
                            Requested by: <Text className="font-semibold text-text-heading">{req.requestedByName}</Text>
                            {req.requestedByPhone ? ` • ${req.requestedByPhone}` : ""}
                          </Text>
                          <Text className="font-inter text-[11px] text-text-muted mt-0.5">
                            Date: {new Date(req.createdAt).toLocaleDateString()}
                          </Text>
                        </View>

                        {/* Status Badge */}
                        <View
                          className={`px-2.5 py-0.5 rounded-full border shrink-0 ${
                            isPending
                              ? "bg-amber-soft border-amber-border"
                              : isApproved
                              ? "bg-emerald-soft border-emerald-border"
                              : "bg-rose-soft border-rose-border"
                          }`}
                        >
                          <Text
                            className={`font-inter text-[10px] font-bold ${
                              isPending
                                ? "text-amber-accent"
                                : isApproved
                                ? "text-emerald-accent"
                                : "text-rose-accent"
                            }`}
                          >
                            {req.status}
                          </Text>
                        </View>
                      </View>

                      {/* Deletion Reason */}
                      <View className="bg-app-bg rounded-2xl p-3 border border-card-border my-2">
                        <Text className="font-inter text-[10px] text-text-muted uppercase tracking-wider font-bold mb-0.5">
                          Reason for deletion
                        </Text>
                        <Text className="font-inter text-xs text-text-secondary">
                          {req.reason || "No explicit reason provided by property owner."}
                        </Text>
                      </View>

                      {/* Rejection comment if any */}
                      {isRejected && req.rejectionReason ? (
                        <View className="bg-rose-soft p-3 rounded-2xl border border-rose-border mb-2">
                          <Text className="font-inter text-xs text-rose-accent font-semibold">
                            Rejection Note: {req.rejectionReason}
                          </Text>
                        </View>
                      ) : null}

                      {/* Action buttons */}
                      {isPending ? (
                        <View className="flex-row gap-2 mt-2 pt-2 border-t border-card-border">
                          <Pressable
                            onPress={() => handleDeactivateForDeletion(req)}
                            className="flex-[1.5] h-10 rounded-xl bg-amber-soft border border-amber-border items-center justify-center flex-row gap-1.5 active:opacity-90 px-2"
                          >
                            <Ionicons name="pause-circle-outline" size={16} color="#D97706" />
                            <Text className="font-inter font-bold text-xs text-amber-accent" numberOfLines={1}>
                              Deactivate Property
                            </Text>
                          </Pressable>

                          <Pressable
                            onPress={() => openRejectModal(req)}
                            className="flex-1 h-10 rounded-xl bg-rose-soft border border-rose-border items-center justify-center flex-row gap-1 active:opacity-90 px-2"
                          >
                            <Ionicons name="close-circle-outline" size={16} color="#E11D48" />
                            <Text className="font-inter font-bold text-xs text-rose-accent" numberOfLines={1}>
                              Reject
                            </Text>
                          </Pressable>
                        </View>
                      ) : null}

                      {/* Permanent Delete Action Button */}
                      {(isPending || isApproved) && (
                        <Pressable
                          onPress={() => openPermanentDeleteModal(req)}
                          className="h-9 rounded-xl bg-rose-600 items-center justify-center flex-row gap-1.5 mt-2 active:bg-rose-700 shadow-xs px-2"
                        >
                          <Ionicons name="trash-outline" size={15} color="#FFFFFF" />
                          <Text className="font-inter font-bold text-xs text-white" numberOfLines={1}>
                            Permanently Purge & Delete Property
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </View>
            )}

            {/* Deletions Pagination */}
            {requestsPagination && requestsPagination.totalPages > 1 ? (
              <View className="flex-row items-center justify-between bg-white rounded-2xl p-3 border border-card-border mb-6 shadow-xs">
                <Pressable
                  disabled={!requestsPagination.hasPreviousPage}
                  onPress={() => loadRequests(requestsPage - 1)}
                  className={`px-4 py-2 rounded-xl ${
                    requestsPagination.hasPreviousPage ? "bg-brand-navy" : "bg-slate-100 opacity-50"
                  }`}
                >
                  <Text className={`font-inter font-bold text-xs ${requestsPagination.hasPreviousPage ? "text-white" : "text-text-muted"}`}>
                    Previous
                  </Text>
                </Pressable>

                <Text className="font-inter font-semibold text-xs text-text-secondary">
                  Page {requestsPagination.page} of {requestsPagination.totalPages}
                </Text>

                <Pressable
                  disabled={!requestsPagination.hasNextPage}
                  onPress={() => loadRequests(requestsPage + 1)}
                  className={`px-4 py-2 rounded-xl ${
                    requestsPagination.hasNextPage ? "bg-brand-navy" : "bg-slate-100 opacity-50"
                  }`}
                >
                  <Text className={`font-inter font-bold text-xs ${requestsPagination.hasNextPage ? "text-white" : "text-text-muted"}`}>
                    Next
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>

      {/* ========================================================================= */}
      {/* MODAL 1: ORGANIZATION DETAILS & CHILD PGS */}
      {/* ========================================================================= */}
      <Modal visible={isOrgModalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-black/40 justify-end">
          <View className="bg-white rounded-t-3xl p-6 max-h-[85%] shadow-xl border-t border-card-border">
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-1 pr-2 min-w-0">
                <Text className="font-fraunces text-2xl font-bold text-text-heading" numberOfLines={1}>
                  {selectedOrg?.name || "Organization"}
                </Text>
                <Text className="font-inter text-xs text-text-secondary mt-0.5">
                  Multi-property account hierarchy & child PG controls
                </Text>
              </View>
              <Pressable
                onPress={() => setIsOrgModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center shrink-0"
              >
                <Ionicons name="close" size={18} color="#0F172A" />
              </Pressable>
            </View>

            {loadingOrgDetails ? (
              <View className="py-16 items-center">
                <ActivityIndicator size="large" color="#2563EB" />
                <Text className="font-inter text-xs text-text-secondary mt-2">Loading details...</Text>
              </View>
            ) : selectedOrg ? (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
                {/* Org Summary Card */}
                <View className="bg-app-bg p-4 rounded-2xl border border-card-border mb-4">
                  <View className="flex-row justify-between items-center mb-2">
                    <Text className="font-inter font-bold text-sm text-text-heading">
                      Status: {selectedOrg.status}
                    </Text>
                    <View className="bg-indigo-soft px-2.5 py-0.5 rounded-full border border-indigo-border">
                      <Text className="font-inter text-[10px] font-bold text-indigo-accent">
                        {selectedOrg.subscription?.planName || "Enterprise Tier"}
                      </Text>
                    </View>
                  </View>
                  <Text className="font-inter text-xs text-text-secondary">
                    Owner: <Text className="font-semibold text-text-heading">{selectedOrg.ownerName || "Unassigned"}</Text> • {selectedOrg.ownerPhone}
                  </Text>
                  {selectedOrg.ownerEmail ? (
                    <Text className="font-inter text-xs text-text-muted mt-0.5">{selectedOrg.ownerEmail}</Text>
                  ) : null}
                </View>

                {/* Child PGs Header */}
                <Text className="font-fraunces text-lg font-bold text-text-heading mb-2">
                  Managed Child Properties ({selectedOrg.pgs?.length ?? 0})
                </Text>

                {selectedOrg.pgs && selectedOrg.pgs.length > 0 ? (
                  <View className="gap-3">
                    {selectedOrg.pgs.map((child: any) => {
                      const isChildActive = child.status === "ACTIVE";
                      const isChildSuspended = child.status === "SUSPENDED";

                      return (
                        <View
                          key={child.id || child._id}
                          className="bg-white p-4 rounded-2xl border border-card-border shadow-xs"
                        >
                          <View className="flex-row items-start justify-between mb-2">
                            <View className="flex-1 pr-2 min-w-0">
                              <Text className="font-inter font-bold text-sm text-text-heading shrink" numberOfLines={1}>
                                {child.name}
                              </Text>
                              <Text className="font-inter text-xs text-text-secondary mt-0.5" numberOfLines={1}>
                                {child.address || "No address assigned"}
                              </Text>
                            </View>
                            <View
                              className={`px-2 py-0.5 rounded-full border shrink-0 ${
                                isChildActive
                                  ? "bg-emerald-soft border-emerald-border"
                                  : isChildSuspended
                                  ? "bg-amber-soft border-amber-border"
                                  : "bg-rose-soft border-rose-border"
                              }`}
                            >
                              <Text
                                className={`font-inter text-[10px] font-bold ${
                                  isChildActive
                                    ? "text-emerald-accent"
                                    : isChildSuspended
                                    ? "text-amber-accent"
                                    : "text-rose-accent"
                                }`}
                              >
                                {child.status}
                              </Text>
                            </View>
                          </View>

                          {/* Child Action Buttons */}
                          <View className="flex-row gap-2 mt-2 pt-2 border-t border-card-border">
                            <Pressable
                              onPress={() => {
                                setIsOrgModalOpen(false);
                                router.push(`/super-admin/pgs/${child.id || child._id}` as any);
                              }}
                              className="flex-[1.2] h-9 rounded-xl bg-slate-100 items-center justify-center flex-row gap-1 px-2"
                            >
                              <Ionicons name="eye-outline" size={13} color="#0F172A" />
                              <Text className="font-inter font-bold text-[11px] text-text-heading" numberOfLines={1}>
                                View Module
                              </Text>
                            </Pressable>

                            <Pressable
                              disabled={isChildActive}
                              onPress={() => changeOrgPgStatus(child, "ACTIVE")}
                              className={`flex-1 h-9 rounded-xl items-center justify-center flex-row gap-1 px-1 ${
                                isChildActive ? "bg-slate-100 opacity-50" : "bg-emerald-accent active:opacity-90"
                              }`}
                            >
                              <Ionicons name="checkmark-circle-outline" size={13} color={isChildActive ? "#94A3B8" : "#FFFFFF"} />
                              <Text className={`font-inter font-bold text-[11px] ${isChildActive ? "text-text-muted" : "text-white"}`} numberOfLines={1}>
                                Activate
                              </Text>
                            </Pressable>

                            <Pressable
                              disabled={isChildSuspended}
                              onPress={() => changeOrgPgStatus(child, "SUSPENDED")}
                              className={`flex-1 h-9 rounded-xl items-center justify-center flex-row gap-1 border px-1 ${
                                isChildSuspended ? "bg-slate-100 border-slate-200 opacity-50" : "bg-amber-soft border-amber-border active:opacity-90"
                              }`}
                            >
                              <Ionicons name="pause-circle-outline" size={13} color={isChildSuspended ? "#94A3B8" : "#D97706"} />
                              <Text className={`font-inter font-bold text-[11px] ${isChildSuspended ? "text-text-muted" : "text-amber-accent"}`} numberOfLines={1}>
                                Suspend
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                ) : (
                  <Text className="font-inter text-xs text-text-secondary text-center py-6">
                    No child properties registered under this organization yet.
                  </Text>
                )}
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL 2: REJECT DELETION REQUEST */}
      {/* ========================================================================= */}
      <Modal visible={rejectModalOpen} animationType="fade" transparent>
        <View className="flex-1 bg-black/40 items-center justify-center px-6">
          <View className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-xl border border-card-border">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="font-fraunces text-xl font-bold text-text-heading">Reject Deletion</Text>
              <Pressable
                onPress={() => setRejectModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center"
              >
                <Ionicons name="close" size={18} color="#0F172A" />
              </Pressable>
            </View>

            <Text className="font-inter text-xs text-text-secondary mb-3">
              Explain why this PG property deletion request is being rejected:
            </Text>

            <TextInput
              multiline
              numberOfLines={4}
              placeholder="e.g. Unresolved tenant security deposits or ongoing subscription..."
              placeholderTextColor="#94A3B8"
              value={rejectionReason}
              onChangeText={setRejectionReason}
              className="bg-app-bg rounded-2xl border border-card-border p-3.5 font-inter text-xs text-text-heading mb-4 min-h-[90px]"
            />

            <View className="flex-row gap-2.5">
              <Pressable
                onPress={() => setRejectModalOpen(false)}
                className="flex-1 h-11 rounded-2xl bg-slate-100 items-center justify-center"
              >
                <Text className="font-inter font-bold text-xs text-text-secondary">Cancel</Text>
              </Pressable>

              <Pressable
                disabled={isRejecting}
                onPress={handleConfirmReject}
                className="flex-1 h-11 rounded-2xl bg-rose-600 items-center justify-center shadow-xs"
              >
                {isRejecting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text className="font-inter font-bold text-xs text-white">Confirm Reject</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL 3: PERMANENT PURGE CONFIRMATION */}
      {/* ========================================================================= */}
      <Modal visible={deleteModalOpen} animationType="fade" transparent>
        <View className="flex-1 bg-black/40 items-center justify-center px-6">
          <View className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-xl border border-rose-200">
            <View className="w-12 h-12 rounded-2xl bg-rose-soft items-center justify-center mb-3">
              <Ionicons name="alert-circle" size={26} color="#E11D48" />
            </View>

            <Text className="font-fraunces text-xl font-bold text-text-heading mb-1">
              Permanent Deletion
            </Text>
            <Text className="font-inter text-xs text-rose-accent mb-3">
              Warning: This irreversibly removes all rooms, tenant leases, and financial history for this property.
            </Text>

            <Text className="font-inter text-xs text-text-secondary mb-2">
              Type <Text className="font-bold text-text-heading">{selectedRequest?.tenantName}</Text> to confirm:
            </Text>

            <TextInput
              placeholder={selectedRequest?.tenantName}
              placeholderTextColor="#94A3B8"
              value={deleteConfirmationText}
              onChangeText={setDeleteConfirmationText}
              className="bg-app-bg rounded-2xl border border-card-border px-3.5 py-2.5 font-inter text-xs text-text-heading mb-4"
            />

            <View className="flex-row gap-2.5">
              <Pressable
                onPress={() => setDeleteModalOpen(false)}
                className="flex-1 h-11 rounded-2xl bg-slate-100 items-center justify-center"
              >
                <Text className="font-inter font-bold text-xs text-text-secondary">Cancel</Text>
              </Pressable>

              <Pressable
                disabled={isDeleting || deleteConfirmationText.trim() !== selectedRequest?.tenantName}
                onPress={handleConfirmPermanentDelete}
                className={`flex-1 h-11 rounded-2xl items-center justify-center shadow-xs ${
                  deleteConfirmationText.trim() === selectedRequest?.tenantName
                    ? "bg-rose-600 active:bg-rose-700"
                    : "bg-slate-200 opacity-50"
                }`}
              >
                {isDeleting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text className="font-inter font-bold text-xs text-white">Permanently Delete</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
