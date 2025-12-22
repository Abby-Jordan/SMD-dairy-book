import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { getDb, initDb } from "./db";
import { db as pgDb } from "./db_pg";
import { eq, like, desc, and, sql, gte, lte } from "drizzle-orm";
import {
  users,
  shops,
  customers,
  transactions,
  milkEntries,
  orders,
  staff,
  staffAttendance,
  customerPayments,
} from "./schema";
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
  StaffAttendance as StaffAttendanceType,
} from "@shared/schema";

// Initialize SQLite DB if not using Postgres
if (!process.env.DATABASE_URL) {
  initDb();
}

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
  listTransactions(shopId: string, date?: string, startDate?: string, endDate?: string): Promise<Transaction[]>;
  addTransaction(data: Omit<Transaction, "id">): Promise<Transaction>;
  listMilkEntries(shopId: string, date?: string, month?: string): Promise<MilkEntry[]>;
  addMilkEntry(data: Omit<MilkEntry, "id">): Promise<MilkEntry>;
  deleteTransaction(id: string): Promise<void>;
  deleteMilkEntry(id: string): Promise<void>;
  deleteOrderEntry(id: string): Promise<void>;
  listOrders(shopId: string, date?: string, startDate?: string): Promise<Order[]>;
  addOrder(data: Omit<Order, "id">): Promise<Order>;
  listStaff(shopId: string, date?: string): Promise<Staff[]>;
  createStaff(data: Omit<Staff, "id">): Promise<Staff>;
  updateStaff(id: string, data: Partial<Omit<Staff, "id" | "shopId">>): Promise<Staff>;
  deleteStaff(id: string): Promise<void>;
  listStaffAttendance(shopId: string, month?: string, staffId?: string): Promise<StaffAttendanceType[]>;
  setStaffAttendance(data: Omit<StaffAttendanceType, "id">): Promise<StaffAttendanceType>;
  listCustomerPayments(customerId: string): Promise<CustomerPayment[]>;
  addCustomerPayment(data: Omit<CustomerPayment, "id">): Promise<CustomerPayment>;
  updateShop(id: string, data: Partial<Omit<Shop, "id" | "ownerId">>): Promise<Shop>;
}

export class PostgresStorage implements IStorage {
  async getUserByEmail(email: string) {
    const [user] = await pgDb.select().from(users).where(eq(users.email, email));
    return user as User;
  }

  async createUser(user: AuthCredentials & { name: string }) {
    const id = randomUUID();
    const passwordHash = bcrypt.hashSync(user.password, 10);
    const [newUser] = await pgDb
      .insert(users)
      .values({
        id,
        email: user.email,
        name: user.name,
        password: passwordHash,
      })
      .returning();
    return newUser as User;
  }

  async getShops(ownerId: string) {
    return pgDb
      .select()
      .from(shops)
      .where(eq(shops.ownerId, ownerId))
      .orderBy(desc(shops.createdAt)) as Promise<Shop[]>;
  }

  async createShop(data: Omit<Shop, "id">) {
    const id = randomUUID();
    const [shop] = await pgDb
      .insert(shops)
      .values({ ...data, id })
      .returning();
    return shop as Shop;
  }

  async updateShop(id: string, data: Partial<Omit<Shop, "id" | "ownerId">>) {
    const [shop] = await pgDb
      .update(shops)
      .set(data)
      .where(eq(shops.id, id))
      .returning();
    if (!shop) throw new Error("Shop not found");
    return shop as Shop;
  }

  async getCustomers(shopId: string) {
    return pgDb
      .select()
      .from(customers)
      .where(eq(customers.shopId, shopId))
      .orderBy(desc(customers.createdAt)) as Promise<Customer[]>;
  }

  async getCustomer(id: string) {
    const [customer] = await pgDb
      .select()
      .from(customers)
      .where(eq(customers.id, id));
    return customer as Customer;
  }

  async createCustomer(
    data: Omit<Customer, "id" | "balance"> & { balance?: number },
  ) {
    const id = randomUUID();
    const [customer] = await pgDb
      .insert(customers)
      .values({ ...data, id, balance: data.balance ?? 0 })
      .returning();
    return customer as Customer;
  }

  async updateCustomer(id: string, data: Partial<Omit<Customer, "id" | "shopId">>) {
    const [customer] = await pgDb
      .update(customers)
      .set(data)
      .where(eq(customers.id, id))
      .returning();
    if (!customer) throw new Error("Customer not found");
    return customer as Customer;
  }

  async deleteCustomer(id: string) {
    await pgDb.delete(customerPayments).where(eq(customerPayments.customerId, id));
    await pgDb.delete(customers).where(eq(customers.id, id));
  }

  async listTransactions(shopId: string, date?: string, startDate?: string, endDate?: string) {
    let conditions = eq(transactions.shopId, shopId);
    if (date) {
      conditions = and(conditions, eq(transactions.date, date))!;
    } else if (startDate && endDate) {
      conditions = and(conditions, and(gte(transactions.date, startDate), lte(transactions.date, endDate)))!;
    }

    return pgDb
      .select()
      .from(transactions)
      .where(conditions)
      .orderBy(desc(transactions.date), desc(transactions.createdAt)) as Promise<Transaction[]>;
  }

  async addTransaction(data: Omit<Transaction, "id">) {
    const id = randomUUID();
    const [transaction] = await pgDb
      .insert(transactions)
      .values({
        ...data,
        id,
        description: data.description ?? "",
      })
      .returning();
    return transaction as Transaction;
  }

  async listMilkEntries(shopId: string, date?: string, month?: string) {
    let conditions = eq(milkEntries.shopId, shopId);
    if (date) {
      conditions = and(conditions, eq(milkEntries.date, date))!;
    } else if (month) {
      conditions = and(conditions, like(milkEntries.date, `${month}%`))!;
    } else {
      return [];
    }

    return pgDb
      .select()
      .from(milkEntries)
      .where(conditions)
      .orderBy(sql`${milkEntries.date} ASC`, desc(milkEntries.createdAt)) as Promise<MilkEntry[]>;
  }

  async addMilkEntry(data: Omit<MilkEntry, "id">) {
    const id = randomUUID();
    const [entry] = await pgDb
      .insert(milkEntries)
      .values({
        ...data,
        id,
        fat: data.fat ?? null,
        rate: data.rate ?? null,
      })
      .returning();
    return entry as MilkEntry;
  }

  async deleteTransaction(id: string) {
    await pgDb.delete(transactions).where(eq(transactions.id, id));
  }

  async deleteMilkEntry(id: string) {
    await pgDb.delete(milkEntries).where(eq(milkEntries.id, id));
  }

  async deleteOrderEntry(id: string) {
    await pgDb.delete(orders).where(eq(orders.id, id));
  }

  async listOrders(shopId: string, date?: string, startDate?: string) {
    let conditions = eq(orders.shopId, shopId);
    if (date) {
      conditions = and(conditions, eq(orders.date, date))!;
    } else if (startDate) {
      conditions = and(conditions, gte(orders.date, startDate))!;
    } else {
      const today = new Date().toISOString().split('T')[0];
      conditions = and(conditions, gte(orders.date, today))!;
    }

    return pgDb
      .select()
      .from(orders)
      .where(conditions)
      .orderBy(sql`${orders.date} ASC`, desc(orders.createdAt)) as Promise<Order[]>;
  }

  async addOrder(data: Omit<Order, "id">) {
    const id = randomUUID();
    const [order] = await pgDb
      .insert(orders)
      .values({
        ...data,
        id,
        customerName: data.customerName ?? null,
        description: data.description ?? null,
      })
      .returning();
    return order as Order;
  }

  async listStaff(shopId: string, date?: string) {
    if (!date) {
      return pgDb
        .select()
        .from(staff)
        .where(and(eq(staff.shopId, shopId), sql`${staff.deletedDate} IS NULL`))
        .orderBy(sql`${staff.name} ASC`) as Promise<Staff[]>;
    }

    const staffList = await pgDb
      .select()
      .from(staff)
      .where(
        and(
          eq(staff.shopId, shopId),
          lte(staff.createdDate, date),
          sql`(${staff.deletedDate} IS NULL OR ${staff.deletedDate} > ${date})`
        )
      )
      .orderBy(sql`${staff.name} ASC`) as Staff[];

    // Enrich with status
    const staffWithStatus = await Promise.all(staffList.map(async (s) => {
      const [attendance] = await pgDb
        .select()
        .from(staffAttendance)
        .where(and(eq(staffAttendance.staffId, s.id), lte(staffAttendance.date, date)))
        .orderBy(desc(staffAttendance.date))
        .limit(1);

      return {
        ...s,
        status: attendance ? attendance.status : "PRESENT"
      };
    }));

    return staffWithStatus as Staff[];
  }

  async createStaff(data: Omit<Staff, "id">) {
    const id = randomUUID();
    const [newStaff] = await pgDb
      .insert(staff)
      .values({
        ...data,
        id,
        role: data.role ?? null,
      })
      .returning();
    return newStaff as Staff;
  }

  async updateStaff(id: string, data: Partial<Omit<Staff, "id" | "shopId">>) {
    const [updated] = await pgDb
      .update(staff)
      .set(data)
      .where(eq(staff.id, id))
      .returning();
    if (!updated) throw new Error("Staff not found");
    return updated as Staff;
  }

  async deleteStaff(id: string) {
    const today = new Date().toISOString().split('T')[0];
    await pgDb
      .update(staff)
      .set({ deletedDate: today })
      .where(eq(staff.id, id));
  }

  async listStaffAttendance(shopId: string, month?: string, staffId?: string) {
    const conditions = [eq(staff.shopId, shopId)];

    if (month) {
      conditions.push(like(staffAttendance.date, `${month}%`));
    }
    if (staffId) {
      conditions.push(eq(staffAttendance.staffId, staffId));
    }

    return pgDb
      .select({
        id: staffAttendance.id,
        staffId: staffAttendance.staffId,
        date: staffAttendance.date,
        status: staffAttendance.status,
      })
      .from(staffAttendance)
      .innerJoin(staff, eq(staffAttendance.staffId, staff.id))
      .where(and(...conditions))
      .orderBy(desc(staffAttendance.date)) as Promise<StaffAttendanceType[]>;
  }

  async setStaffAttendance(data: Omit<StaffAttendanceType, "id">) {
    const [existing] = await pgDb
      .select()
      .from(staffAttendance)
      .where(and(eq(staffAttendance.staffId, data.staffId), eq(staffAttendance.date, data.date)));

    if (existing) {
      const [updated] = await pgDb
        .update(staffAttendance)
        .set({ status: data.status })
        .where(eq(staffAttendance.id, existing.id))
        .returning();
      return updated as StaffAttendanceType;
    }

    const id = randomUUID();
    const [entry] = await pgDb
      .insert(staffAttendance)
      .values({ ...data, id })
      .returning();
    return entry as StaffAttendanceType;
  }

  async listCustomerPayments(customerId: string) {
    return pgDb
      .select()
      .from(customerPayments)
      .where(eq(customerPayments.customerId, customerId))
      .orderBy(desc(customerPayments.date), desc(customerPayments.createdAt)) as Promise<CustomerPayment[]>;
  }

  async addCustomerPayment(data: Omit<CustomerPayment, "id">) {
    const id = randomUUID();
    const [payment] = await pgDb
      .insert(customerPayments)
      .values({
        ...data,
        id,
        note: data.note ?? null,
      })
      .returning();

    // Update customer balance
    const sign = data.kind === "PENDING" ? 1 : -1;
    await pgDb.execute(sql`
        UPDATE customers 
        SET balance = balance + ${sign * data.amount} 
        WHERE id = ${data.customerId}
    `);

    return payment as CustomerPayment;
  }
}

export class SqliteStorage implements IStorage {
  constructor() {
    this.seedIfEmpty();
  }

  private seedIfEmpty() {
    const existing = getDb().prepare("SELECT COUNT(*) as count FROM users").get() as {
      count: number;
    };

    if (existing.count === 0) {
      const defaultUser = {
        id: randomUUID(),
        email: "mahakalidairy@gmail.com",
        name: "Balwantsingh Deora",
        password: bcrypt.hashSync("mahakalidairy97", 10),
      };

      getDb().prepare(
        "INSERT INTO users (id, email, name, password) VALUES (@id, @email, @name, @password)",
      ).run(defaultUser);

      const shopId = randomUUID();
      getDb().prepare(
        "INSERT INTO shops (id, name, address, owner_id) VALUES (?, ?, ?, ?)",
      ).run(shopId, "Mahakali Dairy", "Main Market", defaultUser.id);
    }
  }

  async getUserByEmail(email: string) {
    const row = getDb()
      .prepare("SELECT id, email, name, password FROM users WHERE email = ?")
      .get(email);
    if (!row) return undefined;
    return row as User & { password?: string };
  }

  async createUser(user: AuthCredentials & { name: string }) {
    const id = randomUUID();
    const passwordHash = bcrypt.hashSync(user.password, 10);
    getDb().prepare(
      "INSERT INTO users (id, email, name, password) VALUES (?, ?, ?, ?)",
    ).run(id, user.email, user.name, passwordHash);
    return { id, email: user.email, name: user.name };
  }

  async getShops(ownerId: string) {
    return getDb()
      .prepare(
        "SELECT id, name, address, owner_id as ownerId FROM shops WHERE owner_id = ? ORDER BY created_at DESC",
      )
      .all(ownerId) as Shop[];
  }

  async createShop(data: Omit<Shop, "id">) {
    const id = randomUUID();
    getDb().prepare(
      "INSERT INTO shops (id, name, address, owner_id) VALUES (?, ?, ?, ?)",
    ).run(id, data.name, data.address, data.ownerId);
    return { ...data, id };
  }

  async updateShop(id: string, data: Partial<Omit<Shop, "id" | "ownerId">>) {
    const fields = Object.keys(data);
    if (fields.length === 0) {
      const existing = getDb().prepare("SELECT * FROM shops WHERE id = ?").get(id) as Shop | undefined;
      if (!existing) throw new Error("Shop not found");
      return existing;
    }

    const setClause = fields.map((f) => `${f} = ?`).join(", ");
    const values = fields.map((f) => (data as any)[f]);

    getDb().prepare(`UPDATE shops SET ${setClause} WHERE id = ?`).run(...values, id);

    const updated = getDb().prepare("SELECT id, name, address, owner_id as ownerId FROM shops WHERE id = ?").get(id) as Shop | undefined;
    if (!updated) throw new Error("Shop not found after update");
    return updated;
  }

  async getCustomers(shopId: string) {
    return getDb()
      .prepare(
        "SELECT id, shop_id as shopId, name, phone, address, balance FROM customers WHERE shop_id = ? ORDER BY created_at DESC",
      )
      .all(shopId) as Customer[];
  }

  async getCustomer(id: string) {
    const row = getDb()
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
    getDb().prepare(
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

    getDb().prepare(`UPDATE customers SET ${setClause} WHERE id = ?`).run(...values, id);

    const updated = await this.getCustomer(id);
    if (!updated) throw new Error("Customer not found after update");
    return updated;
  }

  async deleteCustomer(id: string) {
    getDb().prepare("DELETE FROM customer_payments WHERE customer_id = ?").run(id);
    getDb().prepare("DELETE FROM customers WHERE id = ?").run(id);
  }

  async listTransactions(shopId: string, date?: string, startDate?: string, endDate?: string) {
    if (date) {
      return getDb()
        .prepare(
          "SELECT id, shop_id as shopId, date, type, category, amount, description FROM transactions WHERE shop_id = ? AND date = ? ORDER BY created_at DESC",
        )
        .all(shopId, date) as Transaction[];
    }

    if (startDate && endDate) {
      return getDb()
        .prepare(
          "SELECT id, shop_id as shopId, date, type, category, amount, description FROM transactions WHERE shop_id = ? AND date BETWEEN ? AND ? ORDER BY date DESC, created_at DESC",
        )
        .all(shopId, startDate, endDate) as Transaction[];
    }

    return getDb()
      .prepare(
        "SELECT id, shop_id as shopId, date, type, category, amount, description FROM transactions WHERE shop_id = ? ORDER BY date DESC",
      )
      .all(shopId) as Transaction[];
  }

  async addTransaction(data: Omit<Transaction, "id">) {
    const id = randomUUID();
    getDb().prepare(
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

  async listMilkEntries(shopId: string, date?: string, month?: string) {
    if (date) {
      return getDb()
        .prepare(
          "SELECT id, shop_id as shopId, provider, date, time_of_day as timeOfDay, litres, fat, rate FROM milk_entries WHERE shop_id = ? AND date = ? ORDER BY created_at DESC",
        )
        .all(shopId, date) as MilkEntry[];
    }

    if (month) {
      return getDb()
        .prepare(
          "SELECT id, shop_id as shopId, provider, date, time_of_day as timeOfDay, litres, fat, rate FROM milk_entries WHERE shop_id = ? AND date LIKE ? ORDER BY date ASC, created_at DESC",
        )
        .all(shopId, `${month}%`) as MilkEntry[];
    }

    return [];
  }

  async addMilkEntry(data: Omit<MilkEntry, "id">) {
    const id = randomUUID();
    getDb().prepare(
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
    getDb().prepare("DELETE FROM transactions WHERE id = ?").run(id);
  }

  async deleteMilkEntry(id: string) {
    getDb().prepare("DELETE FROM milk_entries WHERE id = ?").run(id);
  }

  async deleteOrderEntry(id: string) {
    getDb().prepare("DELETE FROM orders WHERE id = ?").run(id)
  }

  async listOrders(shopId: string, date?: string, startDate?: string) {
    if (date) {
      return getDb()
        .prepare(
          "SELECT id, shop_id as shopId, date, customer_name as customerName, description, quantity, price FROM orders WHERE shop_id = ? AND date = ? ORDER BY created_at DESC",
        )
        .all(shopId, date) as Order[];
    }

    if (startDate) {
      return getDb()
        .prepare(
          "SELECT id, shop_id as shopId, date, customer_name as customerName, description, quantity, price FROM orders WHERE shop_id = ? AND date >= ? ORDER BY date ASC, created_at DESC",
        )
        .all(shopId, startDate) as Order[];
    }

    const today = new Date().toISOString().split('T')[0];
    return getDb()
      .prepare(
        "SELECT id, shop_id as shopId, date, customer_name as customerName, description, quantity, price FROM orders WHERE shop_id = ? AND date >= ? ORDER BY date ASC, created_at DESC",
      )
      .all(shopId, today) as Order[];
  }

  async addOrder(data: Omit<Order, "id">) {
    const id = randomUUID();
    getDb().prepare(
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

  async listStaff(shopId: string, date?: string) {
    if (!date) {
      return getDb()
        .prepare(
          "SELECT id, shop_id as shopId, name, role, daily_rate as dailyRate, created_date as createdDate, deleted_date as deletedDate FROM staff WHERE shop_id = ? AND deleted_date IS NULL ORDER BY name ASC",
        )
        .all(shopId) as Staff[];
    }

    const staffList = getDb()
      .prepare(
        "SELECT id, shop_id as shopId, name, role, daily_rate as dailyRate, created_date as createdDate, deleted_date as deletedDate FROM staff WHERE shop_id = ? AND created_date <= ? AND (deleted_date IS NULL OR deleted_date > ?) ORDER BY name ASC",
      )
      .all(shopId, date, date) as Staff[];

    const staffWithStatus = staffList.map((staff) => {
      const attendance = getDb()
        .prepare(
          "SELECT status FROM staff_attendance WHERE staff_id = ? AND date <= ? ORDER BY date DESC LIMIT 1",
        )
        .get(staff.id, date) as { status: string } | undefined;

      return {
        ...staff,
        status: attendance ? attendance.status : "PRESENT",
      };
    });

    return staffWithStatus as Staff[];
  }

  async createStaff(data: Omit<Staff, "id">) {
    const id = randomUUID();
    getDb().prepare(
      "INSERT INTO staff (id, shop_id, name, role, daily_rate, created_date) VALUES (?, ?, ?, ?, ?, ?)",
    ).run(
      id,
      data.shopId,
      data.name,
      data.role ?? null,
      data.dailyRate,
      data.createdDate,
    );
    return { ...data, id };
  }

  async updateStaff(id: string, data: Partial<Omit<Staff, "id" | "shopId">>) {
    const fields = Object.keys(data);
    if (fields.length > 0) {
      const setClause = fields.map((f) => `${f.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`)} = ?`).join(", ");
      const values = fields.map((f) => (data as any)[f]);
      getDb().prepare(`UPDATE staff SET ${setClause} WHERE id = ?`).run(...values, id);
    }

    const updated = getDb()
      .prepare(
        "SELECT id, shop_id as shopId, name, role, daily_rate as dailyRate, created_date as createdDate, deleted_date as deletedDate FROM staff WHERE id = ?",
      )
      .get(id) as Staff | undefined;
    if (!updated) throw new Error("Staff not found after update");
    return updated;
  }

  async deleteStaff(id: string) {
    console.log("[Storage] Soft deleting staff:", id);
    const today = new Date().toISOString().split('T')[0];
    getDb().prepare("UPDATE staff SET deleted_date = ? WHERE id = ?").run(today, id);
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
    return getDb().prepare(query).all(...params) as StaffAttendanceType[];
  }

  async setStaffAttendance(data: Omit<StaffAttendanceType, "id">) {
    const existing = getDb()
      .prepare(
        "SELECT id FROM staff_attendance WHERE staff_id = ? AND date = ?",
      )
      .get(data.staffId, data.date) as { id: string } | undefined;
    if (existing) {
      getDb().prepare("UPDATE staff_attendance SET status = ? WHERE id = ?").run(
        data.status,
        existing.id,
      );
      return { ...data, id: existing.id };
    }
    const id = randomUUID();
    getDb().prepare(
      "INSERT INTO staff_attendance (id, staff_id, date, status) VALUES (?, ?, ?, ?)",
    ).run(id, data.staffId, data.date, data.status);
    return { ...data, id };
  }

  async listCustomerPayments(customerId: string) {
    return getDb()
      .prepare(
        "SELECT id, customer_id as customerId, date, amount, kind, note FROM customer_payments WHERE customer_id = ? ORDER BY date DESC, created_at DESC",
      )
      .all(customerId) as CustomerPayment[];
  }

  async addCustomerPayment(data: Omit<CustomerPayment, "id">) {
    const id = randomUUID();
    getDb().prepare(
      "INSERT INTO customer_payments (id, customer_id, date, amount, kind, note) VALUES (?, ?, ?, ?, ?, ?)",
    ).run(
      id,
      data.customerId,
      data.date,
      data.amount,
      data.kind,
      data.note ?? null,
    );

    const sign = data.kind === "PENDING" ? +1 : -1;
    getDb().prepare(
      "UPDATE customers SET balance = balance + ? WHERE id = ?",
    ).run(sign * data.amount, data.customerId);

    return { ...data, id };
  }
}

export const storage = process.env.DATABASE_URL ? new PostgresStorage() : new SqliteStorage();
