import { apiClient } from "./client";
import { API } from "../constants/api";
import type { ApiResponse } from "../types/api.types";
import type { WhatsAppLanguage, WhatsAppTemplatesConfig } from "../utils/whatsappTemplates";

export interface WhatsAppTemplatesData {
  templates: WhatsAppTemplatesConfig;
  defaultLanguage?: WhatsAppLanguage;
}

export async function getWhatsAppTemplates(
  tenantId?: string | null
): Promise<WhatsAppTemplatesData> {
  const params: Record<string, string> = {};
  if (tenantId) params.tenantId = tenantId;
  const res = await apiClient.get<ApiResponse<WhatsAppTemplatesData>>(
    API.WHATSAPP_TEMPLATES.BASE,
    { params }
  );
  return res.data.data;
}

export async function saveWhatsAppTemplates(
  templates: WhatsAppTemplatesConfig,
  defaultLanguage: WhatsAppLanguage,
  tenantId?: string | null
): Promise<WhatsAppTemplatesData> {
  const params: Record<string, string> = {};
  if (tenantId) params.tenantId = tenantId;
  const res = await apiClient.put<ApiResponse<WhatsAppTemplatesData>>(
    API.WHATSAPP_TEMPLATES.BASE,
    { templates, defaultLanguage },
    { params }
  );
  return res.data.data;
}

export async function resetWhatsAppTemplates(
  tenantId?: string | null
): Promise<WhatsAppTemplatesData> {
  const params: Record<string, string> = {};
  if (tenantId) params.tenantId = tenantId;
  const res = await apiClient.post<ApiResponse<WhatsAppTemplatesData>>(
    API.WHATSAPP_TEMPLATES.RESET,
    {},
    { params }
  );
  return res.data.data;
}
