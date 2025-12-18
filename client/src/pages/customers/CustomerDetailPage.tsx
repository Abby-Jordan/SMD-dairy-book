import { Link, useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Phone, MapPin, Printer, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { fetchCustomer } from "@/lib/api";

export default function CustomerDetailPage() {
  const [, params] = useRoute("/customers/:id");
  const id = params?.id;
  const customerQuery = useQuery({
    queryKey: ["customer", id],
    queryFn: () => fetchCustomer(id || ""),
    enabled: Boolean(id),
  });
  const customer = customerQuery.data?.customer;

  if (customerQuery.isLoading) return <div>Loading customer...</div>;
  if (!customer) return <div>Customer not found</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/customers">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h2 className="text-3xl font-heading font-bold tracking-tight">{customer.name}</h2>
          <div className="flex items-center gap-4 text-muted-foreground mt-1">
            <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {customer.phone}</span>
            <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {customer.address}</span>
          </div>
        </div>
        <div className="ml-auto flex gap-2">
           <Button variant="outline">
            <Printer className="mr-2 h-4 w-4" /> Statement
          </Button>
          <Button>
            <Plus className="mr-2 h-4 w-4" /> Add Payment
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Milk Cards History</CardTitle>
            <CardDescription>Monthly records of milk supply.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Month</TableHead>
                  <TableHead>Total Litres</TableHead>
                  <TableHead>Total Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">December 2025</TableCell>
                  <TableCell>45.5 L</TableCell>
                  <TableCell>₹2,730</TableCell>
                  <TableCell><Badge variant="outline" className="text-yellow-600 border-yellow-600">Pending</Badge></TableCell>
                  <TableCell className="text-right"><Button variant="ghost" size="sm">View</Button></TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">November 2025</TableCell>
                  <TableCell>60.0 L</TableCell>
                  <TableCell>₹3,600</TableCell>
                  <TableCell><Badge variant="outline" className="text-green-600 border-green-600">Paid</Badge></TableCell>
                  <TableCell className="text-right"><Button variant="ghost" size="sm">View</Button></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="bg-primary/5 border-primary/20 h-fit">
          <CardHeader>
            <CardTitle>Current Balance</CardTitle>
          </CardHeader>
          <CardContent>
             <div className="text-4xl font-bold font-heading text-primary mb-2">
               ₹{customer.balance.toLocaleString()}
             </div>
             <p className="text-sm text-muted-foreground mb-6">
               Outstanding amount to be collected.
             </p>
             <Button className="w-full" size="lg">Record Payment</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
