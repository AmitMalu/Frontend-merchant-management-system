import { lazy } from 'react';
import React from 'react';

const Dashboard = lazy(() => import('../../components/DashBoards/Dashborad.jsx'));
const CustomerProductsList = lazy(() => import('../../components/Tables/CustomerProducts/CustomerProductsList.jsx'));
const ProductOutward = lazy(() => import('../../components/Tables/ProductOutward.jsx'));
const MainReportsPageForNow = lazy(() => import('../../components/Reports/MainReportsPageForNow.jsx'));
const Payout = lazy(() => import('../../components/Payout/Payout.jsx'));
const CreditCardBillPayment = lazy(() => import('../../components/Payout/CreditCardBillPayment.jsx'));
const CreditCardBillPage = lazy(() => import('../../components/CreditCard/CreditCardBillPage.jsx'));
const BBPSPage = lazy(() => import('../../components/BBPS/BBPSPage.jsx'));
const TransactionStatusPage = lazy(() => import('../../components/BBPS/TransactionStatusPage.jsx'));
const ComplaintRegistrationPage = lazy(() => import('../../components/BBPS/ComplaintRegistrationPage.jsx'));
const ComplaintTrackingPage = lazy(() => import('../../components/BBPS/ComplaintTrackingPage.jsx'));
const MTransReportDashboard = lazy(() => import('../../components/Reports/MerchantTransReport/MTransReportDashboard.jsx'));
const PayoutTransactionsReport = lazy(() => import('../../components/Reports/PayoutTransactionsReports.jsx'));
const CreditCardBillReport = lazy(() => import('../../components/Reports/CreditCardBillReport.jsx'));
const SettledUnsettledTransactionReport = lazy(() => import('../../components/Reports/SettledUnsettledTransactionsReports.jsx'))
const ViewProfile = lazy(() => import('../../components/layout/ViewProfile.jsx'));
const SupportTickets = lazy(() => import('../../components/Tables/SupportTicket.jsx'));
const PrefundWalletForm = lazy(() => import('../../components/Tables/PrefundWalletForm.jsx'));
const MyChargebacks = lazy(() => import('../../components/Chargebacks/MyChargebacks.jsx'));
const MyChargebackDetail = lazy(() => import('../../components/Chargebacks/MyChargebackDetail.jsx'));
const MyInvoices = lazy(() => import('../../components/Invoices/MyInvoices.jsx'));
const MyInvoiceDetail = lazy(() => import('../../components/Invoices/MyInvoiceDetail.jsx'));


export const merchantRoutes = [
  {
    index: true,
    element: <Dashboard />
  },
  {
    path: 'customers',
    children: [
      {
        path: 'inward-products',
        element: <ProductOutward />
      }
    ]
  },
  {
    path: 'inventory',
    children: [
      {
        path: 'customer-products',
        element: <CustomerProductsList />
      }
    ]
  },
  {
    path: 'bill-payment',
    children: [
      {
        index: true,
        element: <BBPSPage />
      },
      {
        path: 'transaction',
        element: <TransactionStatusPage />
      },
      {
        path: 'complaint',
        element: <ComplaintRegistrationPage />
      },
      {
        path: 'complaint-status',
        element: <ComplaintTrackingPage />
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
  {
    path: 'profile',
    element: <ViewProfile />
  },
  {
    path: 'support-ticket',
    element: <SupportTickets />
  },
  // The invoices issued to this merchant
  {
    path: 'invoices',
    children: [
      { index: true, element: <MyInvoices /> },
      { path: ':id', element: <MyInvoiceDetail /> }
    ]
  },
  // Chargebacks raised by the bank on this merchant's card transactions: the merchant can read them and reply
  {
    path: 'chargebacks',
    children: [
      { index: true, element: <MyChargebacks /> },
      { path: ':id', element: <MyChargebackDetail /> }
    ]
  },
  {
    path: 'reports',
    children: [
      {
        path: "merchant-transactions",
        element: <MTransReportDashboard />
      },
      {
        path: "payout-transaction",
        element: <PayoutTransactionsReport />
      },
      {
        path: "credit-card-bill",
        element: <CreditCardBillReport />
      },
      {
        path: "settled-unsettled",
        element: <SettledUnsettledTransactionReport />
      }
    ]
  },
  {
    path: 'funding',
    children: [
      {
        path: 'prefund-wallet',
        element: <PrefundWalletForm />
      }
    ]
  }
]