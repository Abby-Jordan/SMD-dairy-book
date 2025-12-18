import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { db, initDb } from "./db";
import type {
  AuthCredentials,
  Customer,
  CustomerPayment,
  MilkEntry,
  Order,
  Shop,
  Transaction,
  User,
  Staff,
  StaffAttendance,
} from "@shared/schema";

initDb();

export interface IStorage {
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: AuthCredentials & { name: string }): Promise<User>;
  getShops(ownerId: string): Promise<Shop[]>;
  createShop(data: Omit<Shop, "id">): Promise<Shop>;
  getCustomers(shopId: string): Promise<Customer[]>;
  getCustomer(id: string): Promise<Customer | undefined>;
  createCustomer(data: Omit<Customer, "id" | "balance"> & { balance?: number }): Promise<Customer>;
  updateCustomer(id: string, data: Partial<Omit<Customer, "id" | "shopId">>): Promise<Customer>;
  deleteCustomer(id: string): Promise<void>;
  listTransactions(shopId: string, date?: string): Promise<Transaction[]>;
  addTransaction(data: Omit<Transaction, "id">): Promise<Transaction>;
  listMilkEntries(shopId: string, date?: string): Promise<MilkEntry[]>;
  addMilkEntry(data: Omit<MilkEntry, "id">): Promise<MilkEntry>;
  deleteTransaction(id: string): Promise<void>;
  deleteMilkEntry(id: string): Promise<void>;
  deleteOrderEntry(id: string): Promise<void>;
  listOrders(shopId: string, date?: string): Promise<Order[]>;
  addOrder(data: Omit<Order, "id">): Promise<Order>;
  listStaff(shopId: string): Promise<Staff[]>;
  createStaff(data: Omit<Staff, "id">): Promise<Staff>;
  listStaffAttendance(shopId: string, month?: string, staffId?: string): Promise<StaffAttendance[]>;
  setStaffAttendance(data: Omit<StaffAttendance, "id">): Promise<StaffAttendance>;
  listCustomerPayments(customerId: string): Promise<CustomerPayment[]>;
  addCustomerPayment(data: Omit<CustomerPayment, "id">): Promise<CustomerPayment>;
}

export class SqliteStorage implements IStorage {
  constructor() {
    this.seedIfEmpty();
  }

  private seedIfEmpty() {
    const existing = db.prepare("SELECT COUNT(*) as count FROM users").get() as {
      count: number;
    };

    if (existing.count === 0) {
      const defaultUser = {
        id: randomUUID(),
        email: "owner@dairybook.com",
        name: "Mukesh Patel",
        password: bcrypt.hashSync("password", 10),
      };

      db.prepare(
        "INSERT INTO users (id, email, name, password) VALUES (@id, @email, @name, @password)",
      ).run(defaultUser);

      const shopId = randomUUID();
      db.prepare(
        "INSERT INTO shops (id, name, address, owner_id) VALUES (?, ?, ?, ?)",
      ).run(shopId, "Gokul Dairy - Main Branch", "123 Market Road, Surat", defaultUser.id);

      const customers = [
        {
          id: randomUUID(),
          shop_id: shopId,
          name: "Rahul Sharma",
          phone: "9876543210",
          address: "Block A, 101",
          balance: 1500,
        },
        {
          id: randomUUID(),
          shop_id: shopId,
          name: "Priya Singh",
          phone: "9876543211",
          address: "Block B, 202",
          balance: 0,
        },
        {
          id: randomUUID(),
          shop_id: shopId,
          name: "Amit Verma",
          phone: "9876543212",
          address: "Near Temple",
          balance: 450,
        },
      ];

      const stmt = db.prepare(
        "INSERT INTO customers (id, shop_id, name, phone, address, balance) VALUES (@id, @shop_id, @name, @phone, @address, @balance)",
      );
      customers.forEach((c) => stmt.run(c));
    }
  }

  async getUserByEmail(email: string) {
    const row = db
      .prepare("SELECT id, email, name, password FROM users WHERE email = ?")
      .get(email);
    if (!row) return undefined;
    return row as User & { password?: string };
  }

  async createUser(user: AuthCredentials & { name: string }) {
    const id = randomUUID();
    const passwordHash = bcrypt.hashSync(user.password, 10);
    db.prepare(
      "INSERT INTO users (id, email, name, password) VALUES (?, ?, ?, ?)",
    ).run(id, user.email, user.name, passwordHash);
    return { id, email: user.email, name: user.name };
  }

  async getShops(ownerId: string) {
    return db
      .prepare(
        "SELECT id, name, address, owner_id as ownerId FROM shops WHERE owner_id = ? ORDER BY created_at DESC",
      )
      .all(ownerId) as Shop[];
  }

  async createShop(data: Omit<Shop, "id">) {
    const id = randomUUID();
    db.prepare(
      "INSERT INTO shops (id, name, address, owner_id) VALUES (?, ?, ?, ?)",
    ).run(id, data.name, data.address, data.ownerId);
    return { ...data, id };
  }

  async getCustomers(shopId: string) {
    return db
      .prepare(
        "SELECT id, shop_id as shopId, name, phone, address, balance FROM customers WHERE shop_id = ? ORDER BY created_at DESC",
      )
      .all(shopId) as Customer[];
  }

  async getCustomer(id: string) {
    const row = db
      .prepare(
        "SELECT id, shop_id as shopId, name, phone, address, balance FROM customers WHERE id = ?",
      )
      .get(id);
    return row as Customer | undefined;
  }

  async createCustomer(
    data: Omit<Customer, "id" | "balance"> & { balance?: number },
  ) {
    const id = randomUUID();
    const balance = data.balance ?? 0;
    db.prepare(
      "INSERT INTO customers (id, shop_id, name, phone, address, balance) VALUES (?, ?, ?, ?, ?, ?)",
    ).run(id, data.shopId, data.name, data.phone, data.address, balance);
    return { ...data, id, balance };
  }

  async updateCustomer(id: string, data: Partial<Omit<Customer, "id" | "shopId">>) {
    const fields = Object.keys(data);
    if (fields.length === 0) {
      const existing = await this.getCustomer(id);
      if (!existing) throw new Error("Customer not found");
      return existing;
    }

    const setClause = fields.map((f) => `${f === "balance" ? "balance" : f.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`)} = ?`).join(", ");
    const values = fields.map((f) => (data as any)[f]);

    db.prepare(`UPDATE customers SET ${setClause} WHERE id = ?`).run(...values, id);

    const updated = await this.getCustomer(id);
    if (!updated) throw new Error("Customer not found after update");
    return updated;
  }

  async deleteCustomer(id: string) {
    db.prepare("DELETE FROM customer_payments WHERE customer_id = ?").run(id);
    db.prepare("DELETE FROM customers WHERE id = ?").run(id);
  }

  async listTransactions(shopId: string, date?: string) {
    if (date) {
      return db
        .prepare(
          "SELECT id, shop_id as shopId, date, type, category, amount, description FROM transactions WHERE shop_id = ? AND date = ? ORDER BY created_at DESC",
        )
        .all(shopId, date) as Transaction[];
    }
    return db
      .prepare(
        "SELECT id, shop_id as shopId, date, type, category, amount, description FROM transactions WHERE shop_id = ? ORDER BY date DESC",
      )
      .all(shopId) as Transaction[];
  }

  async addTransaction(data: Omit<Transaction, "id">) {
    const id = randomUUID();
    db.prepare(
      "INSERT INTO transactions (id, shop_id, date, type, category, amount, description) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).run(
      id,
      data.shopId,
      data.date,
      data.type,
      data.category,
      data.amount,
      data.description ?? "",
    );
    return { ...data, id };
  }

  async listMilkEntries(shopId: string, date?: string) {
    if (date) {
      return db
        .prepare(
          "SELECT id, shop_id as shopId, provider, date, time_of_day as timeOfDay, litres, fat, rate FROM milk_entries WHERE shop_id = ? AND date = ? ORDER BY created_at DESC",
        )
        .all(shopId, date) as MilkEntry[];
    }
    return db
      .prepare(
        "SELECT id, shop_id as shopId, provider, date, time_of_day as timeOfDay, litres, fat, rate FROM milk_entries WHERE shop_id = ? ORDER BY created_at DESC",
      )
      .all(shopId) as MilkEntry[];
  }

  async addMilkEntry(data: Omit<MilkEntry, "id">) {
    const id = randomUUID();
    db.prepare(
      "INSERT INTO milk_entries (id, shop_id, provider, date, time_of_day, litres, fat, rate) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    ).run(
      id,
      data.shopId,
      data.provider,
      data.date,
      data.timeOfDay,
      data.litres,
      data.fat ?? null,
      data.rate ?? null,
    );
    return { ...data, id };
  }

  async deleteTransaction(id: string) {
    db.prepare("DELETE FROM transactions WHERE id = ?").run(id);
  }

  async deleteMilkEntry(id: string) {
    db.prepare("DELETE FROM milk_entries WHERE id = ?").run(id);
  }

  async deleteOrderEntry(id: string) {
    db.prepare("DELETE FROM orders WHERE id = ?").run(id)
  }

  async listOrders(shopId: string, date?: string, startDate?: string) {
    if (date) {
      return db
        .prepare(
          "SELECT id, shop_id as shopId, date, customer_name as customerName, description, quantity, price FROM orders WHERE shop_id = ? AND date = ? ORDER BY created_at DESC",
        )
        .all(shopId, date) as Order[];
    }

    if (startDate) {
      return db
        .prepare(
          "SELECT id, shop_id as shopId, date, customer_name as customerName, description, quantity, price FROM orders WHERE shop_id = ? AND date >= ? ORDER BY date ASC, created_at DESC",
        )
        .all(shopId, startDate) as Order[];
    }

    const today = new Date().toISOString().split('T')[0];
    return db
      .prepare(
        "SELECT id, shop_id as shopId, date, customer_name as customerName, description, quantity, price FROM orders WHERE shop_id = ? AND date >= ? ORDER BY date ASC, created_at DESC",
      )
      .all(shopId, today) as Order[];
  }

  async addOrder(data: Omit<Order, "id">) {
    const id = randomUUID();
    db.prepare(
      "INSERT INTO orders (id, shop_id, date, customer_name, description, quantity, price) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).run(
      id,
      data.shopId,
      data.date,
      data.customerName ?? null,
      data.description ?? null,
      data.quantity,
      data.price,
    );
    return { ...data, id };
  }

  async listStaff(shopId: string) {
    return db
      .prepare(
        "SELECT id, shop_id as shopId, name, role, daily_rate as dailyRate FROM staff WHERE shop_id = ? ORDER BY created_at DESC",
      )
      .all(shopId) as Staff[];
  }

  async createStaff(data: Omit<Staff, "id">) {
    const id = randomUUID();
    db.prepare(
      "INSERT INTO staff (id, shop_id, name, role, daily_rate) VALUES (?, ?, ?, ?, ?)",
    ).run(id, data.shopId, data.name, data.role ?? null, data.dailyRate);
    return { ...data, id };
  }

  async listStaffAttendance(shopId: string, month?: string, staffId?: string) {
    const params: any[] = [];
    let query =
      "SELECT sa.id, sa.staff_id as staffId, sa.date, sa.status FROM staff_attendance sa JOIN staff s ON sa.staff_id = s.id WHERE s.shop_id = ?";
    params.push(shopId);
    if (month) {
      query += " AND substr(sa.date, 1, 7) = ?";
      params.push(month);
    }
    if (staffId) {
      query += " AND sa.staff_id = ?";
      params.push(staffId);
    }
    query += " ORDER BY sa.date DESC";
    return db.prepare(query).all(...params) as StaffAttendance[];
  }

  async setStaffAttendance(data: Omit<StaffAttendance, "id">) {
    const existing = db
      .prepare(
        "SELECT id FROM staff_attendance WHERE staff_id = ? AND date = ?",
      )
      .get(data.staffId, data.date) as { id: string } | undefined;
    if (existing) {
      db.prepare("UPDATE staff_attendance SET status = ? WHERE id = ?").run(
        data.status,
        existing.id,
      );
      return { ...data, id: existing.id };
    }
    const id = randomUUID();
    db.prepare(
      "INSERT INTO staff_attendance (id, staff_id, date, status) VALUES (?, ?, ?, ?)",
    ).run(id, data.staffId, data.date, data.status);
    return { ...data, id };
  }

  async listCustomerPayments(customerId: string) {
    return db
      .prepare(
        "SELECT id, customer_id as customerId, date, amount, kind, note FROM customer_payments WHERE customer_id = ? ORDER BY date DESC, created_at DESC",
      )
      .all(customerId) as CustomerPayment[];
  }

  async addCustomerPayment(data: Omit<CustomerPayment, "id">) {
    const id = randomUUID();
    db.prepare(
      "INSERT INTO customer_payments (id, customer_id, date, amount, kind, note) VALUES (?, ?, ?, ?, ?, ?)",
    ).run(
      id,
      data.customerId,
      data.date,
      data.amount,
      data.kind,
      data.note ?? null,
    );

    // Update customer balance: PENDING increases balance, PAID decreases
    const sign = data.kind === "PENDING" ? +1 : -1;
    db.prepare(
      "UPDATE customers SET balance = balance + ? WHERE id = ?",
    ).run(sign * data.amount, data.customerId);

    return { ...data, id };
  }
}

export const storage = new SqliteStorage();
