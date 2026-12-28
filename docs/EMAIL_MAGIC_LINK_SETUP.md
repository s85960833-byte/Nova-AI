# OpsPilot email magic-link sign-in

## User flow

1. The workspace accepts an email address and requests a Supabase OTP/magic link.
2. Supabase sends the email using the configured Auth email provider.
3. The user taps **Verify Your Email** in the email.
4. Supabase verifies the one-time link and redirects to `/auth-callback.html`.
5. The callback exchanges the returned short-lived access/refresh tokens for a server-validated session. The API verifies the user and confirmed-email timestamp before setting the HttpOnly, Secure, SameSite=Lax session cookie.
6. The callback redirects to `/studio.html`, where the existing authenticated workspace check loads the agent dashboard.

The callback strips the token fragment from the visible URL before calling the server. Invalid, expired, and already-used links fail closed. Repeated requests are subject to Supabase email rate limits.

## Required Vercel environment configuration

Set these values in the same environment as the deployed OpsPilot workspace (Preview first):

- `NOVA_SUPABASE_URL`: the dedicated OpsPilot Supabase project URL.
- `NOVA_SUPABASE_ANON_KEY`: the matching publishable/anon key.
- `OPS_PILOT_AUTH_REDIRECT_URL`: the exact HTTPS URL ending in `/auth-callback.html`, for example `https://your-deployed-host.example/auth-callback.html`.

If more than one deployment origin must be supported, set `OPS_PILOT_AUTH_REDIRECT_URLS` to a JSON array of exact HTTPS callback URLs. The request Origin must match one of the configured origins. Do not use wildcard redirects.

## Required Supabase Dashboard settings

In Authentication → URL Configuration:

- Set Site URL to the canonical deployed workspace origin.
- Add the exact callback URL from `OPS_PILOT_AUTH_REDIRECT_URL` to Redirect URLs.
- Add any additional exact callback URL configured in `OPS_PILOT_AUTH_REDIRECT_URLS`.
- Do not add wildcard domains or localhost to production.

In Authentication → Providers → Email:

- Enable the Email provider.
- Enable email signup if new email addresses should be able to create an account.
- Keep email confirmation enabled.
- Configure the OTP/magic-link expiry to a short, reasonable window (recommended 30–60 minutes, subject to provider policy).
- Use a custom SMTP provider for production delivery; do not rely on the Supabase default sender for customer launch.

In Authentication → Email Templates, update both **Magic Link** and **Confirm signup** templates so existing and first-time users receive the same clear action. Use Supabase's `{{ .ConfirmationURL }}` placeholder; do not replace it with a hard-coded URL.

## Suggested email template

Subject: Verify your email to sign in to OpsPilot

```html
<div style="margin:0;padding:32px 16px;background:#10100e;color:#f2efe7;font-family:Arial,sans-serif">
  <div style="max-width:520px;margin:0 auto;padding:32px;border:1px solid #c9aa70;background:#191813">
    <p style="color:#c9aa70;font-size:12px;font-weight:bold;letter-spacing:3px">OPSPILOT</p>
    <h1 style="font-family:Georgia,serif;font-size:30px;font-weight:normal">Verify your email</h1>
    <p style="color:#c9c3b7;line-height:1.7">Tap the button below to verify your email and securely sign in to your OpsPilot workspace.</p>
    <p style="margin:28px 0">
      <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:14px 24px;background:#c9aa70;color:#17140e;text-decoration:none;font-weight:bold">Verify Your Email</a>
    </p>
    <p style="color:#9f998c;font-size:12px;line-height:1.6">This link is single-use and expires. If you did not request this email, you can ignore it.</p>
  </div>
</div>
```

## Acceptance tests

- Existing confirmed email: send request, receive email, tap button, arrive signed in at the agent workspace.
- New email: receive confirmation email, tap button, confirm account and arrive signed in.
- Expired or already-used link: no session is created; user is asked to request a fresh email.
- Wrong callback origin: request is rejected.
- Email rate limit: user sees a wait-and-retry message.
- Logout: server-side Supabase logout is attempted and the HttpOnly cookie is cleared.
- Session expiry: API validates and refreshes the session with Supabase; invalid refresh clears the cookie.

## Release boundary

Code and mocked tests do not configure Supabase Dashboard settings, SMTP credentials, or Vercel environment variables. The live end-to-end email flow is not complete until the exact callback URL is allow-listed, SMTP is configured, both templates are saved, and a real inbox test passes in the deployed environment.
