# Password recovery

Password recovery lets you identify your account using its registered email or
phone number. The one-time code is sent to the email address on the account;
SMS recovery and recovery of a forgotten email address are not supported.

## Reset a password

1. Open **Forgot password?** from `/user/login`, `/login`, or `/admin/login`.
2. Enter the account email address or phone number.
3. Enter the six-digit code sent to the account email.
4. Choose a new password and sign in again.

The code expires after 10 minutes, can be attempted at most five times, and is
consumed when the password is changed. A new code invalidates any previous code.
Password requirements match registration: at least eight characters with an
uppercase letter, lowercase letter, number, and one of `!@#$%^&*`.

## Setup

- Configure working `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and
  `SMTP_FROM` values. Placeholder SMTP credentials do not enable recovery.
- Apply the new database model to the connected database with `npm run db:push`.
- Recovery returns an explicit configuration or delivery error if email cannot
  be sent. There is no demo or hard-coded verification code.

The request endpoint uses a generic response whether or not an account exists
for the supplied email address.
