# Password reset implementation

The password reset flow is available from the customer and admin login screens.
It sends a six-digit one-time code to the account email, verifies that code, and
then allows the user to set a new password.

## Security and expiry

- Codes are generated using a cryptographically secure random number generator
  and stored as bcrypt hashes.
- Codes expire after 10 minutes, have a 60-second resend cooldown, and allow at
  most five verification attempts.
- The reset request must include the verified OTP; the code is consumed as the
  password and email-verification state are updated transactionally.
- Unknown account emails receive a generic response.
- SMTP must be configured; no demo code is used.

## Deployment

Run `npm run db:push` against the target database to create the
`PasswordResetToken` table, and configure the SMTP variables documented in
[docs/ENVIRONMENT.md](./docs/ENVIRONMENT.md).
