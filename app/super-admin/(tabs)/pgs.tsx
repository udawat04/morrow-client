import { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  getSuperAdminTenants,
  updateSuperAdminTenantStatus,
  getSuperAdminPgDeletionRequests,
  rejectSuperAdminPgDeletionRequest,
  deactivateSuperAdminPgForDeletion,
  permanentDeleteSuperAdminPg,
} from "../../../src/api/super-admin";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function SuperAdminPgsScreen() {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<"PGS" | "DELETIONS">("PGS");

  // PGs state
  const [tenants, setTenants] = useState<any[]>([]);
  const [pgsPagination, setPgsPagination] = useState<any>(null);
  const [pgsPage, setPgsPage] = useState(1);
  const [pgsSearch, setPgsSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);

  // Deletion requests state
  const [requests, setRequests] = useState<any[]>([]);
  const [requestsPagination, setRequestsPagination] = useState<any>(null);
  const [requestsPage, setRequestsPage] = useState(1);
  const [requestStatusFilter, setRequestStatusFilter] = useState<string | undefined>("PENDING");

  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Reject Modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);

  // Permanent Delete Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const loadPgs = useCallback(async (targetPage = 1) => {
    try {
      const res = await getSuperAdminTenants({
        page: targetPage,
        limit: 15,
        search: pgsSearch.trim() || undefined,
        status: statusFilter,
      });
      setTenants(res.data);
      setPgsPagination(res.pagination);
      setPgsPage(targetPage);
    } catch (err) {
      console.error("Failed to load PGs:", err);
    }
  }, [pgsSearch, statusFilter]);

  const loadRequests = useCallback(async (targetPage = 1) => {
    try {
      const res = await getSuperAdminPgDeletionRequests({
        page: targetPage,
        limit: 15,
        status: requestStatusFilter,
      });
      setRequests(res.data);
      setRequestsPagination(res.pagination);
      setRequestsPage(targetPage);
    } catch (err) {
      console.error("Failed to load deletion requests:", err);
    }
  }, [requestStatusFilter]);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([loadPgs(1), loadRequests(1)]);
    setIsLoading(false);
    setRefreshing(false);
  }, [loadPgs, loadRequests]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const onRefresh = () => {
    setRefreshing(true);
    if (activeTab === "PGS") {
      loadPgs(pgsPage).finally(() => setRefreshing(false));
    } else {
      loadRequests(requestsPage).finally(() => setRefreshing(false));
    }
  };

  const togglePgStatus = (tenant: any) => {
    const nextStatus = tenant.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    Alert.alert(
      `${nextStatus === "ACTIVE" ? "Activate" : "Suspend"} Property`,
      `Are you sure you want to ${nextStatus.toLowerCase()} '${tenant.name}'?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: nextStatus === "ACTIVE" ? "Activate" : "Suspend",
          style: nextStatus === "SUSPENDED" ? "destructive" : "default",
          onPress: async () => {
            try {
              await updateSuperAdminTenantStatus(tenant.id || tenant._id, nextStatus);
              loadPgs(pgsPage);
            } catch (err: any) {
              Alert.alert("Failed", err?.response?.data?.message || "Could not update status.");
            }
          },
        },
      ],
    );
  };

  const handleDeactivateForDeletion = async (request: any) => {
    Alert.alert(
      "Deactivate PG for Deletion",
      `This will immediately suspend/deactivate '${request.pgName}' so no active operations can occur while scheduled for permanent deletion.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Deactivate & Approve",
          style: "destructive",
          onPress: async () => {
            try {
              await deactivateSuperAdminPgForDeletion(request.id);
              Alert.alert("Success", "PG has been deactivated and approved for permanent deletion.");
              loadAll();
            } catch (err: any) {
              Alert.alert("Error", err?.response?.data?.message || "Failed to deactivate PG.");
            }
          },
        },
      ],
    );
  };

  const handleRejectSubmit = async () => {
    if (!rejectionReason.trim()) {
      Alert.alert("Required", "Please provide a reason for rejecting the deletion request.");
      return;
    }
    setIsRejecting(true);
    try {
      await rejectSuperAdminPgDeletionRequest(selectedRequest.id, rejectionReason.trim());
      Alert.alert("Request Rejected", "The deletion request has been rejected.");
      setRejectModalOpen(false);
      setRejectionReason("");
      setSelectedRequest(null);
      loadAll();
    } catch (err: any) {
      Alert.alert("Error", err?.response?.data?.message || "Failed to reject request.");
    } finally {
      setIsRejecting(false);
    }
  };

  const handlePermanentDeleteSubmit = async () => {
    if (deleteConfirmationText !== "DELETE PG") {
      Alert.alert("Confirmation Mismatch", "You must type 'DELETE PG' exactly (case-sensitive) to proceed.");
      return;
    }
    setIsDeleting(true);
    try {
      const res = await permanentDeleteSuperAdminPg(selectedRequest.id, deleteConfirmationText);
      Alert.alert("PG Permanently Deleted", res.message || "PG and all linked records have been permanently removed.");
      setDeleteModalOpen(false);
      setDeleteConfirmationText("");
      setSelectedRequest(null);
      loadAll();
    } catch (err: any) {
      Alert.alert("Deletion Failed", err?.response?.data?.message || "Failed to delete PG.");
    } finally {
      setIsDeleting(false);
    }
  };

  const pendingRequestsCount = requests.filter((r) => r.status === "PENDING").length;

  return (
    <View className="flex-1 bg-parchment" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: (insets.bottom > 0 ? insets.bottom : 12) + 88,
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#1B2A4C"]} />}
      >
        {/* Header */}
        <View className="mb-5">
          <Text className="font-inter font-bold text-xs uppercase tracking-widest text-slate">
            Property & Lifecycle Management
          </Text>
          <Text className="font-fraunces text-3xl text-ink mt-1">PG Properties</Text>
        </View>

        {/* Tab Switcher */}
        <View className="flex-row bg-slate/10 p-1.5 rounded-2xl mb-6 border border-slate/20">
          <Pressable
            onPress={() => setActiveTab("PGS")}
            className={`flex-1 py-2.5 rounded-xl items-center justify-center ${
              activeTab === "PGS" ? "bg-ink shadow-sm" : ""
            }`}
          >
            <Text
              className={`font-inter font-semibold text-xs ${
                activeTab === "PGS" ? "text-parchment" : "text-ink"
              }`}
            >
              All Properties
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab("DELETIONS")}
            className={`flex-1 py-2.5 rounded-xl items-center justify-center flex-row gap-1.5 ${
              activeTab === "DELETIONS" ? "bg-ink shadow-sm" : ""
            }`}
          >
            <Text
              className={`font-inter font-semibold text-xs ${
                activeTab === "DELETIONS" ? "text-parchment" : "text-ink"
              }`}
            >
              Deletion Requests
            </Text>
            {pendingRequestsCount > 0 ? (
              <View className="bg-rust px-1.5 py-0.5 rounded-full">
                <Text className="font-inter font-bold text-[10px] text-parchment">{pendingRequestsCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        {activeTab === "PGS" ? (
          // ================= ALL PGS TAB =================
          <>
            {/* Search Bar */}
            <View className="bg-white rounded-2xl border border-slate/20 px-4 py-2.5 flex-row items-center gap-3 mb-4 shadow-sm">
              <Ionicons name="search-outline" size={20} color="#5B6478" />
              <TextInput
                placeholder="Search PG by name, address, owner..."
                placeholderTextColor="#5B6478"
                value={pgsSearch}
                onChangeText={setPgsSearch}
                onSubmitEditing={() => loadPgs(1)}
                returnKeyType="search"
                className="flex-1 font-inter text-ink text-sm py-1"
              />
              {pgsSearch ? (
                <Pressable onPress={() => setPgsSearch("")}>
                  <Ionicons name="close-circle" size={18} color="#5B6478" />
                </Pressable>
              ) : null}
            </View>

            {/* Filter Tabs */}
            <View className="flex-row gap-2 mb-6">
              <FilterTab label="All" active={statusFilter === undefined} onPress={() => setStatusFilter(undefined)} />
              <FilterTab label="Active" active={statusFilter === "ACTIVE"} onPress={() => setStatusFilter("ACTIVE")} />
              <FilterTab label="Suspended" active={statusFilter === "SUSPENDED"} onPress={() => setStatusFilter("SUSPENDED")} />
              <FilterTab label="Deactivated" active={statusFilter === "DEACTIVATED"} onPress={() => setStatusFilter("DEACTIVATED")} />
            </View>

            {isLoading ? (
              <View className="py-12 items-center">
                <ActivityIndicator size="large" color="#1B2A4C" />
              </View>
            ) : tenants.length === 0 ? (
              <View className="bg-white rounded-3xl p-8 border border-slate/15 items-center">
                <Ionicons name="home-outline" size={48} color="#5B6478" />
                <Text className="font-inter font-semibold text-ink text-base mt-3">No properties found</Text>
              </View>
            ) : (
              <View className="gap-3 mb-6">
                {tenants.map((t) => (
                  <View key={t.id} className="bg-white rounded-3xl p-4 border border-slate/15 shadow-sm">
                    <View className="flex-row items-center justify-between">
                      <View className="flex-1 pr-3">
                        <Text className="font-inter font-bold text-base text-ink">{t.name}</Text>
                        <Text className="font-inter text-xs text-slate mt-0.5" numberOfLines={1}>
                          {t.address}
                        </Text>
                      </View>
                      <View
                        className={`px-3 py-1 rounded-full ${
                          t.status === "ACTIVE"
                            ? "bg-forest/10"
                            : t.status === "SUSPENDED"
                            ? "bg-rust/10"
                            : "bg-slate/20"
                        }`}
                      >
                        <Text
                          className={`font-inter font-bold text-xs ${
                            t.status === "ACTIVE"
                              ? "text-forest"
                              : t.status === "SUSPENDED"
                              ? "text-rust"
                              : "text-slate"
                          }`}
                        >
                          {t.status}
                        </Text>
                      </View>
                    </View>

                    <View className="mt-3 pt-3 border-t border-slate/10 flex-row items-center justify-between">
                      <View>
                        <Text className="font-inter text-xs text-slate">
                          Org: <Text className="font-semibold text-ink">{t.organizationName}</Text>
                        </Text>
                        <Text className="font-inter text-xs text-slate mt-0.5">
                          Owner: {t.ownerName} ({t.ownerPhone})
                        </Text>
                      </View>

                      {t.status !== "DEACTIVATED" ? (
                        <Pressable
                          onPress={() => togglePgStatus(t)}
                          className={`px-3 py-1.5 rounded-xl border ${
                            t.status === "ACTIVE"
                              ? "bg-rust/10 border-rust/30"
                              : "bg-forest/10 border-forest/30"
                          }`}
                        >
                          <Text
                            className={`font-inter font-semibold text-xs ${
                              t.status === "ACTIVE" ? "text-rust" : "text-forest"
                            }`}
                          >
                            {t.status === "ACTIVE" ? "Suspend" : "Activate"}
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </>
        ) : (
          // ================= DELETION REQUESTS TAB =================
          <>
            {/* Filter Tabs */}
            <View className="flex-row gap-2 mb-6">
              <FilterTab
                label="Pending"
                active={requestStatusFilter === "PENDING"}
                onPress={() => setRequestStatusFilter("PENDING")}
              />
              <FilterTab
                label="Approved / Ready"
                active={requestStatusFilter === "APPROVED"}
                onPress={() => setRequestStatusFilter("APPROVED")}
              />
              <FilterTab
                label="All Requests"
                active={requestStatusFilter === undefined}
                onPress={() => setRequestStatusFilter(undefined)}
              />
            </View>

            {requests.length === 0 ? (
              <View className="bg-white rounded-3xl p-8 border border-slate/15 items-center">
                <Ionicons name="checkmark-circle-outline" size={48} color="#2E8B57" />
                <Text className="font-inter font-semibold text-ink text-base mt-3">No pending deletion requests</Text>
                <Text className="font-inter text-slate text-xs text-center mt-1">
                  All properties are operating normally.
                </Text>
              </View>
            ) : (
              <View className="gap-4 mb-6">
                {requests.map((req) => (
                  <View key={req.id} className="bg-white rounded-3xl p-5 border border-slate/15 shadow-sm">
                    {/* Header */}
                    <View className="flex-row items-center justify-between mb-3">
                      <View className="flex-1 pr-3">
                        <Text className="font-inter font-bold text-lg text-ink">{req.pgName}</Text>
                        <Text className="font-inter text-xs text-slate mt-0.5">
                          Org: {req.organizationName}
                        </Text>
                      </View>
                      <View
                        className={`px-3 py-1 rounded-full ${
                          req.status === "PENDING"
                            ? "bg-gold/15"
                            : req.status === "APPROVED"
                            ? "bg-rust/15"
                            : req.status === "COMPLETED"
                            ? "bg-slate/20"
                            : "bg-slate/10"
                        }`}
                      >
                        <Text
                          className={`font-inter font-bold text-xs ${
                            req.status === "PENDING"
                              ? "text-gold"
                              : req.status === "APPROVED"
                              ? "text-rust"
                              : "text-ink"
                          }`}
                        >
                          {req.status === "APPROVED" ? "READY FOR DELETION" : req.status}
                        </Text>
                      </View>
                    </View>

                    {/* Reason */}
                    <View className="bg-slate/5 rounded-2xl p-3.5 border border-slate/10 mb-4">
                      <Text className="font-inter font-bold text-xs text-slate uppercase tracking-wider mb-1">
                        Reason for Deletion Request:
                      </Text>
                      <Text className="font-inter text-ink text-sm leading-5">{req.reason}</Text>
                      <Text className="font-inter text-slate text-[11px] mt-2">
                        Requested by {req.requestedByName} ({req.requestedByEmail}) on{" "}
                        {new Date(req.createdAt).toLocaleDateString()}
                      </Text>
                    </View>

                    {/* Linked Data Impact */}
                    <View className="flex-row justify-between bg-parchment rounded-2xl p-3 border border-slate/15 mb-4">
                      <View className="items-center flex-1">
                        <Text className="font-fraunces font-bold text-base text-ink">{req.statistics?.members ?? 0}</Text>
                        <Text className="font-inter text-[10px] text-slate">Members</Text>
                      </View>
                      <View className="items-center flex-1 border-l border-r border-slate/20">
                        <Text className="font-fraunces font-bold text-base text-ink">{req.statistics?.rooms ?? 0}</Text>
                        <Text className="font-inter text-[10px] text-slate">Rooms</Text>
                      </View>
                      <View className="items-center flex-1 border-r border-slate/20">
                        <Text className="font-fraunces font-bold text-base text-ink">{req.statistics?.rents ?? 0}</Text>
                        <Text className="font-inter text-[10px] text-slate">Rent Recs</Text>
                      </View>
                      <View className="items-center flex-1">
                        <Text className="font-fraunces font-bold text-base text-ink">{req.statistics?.expenses ?? 0}</Text>
                        <Text className="font-inter text-[10px] text-slate">Expenses</Text>
                      </View>
                    </View>

                    {/* Action Workflow Buttons */}
                    {req.status === "PENDING" ? (
                      <View className="flex-row gap-3">
                        <Pressable
                          onPress={() => {
                            setSelectedRequest(req);
                            setRejectModalOpen(true);
                          }}
                          className="flex-1 h-11 rounded-xl bg-white border border-slate/30 items-center justify-center"
                        >
                          <Text className="font-inter font-semibold text-xs text-ink">Reject Request</Text>
                        </Pressable>

                        <Pressable
                          onPress={() => handleDeactivateForDeletion(req)}
                          className="flex-1 h-11 rounded-xl bg-rust items-center justify-center shadow-sm"
                        >
                          <Text className="font-inter font-bold text-xs text-parchment">
                            Deactivate PG
                          </Text>
                        </Pressable>
                      </View>
                    ) : req.status === "APPROVED" ? (
                      <Pressable
                        onPress={() => {
                          setSelectedRequest(req);
                          setDeleteConfirmationText("");
                          setDeleteModalOpen(true);
                        }}
                        className="h-12 rounded-xl bg-rust items-center justify-center shadow-sm"
                      >
                        <Text className="font-inter font-bold text-sm text-parchment">
                          Permanently Delete PG & Linked Data
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Reject Request Modal */}
      <Modal visible={rejectModalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-ink/50 justify-end">
          <View className="bg-parchment rounded-t-3xl p-6">
            <Text className="font-fraunces text-2xl text-ink mb-1">Reject Deletion Request</Text>
            <Text className="font-inter text-slate text-xs mb-4">
              Please specify the reason why this PG deletion request cannot be approved.
            </Text>

            <TextInput
              placeholder="e.g. Outstanding rent collections or active lease contracts remain pending."
              placeholderTextColor="#5B6478"
              value={rejectionReason}
              onChangeText={setRejectionReason}
              multiline
              numberOfLines={4}
              className="bg-white rounded-2xl border border-slate/25 p-4 font-inter text-ink text-sm min-h-[110px] mb-4"
              textAlignVertical="top"
            />

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setRejectModalOpen(false)}
                className="flex-1 h-12 rounded-xl bg-white border border-slate/30 items-center justify-center"
              >
                <Text className="font-inter font-semibold text-sm text-ink">Cancel</Text>
              </Pressable>

              <Pressable
                disabled={isRejecting}
                onPress={handleRejectSubmit}
                className="flex-1 h-12 rounded-xl bg-ink items-center justify-center"
              >
                {isRejecting ? (
                  <ActivityIndicator color="#FAF7F1" />
                ) : (
                  <Text className="font-inter font-bold text-sm text-parchment">Confirm Rejection</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Permanent Delete Modal with Strict "DELETE PG" Input */}
      <Modal visible={deleteModalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-ink/70 justify-end">
          <View className="bg-parchment rounded-t-3xl p-6 border-t-2 border-rust">
            <View className="flex-row items-center gap-3 mb-2">
              <View className="w-10 h-10 rounded-full bg-rust/20 items-center justify-center">
                <Ionicons name="alert-circle" size={24} color="#C1502E" />
              </View>
              <Text className="font-fraunces text-2xl text-rust font-bold">PERMANENT DELETION</Text>
            </View>

            <Text className="font-inter text-ink text-sm font-semibold mb-2">
              This action is strictly IRREVERSIBLE.
            </Text>
            <Text className="font-inter text-slate text-xs leading-5 mb-4">
              All member records, photos, KYC documents on Cloudinary, rooms, rent records, payments, and expenses for{" "}
              <Text className="font-bold text-ink">{selectedRequest?.pgName}</Text> will be PERMANENTLY deleted from
              the database.
            </Text>

            <View className="bg-rust/10 rounded-2xl p-4 border border-rust/30 mb-4">
              <Text className="font-inter font-semibold text-xs text-rust mb-2">
                Type <Text className="font-bold text-ink">DELETE PG</Text> exactly to confirm:
              </Text>
              <TextInput
                placeholder="DELETE PG"
                placeholderTextColor="#5B6478"
                value={deleteConfirmationText}
                onChangeText={setDeleteConfirmationText}
                autoCapitalize="characters"
                className="bg-white rounded-xl border border-rust/40 px-4 py-3 font-mono font-bold text-ink text-base"
              />
            </View>

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setDeleteModalOpen(false)}
                className="flex-1 h-12 rounded-xl bg-white border border-slate/30 items-center justify-center"
              >
                <Text className="font-inter font-semibold text-sm text-ink">Cancel</Text>
              </Pressable>

              <Pressable
                disabled={deleteConfirmationText !== "DELETE PG" || isDeleting}
                onPress={handlePermanentDeleteSubmit}
                className={`flex-1 h-12 rounded-xl items-center justify-center ${
                  deleteConfirmationText === "DELETE PG" ? "bg-rust" : "bg-rust/40"
                }`}
              >
                {isDeleting ? (
                  <ActivityIndicator color="#FAF7F1" />
                ) : (
                  <Text className="font-inter font-bold text-sm text-parchment">Delete Forever</Text>
                )}
              </Pressable>
            </View>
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
      className={`px-4 py-2 rounded-xl border ${
        active ? "bg-ink border-ink" : "bg-white border-slate/20"
      }`}
    >
      <Text
        className={`font-inter font-semibold text-xs ${
          active ? "text-parchment" : "text-ink"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
