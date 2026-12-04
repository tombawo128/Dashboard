# Dashboard

A responsive business-management workspace built with React 18 and Vite 6. The current prototype uses browser localStorage and does not connect to a backend, Supabase, or cloud database.

## Roles and features

### Administrator
- Business overview with customer, sales, staff, task and revenue summaries
- Customer directory: add, view, edit, archive and restore
- Sales register: view all sales and payment statuses
- Task management: create tasks and assign them to active staff accounts
- Staff management: add, edit, view, deactivate and reactivate staff
- User accounts: create accounts, change roles, manage status and configure user permissions
- Reports: consolidated sales, collections and outstanding balances with CSV export
- System settings: business name, default currency, registration toggle and maintenance mode (blocks normal-user sign-in while enabled)

### Normal user
- Self-registration and login
- Dashboard limited by assigned module permissions
- Customer management: add, view and edit customer records when customer access is enabled
- Sales: record and view sales when sales access is enabled
- Tasks: view and update only tasks assigned to the signed-in account
- Personal profile: view own account information
- No access to user-account administration or system settings

Administrators can enable or disable customer, sales and report access for each normal user.

## First administrator setup

For this browser-only prototype, the initial administrator account is bootstrapped by registering with the reserved email address `admin@dashboard.local`. Choose a password of at least 8 characters. After that account exists, the same email cannot be registered again. Administrators can create additional user or administrator accounts from the administration console.

Do not expose the reserved bootstrap address as a production security mechanism. This is a prototype-only convenience.

## Run locally

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
```

## Data and security limitations

This project deliberately has no backend or cloud database. Accounts, password hashes, sessions, permissions, system settings, shared customer/sales records and assigned tasks are stored in the current browser's localStorage. PBKDF2 is used to hash passwords, but client-side authentication and role checks are not a security boundary: users can inspect or modify browser storage.

The administrator console can consolidate records available in the same browser only. Data does not synchronize between different devices, browsers or staff members' separate devices. Deactivating an account prevents a subsequent login in this browser, but it cannot remotely revoke an already-open session on another device.

Use this application as a prototype/demo. Do not store confidential or business-critical information. Production use requires server-side authentication, authorization, shared persistence, audit logs, backups and server-side validation.
