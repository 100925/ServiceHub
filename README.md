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
