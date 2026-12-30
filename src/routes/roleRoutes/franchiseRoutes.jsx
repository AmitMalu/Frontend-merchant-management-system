import { lazy } from 'react';
import React from 'react';
const Dashboard = lazy(() => import('../../components/DashBoards/Dashborad.jsx'));
const MerchantListComponent = lazy(() => import('../../components/Tables/MerchantList.jsx'));
const CustomerProductsList = lazy(() => import('../../components/Tables/CustomerProducts/CustomerProductsList.jsx'));
const ProductOutward = lazy(() => import('../../components/Tables/ProductOutward.jsx'));
const ProductDistributionList = lazy(() => import('../../components/Tables/ProductDistributionList.jsx'));
const FranchiseProductAssign_Scheme = lazy(() => import('../../components/Tables/FranchiseProductAssign_Scheme.jsx'));
const MTransReportDashboard = lazy(() => import('../../components/Reports/MerchantTransReport/MTransReportDashboard.jsx'));
const FTransReportDashboard = lazy(() => import('../../components/Reports/FranhiseTransReports/FTransReportDashboard.jsx'));
const Payout = lazy(() => import('../../components/Payout/Payout.jsx'));
const CreditCardBillPage = lazy(() => import('../../components/CreditCard/CreditCardBillPage.jsx'));
const CreditCardBillReport = lazy(() => import('../../components/Reports/CreditCardBillReport.jsx'));
const FranchisePayoutReport = lazy(() => import('../../components/Reports/FranchisePayoutReport.jsx'));
const ViewProfile = lazy(() => import('../../components/layout/ViewProfile.jsx'));
const SupportTickets = lazy(() => import('../../components/Tables/SupportTicket.jsx'));
const PrefundWalletForm = lazy(() => import('../../components/Tables/PrefundWalletForm.jsx'));
const CreditDebitWallet = lazy(() => import('../../components/Tables/CreditDebitWallet.jsx'));
const MyInvoices = lazy(() => import('../../components/Invoices/MyInvoices.jsx'));
const MyInvoiceDetail = lazy(() => import('../../components/Invoices/MyInvoiceDetail.jsx'));


export const franchiseRoutes = [
  {
    index: true,
    element: <Dashboard />
  },
  {
    path: 'merchants',
    element: <MerchantListComponent />
  },
  {
    path: 'customers',
    children: [
      {
        path: 'inward-products',
        element: <ProductOutward />
      },
      {
        path: 'products-distribution',
        element: <ProductDistributionList />
      }
    ]
  },
  {
    path: 'inventory',
    children: [
      {
        path: 'customer-products',
        element: <CustomerProductsList />
      },
      {
        path: 'products-assign',
        element: <FranchiseProductAssign_Scheme />
      }
    ]
  },
  {
    path: 'payout',
    element: <Payout />
  },
  {
    path: 'credit-card',
    element: <CreditCardBillPage />
  },
  // The invoices issued to this franchise
  {
    path: 'invoices',
    children: [
      { index: true, element: <MyInvoices /> },
      { path: ':id', element: <MyInvoiceDetail /> }
    ]
  },
  {
    path: 'profile',
    element: <ViewProfile />
  },
   {
    path: 'support-ticket',
    element: <SupportTickets />
  },
  {
    path: 'reports',
    children: [
      {
        path: "merchant-transactions",
        element: <MTransReportDashboard />
      },
      {
        path: "franchise-transactions",
        element: <FTransReportDashboard />
      },
      {
        path: "payout-transaction",
        element: <FranchisePayoutReport />
      },
      {
        path: "credit-card-bill",
        element: <CreditCardBillReport />
      }
    ]
  },
  {
  path: 'funding',
  children: [
    {
      path: 'prefund-wallet',
      element: <PrefundWalletForm />
    },
    {
      path: 'credit-debit-wallet',
      element: <CreditDebitWallet />
    }
  ]
}
]