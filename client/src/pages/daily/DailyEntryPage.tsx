import { useState } from "react";
import { useStore } from "@/lib/store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createMilkEntry,
  createOrder,
  createTransaction,
  deleteMilkEntry,
  deleteOrder,
  deleteTransaction,
  fetchMilkEntries,
  fetchOrders,
  fetchTransactions,
} from "@/lib/api";
import { toast } from "sonner";

export default function DailyEntryPage() {
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [activeTab, setActiveTab] = useState("cashbook");
  const { currentShopId } = useStore();
  const queryClient = useQueryClient();

  const [incomeForm, setIncomeForm] = useState({ description: "", amount: "" });
  const [outcomeForm, setOutcomeForm] = useState({
    category: "vendor",
    note: "",
    amount: "",
  });
  const [milkForm, setMilkForm] = useState({
    provider: "",
    timeOfDay: "Morning",
    litres: "",
    fat: "4.5",
    rate: "45",
  });
  const [orderForm, setOrderForm] = useState({
    customerName: "",
    description: "",
    quantity: "",
    price: "",
  });

  const transactionsQuery = useQuery({
    queryKey: ["transactions", currentShopId, date],
    queryFn: () => fetchTransactions(currentShopId!, date),
    enabled: Boolean(currentShopId),
  });

  const milkEntriesQuery = useQuery({
    queryKey: ["milk-entries", currentShopId, date],
    queryFn: () => fetchMilkEntries(currentShopId!, date),
    enabled: Boolean(currentShopId),
  });

  const ordersQuery = useQuery({
    queryKey: ["orders", currentShopId, date],
    queryFn: () => fetchOrders(currentShopId!, date),
    enabled: Boolean(currentShopId),
  });

  const addTransactionMutation = useMutation({
    mutationFn: (payload: {
      type: "INCOME" | "OUTCOME";
      category: string;
      amount: number;
      description?: string;
    }) =>
      createTransaction({
        ...payload,
        shopId: currentShopId!,
        date,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["transactions", currentShopId, date],
      });
      setIncomeForm({ description: "", amount: "" });
      setOutcomeForm({ category: "vendor", note: "", amount: "" });
      toast.success("Saved entry");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const addMilkMutation = useMutation({
    mutationFn: () =>
      createMilkEntry({
        shopId: currentShopId!,
        provider: milkForm.provider,
        timeOfDay: milkForm.timeOfDay,
        litres: Number(milkForm.litres),
        fat: Number(milkForm.fat),
        rate: Number(milkForm.rate),
        date,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["milk-entries", currentShopId, date],
      });
      setMilkForm({
        provider: "",
        timeOfDay: "Morning",
        litres: "",
        fat: "4.5",
        rate: "45",
      });
      toast.success("Milk entry added");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteTransactionMutation = useMutation({
    mutationFn: (id: string) => deleteTransaction(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["transactions", currentShopId, date],
      });
      toast.success("Entry deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMilkMutation = useMutation({
    mutationFn: (id: string) => deleteMilkEntry(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["milk-entries", currentShopId, date],
      });
      toast.success("Milk entry deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteOrderMutation = useMutation({
    mutationFn: (id: string) => deleteOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["orders", currentShopId, date],
      });
      toast.success("Order deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
  

  const addOrderMutation = useMutation({
    mutationFn: () =>
      createOrder({
        shopId: currentShopId!,
        date,
        customerName: orderForm.customerName || undefined,
        description: orderForm.description || undefined,
        quantity: Number(orderForm.quantity),
        price: Number(orderForm.price),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["orders", currentShopId, date],
      });
      setOrderForm({ customerName: "", description: "", quantity: "", price: "" });
      toast.success("Order saved");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const transactions = transactionsQuery.data?.transactions ?? [];
  const incomes = transactions.filter((t) => t.type === "INCOME");
  const outcomes = transactions.filter((t) => t.type === "OUTCOME");
  const totalIncome = incomes.reduce((sum, t) => sum + t.amount, 0);
  const totalOutcome = outcomes.reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-heading font-bold tracking-tight">Daily Entry</h2>
          <p className="text-muted-foreground">Manage transactions, milk collection, and orders.</p>
        </div>
        <div className="flex items-center gap-3 bg-card p-2 rounded-lg border shadow-sm">
          <Label htmlFor="date" className="font-medium whitespace-nowrap pl-2">Select Date:</Label>
          <Input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-auto border-none shadow-none focus-visible:ring-0 bg-transparent h-9"
          />
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4 bg-muted/40 p-1 rounded-xl h-auto">
          <TabsTrigger value="cashbook" className="py-3 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all">Daily Cash Book</TabsTrigger>
          <TabsTrigger value="milk" className="py-3 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all">Milk Providers</TabsTrigger>
          <TabsTrigger value="orders" className="py-3 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all">Daily Orders</TabsTrigger>
          <TabsTrigger value="attendance" className="py-3 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all">Staff Attendance</TabsTrigger>
        </TabsList>

        <TabsContent value="cashbook" className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Income Section */}
            <Card className="border-l-4 border-l-green-500 shadow-sm hover-elevate">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-green-700">Income (In)</CardTitle>
                  <CardDescription>Sales, payments received, etc.</CardDescription>
                </div>
                <ArrowDown className="h-5 w-5 text-green-600" />
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Description</TableHead>
                      <TableHead className="w-[100px] text-right">Amount</TableHead>
                      <TableHead className="w-[40px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {incomes.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell>{tx.description || tx.category}</TableCell>
                        <TableCell className="text-right font-medium">₹{tx.amount.toLocaleString()}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={() => deleteTransactionMutation.mutate(tx.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {incomes.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={2} className="text-muted-foreground italic">No income recorded for this date</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
                <div className="mt-4 flex gap-2">
                  <Input
                    placeholder="Description"
                    className="flex-1"
                    value={incomeForm.description}
                    onChange={(e) => setIncomeForm((f) => ({ ...f, description: e.target.value }))}
                  />
                  <Input
                    placeholder="Amount"
                    type="number"
                    className="w-[120px]"
                    value={incomeForm.amount}
                    onChange={(e) => setIncomeForm((f) => ({ ...f, amount: e.target.value }))}
                  />
                  <Button
                    size="icon"
                    className="shrink-0 bg-green-600 hover:bg-green-700"
                    onClick={() =>
                      addTransactionMutation.mutate({
                        type: "INCOME",
                        category: "Income",
                        amount: Number(incomeForm.amount),
                        description: incomeForm.description,
                      })
                    }
                    disabled={!incomeForm.amount}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Outcome Section */}
            <Card className="border-l-4 border-l-red-500 shadow-sm hover-elevate">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-red-700">Outcome (Out)</CardTitle>
                  <CardDescription>Expenses, vendor payments, etc.</CardDescription>
                </div>
                <ArrowUp className="h-5 w-5 text-red-600" />
              </CardHeader>
              <CardContent>
                 <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Category</TableHead>
                      <TableHead>Note</TableHead>
                      <TableHead className="w-[100px] text-right">Amount</TableHead>
                      <TableHead className="w-[40px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {outcomes.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell className="font-medium">{tx.category}</TableCell>
                        <TableCell className="text-muted-foreground">{tx.description}</TableCell>
                        <TableCell className="text-right font-medium">₹{tx.amount.toLocaleString()}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={() => deleteTransactionMutation.mutate(tx.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {outcomes.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={3} className="text-muted-foreground italic">No expenses recorded for this date</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
                <div className="mt-4 grid grid-cols-[1fr_1.5fr_120px_auto] gap-2">
                   <Select
                    value={outcomeForm.category}
                    onValueChange={(value) => setOutcomeForm((f) => ({ ...f, category: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Cat" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="vendor">Vendor</SelectItem>
                      <SelectItem value="expense">Expense</SelectItem>
                      <SelectItem value="salary">Salary</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Note"
                    value={outcomeForm.note}
                    onChange={(e) => setOutcomeForm((f) => ({ ...f, note: e.target.value }))}
                  />
                  <Input
                    placeholder="Amt"
                    type="number"
                    value={outcomeForm.amount}
                    onChange={(e) => setOutcomeForm((f) => ({ ...f, amount: e.target.value }))}
                  />
                  <Button
                    size="icon"
                    className="shrink-0 bg-red-600 hover:bg-red-700"
                    onClick={() =>
                      addTransactionMutation.mutate({
                        type: "OUTCOME",
                        category: outcomeForm.category,
                        amount: Number(outcomeForm.amount),
                        description: outcomeForm.note,
                      })
                    }
                    disabled={!outcomeForm.amount}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-6 flex items-center justify-between">
               <div>
                 <p className="text-sm font-medium text-muted-foreground">Total Sale Calculation</p>
                 <p className="text-xs text-muted-foreground">Income - Outcome = Sale</p>
               </div>
               <div className="text-right">
                 <p className="text-3xl font-bold font-heading text-foreground">₹{(totalIncome - totalOutcome).toLocaleString()}</p>
                 <p className="text-sm text-green-600 font-medium">Net position</p>
               </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="milk" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
          <Card>
            <CardHeader>
              <CardTitle>Milk Collection Register</CardTitle>
              <CardDescription>Record daily milk collection from providers.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Provider Name</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Litres</TableHead>
                    <TableHead>Fat %</TableHead>
                    <TableHead>Rate/L</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="w-[40px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                    {(milkEntriesQuery.data?.entries ?? []).map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="font-medium">{entry.provider}</TableCell>
                        <TableCell>{entry.timeOfDay}</TableCell>
                        <TableCell>{entry.litres}</TableCell>
                        <TableCell>{entry.fat ?? "-"}</TableCell>
                        <TableCell>₹{entry.rate ?? "-"}</TableCell>
                        <TableCell className="text-right font-bold">₹{((entry.litres || 0) * (entry.rate || 0)).toLocaleString()}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={() => deleteMilkMutation.mutate(entry.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  {(milkEntriesQuery.data?.entries ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-muted-foreground italic">No milk entries yet</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-2 mt-4">
                <Input
                  placeholder="Provider"
                  value={milkForm.provider}
                  onChange={(e) => setMilkForm((f) => ({ ...f, provider: e.target.value }))}
                />
                <Select
                  value={milkForm.timeOfDay}
                  onValueChange={(value) => setMilkForm((f) => ({ ...f, timeOfDay: value }))}
                >
                  <SelectTrigger><SelectValue placeholder="Time" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Morning">Morning</SelectItem>
                    <SelectItem value="Evening">Evening</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  placeholder="Litres"
                  type="number"
                  value={milkForm.litres}
                  onChange={(e) => setMilkForm((f) => ({ ...f, litres: e.target.value }))}
                />
                <Input
                  placeholder="Fat %"
                  type="number"
                  value={milkForm.fat}
                  onChange={(e) => setMilkForm((f) => ({ ...f, fat: e.target.value }))}
                />
                <Input
                  placeholder="Rate/L"
                  type="number"
                  value={milkForm.rate}
                  onChange={(e) => setMilkForm((f) => ({ ...f, rate: e.target.value }))}
                />
              </div>
              <Button
                className="mt-3"
                onClick={() => addMilkMutation.mutate()}
                disabled={!milkForm.provider || !milkForm.litres}
              >
                {addMilkMutation.isPending ? "Saving..." : "Save Milk Entry"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="orders" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
          <Card>
            <CardHeader>
              <CardTitle>Daily Orders</CardTitle>
              <CardDescription>Track customer orders for this date.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer / Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="w-20 text-right">Qty</TableHead>
                    <TableHead className="w-[100px] text-right">Price</TableHead>
                    <TableHead className="w-[110px] text-right">Total</TableHead>
                    <TableHead className="w-10"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(ordersQuery.data?.orders ?? []).map((order) => (
                    <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.customerName || "-"}</TableCell>
                    <TableCell className="text-muted-foreground">{order.description || "-"}</TableCell>
                    <TableCell className="text-right">{order.quantity}</TableCell>
                    <TableCell className="text-right">₹{order.price.toLocaleString()}</TableCell>
                    <TableCell className="text-right font-semibold">
                      ₹{(order.quantity * order.price).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => deleteOrderMutation.mutate(order.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>                  
                  ))}
                  {(ordersQuery.data?.orders ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground py-6">
                        No orders for this date.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>

              <div className="border rounded-lg p-4 bg-muted/40 space-y-3">
                <p className="text-sm font-medium">Add New Order</p>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <Input
                    placeholder="Customer name"
                    value={orderForm.customerName}
                    onChange={(e) =>
                      setOrderForm((f) => ({ ...f, customerName: e.target.value }))
                    }
                  />
                  <Input
                    placeholder="Description"
                    value={orderForm.description}
                    onChange={(e) =>
                      setOrderForm((f) => ({ ...f, description: e.target.value }))
                    }
                  />
                  <Input
                    placeholder="Qty"
                    type="number"
                    value={orderForm.quantity}
                    onChange={(e) =>
                      setOrderForm((f) => ({ ...f, quantity: e.target.value }))
                    }
                  />
                  <Input
                    placeholder="Price"
                    type="number"
                    value={orderForm.price}
                    onChange={(e) =>
                      setOrderForm((f) => ({ ...f, price: e.target.value }))
                    }
                  />
                </div>
                <Button
                  className="mt-2"
                  onClick={() => addOrderMutation.mutate()}
                  disabled={
                    !orderForm.quantity ||
                    !orderForm.price ||
                    addOrderMutation.isPending
                  }
                >
                  {addOrderMutation.isPending ? "Saving..." : "Save Order"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
