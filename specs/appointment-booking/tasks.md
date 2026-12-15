# Tasks: Northline Barbers online booking

## Tasks

Ordered. Do them top to bottom. Each slice stays inside `specs/appointment-booking/spec.md`.

- [ ] T1. Create the shop schema and seed
  - Done when: a migration creates `shop`, `barbers`, `weekly_hours`, `services`, `guest_dates`, `time_off`, `appointments`, and `email_log` with the types and the booked-range exclusion constraint from the plan, and the seed contains Priya, Marcus, the three services, and the weekly hours.
  - Depends on: none

- [ ] T2. Generate slots in Pacific time
  - Done when: a pure function returns the grid from the spec for a 45-minute Tuesday (last start 17:15), a Saturday end-at-close, an empty Sunday, a 12:00–13:00 block on one barber only, the 60-minute lead, the 21-day horizon, and a spring-forward Tuesday that still opens at 09:00 Pacific. Unit tests cover those cases.
  - Depends on: T1

- [ ] T3. Show public availability
  - Done when: a client can choose a service and a barber, or first available, and see only legal starts, with the price and duration visible, and a guest hidden unless that date is on and the service is Haircut. First-available ties break by display name ascending.
  - Depends on: T2

- [ ] T4. Book in a transaction
  - Done when: a valid booking commits one row, returns the on-screen confirmation with price and no payment step, rejects a second upcoming appointment for the same email regardless of case, and a concurrent duplicate start yields one row and one conflict the client can read.
  - Depends on: T3

- [ ] T5. Send confirmation mail without owning the booking
  - Done when: a successful booking attempts mail to the client and to priya@northline.example, the manage link is a path token whose hash is what the database stores, and a mailer failure still leaves the appointment booked and the confirmation on screen, with `email_log` recording the failure.
  - Depends on: T4

- [ ] T6. Reschedule and cancel from the manage link
  - Done when: at least 120 minutes before the start the client can move the appointment onto another legal slot or cancel it, the old interval is free, the same link shows the new state, and inside the window the row does not change and the page says to call the shop. No extra email is sent.
  - Depends on: T5

- [ ] T7. Staff sign-in and the day view
  - Done when: the staff pages require the shared password, a signed-in person sees one Pacific date with each working barber's appointments and blocks, and a signed-out request is refused.
  - Depends on: T4

- [ ] T8. Time off, guest dates, and staff removal
  - Done when: staff can block time on one barber and that barber's overlapping slots disappear; Priya can name a guest for one date and clients can book only a Haircut with that guest on that date; removing an appointment frees the chair, the manage link shows cancelled, and no email row is written.
  - Depends on: T6, T7

- [ ] T9. Deploy configuration
  - Done when: the service starts with a database URL, a staff password, a shop notification address, and a mailer credential in environment variables, and a smoke booking against a staging database passes T4 and T5.
  - Depends on: T8
