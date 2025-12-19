import type { Express } from "express";
import { type Server } from "http";
import bcrypt from "bcryptjs";
import { storage } from "./storage";
import {
  authCredentialsSchema,
  customerPaymentSchema,
  orderSchema,
  staffAttendanceSchema,
  staffSchema,
} from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  app.post("/api/auth/login", async (req, res, next) => {
    try {
      const parsed = authCredentialsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid credentials" });
      }
      const { email, password } = parsed.data;
      const dbUser = (await storage.getUserByEmail(email)) as any;
      if (!dbUser) {
        return res.status(401).json({ message: "User not found" });
      }
      const isValid = await bcrypt.compare(password, dbUser?.password ?? "");
      if (!isValid) {
        return res.status(401).json({ message: "Invalid password" });
      }
      const { password: _pw, ...safeUser } = dbUser;
      res.json({ user: safeUser });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/auth/register", async (req, res, next) => {
    try {
      const registerSchema = z.object({
        email: z.string().email(),
        password: z.string().min(6),
        name: z.string().min(1),
      });
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid request" });
      }
      const { email, password, name } = parsed.data;
      const existing = await storage.getUserByEmail(email);
      if (existing) {
        return res.status(400).json({ message: "User already exists" });
      }
      const user = await storage.createUser({ email, password, name: name || "Owner" });
      res.status(201).json({ user });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/shops", async (req, res, next) => {
    try {
      const ownerId = req.query.ownerId as string;
      if (!ownerId) return res.status(400).json({ message: "ownerId is required" });
      const shops = await storage.getShops(ownerId);
      res.json({ shops });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/shops", async (req, res, next) => {
    try {
      const { name, address, ownerId } = req.body ?? {};
      if (!name || !address || !ownerId) {
        return res.status(400).json({ message: "name, address and ownerId are required" });
      }
      const shop = await storage.createShop({ name, address, ownerId });
      res.status(201).json({ shop });
    } catch (error) {
      next(error);
    }
  });

  app.patch("/api/shops/:id", async (req, res, next) => {
    try {
      const shop = await storage.updateShop(req.params.id, req.body);
      res.json({ shop });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/customers", async (req, res, next) => {
    try {
      const shopId = req.query.shopId as string;
      if (!shopId) return res.status(400).json({ message: "shopId is required" });
      const customers = await storage.getCustomers(shopId);
      res.json({ customers });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/customers/:id", async (req, res, next) => {
    try {
      const customer = await storage.getCustomer(req.params.id);
      if (!customer) return res.status(404).json({ message: "Customer not found" });
      res.json({ customer });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/customers", async (req, res, next) => {
    try {
      const { shopId, name, phone, address, balance } = req.body ?? {};
      if (!shopId || !name) return res.status(400).json({ message: "shopId and name are required" });
      const customer = await storage.createCustomer({ shopId, name, phone, address, balance });
      res.status(201).json({ customer });
    } catch (error) {
      next(error);
    }
  });

  app.patch("/api/customers/:id", async (req, res, next) => {
    try {
      const customer = await storage.updateCustomer(req.params.id, req.body);
      res.json({ customer });
    } catch (error) {
      next(error);
    }
  });

  app.delete("/api/customers/:id", async (req, res, next) => {
    try {
      await storage.deleteCustomer(req.params.id);
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/transactions", async (req, res, next) => {
    try {
      const shopId = req.query.shopId as string;
      const date = req.query.date as string | undefined;
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;
      if (!shopId) return res.status(400).json({ message: "shopId is required" });
      const transactions = await storage.listTransactions(shopId, date, startDate, endDate);
      res.json({ transactions });
    } catch (error) {
      next(error);
    }
  });

  app.delete("/api/transactions/:id", async (req, res, next) => {
    try {
      await storage.deleteTransaction(req.params.id);
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  // Fallback delete for environments that have issues with DELETE requests
  app.post("/api/transactions/:id/delete", async (req, res, next) => {
    try {
      await storage.deleteTransaction(req.params.id);
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/transactions", async (req, res, next) => {
    try {
      const { shopId, date, type, category, amount, description } = req.body ?? {};
      if (!shopId || !date || !type || !category || !amount) {
        return res.status(400).json({ message: "shopId, date, type, category, amount are required" });
      }
      const transaction = await storage.addTransaction({
        shopId,
        date,
        type,
        category,
        amount: Number(amount),
        description,
      });
      res.status(201).json({ transaction });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/milk-entries", async (req, res, next) => {
    try {
      const shopId = req.query.shopId as string;
      const date = req.query.date as string | undefined;
      const month = req.query.month as string | undefined;
      if (!shopId) return res.status(400).json({ message: "shopId is required" });
      const entries = await storage.listMilkEntries(shopId, date, month);
      res.json({ entries });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/milk-entries", async (req, res, next) => {
    try {
      const { shopId, provider, date, timeOfDay, litres, fat, rate } = req.body ?? {};
      if (!shopId || !provider || !date || !timeOfDay || !litres) {
        return res.status(400).json({ message: "Missing required fields" });
      }
      const entry = await storage.addMilkEntry({
        shopId,
        provider,
        date,
        timeOfDay,
        litres: Number(litres),
        fat: fat ? Number(fat) : undefined,
        rate: rate ? Number(rate) : undefined,
      });
      res.status(201).json({ entry });
    } catch (error) {
      next(error);
    }
  });

  app.delete("/api/milk-entries/:id", async (req, res, next) => {
    try {
      await storage.deleteMilkEntry(req.params.id);
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  // Fallback delete for environments that have issues with DELETE requests
  app.post("/api/milk-entries/:id/delete", async (req, res, next) => {
    try {
      await storage.deleteMilkEntry(req.params.id);
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/orders", async (req, res, next) => {
    try {
      const shopId = req.query.shopId as string;
      const date = req.query.date as string | undefined;
      const startDate = req.query.startDate as string | undefined;
      if (!shopId) return res.status(400).json({ message: "shopId is required" });
      const orders = await storage.listOrders(shopId, date, startDate);
      res.json({ orders });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/orders", async (req, res, next) => {
    try {
      const parsed = orderSchema
        .omit({ id: true })
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid order payload" });
      }
      const order = await storage.addOrder(parsed.data as any);
      res.status(201).json({ order });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/orders/:id/delete", async (req, res, next) => {
    try {
      await storage.deleteOrderEntry(req.params.id);
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/staff", async (req, res, next) => {
    try {
      const shopId = req.query.shopId as string;
      const date = req.query.date as string | undefined;
      if (!shopId) return res.status(400).json({ message: "shopId is required" });
      const staff = await storage.listStaff(shopId, date);
      res.json({ staff });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/staff", async (req, res, next) => {
    try {
      const parsed = staffSchema
        .omit({ id: true })
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid staff payload", details: parsed.error });
      }
      const staff = await storage.createStaff(parsed.data as any);
      res.status(201).json({ staff });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/staff/:id/delete", async (req, res, next) => {
    try {
      console.log("[Routes] POST /api/staff/:id/delete Hit, id:", req.params.id);
      await storage.deleteStaff(req.params.id);
      res.status(200).json({ success: true, message: "Staff deleted successfully" });
    } catch (error) {
      console.error("[Routes] POST /api/staff/:id/delete Error:", error);
      next(error);
    }
  });

  app.patch("/api/staff/:id", async (req, res, next) => {
    try {
      console.log("[Routes] PATCH /api/staff/:id Hit, id:", req.params.id);
      const parsed = staffSchema
        .omit({ id: true, shopId: true })
        .partial()
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid staff update payload" });
      }
      const staff = await storage.updateStaff(req.params.id, parsed.data);
      res.json({ staff });
    } catch (error) {
      next(error);
    }
  });

  app.delete("/api/staff/:id", async (req, res, next) => {
    try {
      console.log("[Routes] DELETE /api/staff/:id Hit, id:", req.params.id);
      await storage.deleteStaff(req.params.id);
      res.status(200).json({ success: true, message: "Staff deleted successfully" });
    } catch (error) {
      console.error("[Routes] DELETE /api/staff/:id Error:", error);
      next(error);
    }
  });

  app.get("/api/staff-attendance", async (req, res, next) => {
    try {
      const shopId = req.query.shopId as string;
      const month = req.query.month as string | undefined;
      const staffId = req.query.staffId as string | undefined;
      if (!shopId) return res.status(400).json({ message: "shopId is required" });
      const entries = await storage.listStaffAttendance(shopId, month, staffId);
      res.json({ entries });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/staff-attendance", async (req, res, next) => {
    try {
      console.log("[StaffAttendance] Received Payload:", JSON.stringify(req.body));
      const parsed = staffAttendanceSchema.safeParse(req.body);
      if (!parsed.success) {
        const errorDetails = parsed.error.format();
        console.error("[StaffAttendance] Validation Error:", JSON.stringify(errorDetails));
        return res.status(400).json({
          message: "Invalid attendance payload",
          details: errorDetails,
          received: req.body
        });
      }
      const data = parsed.data;
      // Ensure we don't pass 'id' to storage if it's there
      const { id: _id, ...storageData } = data;
      const entry = await storage.setStaffAttendance(storageData as any);
      res.status(201).json({ entry });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/customers/:id/payments", async (req, res, next) => {
    try {
      const payments = await storage.listCustomerPayments(req.params.id);
      res.json({ payments });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/customers/:id/payments", async (req, res, next) => {
    try {
      const parsed = customerPaymentSchema
        .omit({ id: true, customerId: true })
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid payment payload" });
      }
      const payment = await storage.addCustomerPayment({
        ...parsed.data,
        customerId: req.params.id,
      } as any);
      res.status(201).json({ payment });
    } catch (error) {
      next(error);
    }
  });

  return httpServer;
}
