import { useState } from "react";
import { useStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Plus, Phone, MapPin, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createCustomer, fetchCustomers } from "@/lib/api";
import { toast } from "sonner";

export default function CustomersPage() {
  const { currentShopId } = useStore();
  const [searchTerm, setSearchTerm] = useState("");
  const [newCustomer, setNewCustomer] = useState({
    name: "",
    phone: "",
    address: "",
    balance: 0,
  });
  const queryClient = useQueryClient();

  const customersQuery = useQuery({
    queryKey: ["customers", currentShopId],
    queryFn: () => fetchCustomers(currentShopId!),
    enabled: Boolean(currentShopId),
  });

  const createCustomerMutation = useMutation({
    mutationFn: () =>
      createCustomer({
        ...newCustomer,
        shopId: currentShopId!,
        balance: Number(newCustomer.balance) || 0,
      }),
    onSuccess: () => {
      toast.success("Customer added");
      setNewCustomer({ name: "", phone: "", address: "", balance: 0 });
      queryClient.invalidateQueries({ queryKey: ["customers", currentShopId] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const customers = customersQuery.data?.customers ?? [];

  const filteredCustomers = customers.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.phone ?? "").includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-heading font-bold tracking-tight">Customers</h2>
          <p className="text-muted-foreground">Manage your customer base and their milk cards.</p>
        </div>
        <Button
          className="shadow-lg hover-elevate"
          onClick={() => createCustomerMutation.mutate()}
          disabled={!newCustomer.name || createCustomerMutation.isPending}
        >
          <Plus className="mr-2 h-4 w-4" /> {createCustomerMutation.isPending ? "Saving..." : "Add Customer"}
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search by name or phone..." 
                className="pl-8 max-w-sm" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <Input
                placeholder="Customer name"
                value={newCustomer.name}
                onChange={(e) => setNewCustomer((c) => ({ ...c, name: e.target.value }))}
              />
              <Input
                placeholder="Phone"
                value={newCustomer.phone}
                onChange={(e) => setNewCustomer((c) => ({ ...c, phone: e.target.value }))}
              />
              <Input
                placeholder="Address"
                value={newCustomer.address}
                onChange={(e) => setNewCustomer((c) => ({ ...c, address: e.target.value }))}
              />
              <Input
                placeholder="Opening balance"
                type="number"
                value={newCustomer.balance}
                onChange={(e) => setNewCustomer((c) => ({ ...c, balance: Number(e.target.value) }))}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Address</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCustomers.map((customer) => (
                <TableRow key={customer.id} className="cursor-pointer hover:bg-muted/50 transition-colors group">
                  <TableCell>
                    <Link href={`/customers/${customer.id}`}>
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                          {customer.name.charAt(0)}
                        </div>
                        <span className="font-medium">{customer.name}</span>
                      </div>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-3 w-3" /> {customer.phone}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="h-3 w-3" /> {customer.address}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className={customer.balance > 0 ? "text-destructive font-bold" : "text-green-600 font-bold"}>
                      ₹{customer.balance.toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Link href={`/customers/${customer.id}`}>
                      <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity">
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
              {filteredCustomers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No customers found matching "{searchTerm}"
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
