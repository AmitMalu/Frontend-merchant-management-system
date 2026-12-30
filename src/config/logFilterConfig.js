// Configuration for log tables and filters
export const tableOptions = [
    { value: 'requests', label: 'Request Logs' },
    { value: 'payout', label: 'Payout Logs (ViMoPay / Nixasoft)' },
    { value: 'razorpay', label: 'Razorpay Notification Logs' },
    { value: 'vendor-responses', label: 'Vendor Response Logs' },
    { value: 'vendor-daily', label: 'Vendor Daily Logs' },
    { value: 'vendor-monthly', label: 'Vendor Monthly Logs' },
    { value: 'franchise-or-merchant-notification', label: 'Franchise Or Merchant Notification Logs'},
    { value: 'digilocker', label: 'Digilocker Logs' },
    { value: 'mosambee', label: 'Mosambee Notification Logs' },
    { value: 'paytm', label: 'Paytm Notification Logs' },
    { value: 'credit-card', label: 'CCBP Logs (Credit Card Bill Payment)' },
];

// Extra "Vendor" dropdown for tables that hold calls to more than one vendor.
// The value is sent as ?vendor=..., "all" sends nothing (both vendors).
export const vendorOptions = {
    payout: [
        { value: 'all', label: 'Both Vendors' },
        { value: 'VIMOPAY', label: 'ViMoPay' },
        { value: 'NIXASOFT', label: 'Nixasoft' },
    ],
    'credit-card': [
        { value: 'all', label: 'All Vendors' },
        { value: 'BILLAVENUE', label: 'Bill Avenue' },
        { value: 'SUIVREPAY', label: 'SuivrePay' },
    ],
};

export const filterOptions = {
    // "params" is added to the address as it is
    payout: [
        { value: 'all', label: 'All Payout Calls', endpoint: '/admin-logs/payout' },
        { value: 'transfer', label: 'Transfers', endpoint: '/admin-logs/payout', params: 'type=TRANSFER' },
        { value: 'status', label: 'Status Checks (Nixasoft)', endpoint: '/admin-logs/payout', params: 'type=STATUS' },
        { value: 'balance', label: 'Balance Checks (Nixasoft)', endpoint: '/admin-logs/payout', params: 'type=BALANCE' },
        { value: 'beneficiary', label: 'Beneficiaries (Nixasoft)', endpoint: '/admin-logs/payout', params: 'type=BENEFICIARY' },
        { value: 'callback', label: 'Callbacks', endpoint: '/admin-logs/payout', params: 'type=CALLBACK' },
        { value: 'token', label: 'Login Token (ViMoPay)', endpoint: '/admin-logs/payout', params: 'type=TOKEN' },
        { value: 'master', label: 'Bank / State Lists (ViMoPay)', endpoint: '/admin-logs/payout', params: 'type=MASTER' },
        { value: 'errors', label: 'Connection / Server Errors', endpoint: '/admin-logs/payout', params: 'errors=true' },
    ],
    requests: [
        { value: 'all', label: 'All Requests', endpoint: '/admin-logs/requests' },
        { value: 'errors', label: 'Error Logs', endpoint: '/admin-logs/requests/errors' },
        { value: 'slow', label: 'Slow Requests (>2s)', endpoint: '/admin-logs/requests/slow' },
        { value: 'status-200', label: 'Success (200)', endpoint: '/admin-logs/requests/status/200' },
        { value: 'status-400', label: 'Bad Request (400)', endpoint: '/admin-logs/requests/status/400' },
        { value: 'status-401', label: 'Unauthorized (401)', endpoint: '/admin-logs/requests/status/401' },
        { value: 'status-403', label: 'Forbidden (403)', endpoint: '/admin-logs/requests/status/403' },
        { value: 'status-404', label: 'Not Found (404)', endpoint: '/admin-logs/requests/status/404' },
        { value: 'status-500', label: 'Server Error (500)', endpoint: '/admin-logs/requests/status/500' },
    ],
    razorpay: [
        { value: 'all', label: 'All Notifications', endpoint: '/admin-logs/razorpay' },
        { value: 'failed', label: 'Failed Notifications', endpoint: '/admin-logs/razorpay/failed' },
        { value: 'success', label: 'Success Status', endpoint: '/admin-logs/razorpay/status/SUCCESS' },
        { value: 'received', label: 'Received Status', endpoint: '/admin-logs/razorpay/status/RECEIVED' },
    ],
    'vendor-responses': [
        { value: 'all', label: 'All Responses', endpoint: '/admin-logs/vendor-responses' },
        { value: 'status-200', label: 'Success (200)', endpoint: '/admin-logs/vendor-responses/status/200' },
        { value: 'status-400', label: 'Bad Request (400)', endpoint: '/admin-logs/vendor-responses/status/400' },
        { value: 'status-500', label: 'Server Error (500)', endpoint: '/admin-logs/vendor-responses/status/500' },
    ],
    'vendor-daily': [
        { value: 'all', label: 'All Daily Logs', endpoint: '/admin-logs/vendor-daily' },
    ],
    'vendor-monthly': [
        { value: 'all', label: 'All Monthly Logs', endpoint: '/admin-logs/vendor-monthly' },
    ],
    'franchise-or-merchant-notification' : [
        { value: 'all', label: 'All Notification Logs', endpoint: '/admin-logs/franchise-or-merchant-notification', status: 'all'},
        { value: 'false', label: 'Failed Notifications Logs', endpoint: '/admin-logs/franchise-or-merchant-notification', status: 'false'},
        { value: 'true', label: 'Success Notification Logs', endpoint: '/admin-logs/franchise-or-merchant-notification', status: 'true'},
    ],
    digilocker: [
        { value: 'all', label: 'All Digilocker Logs', endpoint: '/admin-logs/digilocker', status: 'all' },
        { value: 'success', label: 'Success Logs', endpoint: '/admin-logs/digilocker', status: 'SUCCESS' },
        { value: 'failed', label: 'Failed Logs', endpoint: '/admin-logs/digilocker', status: 'FAILED' },
    ],
    mosambee: [
        { value: 'all', label: 'All Notifications', endpoint: '/admin-logs/mosambee', status: 'all' },
        { value: 'success', label: 'Success Status', endpoint: '/admin-logs/mosambee', status: 'SUCCESS' },
        { value: 'failed', label: 'Failed Status', endpoint: '/admin-logs/mosambee', status: 'FAILED' },
        { value: 'received', label: 'Received Status', endpoint: '/admin-logs/mosambee', status: 'RECEIVED' },
    ],
    paytm: [
        { value: 'all', label: 'All Notifications', endpoint: '/admin-logs/paytm', status: 'all' },
        { value: 'received', label: 'Received Status', endpoint: '/admin-logs/paytm', status: 'RECEIVED' },
        { value: 'success', label: 'Success Status', endpoint: '/admin-logs/paytm', status: 'SUCCESS' },
        { value: 'failed', label: 'Failed Status', endpoint: '/admin-logs/paytm', status: 'FAILED' },
    ],
    'credit-card': [
        { value: 'all', label: 'All Credit Card Calls', endpoint: '/admin-logs/credit-card', status: 'all' },
        { value: 'fetch-billers', label: 'Fetch Billers', endpoint: '/admin-logs/credit-card/action/FETCH_BILLERS' },
        { value: 'fetch-bill', label: 'Fetch CC Bill', endpoint: '/admin-logs/credit-card/action/FETCH_BILL' },
        { value: 'pay-bill', label: 'Pay CC Bill', endpoint: '/admin-logs/credit-card/action/PAY_BILL' },
        { value: 'raise-complaint', label: 'Raise Complaint', endpoint: '/admin-logs/credit-card/action/RAISE_COMPLAINT' },
        { value: 'complaint-status', label: 'Complaint Status', endpoint: '/admin-logs/credit-card/action/COMPLAINT_STATUS' },
        { value: 'txn-status', label: 'Transaction Status (Bill Avenue)', endpoint: '/admin-logs/credit-card/action/TXN_STATUS' },
        { value: 'success', label: 'Success Only', endpoint: '/admin-logs/credit-card', status: 'SUCCESS' },
        { value: 'refused', label: 'Refused / Errors', endpoint: '/admin-logs/credit-card', status: 'REFUSED' },
        { value: 'no-response', label: 'No Response (Timeout)', endpoint: '/admin-logs/credit-card', status: 'NO_RESPONSE' },
    ],
};