# Finish Mixpanel Tracking (Remaining Events)

## Goal
Complete the Mixpanel integration by adding the remaining tracking calls identified earlier, so admin/host activity is also visible in Mixpanel reports.

## Already done
- Mixpanel snippet in `index.html`
- `src/lib/mixpanel.ts` wrapper and `src/hooks/useMixpanel.ts` hook
- Automatic page-view tracking in `src/App.tsx`
- Tracking on EventCard clicks, EventRegistration (registration/payment flow), TicketConfirmation views, Scanner check-ins

## Remaining work

### 1. Admin event details — `src/pages/admin/AdminEventDetails.tsx`
- Track "Attendee Checked In" on manual check-in success (with event id).

### 2. Host/admin login — `src/hooks/useAdminAuth.tsx`
- On successful login, track "Host Logged In" or "Admin Logged In" based on role.
- Call `identify()` with the host/admin id and `setPeople()` with name/email/role.
- Call `reset()` on logout.

### 3. Event creation — `src/pages/admin/AdminCreateEvent.tsx`
- Track "Event Created" on success (with event id, category, location type).

### 4. Host creation — `src/pages/admin/AdminCreateHost.tsx`
- Track "Host Created" on success.

### 5. Verification
- Run a typecheck and confirm no `window.mixpanel is undefined` errors in the browser console.
- Confirm events appear in Mixpanel Live View.

## Technical notes
- All tracking calls are fire-and-forget and guarded; they never break app functionality.
- No sensitive data (passwords, tokens, payment payloads) is sent to Mixpanel.

## Note on viewing historical traffic
No code change is needed to check traffic for a custom date (e.g. 22 Feb 2026): use Mixpanel Insights with the "Page Viewed" / "Registration Completed" events and a custom date range. Data only exists from the date the snippet went live.
