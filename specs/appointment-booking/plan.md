# Plan: Northline Barbers online booking

## Summary

Build one web application that replaces the paper diary for Northline Barbers. Clients book, reschedule, and cancel without an account. Staff share one password and see the day. The product rules are fixed by `specs/appointment-booking/spec.md`.

Implementation choices the spec left open:

- One Node service and one PostgreSQL database. No separate worker process for v1. Mail is sent from the request, and a failed send does not roll back the appointment.
- The email vendor is behind a single `Mailer` interface. Resend and Amazon SES both fit. The spec does not care which one is configured.
- Staff authentication is one shared password stored as a hash, exchanged for an httpOnly session cookie.

## Architecture

```text
browser
  public booking pages
  manage-link pages
  staff pages
        |
        v
Next.js route handlers
  slot generator (pure, shop timezone)
  booking service (transaction)
  mailer (interface)
        |
        v
PostgreSQL
  exclusion constraint on a barber's booked range
```

Pacific time is the shop clock. Every instant is stored as `timestamptz`. Slot labels, "today", the 21-day horizon, and the open/close check are computed in `America/Los_Angeles`, so a daylight-saving transition does not depend on the server's local zone.

The booking write happens in one transaction. The overlap rule is an exclusion constraint, not a check-then-insert in the application. Two concurrent requests for the same chair can both pass an application check. Only one can commit.

The manage link carries an unguessable token in the path. The database stores only a hash of the token. The raw token is in the email and on the confirmation screen.

## Data model

- `shop` — one row. Timezone `America/Los_Angeles`. Horizon 21 days. Minimum lead 60 minutes. Change cutoff 120 minutes. Notification address `priya@northline.example`. `staff_password_hash`.
- `barbers` — `id`, `display_name`, `kind` (`regular` or `guest`), `active`. Seed Priya and Marcus as regular.
- `weekly_hours` — shop-level rows: Tuesday–Friday 09:00–18:00, Saturday 09:00–15:00. Sunday and Monday have no rows. Times are wall-clock in the shop timezone.
- `guest_dates` — `barber_id`, `service_date` (a Pacific date). A guest is bookable on that date only.
- `services` — Haircut 45 / 3500 cents, Haircut and beard 60 / 5000, Kids' cut 30 / 2500. `guest_allowed` is true only for Haircut.
- `time_off` — `barber_id`, `starts_at`, `ends_at`, optional note. Half-open range.
- `appointments` — `barber_id`, `service_id`, `starts_at`, `ends_at`, `client_name`, `client_email`, `client_phone`, `status` (`booked` or `cancelled`), `manage_token_hash`, `created_at`. Email is stored in its original form and also in a normalized lowercase column for the one-upcoming rule.
- Exclusion constraint on `barber_id` and `tstzrange(starts_at, ends_at, '[)')` where `status = 'booked'`.
- Partial unique index on normalized email where `status = 'booked'` and `starts_at > now()` is not expressible as a stable index predicate because `now()` moves. Enforce "one upcoming" inside the booking transaction with a `SELECT ... FOR UPDATE` on the normalized email's booked future rows, in the same transaction as the insert.
- `email_log` — `appointment_id`, recipient, kind (`client_confirmation` or `shop_copy`), status (`pending`, `sent`, `failed`), error text. The appointment commit does not depend on this row reaching `sent`.

Seed data is part of the migration. v1 has no screen for editing the service list or the weekly hours. Changing those is a data change, which matches the spec: Priya did not ask for a settings editor.

## Interfaces

Public, no session:

- `GET` availability. Inputs: service, optional barber, a Pacific date range inside the horizon. Success: start times that pass the grid, hours, lead time, horizon, time off, existing bookings, and guest rules. First-available omits guests and breaks exact ties by `display_name` ascending. Failure: an empty list, not an error, when the day is closed or full.
- `POST` appointment. Inputs: service, barber or first-available, start, name, email, phone. Success: stored appointment, token, on-screen summary including price. The response is 201 even when both emails fail. Failures the client can read: missing field, malformed email (one `@` and a dot in the domain), lead time, horizon, closed day, overlap, guest not offered for that service or date, email already has an upcoming appointment, slot lost a race (409, slot gone).
- `GET` manage link. Success: the current appointment, or a cancelled state. Unknown token: 404 with no hint whether the id exists.
- `POST` reschedule and `POST` cancel on that link. Honors the 120-minute cutoff. Inside the window, the record does not change and the page says to call the shop. No additional email.

Staff, shared-password session:

- Sign in and sign out.
- Day view for a Pacific date: barbers working that date, appointments, blocks.
- Create and delete a `time_off` block for one barber.
- Turn a guest on for one date with a display name, or turn that date off.
- Remove a booked appointment. Status becomes `cancelled`. No email.

Prices are displayed from `services.price_cents` and are never sent to a payment API. There is no payment endpoint.

## Risks

- A check-then-insert race would violate "exactly one appointment." The exclusion constraint is the mitigation, with a test that runs two transactions together.
- Generating slots in the server's local zone would shift the grid on a daylight-saving weekend. All wall-clock math goes through `America/Los_Angeles`.
- Putting the manage token in a query string leaks it via referrer logs. The token is a path segment, and the manage page sends no third-party requests.
- A shared password is a single secret. The spec accepts that for v1. The hash is bcrypt (or argon2). The raw password is not logged.
- If the application rolled back on mail failure, it would violate the on-screen confirmation rule. The transaction commits first. Mail is best-effort and recorded in `email_log`.

## Testing

- Slot grid for a 45-minute cut on a Tuesday: 09:00, 09:45, …, last start 17:15 because 17:15–18:00 ends at close. 17:30 is absent.
- Saturday grid ends so the service finishes by 15:00. Sunday and Monday return no slots.
- A block 12:00–13:00 removes every candidate that overlaps that half-open range and leaves the other barber alone.
- Lead time: a slot 59 minutes out is hidden; a slot 60 minutes out is offered.
- Horizon: a Pacific date 21 days out is offered; 22 days out is not.
- Guest off, guest on the wrong service, and guest on a different date are all rejected. First-available ignores an earlier guest slot. A Priya/Marcus tie at the same instant goes to the name that sorts first.
- One upcoming email, case-insensitive, and a cancelled appointment does not block a new one.
- Two concurrent bookings of one slot: one commit, one 409.
- Reschedule and cancel at exactly 120 minutes before the start succeed. One minute inside the window leaves the row unchanged.
- Staff routes without a session are rejected. Removing an appointment frees the range and does not write an `email_log` row.
- Mailer throwing still returns the confirmation payload and leaves `status = booked`.
- A Pacific daylight-saving Sunday is not bookable (the shop is closed). A spring-forward Tuesday still starts the grid at 09:00 Pacific wall time.
