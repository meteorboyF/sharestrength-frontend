import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import AccessibilityWidget from './components/AccessibilityWidget';
import RequireAuth from './components/RequireAuth';
import DemoBar from './components/DemoBar';
import AppShell from './components/AppShell';
import PublicLayout from './components/PublicLayout';
import { FeedbackHost } from './components/ui/feedback';
import { DEMO_MODE } from './demo/config';

// Pages
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import UserDashboard from './pages/UserDashboard';
import PaymentHistory from './pages/PaymentHistory';
import PaymentInsights from './pages/PaymentInsights';
import Resources from './pages/Resources';
import Marketplace from './pages/Marketplace';
import PostTask from './pages/PostTask';
import FindHelper from './pages/FindHelper';
import HelpMateDashboard from './pages/HelpMateDashboard';
import MyEarnings from './pages/MyEarnings';
import RegisterUser from './pages/RegisterUser';
import RegisterHelpMate from './pages/RegisterHelpMate';
import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import UserProfile from './pages/UserProfile';
import ProfileView from './pages/ProfileView';
import TaskStatus from './pages/TaskStatus';
import TrustedContacts from './pages/TrustedContacts';
import PublicUserProfile from './pages/PublicUserProfile';
import AdminDashboard from './pages/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import HelperManagement from './pages/admin/HelperManagement';
import PaymentManagement from './pages/admin/PaymentManagement';
import ReviewManagement from './pages/admin/ReviewManagement';
import ResourceManagement from './pages/admin/ResourceManagement';
import Messages from './pages/Messages';
import NotFound from './pages/NotFound';

// Scroll to top on every navigation (hash links are left alone).
const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
};

const PWD = ['pwd'];
const HELPER = ['helpmate'];
const ADMIN = ['admin'];

const ShopLayout = () => (localStorage.getItem('token') ? <AppShell /> : <PublicLayout />);

const guard = (element, roles) => <RequireAuth roles={roles}>{element}</RequireAuth>;

function App() {
  return (
    <CartProvider>
      <AccessibilityWidget />
      <FeedbackHost />
      <Router>
        <ScrollToTop />
        {DEMO_MODE && <DemoBar />}
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register-helpmate" element={<RegisterHelpMate />} />
          <Route path="/register-user" element={<RegisterUser />} />

          {/* Shop: app layout when signed in, public layout otherwise */}
          <Route element={<ShopLayout />}>
            <Route path="/marketplace" element={<Marketplace />} />
            <Route path="/marketplace/product/:id" element={<ProductDetails />} />
            <Route path="/cart" element={<Cart />} />
          </Route>

          {/* Signed-in app */}
          <Route element={guard(<AppShell />)}>
            <Route path="/my-profile" element={<UserProfile />} />
            <Route path="/resources" element={<Resources />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/profile/:type/:id" element={<ProfileView />} />
            <Route path="/user/:userId" element={<PublicUserProfile />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/messages/:conversationId" element={<Messages />} />

            {/* PWD user */}
            <Route path="/dashboard" element={guard(<UserDashboard />, PWD)} />
            <Route path="/payment" element={guard(<PaymentHistory />, PWD)} />
            <Route path="/payment-insights" element={guard(<PaymentInsights />, PWD)} />
            <Route path="/post-task" element={guard(<PostTask />, PWD)} />
            <Route path="/find-helper" element={guard(<FindHelper />, PWD)} />
            <Route path="/service-payment" element={<Navigate to="/payment" replace />} />
            <Route path="/trusted-contacts" element={guard(<TrustedContacts />, PWD)} />

            {/* HelpMate */}
            <Route path="/helper-dashboard" element={guard(<HelpMateDashboard />, HELPER)} />
            <Route path="/helpmate-dashboard" element={guard(<HelpMateDashboard />, HELPER)} />
            <Route path="/my-earnings" element={guard(<MyEarnings />, HELPER)} />
            <Route path="/task-status" element={guard(<TaskStatus />, HELPER)} />

            {/* Admin */}
            <Route path="/admin-dashboard" element={guard(<AdminDashboard />, ADMIN)} />
            <Route path="/admin/users" element={guard(<UserManagement />, ADMIN)} />
            <Route path="/admin/helpers" element={guard(<HelperManagement />, ADMIN)} />
            <Route path="/admin/payments" element={guard(<PaymentManagement />, ADMIN)} />
            <Route path="/admin/reviews" element={guard(<ReviewManagement />, ADMIN)} />
            <Route path="/admin/resources" element={guard(<ResourceManagement />, ADMIN)} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </CartProvider>
  );
}

export default App;
