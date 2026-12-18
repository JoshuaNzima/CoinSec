# Super Admin Role and Permission Administration

**Status:** Draft; verify with a representative Super Admin account  
**For:** Super Admins

## Admin and Super Admin responsibilities

- **Admin** is the managerial oversight role across department workspaces,
  including Finance. It does not grant access to the Super Admin workspace.
- **Super Admin** is the ICT and technology system-owner role. It has
  unrestricted system-wide access for technical configuration, security,
  backups, audit trails, and data management.
- These are separate roles. Admin permissions do not satisfy routes restricted
  to `super_admin`.

The Super Admin **Audit Trail** combines routed system activity with existing
activity and Finance audit records. It identifies the actor, action, source,
time, and available request context. Request bodies and credentials are not
stored in the routed activity records. Application diagnostics remain available
separately under **System Logs**.

## Open role administration

1. Sign in with an authorised Super Admin account.
2. Open **Roles & Permissions**.
3. Find the role to update in the roles list.

## Rename a role

1. Select **Rename** on the role.
2. Enter a unique name of up to 100 characters.
3. Select the save button and confirm the updated name appears.

The `admin` and `super_admin` core roles cannot be renamed or deleted. Renaming
another role preserves its assigned users and permissions. Role names can also
be referenced by application access rules, so approve and verify the resulting
access before making a change.

## Change role permissions

1. Expand the role card if needed.
2. Select a permission to grant it; select it again to revoke it.
3. Confirm the permission shows the expected active state.

Use the **Create Permission** form to add a permission that does not exist yet.
Assigning a permission to a role does not automatically add that permission to
any other role.

## Manage assigned users

Use the user selector to assign a user to the role. Select the remove control
next to an assigned user to remove that role from their account.

## Accounts with multiple roles

Users assigned more than one role must choose an active role when they sign in.
The role selector in the application header can switch between roles later.
Each session is restricted to the permissions of its selected role, including
for direct URL requests; permissions from other assigned roles and direct
user-level permission grants are not effective in that session. The last
selected role is remembered for future sessions.

Removing the active role invalidates that selection. The user must choose one
of their remaining assigned roles before continuing. `super_admin` accounts
are exempt and retain their existing unrestricted access.

## Important

Role and permission changes can alter access across the application. Follow
the organisation's approval process, confirm the target role before saving,
and verify representative access after consequential changes.
