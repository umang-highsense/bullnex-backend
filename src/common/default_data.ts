let permissions_data = [
    { id: 1, name: "Dashboard", slug: "dashboard" },
    { id: 2, name: "Market Watch", slug: "market-watch" },
    { id: 3, name: "Position Report", slug: "position-report" },
    { id: 4, name: "Trades", slug: "trades" },
    { id: 5, name: "User", slug: "user" },
    { id: 6, name: "Log", slug: "log" },
    { id: 7, name: "Financials", slug: "financials" },
    { id: 8, name: "Settings", slug: "settings" },
    { id: 9, name: "Reports", slug: "reports" },
    { id: 10, name: "Payment Details", slug: "payment-details" },
    { id: 11, name: "Rupees", slug: "rupees" },
    { id: 12, name: "Help & Support", slug: "help-support" }
]

let sub_permission_data = [
    {
        id: 1,
        permission_id: 4,
        name: "Trades View",
        slug: "trades-view"
    },
    {
        id: 2,
        permission_id: 4,
        name: "Margin Management",
        slug: "margin-management"
    },
    {
        id: 3,
        permission_id: 4,
        name: "Manual Trading",
        slug: "manual-trading"
    },
    {
        id: 4,
        permission_id: 4,
        name: "Bulk Trading",
        slug: "bulk-trading"
    },
    {
        id: 5,
        permission_id: 5,
        name: "All Users",
        slug: "all-users"
    },
    {
        id: 6,
        permission_id: 5,
        name: "Customer",
        slug: "customer"
    },
    {
        id: 7,
        permission_id: 5,
        name: "Sub Admin",
        slug: "sub-admin"
    },
    {
        id: 8,
        permission_id: 5,
        name: "Super Master",
        slug: "super-master"
    },
    {
        id: 9,
        permission_id: 5,
        name: "Master",
        slug: "master"
    },
    {
        id: 10,
        permission_id: 5,
        name: "Dealer",
        slug: "dealer"
    },
    {
        id: 11,
        permission_id: 5,
        name: "Broker",
        slug: "broker"
    },
    {
        id: 12,
        permission_id: 5,
        name: "Create Account",
        slug: "create-account"
    },
    {
        id: 53,
        permission_id: 5,
        name: "Update Account",
        slug: "update-account"
    },
    {
        id: 13,
        permission_id: 6,
        name: "Trade Log",
        slug: "trade-log"
    },
    {
        id: 14,
        permission_id: 6,
        name: "User Edit Log",
        slug: "user-edit-log"
    },
    {
        id: 15,
        permission_id: 6,
        name: "Operation User Log",
        slug: "operation-user-log"
    },
    {
        id: 16,
        permission_id: 6,
        name: "Ledger Log",
        slug: "ledger-log"
    },
    {
        id: 17,
        permission_id: 6,
        name: "Rejection Logs",
        slug: "rejection-logs"
    },
    {
        id: 18,
        permission_id: 6,
        name: "Auto Square Off List",
        slug: "auto-square-off-list"
    },
    {
        id: 19,
        permission_id: 6,
        name: "Mode Logs",
        slug: "mode-log"
    },
    {
        id: 20,
        permission_id: 7,
        name: "Cash And Deposite Entry",
        slug: "cash-and-deposite-entry"
    },
    {
        id: 21,
        permission_id: 7,
        name: "Cash And Deposite Entry Replica",
        slug: "cash-and-deposite-entry-replica"
    },
    {
        id: 22,
        permission_id: 7,
        name: "Jv",
        slug: "jv"
    },
    {
        id: 23,
        permission_id: 7,
        name: "Jv Broker",
        slug: "jv-broker"
    },
    {
        id: 24,
        permission_id: 8,
        name: "Add Expiry",
        slug: "add-expiry"
    },
    {
        id: 25,
        permission_id: 8,
        name: "Add Valan",
        slug: "add-valan"
    },
    {
        id: 26,
        permission_id: 8,
        name: "Role",
        slug: "role"
    },
    {
        id: 27,
        permission_id: 8,
        name: "Rules & Regulations",
        slug: "rules-regulations"
    },
    {
        id: 28,
        permission_id: 8,
        name: "Script List",
        slug: "script-list"
    },
    {
        id: 29,
        permission_id: 8,
        name: "Broker Refresh",
        slug: "broker-refresh"
    },
    {
        id: 30,
        permission_id: 8,
        name: "Banned And Block Script",
        slug: "banned-and-block-script"
    },
    {
        id: 31,
        permission_id: 8,
        name: "Add Notification Marquee",
        slug: "add-notification-marquee"
    },
    {
        id: 32,
        permission_id: 8,
        name: "All User Stop Treding",
        slug: "all-user-stop-treding"
    },
    {
        id: 33,
        permission_id: 8,
        name: "Allow Block Script",
        slug: "allow-block-script"
    },
    {
        id: 34,
        permission_id: 8,
        name: "Add Holiday",
        slug: "add-holiday"
    },
    {
        id: 35,
        permission_id: 8,
        name: "Set Master Wise Lot Qty",
        slug: "set-master-wise-lot-qty"
    },
    {
        id: 36,
        permission_id: 8,
        name: "Segment Time",
        slug: "segment-time"
    },
    {
        id: 37,
        permission_id: 8,
        name: "Login History",
        slug: "login-history"
    },
    {
        id: 38,
        permission_id: 8,
        name: "Upcoming Remove  Script",
        slug: "upcoming-remove-script"
    },
    {
        id: 39,
        permission_id: 8,
        name: "MasterScript MinScript BlockedScript",
        slug: "masterscript-minscript-blockedscript"
    },
    {
        id: 40,
        permission_id: 8,
        name: "Edit Script Name",
        slug: "edit-script-name"
    },
    {
        id: 41,
        permission_id: 8,
        name: "Dividend Bouns Entry",
        slug: "dividend-bonus-entry"
    },
    {
        id: 42,
        permission_id: 8,
        name: "Quantity Setting",
        slug: "quantity-setting"
    },
    {
        id: 43,
        permission_id: 9,
        name: "Admin Side Client Overall Reports",
        slug: "admin-side-client-overall-reports"
    },
    {
        id: 44,
        permission_id: 9,
        name: "All Reports",
        slug: "all-reports"
    },
    {
        id: 45,
        permission_id: 9,
        name: "Ledger Reports",
        slug: "ledger-reports"
    },
    {
        id: 46,
        permission_id: 9,
        name: "Trial Balance Reports",
        slug: "trial-balance-reports"
    },
    {
        id: 47,
        permission_id: 9,
        name: "Client Cr Dr Reports",
        slug: "client-cr-dr-reports"
    },
    {
        id: 48,
        permission_id: 9,
        name: "No Trade Place",
        slug: "no-trade-place"
    },
    {
        id: 49,
        permission_id: 9,
        name: "Mismatch Reports",
        slug: "mismatch-reports"
    },
    {
        id: 50,
        permission_id: 10,
        name: "Add Upi Details",
        slug: "add-upi-details"
    },
    {
        id: 51,
        permission_id: 10,
        name: "Add Fund Request",
        slug: "add-fund-request"
    },
    {
        id: 52,
        permission_id: 10,
        name: "Add Withdraw Request",
        slug: "add-withdraw-request"
    },
    {
        id: 54,
        permission_id: 8,
        name: "Same Ip User",
        slug: "same-ip-user"
    },
    {
        id: 55,
        permission_id: 12,
        name: "Feedback Reason",
        slug: "feedback-reson"
    },
    {
        id: 56,
        permission_id: 12,
        name: "Users Feedback",
        slug: "users-feedback"
    },
    {
        id: 57,
        permission_id: 12,
        name: "App Guide",
        slug: "app-guide"
    },
    {
        id: 58,
        permission_id: 12,
        name: "Faq Title",
        slug: "faq-title"
    },
    {
        id: 59,
        permission_id: 12,
        name: "Faq Option",
        slug: "faq-option"
    },
]

let default_permission = {
    2: [
        {
            premission_id: [1],
            sub_permission_id: []
        },
        {
            premission_id: [2],
            sub_permission_id: []
        },
        {
            premission_id: [3],
            sub_permission_id: []
        },
        {
            premission_id: [4],
            sub_permission_id: []
        },
        {
            premission_id: [5],
            sub_permission_id: []
        },
        {
            premission_id: [6],
            sub_permission_id: []
        },
        {
            premission_id: [7],
            sub_permission_id: []
        },
        {
            premission_id: [8],
            sub_permission_id: []
        },
        {
            premission_id: [9],
            sub_permission_id: []
        },
        {
            premission_id: [10],
            sub_permission_id: []
        },
        {
            premission_id: [11],
            sub_permission_id: []
        }
    ]
}

let roles = [
    { id: 1, role_name: "Admin", is_core: true, default_account_limit: 0 },
    { id: 2, role_name: "Sub Admin", is_core: true, default_account_limit: 0 },
    { id: 3, role_name: "Super Master", is_core: true, default_account_limit: 0 },
    { id: 4, role_name: "Master", is_core: true, default_account_limit: 0 },
    { id: 5, role_name: "Dealer", is_core: true, default_account_limit: 0 },
    { id: 6, role_name: "Broker", is_core: true, default_account_limit: 0 },
    { id: 7, role_name: "Client", is_core: true, default_account_limit: 0 }
]

let markets = [
    {
        id: 1,
        name: "NSE",
        description: "National Stock Exchange",
        is_block: false,
        is_open_for_watchlist: true
    },
    {
        id: 2,
        name: "MCX",
        description: "Multi Commodity Exchange",
        is_block: false,
        is_open_for_watchlist: true
    },
    {
        id: 3,
        name: "NOPT",
        description: "NSE Options",
        is_block: false,
        is_open_for_watchlist: true
    },
    {
        id: 4,
        name: "MOPT",
        description: "MCX Options",
        is_block: false,
        is_open_for_watchlist: true
    },
    {
        id: 5,
        name: "NCDS",
        description: "Non-Convertible Debentures",
        is_block: false,
        is_open_for_watchlist: true
    },
    {
        id: 6,
        name: "FOREX",
        description: "Foreign Exchange Market",
        is_block: false,
        is_open_for_watchlist: true
    },
    {
        id: 7,
        name: "COMEX",
        description: "Commodity Exchange (US)",
        is_block: false,
        is_open_for_watchlist: true
    },
    {
        id: 8,
        name: "GLOBAL",
        description: "Global Markets",
        is_block: false,
        is_open_for_watchlist: true
    }
]

export { permissions_data, sub_permission_data, roles, markets }