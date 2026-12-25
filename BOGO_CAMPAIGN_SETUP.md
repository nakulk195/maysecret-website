# Festive Glow BOGO campaign setup

The BOGO sale is intentionally inactive until both its start and end are configured.

## 1. Apply the additive migration

In the Supabase SQL editor, apply [20261224231405_festive_bogo_checkout.sql](supabase/migrations/20261224231405_festive_bogo_checkout.sql). It only adds checkout intent storage, promotion audit fields, and server-only write protection; it does not alter existing products, prices, carts, or historical orders.

Alternatively, after authenticating the Supabase CLI and linking the existing project, run this exact command from the project root:

```powershell
supabase db push
```

Review the migration in the dashboard or CLI output before confirming it. Do not run this against production until the Vercel environment variables below are configured.

## 2. Configure Vercel environment variables

Add these to the same Vercel environment(s) that serve the website. Keep each frontend/server date pair identical and use an ISO 8601 timestamp with a timezone offset, such as `+05:30` for India.

```
REACT_APP_BOGO_CAMPAIGN_ENABLED=true
REACT_APP_BOGO_CAMPAIGN_START_AT=<start timestamp with +05:30>
REACT_APP_BOGO_CAMPAIGN_END_AT=<end timestamp with +05:30>
BOGO_CAMPAIGN_ENABLED=true
BOGO_CAMPAIGN_START_AT=<same start timestamp>
BOGO_CAMPAIGN_END_AT=<same end timestamp>
SUPABASE_URL=<project URL>
SUPABASE_ANON_KEY=<anon/publishable key>
SUPABASE_SERVICE_ROLE_KEY=<server-only service role key>
```

`REACT_APP_*` values are embedded at build time, so redeploy after changing them. The non-`REACT_APP_*` values are read only by the Vercel API functions. Never expose the service-role key in a `REACT_APP_*` variable.

Choose an end timestamp exactly 10 days after the start timestamp if this is the planned ten-day sale. The app does not invent either date.

## 3. Verify before deploying

1. Set a future start time: the normal Christmas hero and all featured cards remain visible.
2. Set a current 10-day window: the BOGO hero and one offer card replace the first three featured products.
3. Pick either offer option: the cart contains serum × 1 and sunscreen × 1, totals ₹999, and the pair cannot be split or quantity-edited.
4. Add another normal product: it retains its ordinary price and does not change the bundle price.
5. Try a coupon with the bundle: the UI and server reject stacking.
6. Let the end time pass: the normal hero/cards return and the server rejects BOGO checkout.

The secure endpoints require an authenticated customer session and use current database stock and product prices. Test Razorpay in its test mode before enabling live keys.

Razorpay orders have a 15-minute server-side checkout intent. A payment that started before the campaign end is allowed to finish during that short intent window; new COD checkouts and new Razorpay intents are rejected immediately after the configured end time. The server verifies the callback signature, fetches the payment from Razorpay, and requires it to be captured before it records a paid order.
