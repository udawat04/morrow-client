import { apiClient } from "./client";
import { API } from "../constants/api";
import type { ApiResponse } from "../types/api.types";
import type { CreateExpenseInput, Expense, ExpenseCategory, ExpenseProduct } from "../types/expense.types";

export async function getTodayExpense(): Promise<Expense | null> {
  const response = await apiClient.get<ApiResponse<Expense | null>>(API.EXPENSES.TODAY);
  return response.data.data;
}

export async function getExpenseByDate(date: string): Promise<Expense | null> {
  const response = await apiClient.get<ApiResponse<Expense | null>>(API.EXPENSES.BY_DATE(date));
  return response.data.data;
}

export async function getExpenseHistory(): Promise<Expense[]> {
  const response = await apiClient.get<ApiResponse<Expense[]>>(API.EXPENSES.HISTORY);
  return response.data.data;
}

export async function createExpense(input: CreateExpenseInput): Promise<Expense> {
  const response = await apiClient.post<ApiResponse<Expense>>(API.EXPENSES.BASE, {
    ...input,
    expenseDate: input.expenseDate.toISOString(),
  });
  return response.data.data;
}

export async function updateExpense(id: string, input: Partial<Omit<CreateExpenseInput, "expenseDate">>): Promise<Expense> {
  const response = await apiClient.patch<ApiResponse<Expense>>(API.EXPENSES.BY_ID(id), input);
  return response.data.data;
}

export async function deleteExpense(id: string): Promise<Expense> {
  const response = await apiClient.delete<ApiResponse<Expense>>(API.EXPENSES.BY_ID(id));
  return response.data.data;
}

export async function getExpenseCategories(): Promise<ExpenseCategory[]> {
  const response = await apiClient.get<ApiResponse<ExpenseCategory[]>>(API.EXPENSES.CATEGORIES);
  return response.data.data;
}

export async function createExpenseCategory(name: string): Promise<ExpenseCategory> {
  const response = await apiClient.post<ApiResponse<ExpenseCategory>>(API.EXPENSES.CATEGORIES, { name });
  return response.data.data;
}

export async function updateExpenseCategory(id: string, input: { name?: string; isActive?: boolean }): Promise<ExpenseCategory> {
  const response = await apiClient.patch<ApiResponse<ExpenseCategory>>(API.EXPENSES.CATEGORY(id), input);
  return response.data.data;
}

export async function deactivateExpenseCategory(id: string): Promise<ExpenseCategory> {
  const response = await apiClient.delete<ApiResponse<ExpenseCategory>>(API.EXPENSES.CATEGORY(id));
  return response.data.data;
}

export async function getExpenseProducts(): Promise<ExpenseProduct[]> {
  const response = await apiClient.get<ApiResponse<ExpenseProduct[]>>(API.EXPENSES.PRODUCTS);
  return response.data.data;
}

export async function createExpenseProduct(name: string, categoryId?: string): Promise<ExpenseProduct> {
  const response = await apiClient.post<ApiResponse<ExpenseProduct>>(API.EXPENSES.PRODUCTS, { name, categoryId });
  return response.data.data;
}

export async function quickAddExpenseProduct(name: string): Promise<ExpenseProduct> {
  const response = await apiClient.post<ApiResponse<ExpenseProduct>>(API.EXPENSES.QUICK_ADD_PRODUCT, { name });
  return response.data.data;
}

export async function updateExpenseProduct(id: string, input: { name?: string; categoryId?: string | null; isActive?: boolean }): Promise<ExpenseProduct> {
  const response = await apiClient.patch<ApiResponse<ExpenseProduct>>(API.EXPENSES.PRODUCT(id), input);
  return response.data.data;
}

export async function deleteExpenseProduct(id: string): Promise<ExpenseProduct> {
  const response = await apiClient.delete<ApiResponse<ExpenseProduct>>(API.EXPENSES.PRODUCT(id));
  return response.data.data;
}

export async function requestEditExpense(id: string): Promise<Expense> {
  const response = await apiClient.post<ApiResponse<Expense>>(API.EXPENSES.REQUEST_EDIT(id));
  return response.data.data;
}

export async function approveEditExpense(id: string): Promise<Expense> {
  const response = await apiClient.post<ApiResponse<Expense>>(API.EXPENSES.APPROVE_EDIT(id));
  return response.data.data;
}

export async function rejectEditExpense(id: string): Promise<Expense> {
  const response = await apiClient.post<ApiResponse<Expense>>(API.EXPENSES.REJECT_EDIT(id));
  return response.data.data;
}
