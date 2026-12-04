import { useEffect, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { CartDrawer } from "./components/CartDrawer";
import { Footer } from "./components/Footer";
import { Navbar } from "./components/Navbar";
import { PageLoader } from "./components/ui";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { ToastProvider } from "./context/ToastContext";
import { Account } from "./pages/Account";
import { AuthPage } from "./pages/Auth";
import { Checkout } from "./pages/Checkout";
import { Credits } from "./pages/Credits";
import { Home } from "./pages/Home";
import { PrivacyPolicy, TermsAndConditions } from "./pages/Legal";
import { NotFound } from "./pages/NotFound";
import { OrderTracking } from "./pages/OrderTracking";
import { Orders } from "./pages/Orders";
import { Partner } from "./pages/Partner";
import { Restaurants } from "./pages/Restaurants";
import { StoreDashboard } from "./pages/StoreDashboard";
import { StoreMenu } from "./pages/StoreMenu";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

function RequireUser({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) {
    return <Navigate to={`/signin?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  return <>{children}</>;
}

function RequireStore({ children }: { children: ReactNode }) {
  const { store, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!store) return <Navigate to="/partner" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <ToastProvider>
            <ScrollToTop />
            <div className="flex min-h-screen flex-col">
              <Navbar />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/restaurants" element={<Restaurants />} />
                  <Route path="/restaurants/:id" element={<StoreMenu />} />
                  <Route path="/signin" element={<AuthPage mode="signin" />} />
                  <Route path="/signup" element={<AuthPage mode="signup" />} />
                  <Route path="/credits" element={<Credits />} />
                  <Route path="/privacy" element={<PrivacyPolicy />} />
                  <Route path="/terms" element={<TermsAndConditions />} />
                  <Route path="/partner" element={<Partner />} />
                  <Route
                    path="/checkout"
                    element={
                      <RequireUser>
                        <Checkout />
                      </RequireUser>
                    }
                  />
                  <Route
                    path="/orders"
                    element={
                      <RequireUser>
                        <Orders />
                      </RequireUser>
                    }
                  />
                  <Route
                    path="/orders/:id"
                    element={
                      <RequireUser>
                        <OrderTracking />
                      </RequireUser>
                    }
                  />
                  <Route
                    path="/account"
                    element={
                      <RequireUser>
                        <Account />
                      </RequireUser>
                    }
                  />
                  <Route
                    path="/partner/dashboard"
                    element={
                      <RequireStore>
                        <StoreDashboard />
                      </RequireStore>
                    }
                  />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </main>
              <Footer />
            </div>
            <CartDrawer />
          </ToastProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
