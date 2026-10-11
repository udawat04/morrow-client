import type { Room } from "./room.types";
import type { LocalImage } from "./auth.types";

export type MemberStayType = "DAYS" | "MONTHS" | "UNTIL_CHECKOUT";
export type MemberStatus = "ACTIVE" | "CHECKED_OUT";
export type MemberOccupationType = "JOB" | "COLLEGE" | "OTHER";

export interface JobDetails {
  companyName?: string;
  jobType?: string;
  address?: string;
}

export interface CollegeDetails {
  collegeName?: string;
  address?: string;
  degree?: string;
}

export interface Member {
  _id: string;
  tenantId: string;
  name: string;
  email?: string;
  phone: string;
  whatsappNumber: string;
  address: string;
  roomId: string;
  room?: Room;
  rentAmount: number;
  securityDepositAmount?: number;
  securityDepositStatus?: "PENDING" | "PAID";
  securityDepositPaidDate?: string;
  securityDepositPaymentMethod?: "CASH" | "UPI";
  securityDepositPaymentNote?: string;
  photo?: string;
  photoPublicId?: string;
  dateOfBirth?: string;
  aadhaarNumber?: string;
  aadhaarCardPhoto?: string;
  aadhaarCardPhotoPublicId?: string;
  aadhaarCardFrontPhoto?: string;
  aadhaarCardFrontPhotoPublicId?: string;
  aadhaarCardBackPhoto?: string;
  aadhaarCardBackPhotoPublicId?: string;
  occupationType: MemberOccupationType;
  jobDetails?: JobDetails;
  collegeDetails?: CollegeDetails;
  stayType: MemberStayType;
  stayDays?: number;
  stayMonths?: number;
  joiningDate: string;
  monthStartDate: string;
  monthEndDate: string;
  status: MemberStatus;
  checkedOutAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MemberFormInput {
  name: string;
  email?: string;
  phone: string;
  whatsappNumber: string;
  address: string;
  roomId: string;
  rentAmount: number;
  securityDepositAmount?: number;
  securityDepositStatus?: "PENDING" | "PAID";
  dateOfBirth?: Date;
  aadhaarNumber?: string;
  occupationType: MemberOccupationType;
  jobDetails?: JobDetails;
  collegeDetails?: CollegeDetails;
  stayType: MemberStayType;
  stayDays?: number;
  stayMonths?: number;
  joiningDate: Date;
  monthStartDate: Date;
  photo?: LocalImage;
  aadhaarCardPhoto?: LocalImage;
  aadhaarCardFrontPhoto?: LocalImage;
  aadhaarCardBackPhoto?: LocalImage;
}

export interface PaySecurityDepositInput {
  amount?: number;
  paymentMethod: "CASH" | "UPI";
  paymentDate?: Date | string;
  note?: string;
}
