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

const monthlyData = [
  { name: "Week 1", income: 12000, outcome: 4000 },
  { name: "Week 2", income: 15000, outcome: 8000 },
  { name: "Week 3", income: 18000, outcome: 6000 },
  { name: "Week 4", income: 21000, outcome: 9000 },
];

const categoryData = [
  { name: "Sales", value: 65 },
  { name: "Milk", value: 25 },
  { name: "Other", value: 10 },
];

const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))'];

export default function ReportsPage() {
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
