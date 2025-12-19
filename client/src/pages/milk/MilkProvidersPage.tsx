import { useState } from "react";
import { useStore } from "@/lib/store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Trash2, Milk } from "lucide-react";
import { format } from "date-fns";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    createMilkEntry,
    deleteMilkEntry,
    fetchMilkEntries,
} from "@/lib/api";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export default function MilkProvidersPage() {
    const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
    const [view, setView] = useState<"daily" | "monthly">("daily");
    const [selectedMonth, setSelectedMonth] = useState(format(new Date(), "yyyy-MM"));
    const { currentShopId } = useStore();
    const queryClient = useQueryClient();

    const [form, setForm] = useState({
        provider: "",
        timeOfDay: "Morning",
        litres: "",
        fat: "4.5",
        rate: "45",
    });

    const dailyQuery = useQuery({
        queryKey: ["milk-entries-daily", currentShopId, date],
        queryFn: () => fetchMilkEntries(currentShopId!, date),
        enabled: Boolean(currentShopId),
    });

    const monthlyQuery = useQuery({
        queryKey: ["milk-entries-monthly", currentShopId, selectedMonth],
        queryFn: () => fetchMilkEntries(currentShopId!, undefined, selectedMonth),
        enabled: Boolean(currentShopId) && view === "monthly",
    });

    const addMutation = useMutation({
        mutationFn: () =>
            createMilkEntry({
                shopId: currentShopId!,
                provider: form.provider,
                timeOfDay: form.timeOfDay,
                litres: Number(form.litres),
                fat: Number(form.fat),
                rate: Number(form.rate),
                date,
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["milk-entries-daily", currentShopId, date] });
            queryClient.invalidateQueries({ queryKey: ["milk-entries-monthly", currentShopId, selectedMonth] });
            setForm({
                provider: "",
                timeOfDay: "Morning",
                litres: "",
                fat: "4.5",
                rate: "45",
            });
            toast.success("Entry added");
        },
        onError: (err: Error) => toast.error(err.message),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) => deleteMilkEntry(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["milk-entries-daily", currentShopId, date] });
            queryClient.invalidateQueries({ queryKey: ["milk-entries-monthly", currentShopId, selectedMonth] });
            toast.success("Entry deleted");
        },
        onError: (err: Error) => toast.error(err.message),
    });

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-heading font-bold tracking-tight">Milk Providers</h2>
                    <p className="text-muted-foreground">Manage vendor milk collection and monthly summaries.</p>
                </div>
                <div className="flex items-center gap-2">
                    <div className="flex bg-muted p-1 rounded-md">
                        <Button
                            variant={view === "daily" ? "secondary" : "ghost"}
                            size="sm"
                            onClick={() => setView("daily")}
                            className="h-8 shadow-none"
                        >
                            Daily
                        </Button>
                        <Button
                            variant={view === "monthly" ? "secondary" : "ghost"}
                            size="sm"
                            onClick={() => setView("monthly")}
                            className="h-8 shadow-none"
                        >
                            Monthly
                        </Button>
                    </div>
                </div>
            </div>

            <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6">
                    <div className="flex items-center gap-4">
                        {view === "daily" ? (
                            <div className="flex items-center gap-3 bg-muted/30 p-2 rounded-lg border">
                                <Label htmlFor="date" className="font-medium whitespace-nowrap pl-2">Select Date:</Label>
                                <Input
                                    id="date"
                                    type="date"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    className="w-auto border-none shadow-none focus-visible:ring-0 bg-transparent h-8"
                                />
                            </div>
                        ) : (
                            <div className="flex items-center gap-3 bg-muted/30 p-2 rounded-lg border">
                                <Label htmlFor="month" className="font-medium whitespace-nowrap pl-2">Select Month:</Label>
                                <Input
                                    id="month"
                                    type="month"
                                    value={selectedMonth}
                                    onChange={(e) => setSelectedMonth(e.target.value)}
                                    className="w-auto border-none shadow-none focus-visible:ring-0 bg-transparent h-8"
                                />
                            </div>
                        )}
                    </div>
                    <CardTitle className="flex items-center gap-2 text-primary">
                        <Milk className="h-5 w-5" />
                        {view === "daily" ? "Daily Register" : "Monthly Summary"}
                    </CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                    {view === "daily" ? (
                        <div className="space-y-8">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Provider Name</TableHead>
                                        <TableHead>Entries</TableHead>
                                        <TableHead>Total Litres</TableHead>
                                        <TableHead>Avg Fat %</TableHead>
                                        <TableHead className="text-right">Total Amount</TableHead>
                                        <TableHead className="w-[40px]"></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {(() => {
                                        const entries = dailyQuery.data?.entries ?? [];
                                        const grouped: Record<string, {
                                            originalName: string;
                                            ids: string[];
                                            count: number;
                                            litres: number;
                                            fats: number[];
                                            amount: number;
                                        }> = {};

                                        entries.forEach(entry => {
                                            const key = entry.provider.trim().toLowerCase();
                                            if (!grouped[key]) {
                                                grouped[key] = {
                                                    originalName: entry.provider,
                                                    ids: [],
                                                    count: 0,
                                                    litres: 0,
                                                    fats: [],
                                                    amount: 0
                                                };
                                            }
                                            grouped[key].ids.push(entry.id);
                                            grouped[key].count++;
                                            grouped[key].litres += entry.litres;
                                            if (entry.fat) grouped[key].fats.push(entry.fat);
                                            grouped[key].amount += (entry.litres * (entry.rate || 0));
                                        });

                                        return Object.values(grouped).map(group => (
                                            <TableRow key={group.ids[0]}>
                                                <TableCell className="font-medium">{group.originalName}</TableCell>
                                                <TableCell className="text-muted-foreground text-xs">{group.count} entry/ies</TableCell>
                                                <TableCell>{group.litres.toFixed(2)} L</TableCell>
                                                <TableCell>{group.fats.length > 0 ? (group.fats.reduce((a, b) => a + b, 0) / group.fats.length).toFixed(1) : "-"}%</TableCell>
                                                <TableCell className="text-right font-bold">₹{group.amount.toLocaleString()}</TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex justify-end">
                                                        {group.ids.length === 1 && (
                                                            <Button
                                                                size="icon"
                                                                variant="ghost"
                                                                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                                                onClick={() => deleteMutation.mutate(group.ids[0])}
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ));
                                    })()}
                                    {(dailyQuery.data?.entries ?? []).length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center text-muted-foreground py-12 italic">
                                                No entries found for {format(new Date(date), "MMMM d, yyyy")}
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>

                            <div className="bg-muted/40 p-6 rounded-xl border border-dashed border-muted-foreground/20">
                                <h3 className="text-sm font-semibold mb-4 uppercase tracking-wider text-muted-foreground">Add Milk Entry</h3>
                                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Provider</Label>
                                        <Input
                                            placeholder="Name"
                                            value={form.provider}
                                            onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Time</Label>
                                        <Select
                                            value={form.timeOfDay}
                                            onValueChange={(value) => setForm((f) => ({ ...f, timeOfDay: value }))}
                                        >
                                            <SelectTrigger><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Morning">Morning</SelectItem>
                                                <SelectItem value="Evening">Evening</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Litres</Label>
                                        <Input
                                            type="number"
                                            placeholder="0.00"
                                            value={form.litres}
                                            onChange={(e) => setForm((f) => ({ ...f, litres: e.target.value }))}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Fat %</Label>
                                        <Input
                                            type="number"
                                            placeholder="4.5"
                                            value={form.fat}
                                            onChange={(e) => setForm((f) => ({ ...f, fat: e.target.value }))}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Rate</Label>
                                        <Input
                                            type="number"
                                            placeholder="45"
                                            value={form.rate}
                                            onChange={(e) => setForm((f) => ({ ...f, rate: e.target.value }))}
                                        />
                                    </div>
                                </div>
                                <Button
                                    className="mt-6 w-full sm:w-auto"
                                    onClick={() => addMutation.mutate()}
                                    disabled={!form.provider || !form.litres || addMutation.isPending}
                                >
                                    {addMutation.isPending ? "Saving..." : "Save Daily Entry"}
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Provider Name</TableHead>
                                    <TableHead className="text-center">Days Supplied</TableHead>
                                    <TableHead className="text-center">Total Litres</TableHead>
                                    <TableHead className="text-center">Avg Fat</TableHead>
                                    <TableHead className="text-center">Avg Rate</TableHead>
                                    <TableHead className="text-right">Total Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {(() => {
                                    const entries = monthlyQuery.data?.entries ?? [];
                                    const grouped: Record<string, {
                                        name: string;
                                        days: Set<string>;
                                        litres: number;
                                        fats: number[];
                                        rates: number[];
                                        totalAmount: number;
                                    }> = {};

                                    entries.forEach(entry => {
                                        const key = entry.provider.trim().toLowerCase();
                                        if (!grouped[key]) {
                                            grouped[key] = {
                                                name: entry.provider,
                                                days: new Set(),
                                                litres: 0,
                                                fats: [],
                                                rates: [],
                                                totalAmount: 0
                                            };
                                        }
                                        grouped[key].days.add(entry.date);
                                        grouped[key].litres += entry.litres;
                                        if (entry.fat) grouped[key].fats.push(entry.fat);
                                        if (entry.rate) grouped[key].rates.push(entry.rate);
                                        grouped[key].totalAmount += (entry.litres * (entry.rate || 0));
                                    });

                                    return Object.values(grouped).map(group => (
                                        <TableRow key={group.name}>
                                            <TableCell className="font-medium">{group.name}</TableCell>
                                            <TableCell className="text-center font-semibold">{group.days.size}</TableCell>
                                            <TableCell className="text-center">{group.litres.toFixed(1)} L</TableCell>
                                            <TableCell className="text-center">{group.fats.length > 0 ? (group.fats.reduce((a, b) => a + b, 0) / group.fats.length).toFixed(1) : "-"}%</TableCell>
                                            <TableCell className="text-center">₹{group.rates.length > 0 ? (group.rates.reduce((a, b) => a + b, 0) / group.rates.length).toFixed(1) : "-"}</TableCell>
                                            <TableCell className="text-right font-bold text-primary">₹{group.totalAmount.toLocaleString()}</TableCell>
                                        </TableRow>
                                    ));
                                })()}
                                {(monthlyQuery.data?.entries ?? []).length === 0 && !monthlyQuery.isLoading && (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center text-muted-foreground py-12 italic">
                                            No records found for {format(new Date(selectedMonth + "-01"), "MMMM yyyy")}
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
