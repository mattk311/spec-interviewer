# Interview: Northline Barbers online booking

Product owner: Priya Shah, owner of Northline Barbers in Portland, Oregon.
This is a sample discovery interview. Each interviewer turn asks one question.

**Interviewer:** What are we specifying, in a sentence or two?

**Product owner:** I run Northline Barbers, a three-chair shop in Portland. I want clients to book a haircut online instead of texting the shop Instagram or calling while I'm in the middle of a cut.

**Interviewer:** What happens today when someone wants an appointment, and where does that break down?

**Product owner:** The book is a paper diary at the front desk. If I'm with a client I don't pick up the phone, so people DM us and I reply at night. Double bookings happen when Marcus writes a name in the book and I've already promised that same time by DM. We lose a couple of haircuts a week that way, and I spend most evenings on scheduling instead of being done when the shop closes.

**Interviewer:** Besides you, who has to use this, and what does each of them need to get done?

**Product owner:** Clients book from their phones. Most of them will not make an account, and I don't want to force one. Marcus and I, and sometimes a Saturday guest, need to see the day. We can share one password on the shop iPad. I don't need a separate login for each barber in the first version. I'm the one who fixes mistakes in the book.

**Interviewer:** Which services do you sell, how long does each take, and when is the shop open?

**Product owner:** A haircut is 45 minutes and $35. Haircut and beard is 60 minutes and $50. A kids' cut, for kids under 12, is 30 minutes and $25. We're open Tuesday through Friday, 9 to 6, and Saturday 9 to 3. Closed Sunday and Monday. Show the prices on the page so nobody is surprised, but the app must not take payment. They pay in the chair, cash or card, the way they do now.

**Interviewer:** How far ahead can someone book, and what's the latest moment a slot can still be booked or changed?

**Product owner:** They can book up to 21 days out. I don't want same-hour surprises, so a slot has to start at least 60 minutes after they book. They can cancel or move the appointment until 2 hours before it starts. After that the time stays mine and they have to call. Lunch is not a shop-wide break. Marcus takes his when he takes it, and so do I. We need to block our own time.

**Interviewer:** After someone books, what should they be able to do without calling you?

**Product owner:** They get an email confirmation, and I get a copy at priya@northline.example. The email has a link to reschedule or cancel, and that link should not ask for a password. One person, one upcoming appointment. If that email already has a future booking, don't give them another one. They can book again after the first one is done or cancelled. Some people don't care who cuts their hair. Those people should get the earliest opening between me and Marcus. The guest is not part of first available. You only see the guest if you pick them by name.

**Interviewer:** How does a guest barber get onto the book, and what can they be booked for?

**Product owner:** Most weeks it's just me and Marcus. Some Saturdays I bring someone in. I'll turn that chair on for a specific date and type the guest's name. Guests do adult haircuts only, not kids' cuts and not the beard service. If I haven't turned the guest on for that date, clients shouldn't see them.

**Interviewer:** What should this first version refuse to do, even if it would be nice later?

**Product owner:** No payments and no deposits. No text messages. No second location. No selling products. No waitlist. No standing weekly appointment. No app in the app stores. No accounts for clients. No separate staff passwords. No calendar-file attachment. No reviews and no photo gallery. If email is down, the booking should still exist and the client should see the confirmation on the screen. I'll deal with a missing email. Don't undo the booking because mail didn't send.

**Interviewer:** When two people take the same slot at the same moment, or someone tries a Monday, what should they see?

**Product owner:** One of them gets the slot. The other sees that it's gone and picks a different time. Never two names in one chair at once. Sunday and Monday show no times. Slots line up from opening by the length of the service. A 45-minute cut is 9:00, then 9:45, then 10:30, and it has to finish by closing. If I've blocked the middle of the day, any slot that would run into that block disappears. We're on Pacific time, including when the clocks change.

**Interviewer:** Is there anything about how the shop works that you still haven't decided?

**Product owner:** No. I don't care which email company sends the mail, as long as the client and I both get it. That's your decision, not mine.
