# PG Ledger — updated client source

This source is based on the uploaded `client.zip` and the verified API contracts in the uploaded `server.zip`.

Implemented:
- Expo Router production route protection for PG Owner
- Secure JWT session restore/logout and non-rotating refresh-token flow
- React Hook Form + Zod auth forms
- Forgot-password and reset-password screens/API
- Multipart PG signup with actual tenant photo upload
- TanStack Query provider and server-state hooks
- Zustand UI store foundation
- Verified backend API constants and typed API clients for rooms, members, rent and expenses
- Member multipart photo + Aadhaar upload support
- Room list/add/detail
- Member list/add/detail/edit/checkout/history/rent
- Rent list/detail/payment/payment history
- Expense today/add/detail/edit/history/categories/products
- Dashboard data aggregation from verified member/rent/expense endpoints
- Loading, error and empty states
- Expo Image Picker config

Added dependencies in `package.json`:
- @tanstack/react-query ^5.101.4
- zustand ^5.0.14
- expo-image-picker ~57.0.5

The execution environment used for this update could not reach the npm registry, so `package-lock.json` cannot be regenerated here. Run `npm install` once after extraction to resolve and lock the added dependencies.
