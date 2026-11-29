# Phase 8: Prebooking

Flow: validated offer token -> POST /api/bookings/prebook -> LiteAPI prebook -> row in public.prebooks.

Security
- prebooks is server-only (RLS on, no policies, no anon/authenticated grants).
- secretKey is never stored or returned. transactionId is stored AES-256-GCM encrypted (FIELD_ENCRYPTION_KEY) with an HMAC lookup hash; nulled on expiry and after booking.
- One validated token = one prebook (unique user + token hash). Owner-only reads (404 for other users).
- The browser sends only the token (and acceptChange). Prices come from the signed snapshot.

Provisional values
- PREBOOK_TTL_SECONDS (10 min) in prebook.service.js: replace with the measured supplier validity.
- PREBOOK_PATHS in liteapi/prebook.js: supplier price field in the prebook response. Price check by prebook is OFF until wired.
- PREBOOK_USE_PAYMENT_SDK: tied to the payment model (unresolved).

Open questions for LiteAPI: payment model, prebook validity, price/cancellation change fields, usePaymentSdk=false behaviour.
