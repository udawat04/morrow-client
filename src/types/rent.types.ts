export type RentStatus = "PENDING" | "PARTIAL" | "PAID" | "OVERDUE";
export type PaymentMethod = "CASH" | "UPI";

export interface RentPayment {
  _id?: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentDate: string;
  paymentProof?: string;
  note?: string;
}

export interface Rent {
  _id: string;
  tenantId: string;
  memberId: string;
  member?: {
    _id: string;
    name: string;
    phone?: string;
    whatsappNumber?: string;
    roomId?: string;
  };
  billingPeriodStart: string;
  billingPeriodEnd: string;
  rentAmount: number;
  paidAmount: number;
  remainingAmount: number;
  status: RentStatus;
  payments: RentPayment[];
  lastReminderAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AddRentPaymentInput {
  amount: number;
  paymentMethod: PaymentMethod;
  paymentDate?: Date;
  paymentProof?: string;
  note?: string;
}

export interface PaymentLog {
  _id: string;
  tenantId: string;
  memberId: {
    _id: string;
    name: string;
    photo?: string;
  };
  rentId: {
    _id: string;
    billingPeriodStart: string;
    billingPeriodEnd: string;
  };
  amount: number;
  paymentMethod: PaymentMethod;
  paymentDate: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}
