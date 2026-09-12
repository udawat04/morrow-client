import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  WhatsAppLanguage,
  WhatsAppTemplateType,
  WhatsAppTemplatesConfig,
  DEFAULT_TEMPLATES,
  DYNAMIC_TAGS,
  TEMPLATE_LABELS,
  resolveWhatsAppMessage,
  mergeTemplatesWithDefaults,
} from "../../utils/whatsappTemplates";
import {
  getWhatsAppTemplates,
  saveWhatsAppTemplates,
  resetWhatsAppTemplates,
} from "../../api/whatsapp-templates.api";
import { useToast } from "../ui/Toast";

interface WhatsAppTemplateEditorModalProps {
  visible: boolean;
  onClose: () => void;
  tenantId?: string | null;
  pgName?: string | null;
  ownerUpi?: string | null;
}

export default function WhatsAppTemplateEditorModal({
  visible,
  onClose,
  tenantId,
  pgName = "Morrow PG",
  ownerUpi = "owner@upi",
}: WhatsAppTemplateEditorModalProps) {
  const toast = useToast();
  const [templates, setTemplates] = useState<WhatsAppTemplatesConfig>(DEFAULT_TEMPLATES);
  const [language, setLanguage] = useState<WhatsAppLanguage>("en");
  const [defaultLanguage, setDefaultLanguage] = useState<WhatsAppLanguage>("en");
  const [templateType, setTemplateType] = useState<WhatsAppTemplateType>("detailed");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selection, setSelection] = useState({ start: 0, end: 0 });

  useEffect(() => {
    if (!visible) return;

    let isMounted = true;
    async function load() {
      setLoading(true);
      try {
        const data = await getWhatsAppTemplates(tenantId);
        if (isMounted && data) {
          const tData = data.templates || data;
          setTemplates(mergeTemplatesWithDefaults(tData));
          if (data.defaultLanguage) {
            setDefaultLanguage(data.defaultLanguage);
            setLanguage(data.defaultLanguage);
          }
        }
      } catch (err: any) {
        console.error("Failed to load templates in mobile app:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    load();
    return () => {
      isMounted = false;
    };
  }, [visible, tenantId]);

  const currentText = templates[language][templateType];

  const handleTextChange = (text: string) => {
    setTemplates((prev) => ({
      ...prev,
      [language]: {
        ...prev[language],
        [templateType]: text,
      },
    }));
  };

  const insertTag = (tag: string) => {
    const textLen = currentText.length;
    const start = typeof selection.start === "number" && selection.start <= textLen ? selection.start : textLen;
    const end = typeof selection.end === "number" && selection.end <= textLen ? selection.end : textLen;

    const before = currentText.substring(0, start);
    const after = currentText.substring(end);
    const updated = `${before}${tag}${after}`;

    handleTextChange(updated);
    const newPos = start + tag.length;
    setSelection({ start: newPos, end: newPos });
  };

  const handleLanguageToggle = (newLang: WhatsAppLanguage) => {
    setLanguage(newLang);
    setDefaultLanguage(newLang);
  };

  const handleResetCurrent = () => {
    const defaultText = DEFAULT_TEMPLATES[language][templateType];
    handleTextChange(defaultText);
    toast.show(`Reset ${TEMPLATE_LABELS[language][templateType].title} to default. Click Save to keep changes.`, "info");
  };

  const handleResetAll = () => {
    Alert.alert(
      "Reset All Templates",
      "Are you sure you want to restore all templates for both English and Hindi to factory defaults?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset All",
          style: "destructive",
          onPress: async () => {
            setSaving(true);
            try {
              await resetWhatsAppTemplates(tenantId);
              setTemplates(DEFAULT_TEMPLATES);
              toast.show("All templates reset to defaults.", "success");
            } catch (err: any) {
              Alert.alert("Reset Failed", err?.message || "Could not reset templates.");
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const data = await saveWhatsAppTemplates(templates, defaultLanguage, tenantId);
      if (data) {
        const tData = data.templates || data;
        setTemplates(mergeTemplatesWithDefaults(tData));
        if (data.defaultLanguage) {
          setDefaultLanguage(data.defaultLanguage);
        }
      }
      toast.show(
        `Templates saved! Default sending language set to ${defaultLanguage === "hi" ? "Hindi" : "English"}.`,
        "success"
      );
    } catch (err: any) {
      Alert.alert("Save Failed", err?.message || "Could not save templates to server.");
    } finally {
      setSaving(false);
    }
  };

  const previewVariables = useMemo(() => {
    return {
      name: language === "hi" ? "राहुल शर्मा" : "Rahul Sharma",
      pg_name: pgName || "Morrow PG",
      amount: "₹8,500",
      room: language === "hi" ? "कमरा 204" : "Room 204",
      breakdown:
        language === "hi"
          ? "• मार्च 2026: ₹8,500 (बकाया)"
          : "• March 2026: ₹8,500 (Pending)",
      upi_id: ownerUpi || "owner@upi",
      due_date: language === "hi" ? "5 तारीख तक" : "5th of this month",
    };
  }, [language, pgName, ownerUpi]);

  const resolvedPreview = useMemo(() => {
    return resolveWhatsAppMessage(currentText, previewVariables);
  }, [currentText, previewVariables]);

  const labels = TEMPLATE_LABELS[language];

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIconWrap}>
                <Ionicons name="logo-whatsapp" size={20} color="#15803D" />
              </View>
              <View>
                <Text style={styles.headerTitle}>WhatsApp Templates</Text>
                <Text style={styles.headerSubtitle}>Customize alerts & default language</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <Ionicons name="close" size={22} color="#0F172A" />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#16A34A" />
              <Text style={styles.loadingText}>Loading templates from database...</Text>
            </View>
          ) : (
            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Language & Default Toggle Card */}
              <View style={styles.languageCard}>
                <View style={styles.languageTextWrap}>
                  <Text style={styles.languageCardTitle}>
                    Template Language & Default Sending Setting
                  </Text>
                  <Text style={styles.languageCardSub}>
                    Default for Direct Alerts:{" "}
                    <Text style={{ fontWeight: "700", color: "#15803D" }}>
                      {defaultLanguage === "hi" ? "🇮🇳 हिन्दी (Hindi)" : "🇬🇧 English"}
                    </Text>
                  </Text>
                </View>

                <View style={styles.langToggleRow}>
                  <TouchableOpacity
                    onPress={() => handleLanguageToggle("en")}
                    style={[
                      styles.langBtn,
                      language === "en" ? styles.langBtnActiveEn : styles.langBtnInactive,
                    ]}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.langBtnText,
                        language === "en" ? styles.langBtnTextActive : styles.langBtnTextInactive,
                      ]}
                    >
                      🇬🇧 English
                    </Text>
                    {defaultLanguage === "en" && (
                      <View style={styles.defaultBadge}>
                        <Text style={styles.defaultBadgeText}>Default</Text>
                      </View>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => handleLanguageToggle("hi")}
                    style={[
                      styles.langBtn,
                      language === "hi" ? styles.langBtnActiveHi : styles.langBtnInactive,
                    ]}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.langBtnText,
                        language === "hi" ? styles.langBtnTextActive : styles.langBtnTextInactive,
                      ]}
                    >
                      🇮🇳 हिन्दी
                    </Text>
                    {defaultLanguage === "hi" && (
                      <View style={styles.defaultBadge}>
                        <Text style={styles.defaultBadgeText}>Default</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Template Type Selector */}
              <Text style={styles.sectionLabel}>Select Template to Edit</Text>
              <View style={styles.templateTypeGrid}>
                {(["detailed", "urgent", "friendly", "upi"] as WhatsAppTemplateType[]).map((type) => {
                  const isSelected = templateType === type;
                  const tInfo = labels[type];
                  return (
                    <TouchableOpacity
                      key={type}
                      onPress={() => setTemplateType(type)}
                      style={[
                        styles.templateTypeCard,
                        isSelected ? styles.templateTypeCardActive : styles.templateTypeCardInactive,
                      ]}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.templateTypeIcon}>{tInfo.icon}</Text>
                      <Text
                        style={[
                          styles.templateTypeTitle,
                          isSelected ? styles.templateTypeTitleActive : styles.templateTypeTitleInactive,
                        ]}
                        numberOfLines={1}
                      >
                        {tInfo.title}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Dynamic Tag Chips */}
              <Text style={styles.sectionLabel}>Tap Tag to Insert into Template</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.tagsScroll}
                contentContainerStyle={styles.tagsContainer}
              >
                {DYNAMIC_TAGS.map((t) => (
                  <TouchableOpacity
                    key={t.tag}
                    onPress={() => insertTag(t.tag)}
                    style={styles.tagChip}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.tagChipTag}>{t.tag}</Text>
                    <Text style={styles.tagChipLabel}>
                      {language === "hi" ? t.labelHi : t.labelEn}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Message Editor Box */}
              <View style={styles.editorBox}>
                <View style={styles.editorHeader}>
                  <Text style={styles.editorLabel}>
                    Editing: {labels[templateType].title} ({language === "hi" ? "हिन्दी" : "English"})
                  </Text>
                  <TouchableOpacity onPress={handleResetCurrent} activeOpacity={0.7}>
                    <Text style={styles.restoreText}>Restore default</Text>
                  </TouchableOpacity>
                </View>

                <TextInput
                  value={currentText}
                  onChangeText={handleTextChange}
                  onSelectionChange={(e) => setSelection(e.nativeEvent.selection)}
                  multiline
                  style={styles.textInput}
                  textAlignVertical="top"
                  placeholder="Enter WhatsApp template message..."
                  placeholderTextColor="#94A3B8"
                />
              </View>

              {/* Live Preview Box */}
              <Text style={styles.sectionLabel}>Live WhatsApp Preview</Text>
              <View style={styles.previewBox}>
                <View style={styles.previewHeader}>
                  <View style={styles.previewAvatar}>
                    <Text style={styles.previewAvatarText}>
                      {previewVariables.name.charAt(0)}
                    </Text>
                  </View>
                  <View>
                    <Text style={styles.previewName}>{previewVariables.name}</Text>
                    <Text style={styles.previewSub}>Preview</Text>
                  </View>
                </View>

                <View style={styles.previewBubbleArea}>
                  <View style={styles.previewBubble}>
                    <Text style={styles.previewMessageText}>{resolvedPreview}</Text>
                    <View style={styles.previewMeta}>
                      <Text style={styles.previewTime}>10:00 AM</Text>
                      <Ionicons name="checkmark-done" size={14} color="#34B7F1" />
                    </View>
                  </View>
                </View>
              </View>

              {/* Reset All to Defaults Button */}
              <TouchableOpacity
                onPress={handleResetAll}
                style={styles.resetAllBtn}
                activeOpacity={0.7}
              >
                <Ionicons name="refresh-outline" size={15} color="#DC2626" />
                <Text style={styles.resetAllText}>Reset All Templates to Factory Defaults</Text>
              </TouchableOpacity>
            </ScrollView>
          )}

          {/* Footer Actions */}
          <View style={styles.footer}>
            <TouchableOpacity onPress={onClose} style={styles.footerCancelBtn} activeOpacity={0.7}>
              <Text style={styles.footerCancelText}>Close</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSave}
              disabled={saving || loading}
              style={[styles.footerSaveBtn, saving && { opacity: 0.6 }]}
              activeOpacity={0.8}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="save-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.footerSaveText}>Save to Database</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "92%",
    minHeight: "75%",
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
  loadingContainer: {
    padding: 60,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    color: "#64748B",
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
    gap: 12,
  },
  languageCard: {
    backgroundColor: "#F8FAFC",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 14,
    gap: 10,
  },
  languageTextWrap: {
    gap: 2,
  },
  languageCardTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0F172A",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  languageCardSub: {
    fontSize: 11,
    color: "#64748B",
  },
  langToggleRow: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    gap: 6,
  },
  langBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  langBtnActiveEn: {
    backgroundColor: "#0F172A",
  },
  langBtnActiveHi: {
    backgroundColor: "#16A34A",
  },
  langBtnInactive: {
    backgroundColor: "transparent",
  },
  langBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  langBtnTextActive: {
    color: "#FFFFFF",
  },
  langBtnTextInactive: {
    color: "#64748B",
  },
  defaultBadge: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  defaultBadgeText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#15803D",
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 4,
  },
  templateTypeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  templateTypeCard: {
    flex: 1,
    minWidth: "46%",
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  templateTypeCardActive: {
    backgroundColor: "#F0FDF4",
    borderColor: "#16A34A",
  },
  templateTypeCardInactive: {
    backgroundColor: "#FFFFFF",
    borderColor: "#E2E8F0",
  },
  templateTypeIcon: {
    fontSize: 16,
  },
  templateTypeTitle: {
    fontSize: 12,
    fontWeight: "600",
    flex: 1,
  },
  templateTypeTitleActive: {
    color: "#15803D",
    fontWeight: "700",
  },
  templateTypeTitleInactive: {
    color: "#0F172A",
  },
  tagsScroll: {
    marginHorizontal: -4,
  },
  tagsContainer: {
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 4,
  },
  tagChip: {
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: "center",
  },
  tagChipTag: {
    fontSize: 11,
    fontWeight: "700",
    color: "#2563EB",
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  tagChipLabel: {
    fontSize: 9,
    color: "#64748B",
    marginTop: 1,
  },
  editorBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    overflow: "hidden",
  },
  editorHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#F8FAFC",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  editorLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#475569",
  },
  restoreText: {
    fontSize: 11,
    color: "#2563EB",
    fontWeight: "600",
  },
  textInput: {
    minHeight: 160,
    maxHeight: 240,
    padding: 12,
    fontSize: 12,
    lineHeight: 18,
    color: "#0F172A",
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  previewBox: {
    backgroundColor: "#E5DDD5",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  previewHeader: {
    backgroundColor: "#075E54",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  previewAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  previewAvatarText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 12,
  },
  previewName: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 12,
  },
  previewSub: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 9,
  },
  previewBubbleArea: {
    padding: 12,
    minHeight: 120,
    justifyContent: "flex-end",
  },
  previewBubble: {
    backgroundColor: "#DCF8C6",
    borderRadius: 14,
    borderTopRightRadius: 2,
    padding: 10,
    alignSelf: "flex-end",
    maxWidth: "92%",
    borderWidth: 1,
    borderColor: "#C7E9AF",
  },
  previewMessageText: {
    fontSize: 12,
    lineHeight: 17,
    color: "#111827",
  },
  previewMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
    marginTop: 4,
  },
  previewTime: {
    fontSize: 9,
    color: "#6B7280",
  },
  resetAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    marginTop: 4,
  },
  resetAllText: {
    fontSize: 11,
    color: "#DC2626",
    fontWeight: "600",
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
  footerCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  footerCancelText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748B",
  },
  footerSaveBtn: {
    backgroundColor: "#16A34A",
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    shadowColor: "#16A34A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  footerSaveText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
