import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { Link } from "wouter";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";

import { fetchTransactions } from "@/lib/api";
import { format, startOfMonth, endOfMonth, getWeek, subMonths, isSameMonth } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { useStore } from "@/lib/store";

const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

export default function ReportsPage() {
  const { currentShopId } = useStore();
  const today = new Date();
  const startDate = format(startOfMonth(today), "yyyy-MM-dd");
  const endDate = format(endOfMonth(today), "yyyy-MM-dd");

  const monthlyTransactionsQuery = useQuery({
    queryKey: ["transactions-report", currentShopId, startDate, endDate],
    queryFn: () => fetchTransactions(currentShopId!, undefined, startDate, endDate),
    enabled: Boolean(currentShopId),
  });

  const transactions = monthlyTransactionsQuery.data?.transactions ?? [];

  // Process data for Weekly Bar Chart
  const weeklyMap = new Map<number, { name: string; income: number; outcome: number }>();

  // Initialize weeks (assuming 4-5 weeks in a month)
  // Simple heuristic: bucket by week number
  transactions.forEach(t => {
    const date = new Date(t.date);
    const weekNum = getWeek(date);
    if (!weeklyMap.has(weekNum)) {
      weeklyMap.set(weekNum, { name: `Week ${getWeek(date) - getWeek(startOfMonth(today)) + 1}`, income: 0, outcome: 0 });
    }
    const bucket = weeklyMap.get(weekNum)!;
    if (t.type === "INCOME") bucket.income += t.amount;
    if (t.type === "OUTCOME") bucket.outcome += t.amount;
  });

  // If no data, show empty placeholders or just what we have
  const monthlyData = Array.from(weeklyMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  if (monthlyData.length === 0) {
    // Optional: Fill with empty weeks if preferred, or leave empty
  }

  // Process data for Category Pie Chart (Income only for revenue sources)
  const categoryMap = new Map<string, number>();
  transactions
    .filter(t => t.type === "INCOME")
    .forEach(t => {
      const cat = t.category || "Other";
      categoryMap.set(cat, (categoryMap.get(cat) || 0) + t.amount);
    });

  const categoryData = Array.from(categoryMap.entries()).map(([name, value]) => ({ name, value }));
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-heading font-bold tracking-tight">Reports</h2>
          <p className="text-muted-foreground">Analyze your business performance.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="shadow-sm">
            <Download className="mr-2 h-4 w-4" /> Export CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Monthly Income vs Outcome</CardTitle>
            <CardDescription>Financial overview for current month</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" fontSize={12} stroke="#888888" tickLine={false} axisLine={false} />
                <YAxis fontSize={12} stroke="#888888" tickLine={false} axisLine={false} tickFormatter={(value) => `₹${value}`} />
                <Tooltip cursor={{ fill: 'transparent' }} />
                <Bar dataKey="income" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Income" />
                <Bar dataKey="outcome" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} name="Outcome" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Revenue Sources</CardTitle>
            <CardDescription>Breakdown of income sources</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-4 mt-4">
              {categoryData.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="text-sm font-medium">{entry.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="hover-elevate cursor-pointer">
          <CardHeader>
            <CardTitle>Customer Outstanding</CardTitle>
            <CardDescription>Pending payments report</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/customers">
              <Button variant="link" className="px-0">
                View Report &rarr;
              </Button>
            </Link>
          </CardContent>
        </Card>
        <Card className="hover-elevate cursor-pointer">
          <CardHeader>
            <CardTitle>Vendor Payments</CardTitle>
            <CardDescription>Payment history to vendors</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="link" className="px-0">View Report &rarr;</Button>
          </CardContent>
        </Card>
        <Card className="hover-elevate cursor-pointer">
          <CardHeader>
            <CardTitle>Staff Salary</CardTitle>
            <CardDescription>Monthly salary calculations</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="link" className="px-0">View Report &rarr;</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
