# Northline Barbers online booking

## Problem

Northline Barbers keeps its appointments in a paper diary and in Instagram DMs. Priya cannot answer the phone while she is cutting hair, so requests wait until evening. Marcus sometimes writes a name into the diary for a time Priya has already promised. The shop loses about two haircuts a week to those collisions, and Priya spends the evening repairing the book instead of leaving when the shop closes.

## Users

### Client

A person who wants a haircut. They book, reschedule, and cancel from their phone. They do not create an account or choose a password.

### Shop staff

Priya, Marcus, and an occasional Saturday guest share one password on the shop iPad. They look at the day and Priya corrects the book. This version has no per-barber login. Priya is the person who fixes mistakes. Marcus and a guest use the same staff view.

The two regular barbers are Priya and Marcus. A guest has a name Priya types in, and exists on the book only for dates she turns on.

## User stories

- A client can book a haircut with a barber they name so that the chair is held and they are not guessing whether a DM was seen.
- A client can take the earliest opening between Priya and Marcus so that they can get in without choosing a person.
- A client can reschedule from the link in the confirmation email so that they can move a time without calling during a cut.
- A client can cancel from that same link so that the chair opens for someone else.
- Shop staff can read the day's book for every working barber so that the paper diary is no longer the copy of record.
- Shop staff can block time on one barber so that lunch and other time off are not offered to clients.
- Priya can turn on a named guest barber for one date so that a Saturday guest can be booked only when they are actually coming.
- Priya can remove an appointment from the book so that a no-show or a phone cancellation does not keep holding the chair.

## Acceptance criteria

### Book a named barber

**Given** a client is booking a 45-minute haircut with Marcus, and 2:00pm Pacific on a Tuesday at least 60 minutes from now and no later than 21 days out is free for Marcus
**When** the client chooses Marcus, Haircut, that start time, and enters a non-empty name, an email address, and a non-empty phone number
**Then** the appointment is stored for Marcus from 2:00pm to 2:45pm, the price $35 is shown before they confirm, no payment is collected, the client sees a confirmation on the screen, and a confirmation email is sent to the client and to priya@northline.example with a link that opens this appointment without a password

**Given** the three services
**When** a client looks at the list
**Then** they see Haircut (45 minutes, $35), Haircut and beard (60 minutes, $50), and Kids' cut, under 12 (30 minutes, $25)

**Given** a candidate start time
**When** the shop builds the grid for a service
**Then** the first candidate is the shop's open time and each next candidate starts one service-duration later, and a candidate is offered only if the appointment ends at or before close

Shop hours are Tuesday through Friday 9:00–18:00 Pacific and Saturday 9:00–15:00 Pacific. Sunday and Monday offer no times. Intervals are half-open: a 9:00–9:45 appointment and a 9:45–10:30 appointment do not overlap.

**Given** the current Pacific time
**When** a slot starts in less than 60 minutes, or its Pacific calendar date is after today plus 21 days
**Then** the slot is not offered

**Given** an email address that already has an appointment whose status is booked and whose start is still in the future, compared case-insensitively
**When** that same email is used to book again
**Then** the new appointment is not stored and the client is told they already have an upcoming appointment

**Given** two clients confirm the same barber and the same start at the same time
**When** both requests are processed
**Then** exactly one appointment is stored and the other client is told the time is gone

**Given** a guest barber who is not turned on for the selected Pacific date, or a guest turned on for that date with Kids' cut or Haircut and beard
**When** a client tries to book that combination
**Then** the combination is not offered

### First available

**Given** Priya and Marcus have open haircut slots, and a guest barber has an earlier open haircut the same day
**When** the client asks for the first available haircut and does not name a barber
**Then** the offered start is the earliest open slot belonging to Priya or Marcus, the guest is not a candidate, and if Priya and Marcus share that exact start the appointment is given to whichever of those two names sorts first in English alphabetical order

### Reschedule and cancel from the email link

**Given** a booked appointment and the current Pacific time is at least 120 minutes before its start
**When** the client opens the link and chooses a new legal slot
**Then** the appointment moves to that slot, the previous interval is free, the same link still opens the appointment, and no further email is required for the move

**Given** a booked appointment and the current Pacific time is at least 120 minutes before its start
**When** the client cancels from the link
**Then** the appointment is no longer booked, the interval is free, and the link shows that it is cancelled

**Given** the current Pacific time is less than 120 minutes before the start
**When** the client tries to reschedule or cancel from the link
**Then** the appointment is unchanged and the page tells them to call the shop

A cancelled or already-started appointment does not count as an upcoming appointment, so that email may book again.

### Confirmation when email fails

**Given** a booking that meets every rule above and the mail send fails
**When** the client submits
**Then** the appointment remains stored and the client still sees the confirmation on the screen, including the time, the barber, the service, and the price

### The day, time off, and guests

**Given** staff have entered the shared password
**When** they open a Pacific date
**Then** they see each barber working that date and the appointments and blocks on that barber, and they cannot open the staff pages without the password

**Given** staff block 12:00–13:00 Pacific for Marcus
**When** a client asks for Marcus that day
**Then** no offered slot overlaps 12:00–13:00, and Priya's slots are unchanged

**Given** Priya turns on a guest named "Alex" for a specific Saturday only
**When** a client books a Haircut with Alex on that Saturday
**Then** the appointment is stored for Alex, Alex is not offered on any other date, and Alex is not offered Kids' cut or Haircut and beard

### Staff removes an appointment

**Given** a booked appointment and staff are signed in with the shared password
**When** Priya removes it
**Then** the interval is free, the manage link shows the appointment as cancelled, and no email is sent for the removal

## Non-goals

This version will not:

- Take payment or a deposit
- Send text messages
- Serve a second location
- Sell products
- Keep a waitlist
- Book a standing weekly appointment
- Ship a native app
- Give clients accounts or passwords
- Give each barber a separate staff password
- Attach a calendar file to the email
- Show reviews or a photo gallery
- Roll back a stored appointment because email failed

## Open questions

None. Priya closed the product rules in the interview. The choice of email vendor is an implementation choice and is recorded in the plan, not here.
