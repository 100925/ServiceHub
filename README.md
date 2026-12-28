# ServiceHub

A local home service booking demo for Vijayawada. Customers can search six services, select an available time, track visits, cancel bookings and rate completed work.

## Run on Windows

Use Node.js 24 or later. Open CMD in the folder containing server.js.

```cmd
node --version
node --test test.js
node server.js
```

Open http://127.0.0.1:3000 and keep CMD open. Press Ctrl+C to stop. All dependencies are built into Node.js.

## Team lead demo

1. Select **Sign in** and **Create customer account**. Use a fictional email and a password of at least eight characters.
2. Search for Plumbing. Book a future visit with a sample address. Slots use Indian Standard Time.
3. Sign out. Enter **provider** as the username and use the temporary provider password printed in CMD. Accept the booking. Click Complete to simulate finishing the visit.
4. Sign back in as the customer. Select Rate service. Reviews are public, so leave out personal information.
5. Sign in as **admin** with the corresponding CMD password. Review the completed service value and try cancelling a second pending booking.

Staff passwords change on restart. Customer accounts and jobs persist in servicehub.db. Sessions reset on restart. Use Refresh to see updates from another browser.

## Implementation

- public/ contains the responsive interface, search, slot selector and dashboards.
- server.js serves HTML, CSS, JavaScript and a JSON API using Node HTTP and SQLite. Customer passwords are salted and hashed with scrypt.
- A partial unique index prevents duplicate reservations for a service at the same time. Cancellation frees the slot.
- test.js uses an isolated in-memory database to check authorization and the booking lifecycle.

## Scope

Each service has one example professional. The shared provider account manages all jobs. Admin can view jobs and cancel active ones. Prices are in rupees. Payment happens in person. Completed value is a sum of listed fees, not a payment receipt. This localhost demo uses sample providers and manual refresh. Online payments, provider verification, live notifications and geographic matching are outside this version. Use fictional data only.

## Publish from Windows CMD

Run these commands in this folder after stopping the app. Check that GitHub CLI is signed into 100925. If needed run gh auth login first.

```cmd
gh auth status
git init -b main
git add .
git status --short
git commit -m "Build ServiceHub booking and review workflow"
gh repo create 100925/ServiceHub --private --source=. --remote=origin --push
```

The database is ignored by Git. Share access with your reviewer if the repository is private. Replace --private with --public before creation only if you want the source visible to everyone.

## Visit management

Sign in as a customer and save a favorite. Refresh to check its position.
Move an upcoming visit to a free slot. The provider must confirm it again.
Visit history starts when this upgrade is installed. Filter by status to find
a cancelled visit and use Book again to review its address before submitting.

## Booking tools

Sign in and select a view above the dashboard. Views appear as modules are installed.
Search filters table rows locally. Show more expands the first 25 rows.
Refresh the dashboard after a booking change. Prices reflect the current catalogue,
not collected payments. Day boundaries use Indian Standard Time.
Run node --test to exercise all installed modules and API access checks.

## Visit workspace

Run `npm test` on Node 24 or later to run the complete suite. Start with
`npm start` and sign in using demo data. Existing bookings are retained. New
tables are created on startup. Make a copy of any local demo database before
upgrading, while the app is stopped.

- Select **Manage visit** on a booking to post updates and manage tasks.
  Customers can assign tasks to themselves. Staff may assign customer or
  provider tasks. Updates are shared with the customer and both staff roles.
- A provider can propose up to eight extra items at a time. The customer can
  accept or decline. The displayed cost includes the current service fee and
  accepted extras. This is a demo estimate and no money changes hands.
- Customers can open cases. Admins investigate and resolve them. The customer
  can then close a case or reopen it with a reason.
- Personal memos belong to the signed-in account. Demo staff accounts are
  shared. Reminders appear on refresh and do not trigger email or SMS.
- The calendar displays IST dates. Arrow keys move by day or week. Page Up
  and Page Down change months. Calendar downloads are snapshots. Re-export
  after rescheduling and review any old events in the destination calendar.
- Report downloads include all filtered rows and only selected columns.
  Staff should protect downloaded information and use fictional data.
- If another user changes a visit, refresh before retrying an edit. Unsaved
  form data is discarded when switching views or refreshing.

The workflow runs the Node test suite and checks browser script syntax on
Node 24 and 26. For a manual check, make a booking as a customer, propose
an estimate in a separate provider session, refresh and accept it as the
customer, then check that its amount appears once in the cost download.
