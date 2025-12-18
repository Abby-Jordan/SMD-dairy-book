import { useState } from "react";
import { useStore } from "@/lib/store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Plus, CheckCircle2, XCircle, Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createStaff, fetchStaff, fetchStaffAttendance, setStaffAttendance } from "@/lib/api";
import { format } from "date-fns";

export default function StaffPage() {
  const { currentShopId } = useStore();
  const queryClient = useQueryClient();
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [newStaff, setNewStaff] = useState({ name: "", role: "", dailyRate: "" });

  const staffQuery = useQuery({
    queryKey: ["staff", currentShopId],
    queryFn: () => fetchStaff(currentShopId!),
    enabled: Boolean(currentShopId),
  });

  const attendanceQuery = useQuery({
    queryKey: ["staff-attendance", currentShopId, date],
    queryFn: () => fetchStaffAttendance(currentShopId!, date.slice(0, 7)),
    enabled: Boolean(currentShopId),
  });

  const createStaffMutation = useMutation({
    mutationFn: () =>
      createStaff({
        shopId: currentShopId!,
        name: newStaff.name,
        role: newStaff.role || undefined,
        dailyRate: Number(newStaff.dailyRate) || 0,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["staff", currentShopId] });
      setNewStaff({ name: "", role: "", dailyRate: "" });
    },
  });

  const setAttendanceMutation = useMutation({
    mutationFn: (args: { staffId: string; status: "PRESENT" | "ABSENT" }) =>
      setStaffAttendance({
        staffId: args.staffId,
        date,
        status: args.status,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["staff-attendance", currentShopId, date] });
    },
  });

  const staff = staffQuery.data?.staff ?? [];
  const todayAttendance = new Map(
    (attendanceQuery.data?.entries ?? []).map((e) => [e.staffId, e.status]),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-heading font-bold tracking-tight">Staff & Attendance</h2>
          <p className="text-muted-foreground">Manage employees and their daily attendance.</p>
        </div>
        <div className="flex items-center gap-3">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-auto"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Employee List</CardTitle>
            <CardDescription>View and manage staff details.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Daily Rate</TableHead>
                  <TableHead>Today's Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.map((s) => {
                  const status = todayAttendance.get(s.id);
                  return (
                    <TableRow key={s.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback>{s.name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <span className="font-medium">{s.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{s.role}</TableCell>
                      <TableCell>₹{s.dailyRate}/day</TableCell>
                      <TableCell>
                        {status === "PRESENT" && (
                          <Badge variant="default" className="bg-green-600 hover:bg-green-700">
                            Present
                          </Badge>
                        )}
                        {status === "ABSENT" && <Badge variant="destructive">Absent</Badge>}
                        {!status && (
                          <span className="text-xs text-muted-foreground">Not marked</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {staff.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                      No staff added yet. Use the form below to add employees.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            <div className="border-t pt-4 space-y-3">
              <p className="text-sm font-medium flex items-center gap-2">
                <Plus className="h-4 w-4" /> Add New Employee
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <Input
                  placeholder="Name"
                  value={newStaff.name}
                  onChange={(e) => setNewStaff((s) => ({ ...s, name: e.target.value }))}
                />
                <Input
                  placeholder="Role"
                  value={newStaff.role}
                  onChange={(e) => setNewStaff((s) => ({ ...s, role: e.target.value }))}
                />
                <Input
                  placeholder="Daily rate"
                  type="number"
                  value={newStaff.dailyRate}
                  onChange={(e) => setNewStaff((s) => ({ ...s, dailyRate: e.target.value }))}
                />
              </div>
              <Button
                onClick={() => createStaffMutation.mutate()}
                disabled={!newStaff.name || !newStaff.dailyRate || createStaffMutation.isPending}
              >
                {createStaffMutation.isPending ? "Saving..." : "Save Employee"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-muted/30">
          <CardHeader>
            <CardTitle>Quick Attendance</CardTitle>
            <CardDescription>Mark attendance for {date}.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {staff.map((s) => {
              const status = todayAttendance.get(s.id);
              return (
                <div
                  key={s.id}
                  className="flex items-center justify-between p-3 bg-background rounded-lg border shadow-sm"
                >
                  <div>
                    <p className="font-medium text-sm">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.role}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="icon"
                      variant={status === "PRESENT" ? "default" : "ghost"}
                      className={status === "PRESENT" ? "bg-green-600 h-8 w-8" : "h-8 w-8"}
                      onClick={() =>
                        setAttendanceMutation.mutate({ staffId: s.id, status: "PRESENT" })
                      }
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant={status === "ABSENT" ? "destructive" : "ghost"}
                      className="h-8 w-8"
                      onClick={() =>
                        setAttendanceMutation.mutate({ staffId: s.id, status: "ABSENT" })
                      }
                    >
                      <XCircle className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
            {staff.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Add staff first to start marking attendance.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
