import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useStore } from "@/lib/store";
import {
  LayoutDashboard,
  Store,
  Users,
  Milk,
  NotebookPen,
  ShoppingBag,
  FileBarChart,
  LogOut,
  Menu,
  X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import logoUrl from '@assets/generated_images/minimalist_dairy_ledger_logo.png';
import { useQuery } from "@tanstack/react-query";
import { fetchShops } from "@/lib/api";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user, logout, currentShopId, setCurrentShop } = useStore();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const shopsQuery = useQuery({
    queryKey: ["shops", user?.id],
    queryFn: () => fetchShops(user?.id || ""),
    enabled: Boolean(user?.id),
  });
  const currentShop = shopsQuery.data?.shops.find((s) => s.id === currentShopId);

  const navItems = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
    { icon: NotebookPen, label: "Daily Entry", href: "/daily" },
    { icon: Users, label: "Customers", href: "/customers" },
    { icon: Milk, label: "Milk Providers", href: "/providers" },
    { icon: Users, label: "Staff", href: "/staff" },
    { icon: ShoppingBag, label: "Orders", href: "/orders" },
    { icon: FileBarChart, label: "Reports", href: "/reports" },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      <div className="p-6 border-b border-sidebar-border flex items-center gap-3">
        <img src={logoUrl} alt="DairyBook" className="h-8 w-8 rounded-md bg-white p-1" />
        <div>
          <h1 className="font-heading font-bold text-lg leading-none">DairyBook</h1>
          <p className="text-xs text-sidebar-foreground/60">Business Manager</p>
        </div>
      </div>

      <div className="px-4 py-4">
        <div className="mb-4 px-2">
          <label className="text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider mb-2 block">
            Current Shop
          </label>
          <div className="flex items-center gap-2 p-2 rounded-md bg-sidebar-accent/50 border border-sidebar-border">
            <Store className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium truncate flex-1">{currentShop?.name || "Select Shop"}</span>
            <Link href="/shops">
              <Button variant="ghost" size="icon" className="h-6 w-6 ml-1 hover:text-primary">
                <span className="sr-only">Switch</span>
                <svg width="10" height="10" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-3 w-3"><path d="M2.14645 11.1464C1.95118 11.3417 1.95118 11.6583 2.14645 11.8536C2.34171 12.0488 2.65829 12.0488 2.85355 11.8536L6.85355 7.85355C7.04882 7.65829 7.04882 7.34171 6.85355 7.14645L2.85355 3.14645C2.65829 2.95118 2.34171 2.95118 2.14645 3.14645C1.95118 3.34171 1.95118 3.65829 2.14645 3.85355L5.79289 7.5L2.14645 11.1464Z" fill="currentColor" fillRule="evenodd" clipRule="evenodd"></path></svg>
              </Button>
            </Link>
          </div>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <button
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors",
                    isActive
                      ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                      : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-sidebar-foreground/80"
                  )}
                >
                  <item.icon className={cn("h-4 w-4", isActive ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/60")} />
                  {item.label}
                </button>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-3 px-2 py-2">
          <Avatar className="h-8 w-8 border border-border">
            <AvatarImage src="" />
            <AvatarFallback className="bg-primary/10 text-primary text-xs">
              {user?.name?.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={() => logout()} title="Logout">
            <LogOut className="h-4 w-4 text-muted-foreground hover:text-destructive transition-colors" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden md:block w-64 h-full shrink-0">
        <SidebarContent />
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetContent side="left" className="p-0 w-64 border-r border-sidebar-border">
          <SidebarContent />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <header className="md:hidden h-14 border-b border-border bg-sidebar flex items-center px-4 justify-between shrink-0">
          <div className="flex items-center gap-2">
            <img src={logoUrl} alt="DairyBook" className="h-6 w-6 rounded-sm" />
            <span className="font-heading font-bold text-lg">DairyBook</span>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(true)}>
            <Menu className="h-5 w-5" />
          </Button>
        </header>

        <main className="flex-1 overflow-auto p-4 md:p-8 bg-muted/20">
          <div className="max-w-6xl mx-auto animate-in fade-in duration-500">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
