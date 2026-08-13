export type ExpensePaymentMethod = "CASH" | "UPI";

export interface ExpenseItem {
  _id?: string;
  productName: string;
  categoryId?: string;
  categoryName?: string;
  price: number;
  paymentMethod: ExpensePaymentMethod;
}

export interface Expense {
  _id: string;
  tenantId: string;
  expenseDate: string;
  items: ExpenseItem[];
  paymentMethod?: ExpensePaymentMethod;
  editRequestStatus?: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
  totalAmount: number;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseCategory {
  _id: string;
  tenantId: string;
  name: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseProduct {
  _id: string;
  tenantId: string;
  name: string;
  categoryId?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateExpenseInput {
  expenseDate: Date;
  items: ExpenseItem[];
  paymentMethod?: ExpensePaymentMethod;
  note?: string;
}
