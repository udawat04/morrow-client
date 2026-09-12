import React, { useState, useEffect, useMemo } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Linking,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useToast } from "../ui/Toast";
import {
  WhatsAppLanguage,
  WhatsAppTemplateType,
  WhatsAppTemplatesConfig,
  DEFAULT_TEMPLATES,
  TEMPLATE_LABELS,
  resolveWhatsAppMessage,
  formatCyclesBreakdown,
  mergeTemplatesWithDefaults,
} from "../../utils/whatsappTemplates";
import { getWhatsAppTemplates } from "../../api/whatsapp-templates.api";

export interface DueCycleInfo {
  monthName?: string;
  billingPeriodStart?: string;
  remainingAmount: number | string;
  status?: string;
}

export interface WhatsAppTargetMember {
  memberId: string;
  name: string;
  phone?: string;
  whatsappNumber?: string;
  roomNumber?: string;
  totalDue: number | string;
  cycles?: DueCycleInfo[];
}

interface WhatsAppEditModalProps {
  visible: boolean;
  onClose: () => void;
  member: WhatsAppTargetMember | null;
  pgName?: string | null;
  ownerUpi?: string | null;
  tenantId?: string | null;
}

export default function WhatsAppEditModal({
  visible,
  onClose,
  member,
  pgName,
  ownerUpi,
  tenantId,
}: WhatsAppEditModalProps) {
  const toast = useToast();
  const [language, setLanguage] = useState<WhatsAppLanguage>("en");
  const [templateType, setTemplateType] = useState<WhatsAppTemplateType>("detailed");
  const [templates, setTemplates] = useState<WhatsAppTemplatesConfig>(DEFAULT_TEMPLATES);
  const [loading, setLoading] = useState(false);

  // Load custom templates & default language from database
  useEffect(() => {
    if (!visible) return;

    let isMounted = true;
    async function loadConfig() {
      setLoading(true);
      try {
        const data = await getWhatsAppTemplates(tenantId);
        if (isMounted && data) {
          const tData = data.templates || data;
          setTemplates(mergeTemplatesWithDefaults(tData));
          if (data.defaultLanguage) {
            setLanguage(data.defaultLanguage);
          }
        }
      } catch (err) {
        console.error("Could not fetch custom templates, using defaults:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadConfig();
    return () => {
      isMounted = false;
    };
  }, [visible, tenantId]);

  const effectivePgName = pgName || "Morrow PG";
  const memberName = member?.name || "Member";
  const dueNum = Number(member?.totalDue || 0);
  const amountStr = `₹${dueNum.toLocaleString("en-IN")}`;
  const roomStr = member?.roomNumber
    ? language === "hi"
      ? `कमरा ${member.roomNumber}`
      : `Room ${member.roomNumber}`
    : language === "hi"
    ? "आपके कमरे"
    : "your room";

  const breakdownStr = useMemo(() => {
    return formatCyclesBreakdown(member?.cycles, language, amountStr);
  }, [member?.cycles, language, amountStr]);

  // Resolve message from loaded DB templates
  const resolvedMessage = useMemo(() => {
    const rawTemplate =
      templates[language]?.[templateType] || DEFAULT_TEMPLATES[language][templateType];

    return resolveWhatsAppMessage(rawTemplate, {
      name: memberName,
      pg_name: effectivePgName,
      amount: amountStr,
      room: roomStr,
      breakdown: breakdownStr,
      upi_id: ownerUpi || undefined,
    });
  }, [templates, language, templateType, memberName, effectivePgName, amountStr, roomStr, breakdownStr, ownerUpi]);

  const handleSendWhatsApp = () => {
    if (!member) return;

    const rawPhone = member.whatsappNumber || member.phone || "";
    const cleanPhone = rawPhone.replace(/\D/g, "");

    if (!cleanPhone) {
      toast.show(`No phone or WhatsApp number available for ${memberName}.`, "error");
      return;
    }

    const formattedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const appUrl = `whatsapp://send?phone=${formattedPhone}&text=${encodeURIComponent(resolvedMessage)}`;
    const webUrl = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(resolvedMessage)}`;

    Linking.canOpenURL(appUrl)
      .then((supported) => {
        if (supported) {
          return Linking.openURL(appUrl);
        } else {
          return Linking.openURL(webUrl);
        }
      })
      .catch(() => {
        Linking.openURL(webUrl);
      });

    onClose();
  };

  if (!member) return null;

  const labels = TEMPLATE_LABELS[language];
  const displayPhone = member.whatsappNumber || member.phone || "No phone added";

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIconWrap}>
                <Ionicons name="logo-whatsapp" size={20} color="#16A34A" />
              </View>
              <View>
                <Text style={styles.headerTitle}>Send WhatsApp Notice</Text>
                <Text style={styles.headerSubtitle}>Template selection & preview</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <Ionicons name="close" size={22} color="#0F172A" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Recipient Details Card */}
            <View style={styles.memberCard}>
              <View style={styles.memberCardLeft}>
                <View style={styles.memberAvatar}>
                  <Text style={styles.memberAvatarText}>
                    {memberName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <Text style={styles.memberName} numberOfLines={1}>{memberName}</Text>
                    {member.roomNumber ? (
                      <View style={styles.roomBadge}>
                        <Text style={styles.roomBadgeText}>Room {member.roomNumber}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.memberPhone}>{displayPhone}</Text>
                </View>
              </View>

              <View style={styles.memberCardRight}>
                <Text style={styles.dueLabel}>Pending Amount</Text>
                <Text style={styles.dueValue}>{amountStr}</Text>
              </View>
            </View>

            {/* Language Change Toggle Button */}
            <View style={styles.langToggleContainer}>
              <View style={styles.langToggleWrap}>
                <TouchableOpacity
                  onPress={() => setLanguage("en")}
                  style={[
                    styles.langToggleBtn,
                    language === "en" ? styles.langToggleBtnActiveEn : styles.langToggleBtnInactive,
                  ]}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.langToggleText,
                      language === "en" ? styles.langToggleTextActive : styles.langToggleTextInactive,
                    ]}
                  >
                    🇬🇧 English
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setLanguage("hi")}
                  style={[
                    styles.langToggleBtn,
                    language === "hi" ? styles.langToggleBtnActiveHi : styles.langToggleBtnInactive,
                  ]}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.langToggleText,
                      language === "hi" ? styles.langToggleTextActive : styles.langToggleTextInactive,
                    ]}
                  >
                    🇮🇳 हिन्दी (Hindi)
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.profileNote}>
                Templates managed in Profile settings
              </Text>
            </View>

            {/* Template Selecting Pills */}
            <Text style={styles.sectionTitle}>Select Template</Text>
            <View style={styles.templateGrid}>
              {(["detailed", "urgent", "friendly", "upi"] as WhatsAppTemplateType[]).map((type) => {
                const isSelected = templateType === type;
                const tInfo = labels[type];
                return (
                  <TouchableOpacity
                    key={type}
                    onPress={() => setTemplateType(type)}
                    style={[
                      styles.templateCard,
                      isSelected ? styles.templateCardActive : styles.templateCardInactive,
                    ]}
                    activeOpacity={0.7}
                  >
                    <View style={styles.templateCardTop}>
                      <Text style={styles.templateCardIcon}>{tInfo.icon}</Text>
                      <Text
                        style={[
                          styles.templateCardTitle,
                          isSelected ? styles.templateCardTitleActive : styles.templateCardTitleInactive,
                        ]}
                        numberOfLines={1}
                      >
                        {tInfo.title}
                      </Text>
                    </View>
                    <Text style={styles.templateCardSub} numberOfLines={1}>
                      {tInfo.subtitle}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Live WhatsApp Chat Bubble Preview */}
            <Text style={styles.sectionTitle}>Live Preview</Text>
            <View style={styles.chatPreview}>
              <View style={styles.chatHeader}>
                <View style={styles.chatHeaderAvatar}>
                  <Text style={styles.chatHeaderAvatarText}>
                    {memberName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View>
                  <Text style={styles.chatHeaderName}>{memberName}</Text>
                  <Text style={styles.chatHeaderSub}>WhatsApp Preview</Text>
                </View>
              </View>

              <View style={styles.bubbleContainer}>
                {loading ? (
                  <View style={{ padding: 24, alignItems: "center" }}>
                    <ActivityIndicator size="small" color="#16A34A" />
                  </View>
                ) : (
                  <View style={styles.bubble}>
                    <Text style={styles.bubbleText}>{resolvedMessage}</Text>
                    <View style={styles.bubbleMeta}>
                      <Text style={styles.bubbleTime}>Now</Text>
                      <Ionicons name="checkmark-done" size={14} color="#34B7F1" />
                    </View>
                  </View>
                )}
              </View>
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <TouchableOpacity onPress={onClose} style={styles.cancelBtn} activeOpacity={0.7}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSendWhatsApp}
              style={styles.sendBtn}
              activeOpacity={0.8}
            >
              <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
              <Text style={styles.sendBtnText}>
                {language === "hi" ? "WhatsApp पर भेजें" : "Send on WhatsApp"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "90%",
    minHeight: "70%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(37, 211, 102, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(37, 211, 102, 0.3)",
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
  },
  headerSubtitle: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 20,
    gap: 12,
  },
  memberCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F8FAFC",
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 10,
  },
  memberCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  memberAvatar: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#0F172A",
    alignItems: "center",
    justifyContent: "center",
  },
  memberAvatarText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  memberName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  roomBadge: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  roomBadgeText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#475569",
  },
  memberPhone: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  memberCardRight: {
    alignItems: "flex-end",
  },
  dueLabel: {
    fontSize: 9,
    fontWeight: "700",
    color: "#64748B",
    textTransform: "uppercase",
  },
  dueValue: {
    fontSize: 14,
    fontWeight: "800",
    color: "#DC2626",
    marginTop: 1,
  },
  langToggleContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingVertical: 2,
  },
  langToggleWrap: {
    flexDirection: "row",
    backgroundColor: "#F1F5F9",
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  langToggleBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 9,
  },
  langToggleBtnActiveEn: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  langToggleBtnActiveHi: {
    backgroundColor: "#16A34A",
    shadowColor: "#16A34A",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 1,
  },
  langToggleBtnInactive: {
    backgroundColor: "transparent",
  },
  langToggleText: {
    fontSize: 11,
    fontWeight: "700",
  },
  langToggleTextActive: {
    color: "#0F172A",
  },
  langToggleTextInactive: {
    color: "#64748B",
  },
  profileNote: {
    fontSize: 10,
    color: "#64748B",
    fontStyle: "italic",
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 2,
  },
  templateGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  templateCard: {
    flex: 1,
    minWidth: "46%",
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  templateCardActive: {
    backgroundColor: "#F0FDF4",
    borderColor: "#16A34A",
  },
  templateCardInactive: {
    backgroundColor: "#FFFFFF",
    borderColor: "#E2E8F0",
  },
  templateCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 2,
  },
  templateCardIcon: {
    fontSize: 14,
  },
  templateCardTitle: {
    fontSize: 12,
    fontWeight: "600",
    flex: 1,
  },
  templateCardTitleActive: {
    color: "#15803D",
    fontWeight: "700",
  },
  templateCardTitleInactive: {
    color: "#0F172A",
  },
  templateCardSub: {
    fontSize: 10,
    color: "#64748B",
  },
  chatPreview: {
    backgroundColor: "#E5DDD5",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  chatHeader: {
    backgroundColor: "#075E54",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  chatHeaderAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  chatHeaderAvatarText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 11,
  },
  chatHeaderName: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 12,
  },
  chatHeaderSub: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 9,
  },
  bubbleContainer: {
    padding: 12,
    minHeight: 120,
    justifyContent: "flex-end",
  },
  bubble: {
    backgroundColor: "#DCF8C6",
    borderRadius: 14,
    borderTopRightRadius: 2,
    padding: 10,
    alignSelf: "flex-end",
    maxWidth: "92%",
    borderWidth: 1,
    borderColor: "#C7E9AF",
  },
  bubbleText: {
    fontSize: 12,
    lineHeight: 17,
    color: "#111827",
  },
  bubbleMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
    marginTop: 4,
  },
  bubbleTime: {
    fontSize: 9,
    color: "#6B7280",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    backgroundColor: "#FFFFFF",
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748B",
  },
  sendBtn: {
    backgroundColor: "#25D366",
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    shadowColor: "#25D366",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  sendBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
