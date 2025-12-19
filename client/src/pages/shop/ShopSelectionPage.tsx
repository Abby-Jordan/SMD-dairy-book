import { useStore } from "@/lib/store";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Store, ArrowRight, MapPin, Calendar } from "lucide-react";
import logoUrl from '@assets/generated_images/minimalist_dairy_ledger_logo.png';
import { format } from "date-fns";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createShop, fetchShops } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useState } from "react";
import { updateShop } from "@/lib/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Edit2 } from "lucide-react";

export default function ShopSelectionPage() {
  const { setCurrentShop, user, logout } = useStore();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [newShop, setNewShop] = useState({ name: "", address: "" });

  // Edit Shop State
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingShop, setEditingShop] = useState<{ id: string, name: string, address: string } | null>(null);
  const [editForm, setEditForm] = useState({ name: "", address: "" });

  const shopsQuery = useQuery({
    queryKey: ["shops", user?.id],
    queryFn: () => fetchShops(user?.id || ""),
    enabled: Boolean(user?.id),
  });

  const createShopMutation = useMutation({
    mutationFn: () =>
      createShop({
        name: newShop.name,
        address: newShop.address,
        ownerId: user!.id,
      }),
    onSuccess: () => {
      toast.success("Shop created");
      setNewShop({ name: "", address: "" });
      queryClient.invalidateQueries({ queryKey: ["shops", user?.id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateShopMutation = useMutation({
    mutationFn: (data: { name: string; address: string }) =>
      updateShop(editingShop!.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["shops", user?.id] });
      toast.success("Shop details updated");
      setIsEditOpen(false);
      setEditingShop(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleSelectShop = (shopId: string) => {
    setCurrentShop(shopId);
    setLocation("/dashboard");
  };

  const handleEditClick = (e: React.MouseEvent, shop: any) => {
    e.stopPropagation();
    setEditingShop(shop);
    setEditForm({ name: shop.name, address: shop.address });
    setIsEditOpen(true);
  };

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="bg-background border-b border-border py-4 px-6 md:px-12 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <img src={logoUrl} alt="DairyBook" className="h-8 w-8 rounded-md" />
          <h1 className="font-heading font-bold text-xl">DairyBook</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground hidden sm:inline">Logged in as <span className="font-medium text-foreground">{user?.email}</span></span>
          <Button variant="outline" size="sm" onClick={() => logout()}>Logout</Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-6 md:p-12 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-heading font-bold tracking-tight text-foreground">Select Shop</h2>
            <p className="text-muted-foreground mt-1">Choose a shop to manage or create a new one.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              placeholder="Shop name"
              value={newShop.name}
              onChange={(e) => setNewShop((s) => ({ ...s, name: e.target.value }))}
            />
            <Input
              placeholder="Address"
              value={newShop.address}
              onChange={(e) => setNewShop((s) => ({ ...s, address: e.target.value }))}
            />
            <Button
              className="shadow-lg hover-elevate whitespace-nowrap"
              onClick={() => createShopMutation.mutate()}
              disabled={!newShop.name || !newShop.address || createShopMutation.isPending}
            >
              <Plus className="mr-2 h-4 w-4" /> {createShopMutation.isPending ? "Saving..." : "Create Shop"}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {shopsQuery.data?.shops.map((shop) => (
            <Card key={shop.id} className="hover-elevate-2 transition-all cursor-pointer group border-transparent hover:border-primary/20 relative" onClick={() => handleSelectShop(shop.id)}>
              <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-background" onClick={(e) => handleEditClick(e, shop)}>
                  <Edit2 className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                </Button>
              </div>
              <CardHeader className="pb-3">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center mb-2 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Store className="h-5 w-5" />
                </div>
                <CardTitle className="text-xl">{shop.name}</CardTitle>
                <CardDescription className="flex items-center gap-1 mt-1">
                  <MapPin className="h-3 w-3" /> {shop.address}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground flex items-center gap-2">
                  <Calendar className="h-3 w-3" /> Created {format(new Date(), 'MMM yyyy')}
                </div>
              </CardContent>
              <CardFooter className="pt-0">
                <Button variant="ghost" className="w-full group-hover:bg-primary/5 justify-between">
                  Open Dashboard <ArrowRight className="h-4 w-4 ml-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                </Button>
              </CardFooter>
            </Card>
          ))}

          <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
            <DialogContent onClick={(e) => e.stopPropagation()}>
              <DialogHeader>
                <DialogTitle>Edit Shop Details</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Shop Name</Label>
                  <Input value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Address</Label>
                  <Input value={editForm.address} onChange={e => setEditForm({ ...editForm, address: e.target.value })} />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
                <Button onClick={() => updateShopMutation.mutate(editForm)} disabled={updateShopMutation.isPending}>
                  {updateShopMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Add New Placeholder */}
          <button className="h-full min-h-[200px] rounded-xl border-2 border-dashed border-muted-foreground/20 hover:border-primary/50 hover:bg-primary/5 flex flex-col items-center justify-center gap-3 transition-all group text-muted-foreground hover:text-primary" onClick={() => {
            if (!newShop.name || !newShop.address) {
              toast.error("Enter shop name and address above");
              return;
            }
            createShopMutation.mutate();
          }}>
            <div className="h-12 w-12 rounded-full bg-muted group-hover:bg-background flex items-center justify-center">
              <Plus className="h-6 w-6" />
            </div>
            <span className="font-medium">Add Another Shop</span>
          </button>
        </div>

        {shopsQuery.isLoading && <p className="text-muted-foreground">Loading shops...</p>}
        {shopsQuery.isError && <p className="text-destructive">Unable to load shops</p>}
      </main>
    </div>
  );
}
