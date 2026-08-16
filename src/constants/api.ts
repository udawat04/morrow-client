export const API = {
  HEALTH: "/health",

  AUTH: {
    SIGNUP: "/api/auth/signup",
    LOGIN: "/api/auth/login",
    ME: "/api/auth/me",
    REFRESH: "/api/auth/refresh",
    LOGOUT: "/api/auth/logout",
    FORGOT_PASSWORD: "/api/auth/forgot-password",
    RESET_PASSWORD: "/api/auth/reset-password",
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
} as const;
