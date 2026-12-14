# NOPTRIX Frontend Cleanup & Restore Guide

This document records frontend pages that may be removed during the
Admin/Owner frontend separation and explains how to restore them later.

## 1. Seller Frontend

Previously existing routes:

- frontend/src/app/(seller-auth)/
- frontend/src/app/seller-panel/

Invitation page:

- frontend/src/app/(seller-auth)/seller/invitation/[token]/page.tsx

Backend seller invitation logic must be preserved.

When the standalone Seller frontend is created:

- Recreate Seller login and authentication pages.
- Recreate the Seller invitation page.
- Connect the page to the existing backend invitation APIs.
- Verify invitation token validation and account activation.
- Configure the correct Seller frontend URL and redirects.

## 2. Rider Frontend

Previously existing routes:

- frontend/src/app/(rider-auth)/
- frontend/src/app/rider-panel/
- frontend/src/app/rider-invitation/[token]/

Backend Rider invitation logic must be preserved.

When the standalone Rider frontend is created:

- Recreate Rider login and authentication pages.
- Recreate the Rider invitation page.
- Connect it to the existing backend invitation APIs.
- Verify invitation token validation and account activation.
- Update redirects to the new Rider frontend URL.

## 3. Customer Storefront

Previously existing route group:

- frontend/src/app/(site)/

The Customer storefront will be created separately later.

When creating it:

- Recreate the Customer storefront pages.
- Recreate Customer authentication pages as required.
- Connect the storefront to the existing backend APIs.
- Configure the Customer frontend URL and authentication redirects.

## 4. Owner Private Recruitment Invitation

Previously existing page:

- frontend/src/app/(site)/jobs/invitation/[token]/page.tsx

Backend invitation service:

- backend/src/modules/restricted-application-invitations/
  restricted-application-invitation.service.ts

The backend invitation service must be preserved.

When the Owner recruitment frontend is updated:

- Recreate the private recruitment invitation page.
- Connect it to the existing backend invitation APIs.
- Update the invitation URL to the correct frontend domain.
- Check the application submission and authentication redirects.

## 5. Important Backend Protection

Do not delete backend invitation modules or APIs during frontend cleanup.

Preserve:

- Seller invitation backend logic.
- Rider invitation backend logic.
- Restricted application invitation backend logic.
- Admin and Owner management features.
- Shared authentication, permissions and role management.

## 6. Admin and Owner Protection

Keep these frontend areas unless a separate audit proves otherwise:

- frontend/src/app/admin/
- frontend/src/app/owner/
- frontend/src/app/(admin-auth)/
- frontend/src/app/(owner-auth)/
- frontend/src/app/(employee-auth)/
- frontend/src/app/employee-invitation/
- frontend/src/app/admin-appointment/
- frontend/src/app/admin-invitation/

Do not remove Admin's Seller, Rider or Customer management features.

## 7. Restoring Deleted Files from Git History

Before restoring an old page, inspect its history:

    git log --all -- frontend/src/app/

To restore a particular file from a previous commit:

    git restore --source=<COMMIT_ID> -- frontend/src/app/PATH_TO_FILE

Replace COMMIT_ID and PATH_TO_FILE with the actual commit and file path.

Do not restore entire folders blindly. Review dependencies and update
API URLs, imports and redirects for the new frontend architecture.

## 8. Deployment Architecture

Planned separation:

- Admin Panel: separate deployment.
- Owner Panel: keep available as required.
- Customer Website: separate frontend deployment.
- Seller Website: separate frontend deployment.
- Rider Website: separate frontend deployment.
- Backend: shared API service.

All frontends must use the correct shared backend API and their own
frontend domain configuration.

## 9. Before Cleanup

Run:

    git status --short

Make sure important changes are committed or backed up before deleting
any files.

This guide does not replace a code audit. Check actual Git history,
backend routes, imports and environment configuration before restoring
or deleting files.
