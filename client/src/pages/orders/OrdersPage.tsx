import { useState } from "react";
import { useStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Search, Filter, ShoppingBag } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createOrder, fetchOrders } from "@/lib/api";
import { format } from "date-fns";

export default function OrdersPage() {
  const { currentShopId } = useStore();
  const queryClient = useQueryClient();
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    customerName: "",
    description: "",
    quantity: "",
    price: "",
  });

  const ordersQuery = useQuery({
    queryKey: ["orders", currentShopId, date],
    queryFn: () => fetchOrders(currentShopId!, date),
    enabled: Boolean(currentShopId),
  });

  const createOrderMutation = useMutation({
    mutationFn: () =>
      createOrder({
        shopId: currentShopId!,
        date,
        customerName: form.customerName || undefined,
        description: form.description || undefined,
        quantity: Number(form.quantity),
        price: Number(form.price),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders", currentShopId, date] });
      setForm({ customerName: "", description: "", quantity: "", price: "" });
    },
  });

  const filteredOrders =
    ordersQuery.data?.orders.filter((o) =>
      (o.customerName || "").toLowerCase().includes(search.toLowerCase()) ||
      (o.description || "").toLowerCase().includes(search.toLowerCase()),
    ) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-heading font-bold tracking-tight">Orders</h2>
          <p className="text-muted-foreground">Track and manage customer orders.</p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-auto"
          />
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3 space-y-4">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search orders..."
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Button variant="outline" size="icon">
              <Filter className="h-4 w-4" />
            </Button>
          </div>

          <div className="border rounded-lg p-3 bg-muted/40 space-y-2">
            <p className="text-sm font-medium flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" /> New Order
            </p>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <Input
                placeholder="Customer name"
                value={form.customerName}
                onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
              />
              <Input
                placeholder="Description"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
              <Input
                placeholder="Qty"
                type="number"
                value={form.quantity}
                onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
              />
              <Input
                placeholder="Price"
                type="number"
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              />
            </div>
            <Button
              className="mt-1"
              onClick={() => createOrderMutation.mutate()}
              disabled={!form.quantity || !form.price || createOrderMutation.isPending}
            >
              {createOrderMutation.isPending ? "Saving..." : "Save Order"}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {filteredOrders.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground flex flex-col items-center">
              <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <ShoppingBag className="h-8 w-8 text-muted-foreground/50" />
              </div>
              <h3 className="text-lg font-medium text-foreground">No orders found</h3>
              <p>Start by creating a new order for this date.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell>{o.date}</TableCell>
                    <TableCell>{o.customerName || "-"}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {o.description || "-"}
                    </TableCell>
                    <TableCell className="text-right">{o.quantity}</TableCell>
                    <TableCell className="text-right">
                      ₹{o.price.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      ₹{(o.quantity * o.price).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
