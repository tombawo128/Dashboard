# Dashboard

A responsive business-management workspace built with React 18 and Vite 6. This prototype has separate administrator, staff and customer experiences. It currently stores data in browser localStorage and does not connect to a backend or cloud database.

## Account types and access

### Administrator
- Business overview and consolidated business information
- Customer directory: add, view, edit, archive and restore
- View all recorded sales and payment statuses
- Create and assign tasks to staff
- Staff directory: create, edit, deactivate and reactivate staff accounts
- Create and manage staff and administrator accounts
- Reports and CSV export
- System settings for business name, currency, customer registration and maintenance mode

### Normal user / staff
- No public self-registration; an administrator creates the account
- Sign in with the credentials supplied by the administrator
- Dashboard and modules limited by the account's permissions
- Add, view and edit permitted customer records
- Record and view permitted sales
- View and update only tasks assigned to their account
- View their own profile
- No user-account administration or system settings

### Customer
- Public customer registration and login
- Dedicated customer portal, separate from the business workspace
- Customer overview with purchase and payment summaries
- Purchase history showing transactions recorded against the customer's account name
- Personal profile page to update contact details
- Help and support guidance
- No access to staff tools, business-wide reports, other customers' records or system settings

Administrators can enable or disable customer registration in System Settings. Staff accounts and administrator accounts are created from the Admin console, not from the public registration page.

## Initial administrator provisioning

Public registration always creates a customer account. It cannot create an administrator or staff account. An existing administrator must create subsequent staff and administrator accounts from the Admin console. The initial administrator account must be provisioned separately for each browser installation in this localStorage-only prototype; this is not a secure production onboarding method.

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

This is a frontend-only prototype. Accounts, password hashes, sessions, permissions, system settings, customer records, sales and tasks are stored in the current browser's localStorage. Data does not synchronize across browsers, devices or separate staff members' computers. Customer purchase history is matched to sales by customer name, so the business must record sales using the customer's registered name.

PBKDF2 is used to hash passwords, but client-side authentication and role checks are not a security boundary: users can inspect or modify browser storage. Account deactivation does not remotely revoke an already-open session on another device. Customer and staff data should not be treated as confidential or production-secure.

Production use requires server-side authentication and authorization, shared database persistence, customer-to-sale foreign-key relationships, audit logs, backups, server-side validation and a secure first-administrator provisioning process.
