# Mau Lodge — backend (Phase 2 foundation)

Database, booking logic and Paystack payments on Supabase.

## What's here

| Path | What it does |
| --- | --- |
| `supabase/migrations/0001_init.sql` | All tables, the live `room_availability` view, bed holds, fee calculation, security rules, audit log, seed data |
| `supabase/functions/start-checkout` | Holds a bed for 15 min and starts a Paystack transaction for the server-calculated total |
| `supabase/functions/paystack-webhook` | Verifies Paystack's signature, confirms the booking, auto-refunds if the bed was lost |
| `supabase/functions/verify-payment` | Same confirmation, called by the "payment confirmed" page in case the webhook is slow |
| `supabase/functions/admin-refund` | Caretaker-only refund through Paystack; frees the bed |

## Setup

1. **Create a Supabase project** at supabase.com. In *Database → Extensions*, enable **pg_cron**.
2. **Install the CLI and link the project**
   ```bash
   npm i -g supabase
   supabase init            # inside this folder (keeps the existing supabase/ files)
   supabase login
   supabase link --project-ref <your-project-ref>
   ```
3. **Run the migration**
   ```bash
   supabase db push
   ```
4. **Set secrets** (use Paystack **test** keys first)
   ```bash
   supabase secrets set PAYSTACK_SECRET_KEY=sk_test_xxx SITE_URL=http://localhost:5173
   ```
5. **Deploy the functions**
   ```bash
   supabase functions deploy start-checkout   --no-verify-jwt
   supabase functions deploy paystack-webhook --no-verify-jwt
   supabase functions deploy verify-payment   --no-verify-jwt
   supabase functions deploy admin-refund
   ```
6. **Point Paystack at the webhook**: Paystack Dashboard → Settings → API Keys & Webhooks →
   Test Webhook URL = `https://<project-ref>.supabase.co/functions/v1/paystack-webhook`
7. **Make the caretaker an admin**: create his user in *Authentication → Users*, then in the SQL editor:
   ```sql
   insert into admins (user_id, full_name) values ('<his-user-id>', 'Caretaker');
   ```

## Fill in Mau Lodge's real data (SQL editor, or later through the admin)

```sql
-- Rooms
insert into rooms (room_number, room_type_id) values ('A1', 4), ('A2', 4), ('B1', 3), ('C1', 2);

-- Prices for the current session, in kobo (₦250,000 = 25000000)
insert into prices (session_id, room_type_id, amount_kobo) values
  (current_session_id(), 4, 0), (current_session_id(), 3, 0), (current_session_id(), 2, 0);
insert into prices (session_id, addon_id, amount_kobo)
  select current_session_id(), id, 0 from addons;   -- replace 0 with real amounts per add-on

-- Open bookings
update sessions set bookings_open = true where is_current;
```

## Before going live

- Check the fee settings against Paystack's current pricing (`settings.paystack_fee`).
- Switch to live keys: `supabase secrets set PAYSTACK_SECRET_KEY=sk_live_xxx SITE_URL=https://<domain>` and set the **live** webhook URL in Paystack.
- Run one small real payment and one refund end to end.

## How a booking flows

1. Site calls `start-checkout` → `create_hold` locks the room, checks the bed, prices it from the DB, adds the fee, holds for 15 min.
2. Student pays in Paystack's popup.
3. Paystack calls `paystack-webhook` → signature checked → transaction re-verified → `confirm_booking`.
4. A cron job expires unpaid holds every minute; `room_availability` updates and the site refreshes live via the `availability_ticks` Realtime table.
