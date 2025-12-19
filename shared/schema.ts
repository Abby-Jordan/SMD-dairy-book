import { z } from "zod";

export const authCredentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const userSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
});

export const shopSchema = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string(),
  ownerId: z.string(),
});

export const customerSchema = z.object({
  id: z.string(),
  shopId: z.string(),
  name: z.string(),
  phone: z.string().optional(),
  address: z.string().optional(),
  balance: z.number(),
});

export const transactionSchema = z.object({
  id: z.string(),
  shopId: z.string(),
  date: z.string(),
  type: z.enum(["INCOME", "OUTCOME"]),
  category: z.string(),
  amount: z.number(),
  description: z.string().optional(),
});

export const milkEntrySchema = z.object({
  id: z.string(),
  shopId: z.string(),
  provider: z.string(),
  date: z.string(),
  timeOfDay: z.string(),
  litres: z.number(),
  fat: z.number().optional(),
  rate: z.number().optional(),
});

export const orderSchema = z.object({
  id: z.string(),
  shopId: z.string(),
  date: z.string(),
  customerName: z.string().optional(),
  description: z.string().optional(),
  quantity: z.number(),
  price: z.number(),
});

export const staffSchema = z.object({
  id: z.string(),
  shopId: z.string(),
  name: z.string(),
  role: z.string().optional(),
  dailyRate: z.number(),
  createdDate: z.string(),
  deletedDate: z.string().optional().nullable(),
});

export const staffAttendanceSchema = z.object({
  id: z.string().optional(),
  staffId: z.string(),
  date: z.string(),
  status: z.enum(["PRESENT", "ABSENT"]),
});

export const customerPaymentSchema = z.object({
  id: z.string(),
  customerId: z.string(),
  date: z.string(),
  amount: z.number(),
  kind: z.enum(["PENDING", "PAID"]),
  note: z.string().optional(),
});

export type User = z.infer<typeof userSchema>;
export type Shop = z.infer<typeof shopSchema>;
export type Customer = z.infer<typeof customerSchema>;
export type Transaction = z.infer<typeof transactionSchema>;
export type MilkEntry = z.infer<typeof milkEntrySchema>;
export type Order = z.infer<typeof orderSchema>;
export type Staff = z.infer<typeof staffSchema>;
export type StaffAttendance = z.infer<typeof staffAttendanceSchema>;
export type CustomerPayment = z.infer<typeof customerPaymentSchema>;
export type AuthCredentials = z.infer<typeof authCredentialsSchema>;
