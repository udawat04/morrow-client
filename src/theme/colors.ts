export const colors = {
  // Core Brand & Surface
  brandNavy: "#0F172A",
  brandNavyHover: "#1E293B",
  brandBlue: "#2563EB",
  brandBlueHover: "#1D4ED8",
  brandBlueLight: "#EFF6FF",
  brandBlueSoft: "#DBEAFE",

  // Primary Action Accent
  primaryOrange: "#F97316",
  primaryOrangeHover: "#EA580C",
  primaryOrangeSoft: "#FFF7ED",

  // Surfaces & Backgrounds
  appBg: "#F8FAFC",
  cardBg: "#FFFFFF",
  cardBorder: "#E2E8F0",
  cardBorderSubtle: "#F1F5F9",
  divider: "#E2E8F0",

  // Typography
  textHeading: "#0F172A",
  textBody: "#334155",
  textSecondary: "#64748B",
  textMuted: "#94A3B8",
  textDisabled: "#CBD5E1",

  // Status & Feedback
  statusSuccess: "#16A34A",
  statusSuccessLight: "#F0FDF4",
  statusSuccessSoft: "#DCFCE7",
  statusSuccessText: "#15803D",

  statusInfo: "#2563EB",
  statusInfoLight: "#EFF6FF",
  statusInfoSoft: "#DBEAFE",

  statusWarning: "#D97706",
  statusWarningLight: "#FFFBEB",
  statusWarningSoft: "#FEF3C7",

  statusDanger: "#DC2626",
  statusDangerLight: "#FEF2F2",
  statusDangerSoft: "#FEE2E2",
  statusDangerText: "#B91C1C",

  // Communication
  whatsapp: "#25D366",
  whatsappLight: "#DCFCE7",
  whatsappDark: "#15803D",
} as const;

export type ThemeColors = typeof colors;
