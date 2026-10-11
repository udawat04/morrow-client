export const API = {
  HEALTH: "/health",

  AUTH: {
    REGISTER_OTP: "/api/auth/register-otp/send",
    SIGNUP: "/api/auth/signup",
    SIGNUP_ORGANIZATION: "/api/auth/signup-organization",
    LOGIN: "/api/auth/login",
    ME: "/api/auth/me",
    REFRESH: "/api/auth/refresh",
    LOGOUT: "/api/auth/logout",
    FORGOT_PASSWORD: "/api/auth/forgot-password",
    RESET_PASSWORD: "/api/auth/reset-password",
  },

  ORGANIZATIONS: {
    CURRENT: "/api/organizations/current",
    DASHBOARD: "/api/organizations/dashboard",
    PGS: "/api/organizations/pgs",
    MANAGERS: "/api/organizations/managers",
    MANAGER_BY_ID: (id: string) => `/api/organizations/managers/${id}`,
    CONVERT_FROM_SINGLE_PG: "/api/organizations/convert-from-single-pg",
  },

  PGS: {
    DELETE_REQUEST: (pgId: string) => `/api/pgs/${pgId}/delete-request`,
    DELETE: (pgId: string) => `/api/pgs/${pgId}`,
    SETTINGS: (pgId: string) => `/api/tenants/${pgId}/settings`,
  },

  SUPER_ADMIN: {
    DASHBOARD: "/api/super-admin/dashboard",
    ORGANIZATIONS: "/api/super-admin/organizations",
    ORGANIZATION_BY_ID: (id: string) => `/api/super-admin/organizations/${id}`,
    ORGANIZATION_STATUS: (id: string) => `/api/super-admin/organizations/${id}/status`,
    TENANTS: "/api/super-admin/tenants",
    TENANT_BY_ID: (id: string) => `/api/super-admin/tenants/${id}`,
    TENANT_STATUS: (id: string) => `/api/super-admin/tenants/${id}/status`,
    USERS: "/api/super-admin/users",
    USER_STATUS: (id: string) => `/api/super-admin/users/${id}/status`,
    PLANS: "/api/super-admin/plans",
    PLAN_BY_ID: (id: string) => `/api/super-admin/plans/${id}`,
    PLAN_STATUS: (id: string) => `/api/super-admin/plans/${id}/status`,
    SUBSCRIPTIONS: "/api/super-admin/subscriptions",
    SUBSCRIPTION_OVERRIDE: (id: string) => `/api/super-admin/subscriptions/${id}`,
    SUBSCRIPTION_APPROVE: (id: string) => `/api/super-admin/subscriptions/${id}/approve`,
    SUBSCRIPTION_REJECT: (id: string) => `/api/super-admin/subscriptions/${id}/reject`,
    PG_DELETION_REQUESTS: "/api/super-admin/pg-deletion-requests",
    PG_DELETION_REQUEST_BY_ID: (id: string) => `/api/super-admin/pg-deletion-requests/${id}`,
    PG_DELETION_REJECT: (id: string) => `/api/super-admin/pg-deletion-requests/${id}/reject`,
    PG_DELETION_DEACTIVATE: (id: string) => `/api/super-admin/pg-deletion-requests/${id}/deactivate`,
    PG_DELETION_DELETE: (id: string) => `/api/super-admin/pg-deletion-requests/${id}/delete`,
    AUDIT_LOGS: "/api/super-admin/audit-logs",
    REQUEST_OTP: "/api/super-admin/credentials/request-otp",
    VERIFY_OTP: "/api/super-admin/credentials/verify-otp-and-update",
  },

  ROOMS: {
    BASE: "/api/rooms",
    AVAILABLE: "/api/rooms/available",
    BY_ID: (id: string) => `/api/rooms/${id}`,
    MEMBERS: (id: string) => `/api/rooms/${id}/members`,
    STATUS: (id: string) => `/api/rooms/${id}/status`,
  },

  MEMBERS: {
    BASE: "/api/members",
    HISTORY: "/api/members/history",
    BY_ID: (id: string) => `/api/members/${id}`,
    CHECKOUT: (id: string) => `/api/members/${id}/checkout`,
  },

  RENTS: {
    BASE: "/api/rents",
    REFRESH_STATUSES: "/api/rents/refresh-statuses",
    MEMBER: (memberId: string) => `/api/rents/member/${memberId}`,
    PAYMENT: (rentId: string) => `/api/rents/${rentId}/payment`,
    PAYMENT_HISTORY: "/api/rents/payments/history",
  },

  EXPENSES: {
    BASE: "/api/expenses",
    TODAY: "/api/expenses/today",
    HISTORY: "/api/expenses/history",
    BY_DATE: (date: string) => `/api/expenses/date/${date}`,
    BY_ID: (id: string) => `/api/expenses/${id}`,
    CATEGORIES: "/api/expenses/categories",
    CATEGORY: (id: string) => `/api/expenses/categories/${id}`,
    PRODUCTS: "/api/expenses/products",
    PRODUCT: (id: string) => `/api/expenses/products/${id}`,
    QUICK_ADD_PRODUCT: "/api/expenses/products/quick-add",
    REQUEST_EDIT: (id: string) => `/api/expenses/${id}/request-edit`,
    APPROVE_EDIT: (id: string) => `/api/expenses/${id}/approve-edit`,
    REJECT_EDIT: (id: string) => `/api/expenses/${id}/reject-edit`,
  },

  WHATSAPP_TEMPLATES: {
    BASE: "/api/whatsapp-templates",
    RESET: "/api/whatsapp-templates/reset",
  },

  PLANS: {
    BASE: "/api/plans",
    MY_SUBSCRIPTION: "/api/plans/my-subscription",
    SELECT: "/api/plans/select",
  },
} as const;
