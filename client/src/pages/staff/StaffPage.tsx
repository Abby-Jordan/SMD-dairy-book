import { useState, useEffect } from "react";
import { z } from "zod";
import { useStore } from "@/lib/store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Plus, CheckCircle2, XCircle, Calendar, Edit2, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createStaff, fetchStaff, updateStaff, deleteStaff, setStaffAttendance } from "@/lib/api";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { staffSchema } from "@shared/schema";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export default function StaffPage() {
  const { currentShopId } = useStore();
  const queryClient = useQueryClient();
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [editingStaff, setEditingStaff] = useState<any>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const staffQuery = useQuery({
    queryKey: ["staff", currentShopId, date],
    queryFn: () => fetchStaff(currentShopId!, date),
    enabled: Boolean(currentShopId),
  });

  const createStaffMutation = useMutation({
    mutationFn: async (data: any) => {
      const { status, ...staffData } = data;
      const res = await createStaff({ ...staffData, shopId: currentShopId!, createdDate: date });
      // If a status was selected, set it immediately
      if (status && res.staff?.id) {
        await setStaffAttendance({ staffId: res.staff.id, date, status });
      }
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["staff", currentShopId] });
      setIsAddDialogOpen(false);
      addForm.reset();
      toast.success("Staff member added successfully");
    },
    onError: (error: Error) => {
      console.error("[StaffPage] Create error:", error);
      toast.error(error.message || "Failed to add staff");
    },
  });

  const updateStaffMutation = useMutation({
    mutationFn: async ({ id, data, status }: { id: string; data: any; status: string }) => {
      console.log("[StaffPage] Updating staff:", id, data, status);
      const results = [];

      // Update basic info if data is not empty
      if (Object.keys(data).length > 0) {
        results.push(updateStaff(id, data));
      }

      // Update attendance status
      results.push(setStaffAttendance({ staffId: id, date, status: status as any }));

      return Promise.all(results);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["staff", currentShopId] });
      setIsEditDialogOpen(false);
      toast.success("Staff updated successfully");
    },
    onError: (error: any) => {
      console.error("[StaffPage] Update error:", error);
      toast.error(error.message || "Failed to update staff");
    },
  });

  const deleteStaffMutation = useMutation({
    mutationFn: (id: string) => deleteStaff(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["staff", currentShopId] });
      toast.success("Staff deleted successfully");
    },
    onError: (error: any) => {
      console.error("[StaffPage] Delete error:", error);
      toast.error("Failed to delete staff");
    },
  });

  const staff = staffQuery.data?.staff ?? [];

  const addForm = useForm({
    resolver: zodResolver(
      staffSchema
        .omit({ id: true, shopId: true, createdDate: true, deletedDate: true })
        .extend({
          status: z.enum(["PRESENT", "ABSENT"]),
        })
    ),
    defaultValues: {
      name: "",
      role: "",
      dailyRate: 0,
      status: "PRESENT",
    },
  });

  const editForm = useForm({
    resolver: zodResolver(
      staffSchema
        .omit({ id: true, shopId: true, createdDate: true, deletedDate: true })
        .partial()
        .extend({
          status: z.enum(["PRESENT", "ABSENT"]).optional(),
        })
    ),
    defaultValues: {
      name: "",
      role: "",
      dailyRate: 0,
      status: "PRESENT",
    },
  });

  useEffect(() => {
    if (editingStaff) {
      editForm.reset({
        name: editingStaff.name,
        role: editingStaff.role || "",
        dailyRate: editingStaff.dailyRate,
        status: editingStaff.status || "PRESENT",
      });
    }
  }, [editingStaff, editForm]);

  const onAddSubmit = (data: any) => {
    createStaffMutation.mutate(data);
  };

  const onEditSubmit = (data: any) => {
    const { status, ...rest } = data;
    updateStaffMutation.mutate({ id: editingStaff.id, data: rest, status });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-heading font-bold tracking-tight">Staff Management</h2>
          <p className="text-muted-foreground">Manage employees and their cascading attendance.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 bg-muted/40 p-1 rounded-md border">
            <Calendar className="h-4 w-4 ml-2 text-muted-foreground" />
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-auto border-none bg-transparent h-8 focus-visible:ring-0"
            />
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" /> Add Staff
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Employee</DialogTitle>
              </DialogHeader>
              <form onSubmit={addForm.handleSubmit(onAddSubmit)} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="add-name">Name</Label>
                  <Input id="add-name" {...addForm.register("name")} />
                  {addForm.formState.errors.name && <p className="text-xs text-destructive">{addForm.formState.errors.name.message as string}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="add-role">Role</Label>
                  <Input id="add-role" {...addForm.register("role")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="add-rate">Daily Rate (₹)</Label>
                  <Input id="add-rate" type="number" {...addForm.register("dailyRate", { valueAsNumber: true })} />
                </div>
                <div className="space-y-3">
                  <Label>Initial Status for {format(new Date(date), "MMM d")}</Label>
                  <RadioGroup
                    defaultValue="PRESENT"
                    onValueChange={(value) => addForm.setValue("status", value as any)}
                    className="flex gap-4"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="PRESENT" id="add-present" />
                      <Label htmlFor="add-present" className="font-normal">Present</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="ABSENT" id="add-absent" />
                      <Label htmlFor="add-absent" className="font-normal">Absent</Label>
                    </div>
                  </RadioGroup>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={createStaffMutation.isPending}>
                    {createStaffMutation.isPending ? "Saving..." : "Add Staff"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Staff List for {format(new Date(date), "MMMM d, yyyy")}</CardTitle>
          <CardDescription>
            Showing active staff on this date. Status changes cascade to future dates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Daily Rate</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.map((s: any) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback>{s.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span className="font-medium">{s.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{s.role || "N/A"}</TableCell>
                  <TableCell>₹{s.dailyRate}</TableCell>
                  <TableCell>
                    {s.status === "PRESENT" ? (
                      <Badge variant="default" className="bg-green-600 hover:bg-green-700">
                        <CheckCircle2 className="h-3 w-3 mr-1" /> Present
                      </Badge>
                    ) : (
                      <Badge variant="destructive">
                        <XCircle className="h-3 w-3 mr-1" /> Absent
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingStaff(s);
                          setIsEditDialogOpen(true);
                        }}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="text-destructive">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Remove Staff Member?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will set the employee's deleted date to {date}. They will no longer appear from this date onwards, but historical records will be preserved.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteStaffMutation.mutate(s.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Confirm
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {staff.length === 0 && !staffQuery.isLoading && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                    No active staff for this date.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Employee: {editingStaff?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Name</Label>
              <Input id="edit-name" {...editForm.register("name")} />
              {editForm.formState.errors.name && <p className="text-xs text-destructive">{editForm.formState.errors.name.message as string}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-role">Role</Label>
              <Input id="edit-role" {...editForm.register("role")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-rate">Daily Rate (₹)</Label>
              <Input id="edit-rate" type="number" {...editForm.register("dailyRate", { valueAsNumber: true })} />
            </div>
            <div className="space-y-3">
              <Label>Status for {format(new Date(date), "MMM d")}</Label>
              <RadioGroup
                defaultValue={editingStaff?.status || "PRESENT"}
                onValueChange={(value) => editForm.setValue("status", value)}
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="PRESENT" id="present" />
                  <Label htmlFor="present" className="font-normal">Present</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="ABSENT" id="absent" />
                  <Label htmlFor="absent" className="font-normal">Absent</Label>
                </div>
              </RadioGroup>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={updateStaffMutation.isPending}>
                {updateStaffMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
