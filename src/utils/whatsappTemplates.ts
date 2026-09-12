export type WhatsAppLanguage = "en" | "hi";

export type WhatsAppTemplateType = "detailed" | "urgent" | "friendly" | "upi";

export interface WhatsAppVariables {
  name: string;
  pg_name: string;
  amount: string;
  room: string;
  breakdown: string;
  upi_id?: string;
  due_date?: string;
}

export interface DynamicTag {
  tag: string;
  labelEn: string;
  labelHi: string;
  description: string;
}

export const DYNAMIC_TAGS: DynamicTag[] = [
  { tag: "{{name}}", labelEn: "Tenant Name", labelHi: "किरायेदार का नाम", description: "Rahul Sharma" },
  { tag: "{{pg_name}}", labelEn: "PG / Property", labelHi: "पीजी का नाम", description: "Morrow PG" },
  { tag: "{{amount}}", labelEn: "Due Amount", labelHi: "बकाया राशि", description: "₹8,500" },
  { tag: "{{room}}", labelEn: "Room No.", labelHi: "कमरा नं.", description: "Room 102" },
  { tag: "{{breakdown}}", labelEn: "Month Breakdown", labelHi: "माह-वार विवरण", description: "• Cycle breakdown" },
  { tag: "{{upi_id}}", labelEn: "UPI ID", labelHi: "UPI आईडी", description: "owner@upi" },
  { tag: "{{due_date}}", labelEn: "Due Date", labelHi: "नियत तारीख", description: "5th of this month" },
];

export type WhatsAppTemplatesConfig = Record<
  WhatsAppLanguage,
  Record<WhatsAppTemplateType, string>
>;

export const DEFAULT_TEMPLATES: WhatsAppTemplatesConfig = {
  en: {
    detailed: `Hi {{name}},

This is a friendly reminder from *{{pg_name}}* regarding your pending rent for {{room}}.

📋 *Month-wise Pending Breakdown:*
{{breakdown}}

💰 *Total Due: {{amount}}*

Please settle the pending dues at your earliest convenience via UPI or Cash. If already paid, kindly share the screenshot.

Thank you,
*{{pg_name}} Management*`,

    urgent: `⚠️ *URGENT RENT OVERDUE NOTICE*

Dear {{name}},

This is an urgent reminder from *{{pg_name}}*. Your outstanding rent of *{{amount}}* for {{room}} is currently overdue.

📋 *Month-wise Overdue Breakdown:*
{{breakdown}}

💰 *Total Outstanding: {{amount}}*

Please settle the overdue balance immediately to avoid late penalties. If you have already made the payment, kindly share the receipt/screenshot.

Thank you,
*{{pg_name}} Management*`,

    friendly: `Hi {{name}},

Hope you are doing well! A quick friendly reminder from *{{pg_name}}* that your rent of *{{amount}}* for {{room}} is due.

Please arrange for payment via UPI or Cash at your earliest convenience.

Thank you,
*{{pg_name}}*`,

    upi: `Hi {{name}},

Here are the rent payment details for {{room}} at *{{pg_name}}*:

💰 *Amount Due: {{amount}}*
📱 *Payment Mode:* UPI / Cash
{{upi_id}}

📌 Please reply with the transaction screenshot once paid so we can update your ledger.

Thank you,
*{{pg_name}} Management*`,
  },

  hi: {
    detailed: `नमस्ते {{name}},

{{pg_name}} की तरफ से यह आपके {{room}} के बकाया किराए के संबंध में एक अनुस्मारक है।

📋 *मासिक बकाया विवरण:*
{{breakdown}}

💰 *कुल देय राशि: {{amount}}*

कृपया अपने बकाया किराए का भुगतान जल्द से जल्द UPI या Cash द्वारा करें। यदि आप पहले ही भुगतान कर चुके हैं, तो कृपया रसीद/स्क्रीनशॉट साझा करें।

धन्यवाद,
*{{pg_name}} प्रबंधन*`,

    urgent: `⚠️ *अति आवश्यक: किराया भुगतान सूचना*

प्रिय {{name}},

यह *{{pg_name}}* की ओर से एक आवश्यक सूचना है। {{room}} का आपका बकाया किराया *{{amount}}* अभी तक प्राप्त नहीं हुआ है।

📋 *मासिक बकाया विवरण:*
{{breakdown}}

💰 *कुल बकाया राशि: {{amount}}*

कृपया असुविधा या विलंब शुल्क से बचने के लिए तुरंत भुगतान करें। यदि भुगतान कर दिया है तो स्क्रीनशॉट भेजें।

धन्यवाद,
*{{pg_name}} प्रबंधन*`,

    friendly: `नमस्ते {{name}},

आशा है आप सकुशल हैं! *{{pg_name}}* की ओर से {{room}} के किराए *{{amount}}* के भुगतान के लिए एक विनम्र अनुस्मारक।

कृपया अपनी सुविधानुसार UPI या Cash के माध्यम से भुगतान कर दें।

धन्यवाद,
*{{pg_name}}*`,

    upi: `नमस्ते {{name}},

*{{pg_name}}* में आपके {{room}} के किराए के भुगतान का विवरण:

💰 *देय राशि: {{amount}}*
📱 *भुगतान का तरीका:* UPI / Cash
{{upi_id}}

📌 भुगतान करने के बाद कृपया स्क्रीनशॉट साझा करें ताकि आपके रिकॉर्ड को अपडेट किया जा सके।

धन्यवाद,
*{{pg_name}} प्रबंधन*`,
  },
};

export const TEMPLATE_LABELS: Record<
  WhatsAppLanguage,
  Record<WhatsAppTemplateType, { title: string; subtitle: string; icon: string }>
> = {
  en: {
    detailed: {
      title: "Detailed Reminder",
      subtitle: "Standard rent notice with cycle breakdown",
      icon: "📋",
    },
    urgent: {
      title: "Urgent Overdue",
      subtitle: "High priority notice for overdue dues",
      icon: "⚠️",
    },
    friendly: {
      title: "Friendly Note",
      subtitle: "Casual & polite pending check-in",
      icon: "👋",
    },
    upi: {
      title: "UPI Payment Details",
      subtitle: "Direct payment instructions & UPI details",
      icon: "💳",
    },
  },
  hi: {
    detailed: {
      title: "विस्तृत विवरण",
      subtitle: "माह-वार बकाया विवरण के साथ मानक सूचना",
      icon: "📋",
    },
    urgent: {
      title: "अति आवश्यक",
      subtitle: "अतिदेय किराए हेतु उच्च प्राथमिकता सूचना",
      icon: "⚠️",
    },
    friendly: {
      title: "विनम्र अनुस्मारक",
      subtitle: "सरल और विनम्र बकाया अनुस्मारक",
      icon: "👋",
    },
    upi: {
      title: "UPI भुगतान विवरण",
      subtitle: "भुगतान निर्देश और UPI आईडी",
      icon: "💳",
    },
  },
};

export function formatCyclesBreakdown(
  cycles?: Array<{
    monthName?: string;
    billingPeriodStart?: string;
    remainingAmount?: number | string;
    totalAmount?: number | string;
    status?: string;
  }>,
  language: WhatsAppLanguage = "en",
  defaultAmount?: string
): string {
  if (!cycles || cycles.length === 0) {
    if (language === "hi") {
      return `• वर्तमान बकाया किराया: ${defaultAmount || "₹0"}`;
    }
    return `• Current Rent Due: ${defaultAmount || "₹0"}`;
  }

  return cycles
    .map((c) => {
      let mName = c.monthName;
      if (!mName && c.billingPeriodStart) {
        const d = new Date(c.billingPeriodStart);
        mName = d.toLocaleDateString(language === "hi" ? "hi-IN" : "en-US", {
          month: "short",
          year: "numeric",
        });
      }
      const amt = Number(c.remainingAmount ?? c.totalAmount ?? 0).toLocaleString("en-IN");
      const isOverdue = c.status === "OVERDUE";

      if (language === "hi") {
        const statusStr = isOverdue ? "अतिदेय" : "बाकी";
        return `• ${mName || "माह"}: ₹${amt} (${statusStr})`;
      } else {
        const statusStr = isOverdue ? "Overdue" : "Due";
        return `• ${mName || "Cycle"}: ₹${amt} (${statusStr})`;
      }
    })
    .join("\n");
}

export function resolveWhatsAppMessage(
  template: string,
  variables: WhatsAppVariables
): string {
  let result = template;

  result = result.replace(/\{\{name\}\}/g, variables.name || "Member");
  result = result.replace(/\{\{pg_name\}\}/g, variables.pg_name || "our PG");
  result = result.replace(/\{\{amount\}\}/g, variables.amount || "₹0");
  result = result.replace(/\{\{room\}\}/g, variables.room || "your room");
  result = result.replace(/\{\{breakdown\}\}/g, variables.breakdown || `• Due: ${variables.amount || "₹0"}`);

  if (variables.upi_id) {
    const upiBlock = `💳 *UPI ID:* ${variables.upi_id}`;
    result = result.replace(/\{\{upi_id\}\}/g, upiBlock);
  } else {
    result = result.replace(/\{\{upi_id\}\}\n?/g, "");
  }

  result = result.replace(/\{\{due_date\}\}/g, variables.due_date || "as soon as possible");

  return result;
}

export function mergeTemplatesWithDefaults(custom?: any): WhatsAppTemplatesConfig {
  return {
    en: {
      detailed: custom?.en?.detailed || DEFAULT_TEMPLATES.en.detailed,
      urgent: custom?.en?.urgent || DEFAULT_TEMPLATES.en.urgent,
      friendly: custom?.en?.friendly || DEFAULT_TEMPLATES.en.friendly,
      upi: custom?.en?.upi || DEFAULT_TEMPLATES.en.upi,
    },
    hi: {
      detailed: custom?.hi?.detailed || DEFAULT_TEMPLATES.hi.detailed,
      urgent: custom?.hi?.urgent || DEFAULT_TEMPLATES.hi.urgent,
      friendly: custom?.hi?.friendly || DEFAULT_TEMPLATES.hi.friendly,
      upi: custom?.hi?.upi || DEFAULT_TEMPLATES.hi.upi,
    },
  };
}
