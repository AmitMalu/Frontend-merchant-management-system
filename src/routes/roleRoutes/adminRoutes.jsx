import { lazy } from 'react';
import React from 'react';
import SettledUnsettledTransactionsReports from '../../components/Reports/SettledUnsettledTransactionsReports.jsx';

const PaymentVendorCredentialsTable = lazy(() => import('../../components/Tables/PaymentVendorCredentialsTable.jsx'));
const PaymentChargesTable = lazy(() =>  import('../../components/Tables/PaymentChargesTable.jsx'));
const PaymentProductsTable = lazy(() =>  import('../../components/Tables/PaymentProductsTable.jsx'));
const PaymentVendorsTable = lazy(() =>  import('../../components/Tables/PaymentVendorsTable.jsx'));
const PaymentVendorRoutingTable = lazy(() => import('../../components/PaymentRouting/PaymentRoutingPage.jsx'));
const Dashboard = lazy(() => import('../../components/DashBoards/Dashborad.jsx'));
const CustomerOnboarding = lazy(() => import('../../components/Forms/CustomerOnboarding/CustomerOnborading.jsx'));
const VendorListPage = lazy(() => import('../../components/Tables/VendorTable.jsx'));
const Returns = lazy(() => import('../../components/Forms/Return.jsx'));
const ProductList = lazy(() => import('../../components/Tables/ProductList.jsx'));
const VendorRatesManagement = lazy(() => import('../../components/Tables/VendorRatesTable.jsx'));
const CustomerListComponent = lazy(() => import('../../components/Tables/CustomerList.jsx'));
const SchemeList = lazy(() => import('../../components/Tables/SchemeList.jsx'));
const ProductAssignment = lazy(() => import('../../components/Tables/ProductAssign_Scheme.jsx'));
const MerchantListComponent = lazy(() => import('../../components/Tables/MerchantList.jsx'));
const AdminApproval = lazy(() => import('../../components/Admin/AdminApproval.jsx'));
const InventoryManagement = lazy(() => import('../../components/Inventory/Inventory.jsx'));
const CustomerProductsList = lazy(() => import('../../components/Tables/CustomerProducts/CustomerProductsList.jsx'));
const TransactionUpload = lazy(() => import('../../components/Forms/FileUpload.jsx'));
const TransactionSelectionForm = lazy(() => import('../../components/Forms/ChargeCalculation.jsx'));
const SettlementBatchStatusMonitor = lazy(() => import('../../components/Tables/SettlementBatchStatusMonitor.jsx'));
const ProductOutward = lazy(() => import('../../components/Tables/ProductOutward.jsx'));
const AdminRolesDashboard = lazy(() => import('../../components/Admin/AdminRolesDashboard.jsx'));
const BusinessLogs = lazy(() => import('../../components/Admin/BusinessLogs.jsx'));
const WalletAdjustment = lazy(() => import('../../components/Admin/WalletAdjustment.jsx'));
const ChangePassword = lazy(() => import('../../components/Admin/ChangePassword.jsx'));
const TransactionMonitoring = lazy(() => import('../../components/Admin/TransactionMonitoring.jsx'));
const MonitoringRules = lazy(() => import('../../components/Admin/MonitoringRules.jsx'));
const HeldTransactions = lazy(() => import('../../components/Admin/HeldTransactions.jsx'));
const ProductDistributionList = lazy(() => import('../../components/Tables/ProductDistributionList.jsx'));
const FranchiseReports = lazy(() => import('../../components/Reports/FranchiseReports.jsx'));
const VendorReports = lazy(() => import('../../components/Reports/VendorReports.jsx'));
const InwardTransactionReport = lazy(() => import('../../components/Reports/InwardTransactionReports.jsx'));
const OutwardTransactionReport = lazy(() => import('../../components/Reports/OutwardTransactionReports.jsx'));
const ReturnTransactionReport = lazy(() => import('../../components/Reports/ReturnTransactionReports.jsx'));
const ProductReport = lazy(() => import('../../components/Reports/productReports/ProductReport.jsx'));
const MTransReportDashboard = lazy(() => import('../../components/Reports/MerchantTransReport/MTransReportDashboard.jsx'));
const FTransReportDashboard = lazy(() => import('../../components/Reports/FranhiseTransReports/FTransReportDashboard.jsx'));
const MerchantReports = lazy(() => import('../../components/Reports/MerchantReports.jsx'));
const AuditHistoryComponent = lazy(() => import('../../components/Admin/AuditHistoryComponent.jsx'));
const StockReport = lazy(() => import('../../components/Reports/StockReport.jsx'));
const TaxesManagement = lazy(() => import('../../components/Admin/TaxesManagement.jsx'));
const AdminSupportTickets = lazy(() => import('../../components/Admin/AdminSupportTickets.jsx'));
const SettledUnsettledTransactions = lazy(() => import('../../components/Reports/SettledUnsettledTransactionsReports.jsx'));
const PayoutTransaction = lazy(() => import('../../components/Reports/PayoutTransactionsReports.jsx'));
const CreditCardBillReport = lazy(() => import('../../components/Reports/CreditCardBillReport.jsx'));
const PrefundAuthorization = lazy(() => import('../../components/Admin/PrefundAuthorization.jsx'));
const MerchantSettings = lazy(() => import('../../components/Forms/MerchantSettings.jsx'));
const UpdateTransaction = lazy(() => import('../../components/Admin/UpdateTransaction.jsx'));
const SmsSettings = lazy(() => import('../../components/Admin/SmsSettings.jsx'));
const NotificationCallbacks = lazy(() => import('../../components/Admin/NotificationCallbacks.jsx'));
const EmployeesList = lazy(() => import('../../components/Employees/EmployeesList.jsx'));
const EmployeeForm = lazy(() => import('../../components/Employees/EmployeeForm.jsx'));
const EmployeeDepartments = lazy(() => import('../../components/Employees/Departments.jsx'));
const EmployeeShifts = lazy(() => import('../../components/Employees/Shifts.jsx'));
const ChargebacksList = lazy(() => import('../../components/Chargebacks/ChargebacksList.jsx'));
const OpenChargebackCase = lazy(() => import('../../components/Chargebacks/OpenCase.jsx'));
const ChargebackDetail = lazy(() => import('../../components/Chargebacks/ChargebackDetail.jsx'));
const InvoicesList = lazy(() => import('../../components/Invoices/InvoicesList.jsx'));
const InvoiceDetail = lazy(() => import('../../components/Invoices/InvoiceDetail.jsx'));
const InvoiceSettings = lazy(() => import('../../components/Invoices/InvoiceSettings.jsx'));
const InvoiceNotes = lazy(() => import('../../components/Invoices/NotesList.jsx'));
const TaxSummary = lazy(() => import('../../components/Invoices/TaxSummary.jsx'));
const TdsManagement = lazy(() => import('../../components/Invoices/TdsManagement.jsx'));

export const adminRoutes = [
  {
    index: true,
    element: <Dashboard />
  },
  {
    path: "support-ticket",
    element:<AdminSupportTickets />
  },
  {
    path: "role-management",
    element: <AdminRolesDashboard />
  },
  {
    path: "wallet-adjustment",
    element: <WalletAdjustment />
  },
  {
    path: "monitoring",
    element: <TransactionMonitoring />
  },
  {
    path: "monitoring/rules",
    element: <MonitoringRules />
  },
  {
    path: "monitoring/held-transactions",
    element: <HeldTransactions />
  },
  {
    path: "logs",
    element: <BusinessLogs />
  },
  {
    path: "edit-history",
    element: <AuditHistoryComponent />
  },
  {
    path: "taxes-management",
    element: <TaxesManagement />
  },
  // Team Roles (SuperAdmin, or an Admin with the Team Roles permission; the server checks it again)
  {
    path: "employees",
    children: [
      { index: true, element: <EmployeesList /> },
      { path: "add", element: <EmployeeForm /> },
      { path: "departments", element: <EmployeeDepartments /> },
      { path: "shifts", element: <EmployeeShifts /> }
    ]
  },
  // Chargebacks (SuperAdmin, or an Admin with the Chargeback Management permission; the server checks it again)
  {
    path: "chargebacks",
    children: [
      { index: true, element: <ChargebacksList /> },
      { path: "new", element: <OpenChargebackCase /> },
      { path: ":id", element: <ChargebackDetail /> }
    ]
  },
  // Invoices & Tax (SuperAdmin, or an Admin with the Invoice Management permission; the server checks it again)
  {
    path: "invoices",
    children: [
      { index: true, element: <InvoicesList /> },
      { path: "settings", element: <InvoiceSettings /> },
      { path: "notes", element: <InvoiceNotes /> },
      { path: "tax-summary", element: <TaxSummary /> },
      { path: "tds", element: <TdsManagement /> },
      { path: ":id", element: <InvoiceDetail /> }
    ]
  },
  // Vendors routes
  {
    path: "vendors",
    children: [
      {
        index: true,
        element: <VendorListPage />
      },
      {
        path: "rates",
        element: <VendorRatesManagement />
      },
     
      
    ]
  },
  // Inventory routes
  {
    path: "inventory",
    children: [
      {
        index: true,
        element: <ProductList />
      },
      {
        path: "pricing",
        element: <SchemeList />
      },
      {
        path: "products-assign",
        element: <ProductAssignment />
      },
      {
        path: "inventory",
        element: <InventoryManagement />
      },
      {
        path: "returns",
        element: <Returns />
      },
      {
        path: "customer-products",
        element: <CustomerProductsList />
      }
    ]
  },
  // Customer routes
  {
    path: "customers",
    children: [
      {
        index: true,
        element: <CustomerListComponent />
      },
      {
        path: "onboard",
        element: <CustomerOnboarding />
      },
      {
        path: "admin-approval",
        element: <AdminApproval />
      },
      {
        path: "products-distribution",
        element: <ProductDistributionList />
      },
      {
        path: "inward-products",
        element: <ProductOutward />
      },
      {
        path: "change-password",
        element: <ChangePassword />
      }
    ]
  },
  {
    path: "payment",
    children: [
      {
        path:"products",
        element: <PaymentProductsTable />
      },
      {
        path: "payment-vendors",
        element: <PaymentVendorsTable />
      },
      {
        path: "payment-vendors-creds",
        element: <PaymentVendorCredentialsTable />
      },
      {
        path: "charges",
        element: <PaymentChargesTable />
      },
      {
        path: "payment-vendor-routing",
        element: <PaymentVendorRoutingTable />
      },
      
    ]
  },
  // Transaction routes
  {
    path: "others",
    children: [
      {
        path: "upload",
        element: <TransactionUpload />
      },
      {
        path: "charges",
        element: <TransactionSelectionForm />
      },
      {
        path: "batch-status",
        element: <SettlementBatchStatusMonitor />
      },
      {
        path: "prefund-authorization",
        element: <PrefundAuthorization />
      },
      {
        path: "merchant-settings",
        element: <MerchantSettings />
      },
      {
        path: "update-transaction",
        element: <UpdateTransaction />
      },
      {
        path: "notification-urls",
        element: <NotificationCallbacks />
      },
      {
        path: "sms-settings",
        element: <SmsSettings />
      },
    ]
  },
  {
    path: 'merchants',
    element: <MerchantListComponent />
  },
  // Reports
  {
    path: "reports",
    children: [
      {
        path: "franchise",
        element: <FranchiseReports />
      },
      {
        path: "merchant",
        element: <MerchantReports />
      },
      {
        path: "vendor",
        element: <VendorReports />
      },
      {
        path: "merchant-transactions",
        element: <MTransReportDashboard />
      },
      {
        path: "franchise-transactions",
        element: <FTransReportDashboard />
      },
      {
        path: "inward",
        element: <InwardTransactionReport />
      },
      {
        path: "outward",
        element: <OutwardTransactionReport />
      },
      {
        path: "return",
        element: <ReturnTransactionReport />
      },
      {
        path: "product",
        element: <ProductReport />
      },
      {
        path: "stock",
        element: <StockReport />
      },
      { 
        path: "settled-unsettled",
        element: <SettledUnsettledTransactionsReports />
      },
      { 
        path: "payout-transaction",
        element: <PayoutTransaction />
      },
      {
        path: "credit-card-bill",
        element: <CreditCardBillReport />
      }
    ]
  }
]