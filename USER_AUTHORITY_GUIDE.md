# User authority management

Administrators can change the role of an existing account from `/admin/users`.
The page reads accounts from the database; it does not create, delete, or
activate accounts.

## Grant full admin access

1. Sign in to `/admin/login` with an existing administrator account.
2. Open **Users** in the admin panel, or navigate to `/admin/users`.
3. Search for the customer's registered name or email address.
4. Select **Admin — Full access** for that account and select **Save role**.
5. The customer can then sign in at `/admin/login` with their existing account
   email and password.

The page searches all accounts by name or email and displays up to 100 matches.
If there are more than 100 matches, narrow the search. Existing administrator
roles cannot be changed from this page, avoiding stale administrator sessions.

## Roles

- **Admin**: Full administrator access.
- **Manager**, **Staff**, and **Viewer**: Additional role values used by the
  application. Their effective access depends on the permissions enforced by
  each server endpoint.
- **Customer**: Standard storefront account.

Changing the role does not change the account's password or email. Do not share
administrator credentials; each person should use their own account.

There are no default administrator credentials. Create or promote an account
through the project's secure database provisioning process before first use.
