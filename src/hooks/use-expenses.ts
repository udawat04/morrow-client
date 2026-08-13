import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createExpense, createExpenseCategory, createExpenseProduct, deactivateExpenseCategory, deleteExpense, getExpenseByDate, getExpenseCategories, getExpenseHistory, getExpenseProducts, getTodayExpense, quickAddExpenseProduct, updateExpense, updateExpenseCategory, updateExpenseProduct, requestEditExpense, approveEditExpense, rejectEditExpense } from "../api/expenses.api";
import type { CreateExpenseInput, ExpensePaymentMethod } from "../types/expense.types";

export const expenseKeys = {
  all: ["expenses"] as const,
  today: () => [...expenseKeys.all, "today"] as const,
  history: () => [...expenseKeys.all, "history"] as const,
  date: (date: string) => [...expenseKeys.all, "date", date] as const,
  categories: () => [...expenseKeys.all, "categories"] as const,
  products: () => [...expenseKeys.all, "products"] as const,
};

export function useTodayExpense() { return useQuery({ queryKey: expenseKeys.today(), queryFn: getTodayExpense }); }
export function useExpenseByDate(date: string) { return useQuery({ queryKey: expenseKeys.date(date), queryFn: () => getExpenseByDate(date), enabled: Boolean(date) }); }
export function useExpenseHistory() { return useQuery({ queryKey: expenseKeys.history(), queryFn: getExpenseHistory }); }
export function useExpenseCategories() { return useQuery({ queryKey: expenseKeys.categories(), queryFn: getExpenseCategories }); }
export function useExpenseProducts() { return useQuery({ queryKey: expenseKeys.products(), queryFn: getExpenseProducts }); }

export function useCreateExpense() { const qc = useQueryClient(); return useMutation({ mutationFn: createExpense, onSuccess: () => { void qc.invalidateQueries({ queryKey: expenseKeys.all }); } }); }
export function useUpdateExpense() { const qc = useQueryClient(); return useMutation({ mutationFn: ({ id, input }: { id: string; input: { items?: CreateExpenseInput["items"]; paymentMethod?: ExpensePaymentMethod; note?: string } }) => updateExpense(id, input), onSuccess: () => { void qc.invalidateQueries({ queryKey: expenseKeys.all }); } }); }
export function useDeleteExpense() { const qc = useQueryClient(); return useMutation({ mutationFn: deleteExpense, onSuccess: () => { void qc.invalidateQueries({ queryKey: expenseKeys.all }); } }); }
export function useCreateExpenseCategory() { const qc = useQueryClient(); return useMutation({ mutationFn: createExpenseCategory, onSuccess: () => { void qc.invalidateQueries({ queryKey: expenseKeys.categories() }); } }); }
export function useUpdateExpenseCategory() { const qc = useQueryClient(); return useMutation({ mutationFn: ({ id, input }: { id: string; input: { name?: string; isActive?: boolean } }) => updateExpenseCategory(id, input), onSuccess: () => { void qc.invalidateQueries({ queryKey: expenseKeys.categories() }); } }); }
export function useDeactivateExpenseCategory() { const qc = useQueryClient(); return useMutation({ mutationFn: deactivateExpenseCategory, onSuccess: () => { void qc.invalidateQueries({ queryKey: expenseKeys.categories() }); } }); }
export function useCreateExpenseProduct() { const qc = useQueryClient(); return useMutation({ mutationFn: ({ name, categoryId }: { name: string; categoryId?: string }) => createExpenseProduct(name, categoryId), onSuccess: () => { void qc.invalidateQueries({ queryKey: expenseKeys.products() }); } }); }
export function useQuickAddExpenseProduct() { const qc = useQueryClient(); return useMutation({ mutationFn: quickAddExpenseProduct, onSuccess: () => { void qc.invalidateQueries({ queryKey: expenseKeys.products() }); } }); }
export function useUpdateExpenseProduct() { const qc = useQueryClient(); return useMutation({ mutationFn: ({ id, input }: { id: string; input: { name?: string; categoryId?: string | null; isActive?: boolean } }) => updateExpenseProduct(id, input), onSuccess: () => { void qc.invalidateQueries({ queryKey: expenseKeys.products() }); } }); }

export function useRequestEditExpense() { const qc = useQueryClient(); return useMutation({ mutationFn: requestEditExpense, onSuccess: () => { void qc.invalidateQueries({ queryKey: expenseKeys.all }); } }); }
export function useApproveEditExpense() { const qc = useQueryClient(); return useMutation({ mutationFn: approveEditExpense, onSuccess: () => { void qc.invalidateQueries({ queryKey: expenseKeys.all }); } }); }
export function useRejectEditExpense() { const qc = useQueryClient(); return useMutation({ mutationFn: rejectEditExpense, onSuccess: () => { void qc.invalidateQueries({ queryKey: expenseKeys.all }); } }); }
