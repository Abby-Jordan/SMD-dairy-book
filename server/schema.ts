import { pgTable, text, serial, integer, boolean, real, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const users = pgTable("users", {
    id: text("id").primaryKey(),
    email: text("email").notNull().unique(),
    name: text("name").notNull(),
    password: text("password").notNull(),
    createdAt: timestamp("created_at").defaultNow(),
});

export const shops = pgTable("shops", {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    address: text("address").notNull(),
    ownerId: text("owner_id").notNull().references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
});

export const customers = pgTable("customers", {
    id: text("id").primaryKey(),
    shopId: text("shop_id").notNull().references(() => shops.id),
    name: text("name").notNull(),
    phone: text("phone"),
    address: text("address"),
    balance: real("balance").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow(),
});

export const transactions = pgTable("transactions", {
    id: text("id").primaryKey(),
    shopId: text("shop_id").notNull().references(() => shops.id),
    date: text("date").notNull(), // ISO date string YYYY-MM-DD
    type: text("type").notNull(), // INCOME, OUTCOME
    category: text("category").notNull(),
    amount: real("amount").notNull(),
    description: text("description"),
    createdAt: timestamp("created_at").defaultNow(),
});

export const milkEntries = pgTable("milk_entries", {
    id: text("id").primaryKey(),
    shopId: text("shop_id").notNull().references(() => shops.id),
    provider: text("provider").notNull(),
    date: text("date").notNull(),
    timeOfDay: text("time_of_day").notNull(),
    litres: real("litres").notNull(),
    fat: real("fat"),
    rate: real("rate"),
    createdAt: timestamp("created_at").defaultNow(),
});

export const orders = pgTable("orders", {
    id: text("id").primaryKey(),
    shopId: text("shop_id").notNull().references(() => shops.id),
    date: text("date").notNull(),
    customerName: text("customer_name"),
    description: text("description"),
    quantity: real("quantity").notNull(),
    price: real("price").notNull(),
    createdAt: timestamp("created_at").defaultNow(),
});

export const staff = pgTable("staff", {
    id: text("id").primaryKey(),
    shopId: text("shop_id").notNull().references(() => shops.id),
    name: text("name").notNull(),
    role: text("role"),
    dailyRate: real("daily_rate").notNull(),
    createdDate: text("created_date").notNull(),
    deletedDate: text("deleted_date"),
    createdAt: timestamp("created_at").defaultNow(),
});

export const staffAttendance = pgTable("staff_attendance", {
    id: text("id").primaryKey(),
    staffId: text("staff_id").notNull().references(() => staff.id),
    date: text("date").notNull(),
    status: text("status").notNull(), // PRESENT, ABSENT
    createdAt: timestamp("created_at").defaultNow(),
});

export const customerPayments = pgTable("customer_payments", {
    id: text("id").primaryKey(),
    customerId: text("customer_id").notNull().references(() => customers.id),
    date: text("date").notNull(),
    amount: real("amount").notNull(),
    kind: text("kind").notNull(), // PENDING, PAID
    note: text("note"),
    createdAt: timestamp("created_at").defaultNow(),
});

export const shopsRelations = relations(shops, ({ one, many }) => ({
    owner: one(users, {
        fields: [shops.ownerId],
        references: [users.id],
    }),
    customers: many(customers),
    transactions: many(transactions),
    milkEntries: many(milkEntries),
    orders: many(orders),
    staff: many(staff),
}));

export const customersRelations = relations(customers, ({ one, many }) => ({
    shop: one(shops, {
        fields: [customers.shopId],
        references: [shops.id],
    }),
    payments: many(customerPayments),
}));

export const staffRelations = relations(staff, ({ one, many }) => ({
    shop: one(shops, {
        fields: [staff.shopId],
        references: [shops.id],
    }),
    attendance: many(staffAttendance),
}));
