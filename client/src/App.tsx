import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/auth/LoginPage";
import ShopSelectionPage from "@/pages/shop/ShopSelectionPage";
import DashboardPage from "@/pages/dashboard/DashboardPage";
import DailyEntryPage from "@/pages/daily/DailyEntryPage";
import CustomersPage from "@/pages/customers/CustomersPage";
import CustomerDetailPage from "@/pages/customers/CustomerDetailPage";
import StaffPage from "@/pages/staff/StaffPage";
import OrdersPage from "@/pages/orders/OrdersPage";
import ReportsPage from "@/pages/reports/ReportsPage";
import AppLayout from "@/components/layout/AppLayout";
import { useStore } from "@/lib/store";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, currentShopId } = useStore();
  const [, setLocation] = useLocation();

  if (!user) {
    return <LoginPage />;
  }

  if (!currentShopId && Component !== ShopSelectionPage) {
    return <ShopSelectionPage />;
  }

  if (Component === ShopSelectionPage) {
     return <ShopSelectionPage />;
  }

  return (
    <AppLayout>
      <Component />
    </AppLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={LoginPage} />
      <Route path="/shops">
        <ProtectedRoute component={ShopSelectionPage} />
      </Route>
      <Route path="/dashboard">
        <ProtectedRoute component={DashboardPage} />
      </Route>
      <Route path="/daily">
        <ProtectedRoute component={DailyEntryPage} />
      </Route>
      <Route path="/customers">
        <ProtectedRoute component={CustomersPage} />
      </Route>
      <Route path="/customers/:id">
        <ProtectedRoute component={CustomerDetailPage} />
      </Route>
      <Route path="/staff">
        <ProtectedRoute component={StaffPage} />
      </Route>
      <Route path="/orders">
        <ProtectedRoute component={OrdersPage} />
      </Route>
      <Route path="/reports">
        <ProtectedRoute component={ReportsPage} />
      </Route>
      <Route path="/providers">
         {/* Reusing Daily Entry's Milk tab logic or placeholder for now */}
        <ProtectedRoute component={DailyEntryPage} />
      </Route>
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
