import { useStore } from "@/lib/store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  TrendingUp,
  TrendingDown,
  IndianRupee,
  Users,
  ArrowRight,
  Droplets
} from "lucide-react";
import { Link } from "wouter";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line
} from "recharts";
import { useQuery } from "@tanstack/react-query";
import { fetchCustomers, fetchTransactions, fetchMilkEntries, fetchShops } from "@/lib/api";
import { format, subDays } from "date-fns";


export default function DashboardPage() {
  const { currentShopId } = useStore();

  // Find current shop details
  const shopQuery = useQuery({
    queryKey: ["shops", currentShopId],
    queryFn: () => fetchShops(currentShopId!),
    enabled: Boolean(currentShopId),
  });

  const currentShop = shopQuery.data?.shops.find(s => s.id === currentShopId);

  const customersQuery = useQuery({
    queryKey: ["customers", currentShopId],
    queryFn: () => fetchCustomers(currentShopId!),
    enabled: Boolean(currentShopId),
  });

  const today = format(new Date(), "yyyy-MM-dd");
  const lastWeek = format(subDays(new Date(), 7), "yyyy-MM-dd");

  const transactionsQuery = useQuery({
    queryKey: ["transactions", currentShopId, today],
    queryFn: () => fetchTransactions(currentShopId!, today),
    enabled: Boolean(currentShopId),
  });

  const weeklyTransactionsQuery = useQuery({
    queryKey: ["transactions-weekly", currentShopId, lastWeek, today],
    queryFn: () => fetchTransactions(currentShopId!, undefined, lastWeek, today),
    enabled: Boolean(currentShopId),
  });

  const milkQuery = useQuery({
    queryKey: ["milk-entries", currentShopId, today],
    queryFn: () => fetchMilkEntries(currentShopId!, today),
    enabled: Boolean(currentShopId),
  });

  const customers = customersQuery.data?.customers ?? [];
  const transactions = transactionsQuery.data?.transactions ?? [];

  // Calculate today's financials
  const income = transactions
    .filter((t) => t.type === "INCOME")
    .reduce((sum, t) => sum + t.amount, 0);
  const outcome = transactions
    .filter((t) => t.type === "OUTCOME")
    .reduce((sum, t) => sum + t.amount, 0);

  // Calculate milk stats
  const milkEntries = milkQuery.data?.entries ?? [];
  const totalMilkLitres = milkEntries.reduce((sum, entry) => sum + entry.litres, 0);
  const avgFat = milkEntries.length > 0
    ? (milkEntries.reduce((sum, entry) => sum + (entry.fat || 0), 0) / milkEntries.length).toFixed(1)
    : "0.0";

  // Calculate weekly chart data
  const weeklyTransactions = weeklyTransactionsQuery.data?.transactions ?? [];

  // Create a map of last 7 days initialized to 0
  const last7DaysMap = new Map<string, { income: number; outcome: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = subDays(new Date(), i);
    last7DaysMap.set(format(d, "yyyy-MM-dd"), { income: 0, outcome: 0 });
  }

  // Populate map with actual data
  weeklyTransactions.forEach(t => {
    const dayStats = last7DaysMap.get(t.date);
    if (dayStats) {
      if (t.type === "INCOME") dayStats.income += t.amount;
      if (t.type === "OUTCOME") dayStats.outcome += t.amount;
    }
  });

  // Convert to array for chart
  const chartData = Array.from(last7DaysMap.entries()).map(([dateStr, stats]) => ({
    name: format(new Date(dateStr), "MMM d"),
    income: stats.income,
    outcome: stats.outcome,
  }));

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-heading font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">Overview of your business performance today.</p>
        </div>

        <div className="flex gap-2">
          <Link href="/daily">
            <Button className="shadow-lg hover-elevate">
              Daily Entry <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="hover-elevate">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sale (Today)</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{income.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground flex items-center mt-1">
              <TrendingUp className="h-3 w-3 text-green-500 mr-1" />
              Recorded today
            </p>
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Outcome (Today)</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{outcome.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground flex items-center mt-1">
              <TrendingDown className="h-3 w-3 text-green-500 mr-1" />
              Based on your cashbook
            </p>
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{customers.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Overview of active customers
            </p>
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Milk Collected</CardTitle>
            <Droplets className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalMilkLitres.toFixed(1)} L</div>
            <p className="text-xs text-muted-foreground mt-1">
              Avg Fat: {avgFat}%
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 hover-elevate">
          <CardHeader>
            <CardTitle>Weekly Overview</CardTitle>
            <CardDescription>Income vs Outcome for the last 7 days</CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="#888888"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#888888"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `₹${value}`}
                />
                <Tooltip
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="income" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="outcome" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="col-span-3 hover-elevate">
          <CardHeader>
            <CardTitle>Pending Collections</CardTitle>
            <CardDescription>Top customers with outstanding balance</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {customers
                .filter((c) => c.balance > 0)
                .sort((a, b) => b.balance - a.balance)
                .slice(0, 5)
                .map((customer) => (
                  <div key={customer.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                        {customer.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium leading-none">{customer.name}</p>
                        <p className="text-xs text-muted-foreground mt-1">{customer.phone}</p>
                      </div>
                    </div>
                    <div className="text-sm font-bold text-destructive">
                      ₹{customer.balance.toLocaleString()}
                    </div>
                  </div>
                ))}
              <Link href="/customers">
                <Button variant="outline" className="w-full mt-2" size="sm">
                  View All Outstanding
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
