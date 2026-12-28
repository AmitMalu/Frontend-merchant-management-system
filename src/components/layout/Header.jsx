import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router';
import {
  User,
  LogOut,
  ChevronDown,
  Settings,
  HelpCircle,
  Wallet,
  Ticket,
  Bell,
  RefreshCw
} from 'lucide-react';
import api from '../../constants/API/axiosInstance';
import logoImage from '../../assets/SD-2.jpg';
import ChangePasswordModal from './ChangePasswordModal';
import { ALERTS_CHANGED_EVENT } from '../Admin/monitoringEvents';
import { WALLET_BALANCE_CHANGED_EVENT } from './walletEvents';

const Header = ({ userType }) => {
  const [profileData, setProfileData] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [openAlertCount, setOpenAlertCount] = useState(0);

  const userEmail = localStorage.getItem("userEmail") || "";

  // Fetch profile dynamically
  const fetchProfile = async () => {
    try {
      if (userType === 'franchise') {
        const res = await api.get('/franchise/profile', {
          params: {
            email: userEmail
          }
        });
        setProfileData({
          name: res.data.franchiseName,
          email: res.data.contactPersonEmail,
          walletBalance: res.data.walletBalance,
          initials: res.data.franchiseName
            ? res.data.franchiseName.substring(0, 2).toUpperCase()
            : 'FR'
        });
        localStorage.setItem("customerId", res?.data?.id)
      } else if (userType === 'merchant') {
        const res = await api.get('/merchants/profile', {
          params: {
            email: userEmail
          }
        });
        setProfileData({
          name: res.data.businessName,
          email: res.data.contactPersonEmail,
          walletBalance: res.data.walletBalance,
          initials: res.data.businessName
            ? res.data.businessName.substring(0, 2).toUpperCase()
            : 'ME'
        });
        localStorage.setItem("customerId", res?.data?.id)
        // if merchant belongs to franchise, also store it for conditional rendering
        if (res.data.franchiseId) {
          localStorage.setItem("franchiseId", res.data.franchiseId);
        }
      } else {
        // Admin → no API call
        setProfileData({
          name: 'Admin User',
          email: userEmail,
          initials: 'AD'
        });
      }
    } catch (err) {
      console.error('Profile fetch error:', err);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [userType]);

  // Wallet refresh button (merchant and franchise): reloads the profile to get the latest balance.
  const [refreshingWallet, setRefreshingWallet] = useState(false);
  const refreshWallet = async () => {
    if (refreshingWallet) return;
    setRefreshingWallet(true);
    try {
      await fetchProfile();
    } finally {
      setRefreshingWallet(false);
    }
  };

  // Refresh the header's wallet balance immediately when a credit/debit
  // transfer completes elsewhere (e.g. the franchise Credit/Debit Wallet
  // page), instead of only updating on next login/page reload.
  useEffect(() => {
    const handleWalletBalanceChanged = () => fetchProfile();
    window.addEventListener(WALLET_BALANCE_CHANGED_EVENT, handleWalletBalanceChanged);
    return () => window.removeEventListener(WALLET_BALANCE_CHANGED_EVENT, handleWalletBalanceChanged);
  }, [userType]);

  // Transaction Monitoring open-alert badge — admin/super_admin only.
  // Polls rather than pushing; fine at current alert volume, and avoids
  // adding any new realtime infrastructure for a badge count.
  useEffect(() => {
    if (!["admin", "super_admin"].includes(userType)) return;

    const fetchOpenAlertCount = async () => {
      try {
        const res = await api.get('/monitoring/dashboard');
        setOpenAlertCount(res.data?.openAlertsTotal ?? 0);
      } catch (err) {
        // Non-critical — don't surface an error toast for a header badge.
        console.error('Failed to fetch open alert count:', err);
      }
    };

    fetchOpenAlertCount();
    const interval = setInterval(fetchOpenAlertCount, 30000);

    // Immediate refresh when an alert is acknowledged/resolved from the
    // Transaction Monitoring page, instead of waiting up to 30s for the
    // next poll tick — the interval above stays as a fallback (also picks
    // up new alerts the backend's own rule sweep raises on its own).
    window.addEventListener(ALERTS_CHANGED_EVENT, fetchOpenAlertCount);

    return () => {
      clearInterval(interval);
      window.removeEventListener(ALERTS_CHANGED_EVENT, fetchOpenAlertCount);
    };
  }, [userType]);

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userType');
    localStorage.removeItem('customerId');
    localStorage.clear();

    // Force full page reload to reset router and all state
    window.location.href = '/login';
  };

  const handleOpenPasswordModal = () => {
    setShowUserMenu(false);
    setShowPasswordModal(true);
  };

  const handleClosePasswordModal = () => {
    setShowPasswordModal(false);
  };

  const handlePasswordChangeSuccess = () => {
    // Optional: Add any additional logic after successful password change
    // For example: show a toast notification
    console.log('Password changed successfully');
  };

  // Route → title mapping
  const getPageTitle = () => {
    const path = location.pathname;
    const routeTitles = {
      '/dashboard': 'Dashboard',
      '/dashboard/vendors': 'Vendor List',
      '/dashboard/vendors/add': 'Add Vendor',
      '/dashboard/vendors/rates': 'Vendor Rates',
      '/dashboard/inventory': 'Product List',
      '/dashboard/inventory/inventory': 'Inventory',
      '/dashboard/inventory/pricing': 'Product Pricing',
      '/dashboard/inventory/returns': 'Returns',
      '/dashboard/customers': 'Customer List',
      '/dashboard/customers/onboard': 'Customer Onboarding',
      '/dashboard/customers/admin-approval': 'Merchant Approval',
      '/dashboard/customers/assign-products': 'Product Assignment',
      '/dashboard/others/upload': 'File Upload',
      '/dashboard/others/charges': 'Charge Calculation',
      '/dashboard/others/notification-urls': 'Notification URL',
      '/dashboard/reports': 'Reports',
      '/dashboard/payout': 'Payout',
      '/dashboard/credit-card': 'Credit Card Bill Payment',
      '/dashboard/reports/credit-card-bill': 'Credit Card Bill Report',
      '/dashboard/bill-payment': 'Bill Pay',
      '/dashboard/bill-payment/transaction': 'Transaction Status',
      '/dashboard/bill-payment/complaint': 'Raise Complaint',
      '/dashboard/bill-payment/complaint-status': 'Complaint Status',
      '/dashboard/monitoring': 'Transaction Monitoring',
      '/dashboard/monitoring/rules': 'Monitoring Rules',
      '/dashboard/monitoring/held-transactions': 'Held Transactions'
    };
    return routeTitles[path] || 'Merchant Management System';
  };

  const getBreadcrumb = () => {
    const path = location.pathname;
    const segments = path.split('/').filter(Boolean);
    if (segments.length <= 1) return null;

    const breadcrumbMap = {
      dashboard: 'Dashboard',
      vendors: 'Vendors',
      products: 'Products',
      inventory: 'Inventory',
      customers: 'Customers',
      transactions: 'Transactions',
      reports: 'Reports',
      add: 'Add',
      rates: 'Rates',
      pricing: 'Pricing',
      inward: 'Inward',
      outward: 'Outward',
      returns: 'Returns',
      onboard: 'Onboard',
      'assign-products': 'Assign Products',
      'admin-approval': 'Approval',
      upload: 'Upload',
      charges: 'Charges',
      'bill-payment': 'Bill Payment',
      transaction: 'Transaction Status',
      complaint: 'Raise Complaint',
      'complaint-status': 'Complaint Status',
      monitoring: 'Transaction Monitoring',
      rules: 'Rules',
      'held-transactions': 'Held Transactions'
    };

    return segments.map(seg => breadcrumbMap[seg] || seg).join(' > ');
  };

  return (
    <>
      <header className="app-header ml-15 bg-gray-200 shadow-sm border-b border-gray-200 sticky top-0 z-10">

        <div className="flex items-center justify-between px-6 py-2">
          {/* Left Section */}
          <div className='flex'>
            <img
              src="https://tse1.explicit.bing.net/th/id/OIP.I5BlfjjUo-Nipl3YqCsNvQHaFW?r=0&rs=1&pid=ImgDetMain&o=7&rm=3"
              alt="Logo"
              className="hd-logo w-[55px] h-[50px] object-contain mx-auto rounded-xl mt-1 p-1 mr-2 bg-gray-500"
            />
            <div className="flex flex-col">

              <h1 className="hd-title text-2xl font-semibold text-gray-900">{getPageTitle()}</h1>
              {getBreadcrumb() && (
                <nav className="hd-crumb text-sm text-gray-500 mt-1">{getBreadcrumb()}</nav>
              )}
            </div>
          </div>

          {/* Right Section */}
          <div className="flex items-center space-x-4">
            {/* Transaction Monitoring alert bell — admin/super_admin only */}
            {["admin", "super_admin"].includes(userType) && (
              <Link
                to="/dashboard/monitoring"
                className="hd-btn relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
                title="Transaction Monitoring alerts"
              >
                <Bell className="hd-bell h-5 w-5 text-gray-600" />
                {openAlertCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                    {openAlertCount > 99 ? '99+' : openAlertCount}
                  </span>
                )}
              </Link>
            )}

            {/* Wallet only for merchant/franchise */}
            {(userType === 'merchant' || userType === 'franchise') &&
              profileData?.walletBalance !== undefined && (
                <div className="hd-wallet flex items-center space-x-2 px-4 py-2 bg-gray-50 rounded-lg border border-gray-200">
                  <Wallet className="hd-wallet-ico h-5 w-5 text-gray-600" />
                  <div className="text-right">
                    <p className="hd-wallet-label text-xs text-gray-500">Wallet Balance</p>
                    <p className="hd-wallet-val text-sm font-semibold text-gray-900">
                      ₹{profileData.walletBalance?.toLocaleString() ?? '0'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={refreshWallet}
                    disabled={refreshingWallet}
                    title="Refresh wallet balance"
                    aria-label="Refresh wallet balance"
                    className="hd-wallet-refresh p-1.5 rounded-md text-gray-500 hover:bg-gray-200 transition-colors disabled:opacity-60"
                  >
                    <RefreshCw className={`h-4 w-4 ${refreshingWallet ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              )}

            {/* User dropdown */}
            {profileData && (
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="hd-btn flex items-center space-x-3 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors duration-200"
                >
                  <div className="hd-avatar w-8 h-8 bg-gradient-to-br from-cyan-500  to-gray-700 rounded-full flex items-center justify-center">
                    <span className="text-sm font-bold text-white">
                      {profileData.initials}
                    </span>
                  </div>
                  <div className="text-left hidden md:block">
                    <p className="hd-name text-sm font-semibold text-gray-900">
                      {profileData.name}
                    </p>
                    <p className="hd-email text-xs text-gray-500">{profileData.email}</p>
                  </div>
                  <ChevronDown className="hd-chev h-4 w-4 text-gray-400" />
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                    <div className="px-4 py-2 border-b border-gray-200">
                      <p className="text-sm font-semibold text-gray-900">
                        {profileData.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {profileData.email}
                      </p>
                    </div>
                    <div className="py-2">
                     {!["admin" , "super_admin"].includes(userType) && (<Link to="/dashboard/profile">
                      <button className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                        <User className="h-4 w-4 mr-3" /> View Profile 
                      </button>
                     </Link>)}
                      <button
                        onClick={handleOpenPasswordModal}
                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <Settings className="h-4 w-4 mr-3" /> Change Password
                      </button>
                      <Link to="/dashboard/support-ticket">
                        <button className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                          {["admin", "super_admin"].includes(userType) ? (
                            <>
                              <Ticket className="h-4 w-4 mr-3" />
                              Support Dashboard
                            </>
                          ) : (
                            <>
                              <HelpCircle className="h-4 w-4 mr-3" />
                              Help & Support
                            </>
                          )}
                        </button>
                      </Link>
                    </div>
                    <div className="border-t border-gray-200 py-2">
                      <button
                        onClick={handleLogout}
                        className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4 mr-3" /> Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {showUserMenu && (
          <div
            className="fixed inset-0 z-30"
            onClick={() => setShowUserMenu(false)}
          ></div>
        )}
      </header>

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={handleClosePasswordModal}
        userEmail={userEmail}
        isFirstTimeLogin={false}
        onPasswordChangeSuccess={handlePasswordChangeSuccess}
      />
    </>
  );
};

export default Header;