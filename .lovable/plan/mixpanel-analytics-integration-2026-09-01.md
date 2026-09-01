# Mixpanel Analytics Integration

## Goal
Add Mixpanel JavaScript SDK tracking to the GetTogedr app using the provided project token and snippet, with automatic page-view tracking and key user/event lifecycle events.

## Approach
Use the official Mixpanel browser snippet (already provided) in `index.html` for SDK loading, then wrap calls in a small typed utility/hook so components can track events safely even if Mixpanel is blocked or unavailable.

## Steps

### 1. SDK bootstrap
- Add the Mixpanel snippet to `index.html` `<head>` (before closing `</head>`) with the provided token `8f4f5683e821fed2358c2c56fa1e7cf3`.
- Keep `autocapture: true` and `record_sessions_percent: 100` as in the provided snippet.

### 2. Type-safe wrapper
- Create `src/lib/mixpanel.ts` that:
  - Declares the `window.mixpanel` stub type.
  - Exports helper functions: `track(event, properties?)`, `identify(userId)`, `reset()`, `setPeople(props)`, and `trackPageView(pathname)`.
  - Guards against `window.mixpanel` being undefined.

### 3. React hook
- Create `src/hooks/useMixpanel.ts` that returns `{ track, identify, setPeople }` bound to the current user/session context where available.

### 4. Automatic page-view tracking
- In `src/App.tsx`, add a `useEffect` that listens to `BrowserRouter` location changes and calls `trackPageView(location.pathname)` with the route name.

### 5. Custom event tracking
Add event calls in the following places:
- **Event discovery**: `EventCard` click / `Events` filter changes → "Event Viewed" / "Events Filtered".
- **Registration flow**: `EventRegistration` submit → "Registration Started"; on success → "Registration Completed" (with ticket type, price, event id).
- **Payment flow**: Razorpay order creation → "Payment Initiated"; payment success → "Payment Completed"; payment failure → "Payment Failed".
- **Free registration**: `register-free-event` success → "Free Registration Completed".
- **Ticket view**: `TicketConfirmation` mount → "Ticket Viewed".
- **Check-in**: `Scanner` and `AdminEventDetails` check-in success → "Attendee Checked In".
- **Host/admin login**: `useAdminAuth` success → "Host Logged In" or "Admin Logged In" based on role.
- **Event creation**: `AdminCreateEvent` success → "Event Created".
- **Host creation**: `AdminCreateHost` success → "Host Created".

### 6. User identification
- Identify users with their `profile.id` or `auth.user.id` after login/sign-up.
- Set people profile fields (name, email, role) where available.
- Reset Mixpanel identity on logout.

### 7. Verification
- Check browser console for successful Mixpanel requests and no `window.mixpanel is undefined` errors.
- Verify events appear in the Mixpanel live view.

## Technical notes
- The snippet is added to `index.html` rather than installing `mixpanel-browser` via npm to keep the setup lightweight and match the provided code.
- All tracking calls are fire-and-forget and guarded so they never break app functionality.
- No sensitive data (passwords, tokens, full payment payloads) is sent to Mixpanel.
