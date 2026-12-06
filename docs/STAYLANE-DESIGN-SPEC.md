# STAYLANE — Premium Booking Experience Design Specification

**Tagline:** Your Stay, Beautifully Planned.\
**Status:** Design direction and implementation-ready product specification.\
**Audience:** Product, design, frontend, backend, QA, and operations.
**Product constraint:** This document describes the experience around the existing Next.js App Router, Supabase, LiteAPI, and Razorpay integrations. It does not authorize replacing, simulating, or weakening those systems.

## 1. Product principles and truth rules

1. **Trust before persuasion.** Show the total and its components, cancellation terms, payment state, and supplier state as soon as each is known.
2. **Inventory is the source of truth.** Hotel identity, images, room names, rates, occupancy, amenities, reviews, availability, and policy copy come from the active provider or verified editorial records. Missing values are omitted or labelled unavailable; never fill gaps with invented content.
3. **Payment is not a booking.** A browser callback or button click never constitutes payment verification or supplier confirmation. Display only server-verified payment and booking states.
4. **Design for recovery.** Preserve search context and explain the next useful action after validation, provider, network, authentication, or payment errors.
5. **Respectful luxury.** Use calm typography, generous whitespace, distinctive photography, precise copy, and restrained motion. No fabricated scarcity, discounts, ratings, reviews, or response-time promises.

### Current product fit and items to correct during implementation

The current app already has a homepage, hotel search, hotel detail, checkout, signup, profile, common navigation, LiteAPI service files, Supabase auth utilities, and auth API routes. Treat those as existing foundations and retain their contracts. The design brief calls for real availability and prices; current UI/data examples include fixed destination/date values, local hotel examples with ratings/review counts/prices, urgency labels, asserted tax inclusion, a resume card, and profile loyalty values. Those must not be presented as live facts unless verified and backed by real data. Replace with API-backed values or neutral editorial content before public launch. Current wishlist controls are local-only and need persistence before representing an account wishlist. No admin, booking lifecycle, payment outcome, review, or help routes were found in the inspected App Router tree; add UI only when corresponding protected data/actions exist.

## 2. Brand and visual system

### Color tokens

| Token | Value | Semantic use |
|---|---|---|
| `forest-700` | `#183D32` | Primary action, active nav, key brand marks |
| `forest-800` | `#123229` | Primary hover/pressed, dark brand surfaces |
| `ivory-50` | `#F8F6F0` | App and editorial page background |
| `champagne-100` | `#E9E0D0` | Warm secondary surfaces, selected filters |
| `gold-600` | `#B69A65` | Small premium accents and decorative rules only |
| `charcoal-900` | `#252824` | Main text |
| `white` | `#FFFFFF` | Cards, dialogs, inputs on dark surfaces |
| `muted-700` | `#5A6B62` | Supporting text and labels |
| `success-700` | `#2D6A4F` | Confirmed/success states |
| `error-700` | `#C0392B` | Errors and destructive actions |
| `warning-700` | `#805D20` | Pending/review notices (pair with icon and text) |
| `border` | `#DEDCD4` | Dividers, control outlines |
| `overlay` | `rgba(16,25,21,.56)` | Image text overlay and modal scrim |

All text/background combinations must pass WCAG AA. Gold is never used as small text on ivory. Badges always have text/icon and color, never color alone.

### Typography

Use **Playfair Display** for editorial display and section headings; **Inter** for all UI, body, controls, tables, and pricing. Load through the app’s font mechanism with fallbacks and avoid blocking rendering.

| Style | Desktop | Mobile | Weight / line height | Use |
|---|---:|---:|---|---|
| Display / H1 | 56 / 60 px | 38 / 43 px | Playfair 500 | Homepage hero |
| H1 | 44 / 52 px | 32 / 38 px | Playfair 500 | Page title |
| H2 | 34 / 42 px | 28 / 34 px | Playfair 500 | Major section |
| H3 | 24 / 32 px | 21 / 28 px | Playfair 500 | Card/editorial title |
| H4 | 18 / 26 px | 18 / 24 px | Inter 600 | Component heading |
| Body L | 18 / 29 px | 16 / 26 px | Inter 400 | Intro copy |
| Body | 16 / 24 px | 15 / 23 px | Inter 400 | Default |
| Body S | 14 / 21 px | 14 / 20 px | Inter 400 | Supporting copy |
| Caption | 12 / 17 px | 12 / 17 px | Inter 400 | Helper text |
| Label | 12 / 16 px | 12 / 16 px | Inter 600, +.04em | Form labels, overlines |
| Price | 24 / 28 px | 22 / 26 px | Inter 600, tabular nums | Price emphasis |

Do not encode meaning through typeface alone. Use sentence case and short labels.

### Spacing, layout, elevation, motion

Use a 4 px base scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96. Main content max width 1280 px; reading width 720 px; desktop gutters 48 px (minimum 24 px), tablet 32 px, mobile 20 px (minimum 16 px). Section vertical rhythm: 80 px desktop / 56 px tablet / 40 px mobile. Standard card padding 24 px desktop / 20 px mobile. Control height 52 px (compact 44 px); radius 8 px controls, 12 px cards, 16 px hero/search containers, pill badges. Border 1 px. Shadows: `0 8px 30px rgba(37,40,36,.08)` for floating surfaces, `0 2px 8px rgba(37,40,36,.06)` for cards. Motion 160–220 ms ease-out; no parallax. Respect `prefers-reduced-motion` and never animate price/status changes in a way that obscures them.

## 3. Sitemap and route intent

Route names below are proposed information architecture; preserve current routes and backend contracts, using redirects/aliases only where appropriate.

| Area | Pages / route | Purpose and key actions |
|---|---|---|
| Public | `/` | Search-led editorial discovery; search, explore destinations/collections |
| | `/hotels` | Search results, filters, sorting, pagination if API supports |
| | `/hotels/[id]` | Provider-backed property details and available rates |
| | `/destinations`, `/destinations/[slug]` | Editorial destination discovery; search this destination |
| | `/collections/[slug]` | Inventory-supported collection; explore stays |
| | `/about` | Brand story and verifiable service promise |
| | `/contact` | Contact options and accessible contact form |
| | `/help`, `/help/[slug]` | Searchable FAQ and support guidance |
| | `/legal/terms`, `/legal/privacy`, `/legal/cancellation` | Current approved policy documents |
| Auth | `/auth/login`, `/auth/signup` | Supabase sign in / registration |
| | `/auth/forgot-password`, `/auth/reset-password` | Password recovery flow |
| | `/auth/confirm`, `/auth/callback` | Existing confirmation/callback outcomes |
| | Auth error states | Explain invalid/expired link, session issue, or provider error |
| Booking | `/hotels/[id]/rooms` (or detail section) | Choose currently available room/rate |
| | `/booking/review` | Validate selected provider offer and show guest/policy summary |
| | `/checkout` | Guest details, terms, confirmed payable amount, payment start |
| | `/payment/processing`, `/payment/return` | Explain verification in progress; poll server state safely |
| | `/booking/[reference]` | Confirmed, pending, or needs-review status from server |
| | `/payment/failed`, `/payment/pending` | Recovery paths based on verified outcome |
| Customer | `/account` | Overview of next trip and account shortcuts |
| | `/account/bookings?status=upcoming|past|cancelled` | Filtered booking history |
| | `/account/bookings/[id]` | Booking, payment, supplier, dates, policy, allowed actions |
| | `/account/saved` | Persistent wishlist |
| | `/profile` | Existing profile foundation; personal/contact/security preferences |
| | `/account/reviews` | Eligible review actions and moderation status if supported |
| Admin | `/admin` | Protected operational overview |
| | `/admin/users`, `/admin/bookings`, `/admin/reviews` | Authorized user/booking/review management |
| | `/admin/hotels`, `/admin/reports` | Only when inventory/report data exists |

Unknown or unavailable features render a clear unavailable/empty state, not fabricated dashboards. Admin routes inherit existing server-side role authorization; hiding links is not authorization.

## 4. Shared navigation and shell

### Desktop header

Height 76 px, content max 1280 px. Left: typographic Staylane wordmark and small forest monogram. Middle links: **Discover**, **Destinations**, **Collections**, **Our story**. Right: saved stays icon with accessible name, **My bookings** when signed in, and a 44 px account trigger; guests see **Sign in** and a restrained **Create account** action. Active link uses forest text and 2 px bottom rule. On homepage over an image, header is transparent only when contrast is sufficient, with light logo/nav; after scroll it transitions to ivory/white surface with border. Inner pages always solid. Avoid showing profile verification or loyalty values unless sourced and relevant.

Account menu: 260 px wide, 8 px below trigger, white surface, 12 px radius, shadow, 8 px padding. Rows: Profile, My bookings, Saved stays, Settings, divider, Sign out. Focus stays in menu; Escape closes and returns focus. Sign out executes immediately with status feedback; no confirmation unless local product policy requires it.

### Mobile navigation

Header 64 px; wordmark left, saved stays icon and 44 px menu button right. Open a full-height side sheet up to 360 px (or 88vw) with scrim, close button, primary links, account area, sign in/out state, bookings and saved stays. Body scroll locks; focus is trapped and restored. All row targets >=48 px. A bottom navigation may show Discover, Saved, Trips, Account (4 items); do not duplicate an existing nav in the same viewport. Current app has a BottomNav; reconcile with menu and keep one clear navigation pattern.

### Footer

Desktop: ivory background, top rule, 4 columns within 1280 px: brand/about; Explore; Help; Legal. Add supported email/phone and social links only when verified. Bottom line: copyright and locale/currency preferences only if wired. Mobile: stacked brand, accordions for links, support, legal; 44 px controls and 24 px section spacing. Do not claim 24/7 or response-time SLAs without operational proof.

## 5. Homepage — high-fidelity concept

### First viewport composition

At 1440×900: hero image spans full width and is 680 px tall (min 620, max 760), using one licensed/provider-approved hospitality image with a responsive focal point. Add a left-to-right charcoal overlay from 58% to 12%, stronger behind text and lighter on the right. Header overlays hero at 76 px. Main copy begins at x=96, y≈210, max width 610 px. Eyebrow in Inter 12 px uppercase with tracking; H1: **“Discover Extraordinary Stays”** (Playfair 56/60); supporting line **“Curated stays for journeys worth remembering.”** (18/29, max 500 px). Primary action is the search itself; optional text link **Explore destinations**. Do not put a second competing CTA above the fold.

Search panel sits at hero bottom, overlapping by 36 px on desktop, max 1280 px wide, 20 px padding, white surface, 16 px radius, low shadow. Fields: Destination 2.1fr, Check-in 1fr, Check-out 1fr, Guests & rooms 1.3fr; forest button 160×56 px. On narrow desktop/tablet reflow into two rows. On mobile hero height 600 px, H1 38 px, left/right padding 20 px; image focal point keeps subject clear, search panel below hero in normal flow with vertical fields and 56 px full-width button.

Destination input has visible label and placeholder “City, region, or property”; autocomplete appears after 2 characters or focused empty query with recent/popular entries only when API-supported. Each option includes place name and type; keyboard arrows, Enter, Escape; debounce requests and announce result count. Calendar is a two-month desktop popover (minimum 320 px), one-month mobile bottom sheet; disallow past dates and checkout <= check-in. Guest selector has adults, children and ages where provider contract requires them, rooms; +/- controls >=44 px and sensible API-supported limits. Preserve selections in URL/search state. Search validation appears inline and focuses first invalid field.

### Homepage section sequence

1. **Hero + search** (above).
2. **Featured destinations**: 3–4 image cards, 4:3 crop, destination and country, one grounded sentence, “Explore”. No counts unless supplied by live API.
3. **Staylane point of view**: two-column image/editorial copy explaining curation and transparent comparison. Every promise substantiated.
4. **Collections**: 3 image cards on desktop; only show collection categories backed by tagged inventory. Omit price/rating/count when not provider-supported.
5. **Selected stays**: API-populated hotel cards; title “Stays to inspire your next trip”. If no eligible inventory, replace with destination links, not fake results.
6. **Confidence strip**: secure payment, transparent policy display, human support only if those systems and hours are confirmed.
7. **Editorial story/newsletter** only if content/consent systems are implemented.
8. Footer.

Use editorial landscape and architecture photography, warm natural light, realistic framing, no overlaid promotional stickers. Card wishlist control is a 44 px circle with accessible pressed state. Featured hotel title/location/rating/price are displayed only from the same sourced record; date-dependent rates clearly indicate search dates and total inclusions as provided.

## 6. Search results

### Desktop layout

Sticky compact search summary (destination, dates, travelers, **Edit search**) under header, 80 px tall; main max 1280 px. Heading row shows destination and dates, plus API result count only if returned. Sort control right (Recommended only if provider ordering exists; otherwise price ascending/descending). 280 px filter sidebar and flexible results column, gap 28 px. Cards use horizontal layout: 300×220 px image; text and rate info; 20 px gap. Pagination only if API supports stable pagination; otherwise provider-supported “Load more”. Map toggle appears only when an actual map and geodata interaction are implemented.

### Hotel result card

White card, 12 px radius, border, photo 4:3 on mobile / 300×220 desktop. Wishlist 44×44. Content: property name (H3), actual location, rating and review count only when provider supplies them, up to 3 returned amenities, selected room/rate name if available, cancellation summary and meal plan. Price panel shows `from` only when multiple offers are present; nightly rate, number of nights, and total are labelled distinctly. Taxes/fees line appears exactly as provider returns. Button **View stay** or **Choose a room**. Never display fake strike-through, urgency, badges, synthetic review count, unverified currency conversion, or default dates.

### Filters and states

Filters: total price range (currency and inclusion basis from API); star category (only if supplied); guest score; property type; returned amenities; meal plan; cancellation flexibility. Each filter shows selected count and clear action. Disabled controls have explanatory helper text. Apply immediately on desktop where request cost permits; mobile opens a full-screen drawer with sticky **Show results** and **Clear all**. Changing filters resets pagination and shows skeletons without losing the current query.

| State | UI / action |
|---|---|
| Initial/loading | Keep query summary; 3–5 skeleton cards; announce “Searching stays”. |
| Results | Count only from response; persist query and filters in URL. |
| No results | “No stays match these filters”; clear filters/edit dates/destination. |
| No availability | Explain selected dates and invite date adjustment; no invented inventory. |
| Invalid search | Inline field errors; do not send malformed provider request. |
| API/network failure | Non-blocking banner with **Try again**; retain query and selected controls. |
| Partial data | Render available facts, omit unsupported ones; no blank placeholders. |

## 7. Hotel detail and room selection

### Property detail

Breadcrumb, property name, location, rating only if sourced. Desktop gallery: 2/3-width hero image and 2×2 thumbnails, total height 440 px; **View all photos** opens accessible lightbox. Mobile: swipe gallery, 4:3 images, explicit previous/next buttons and “n of m”. Alt text describes the image meaningfully; decorative images have empty alt. Detail intro has actual description and supported amenity chips; address/map only when valid location data is present. Show check-in/out only if property/provider data includes it. Nearby attractions require a reliable source and distance basis.

### Available room/rate card

Each card includes provider room image if provided; room type/name; description; bed/occupancy; capacity; meal inclusion; cancellation deadline/time zone; refundable/non-refundable copy; total and per-night cost; taxes/fees basis; **Select this rate**. Keep original provider terms available in an expandable policy panel. Non-refundable label is explicit and adjacent to CTA. Do not infer “free cancellation” from missing terms.

### Selection and price states

Selected state has forest border, check icon and “Selected”; a sticky desktop summary panel (340 px) follows scroll and includes dates, guests, selected offer, cost breakdown, cancellation summary, and **Continue**. On mobile, a fixed bottom price/action bar (safe-area aware) opens a summary sheet; ensure content is not obscured. Offer revalidation runs at the server before progressing. If price/terms changed, show old and new values with a clear review action and require user acceptance before continuing. If unavailable, explain and return to other rates/results. Prebooking errors are inline, preserve context, and permit retry only when safe/idempotent.

## 8. Booking, checkout, and payments

### Booking steps

Persistent progress: **Stay → Guest details → Review → Payment → Confirmation**. On mobile use compact step count plus current name. Back navigation preserves validated fields and offer context. Clearly state when an offer is held only temporarily, only if provider returns such expiry information.

### Guest and review form

Fields: first name, last name, email, phone with country code, required guest names/details matching provider requirements, optional special request only if supported. Labels remain visible; required marker and instruction are programmatic. Validate on blur and submit; errors identify the field and how to fix it; focus first invalid field and announce summary. Prevent duplicate submission with a unique request/idempotency strategy already supported by backend. Terms checkbox is unchecked by default; linked policy opens separately and keeps progress.

Booking summary includes hotel and room, exact dates, nights, travelers, rate plan, cancellation deadline, base amount, taxes/fees, currency, and final payable total. Mark estimate vs confirmed provider amount. Before payment, show the server-validated amount and currency returned by the booking flow; never derive payable total from display-only client data.

### Razorpay lifecycle and outcomes

1. **Initiation:** server creates/returns payment order under existing contract; button enters disabled “Preparing secure payment…” state; no success toast.
2. **Provider open:** explain secure provider handoff; keep booking context. Do not log/expose secrets.
3. **Return/callback:** show “Verifying payment” with status timeline; poll or fetch server-verified state with bounded retries; browser callback is a signal only.
4. **Verified paid + supplier confirmed:** show confirmed booking page.
5. **Verified paid + supplier pending:** show pending page and explain what is being checked; no confirmation claim.
6. **Verified paid + supplier needs review:** dedicated needs-review message and support path; payment remains disclosed accurately.
7. **Verified failed:** explain known failure, retain booking reference if valid, offer retry only if backend says safe.
8. **Unknown/network interruption:** pending verification page and **Check status**; never claim failure or success without authoritative state.

Prevent accidental double payment via disabled CTA and backend idempotency. Reconcile via existing webhook/server verification, not a new duplicate endpoint. No card/payment instrument details are re-collected by Staylane unless a supported provider capability explicitly requires it.

## 9. Booking status and customer account

### Confirmation states

**Confirmed:** success icon, “Your stay is confirmed”, booking reference, property/room, dates, lead guest, verified paid amount, supplier confirmation state, email delivery state only if known, **View booking**, **Add to calendar** or print only if implemented.\
**Pending:** neutral clock icon, “We’re checking your booking”; show last known payment and supplier states separately, next check action and support.\
**Needs review:** amber notice; “Your booking needs a little more review”; state what is known, what action user should take, and support contact.\
**Failed:** failure only when server confirms failure; describe actual reason if known, preserve context, show allowed retry/support.
Never use a shared success template for pending or needs-review.

### Customer dashboard

Desktop 240 px account rail + content; mobile stacked sections. Overview: greeting using authenticated name, upcoming booking card if available, recent trip, saved stays count only if backed by user data, profile completion only if meaningful. Booking tabs: upcoming, past, cancelled, pending/review. Cards show property, dates, booking reference, independently labelled payment/supplier states, and allowed actions. Detail includes itinerary, guest details, room and policy, amount/tax basis, transaction state, supplier state, reference, email state, and cancellation/change actions only if supported and eligible. Wishlist supports save/remove, empty state with **Explore stays**, and cross-device persistence after authentication. Profile uses existing profile contracts; distinguish saved vs verified contact data; security/password actions invoke existing Supabase auth. Reviews are permitted only for eligible stays and use backend moderation state; no seeded reviews.

## 10. Authentication, dialogs, toasts, notifications

### Auth screens

Centered 440 px form surface, no promotional distractions; desktop supporting editorial image optional, mobile form first. Login: email, password, show/hide, forgot password, submit; signup: name fields only if existing API supports them, email/password and approved consent. Supabase errors map to clear non-sensitive copy. Confirmation page distinguishes email sent from verified. Reset token invalid/expired state offers a fresh link. Auth callback handles success/error/loading without exposing query secrets. Session expiry returns the user to the intended page after re-auth.

### Overlay/notification specification

| Component | Trigger and design | Close / keyboard / mobile |
|---|---|---|
| Destination suggestions | Anchored 360–480 px menu; typed results, loading, empty/error rows | Arrows/Enter/Escape; full-width list on mobile |
| Calendar | 680 px two-month popover desktop; one-month bottom sheet mobile | Escape, previous/next month, focus selected day |
| Guest selector | 320 px popover; rows with labels, counts, limits | Escape; mobile bottom sheet and sticky Done |
| Gallery lightbox | 90vw×90vh dark scrim, image caption/index, arrows | Escape, focus trap, swipe plus visible controls |
| Policy dialog | 560 px max, scrollable policy, named heading | Escape/close, preserve focus |
| Price changed | 480 px decision dialog, old/new total and changed terms | Explicit **Review new price**; no implicit acceptance |
| Terms/review booking | 600 px max summary; scroll before accept if policy requires | Explicit cancel/continue; keyboard trap |
| Sign-in required | 420 px; explain saved action, sign-in/create-account links | Close returns to prior action; mobile bottom sheet if brief |
| Logout confirmation | Only when policy needs; concise confirm/cancel | Escape cancels |
| Toast | 320 px desktop top-right; mobile bottom above nav; success/info/error text | 4–6 sec; errors persist longer; close button; announce politely |
| Status banner | Full-width in page content for booking/payment/network state | Never auto-dismiss consequential status |
| Cookie consent | First visit only; accept, reject optional, preferences | Persistent choice; no repeated interruption; keyboard accessible |
| Support panel | Contact links/form using available channels | Avoid promising an unstaffed channel or response time |

All dialogs use `role=dialog`, labelled heading, modal semantics where appropriate, focus trap/restore, Escape when safe, and body scroll lock. Toasts announce via polite live region; urgent booking/payment errors use assertive announcement sparingly. Mobile action sheets respect safe areas and have a clear drag-independent close button.

### Notification catalog

Inline form errors: missing destination/date/guest, invalid dates, malformed email/phone, required guest fields, terms unchecked. Toasts: saved/removed stay, profile updated, copy reference, successful logout. Dialog/banner/page: sign-in required, invalid credentials, signup email sent, reset email sent, expired session, no availability, offer changed, prebooking failed, duplicate request, payment processing/verified-success/failed/pending, booking pending/confirmed/needs-review, profile/review submit failure, network/API failure, cancellation decision only if cancellation is supported. Notifications must report actual action outcome, never merely user intent.

## 11. Admin experience

Admin shell: 248 px forest sidebar desktop, white/ivory main workspace; top bar includes page title, signed-in admin identity, and accessible nav. Mobile sidebar becomes menu drawer. Dashboard cards display only supported metrics with source/time range and definitions; revenue only from verified payment records, with currency context. Tables have labelled columns, sort state, filter chips, search, pagination and row actions. Detail opens route or 480 px side panel. Destructive changes require clear confirm dialog and record the result. Loading skeletons, zero-state guidance, permission errors and API failures are explicit. Every page and mutation is protected by existing server authorization and audited according to existing system capabilities; never add client-only protection.

Routes: dashboard; users; bookings; reviews; hotel inventory (if provider/catalog supports); reports (only supported aggregates). Admin can view verified payment and supplier states separately. Bulk export, moderation actions, inventory editing, or refunds are not assumed available: display only if corresponding authorized APIs exist.

## 12. Component inventory and state contracts

| Component | Anatomy / variants | Required states |
|---|---|---|
| Button | Primary forest, secondary outlined, tertiary text, destructive; 44 px min height, 16 px horizontal pad | Default, hover, focus-visible 2 px forest/gold halo, active, disabled, loading with stable width |
| Input/select | Persistent label, control, helper/error line, optional leading/trailing icon | Rest, hover, focus, filled, invalid, disabled, readonly; `aria-describedby` |
| Search field | Label, value, picker/autocomplete trigger and clear button | Empty, focused, suggestions, selected, validation error, loading |
| Date picker | Month heading, weekday labels, day grid, range preview/selected | Past disabled; keyboard calendar grid; API-valid range only |
| Guest selector | Adult/child/room rows, count controls | Min/max rules from contract, disabled bounds, validation |
| Hotel card | Image, save, name/location/rating-if-present, rate facts, total, CTA | Loading skeleton, partial data, available, sold out, saved, error |
| Room/rate card | Room details, terms, price breakdown, selection action | Available, selected, unavailable, changed, non-refundable, loading/error |
| Badge | Icon + short text, semantic palette | Confirmed, pending, review, cancelled, failure; never color only |
| Modal/sheet | Heading, content, footer actions | Open/close, focus management, loading/validation, mobile sheet |
| Toast/banner | Semantic icon, message, optional action/close | Polite/assertive as appropriate, timeout rules, persistent critical status |
| Accordion | Heading button, chevron, panel | Expanded/collapsed, keyboard and screen-reader state |
| Table | Caption, header, sortable cells, rows, pagination | Loading, empty, error, selected, sorted, responsive overflow |
| Skeleton | Shape mirrors final content | Reduced motion static; hidden from screen reader |
| Empty/error state | Icon/illustration only if restrained, heading, explanation, CTA | Specific to context, recovery action |

## 13. Responsive specification

Breakpoints: **mobile <768 px**, **tablet 768–1199 px**, **desktop ≥1200 px**. At 768–1023 px use compact nav, 2-column destination cards, one-column result cards, and 2-column search rows. At 1024–1199 px keep desktop navigation where it fits; filters may be a drawer. At >=1200 px use full nav, desktop sidebar, 3-column editorial grid and 2-column hotel results where card content remains readable. At mobile, all inputs/actions are >=44 px, no horizontal page overflow, search controls stack, hotel cards use 1-column image/content, filter panel becomes full-screen drawer, room summary uses bottom action bar, checkout uses one column with collapsible summary, admin tables become labelled cards or controlled horizontal scroll. Dialogs become edge-to-edge sheets where selectors need room; critical confirmation pages remain normal pages. Respect 16 px minimum readable body size for essential content.

## 14. Accessibility and content

- Semantic landmarks and one H1 per page; heading hierarchy follows content order.
- Full keyboard operation, visible focus, skip link, no keyboard traps except correctly managed modal focus.
- Inputs have persistent labels; errors associated and announced; autocomplete fields expose listbox semantics.
- Modal focus moves in, remains contained, restores on close; Escape behavior documented.
- `aria-expanded`, `aria-selected`, `aria-pressed`, `aria-current`, `aria-busy`, and live regions reflect real state.
- Contrast WCAG AA; controls and focus outlines are not clipped; minimum 44×44 px touch targets.
- Images have useful alt text; avoid repeating adjacent title in alt; decorative images empty alt.
- Reduced motion disables nonessential transitions; status change is conveyed in text.
- Dates include timezone where cancellation deadline requires it; currency uses locale formatting and explicit code where ambiguity exists.
- Plain, respectful copy; no fabricated testimonial or “verified” claims. Explain provider terminology in customer language without changing policy meaning.

## 15. Interaction flows

### Search

Trigger: submit search. Validate required destination and date/occupancy rules → announce first issue if invalid → encode supported criteria in URL → show loading status/skeleton → call existing search integration → render returned inventory and count → on empty offer edit search/clear filters; on failure retain query and retry. Desktop suggestions/calendar are anchored; mobile uses sheets. Back/forward restores URL state.

### Room selection and prebooking

Trigger: choose a rate. Mark selected and update summary → submit selected provider offer to existing prebooking/validation flow → show progress → compare returned offer/price/policy → if unchanged continue; if changed require explicit review; if unavailable return to rates with message; if request fails retain search and retry safely. Desktop sticky summary; mobile bottom summary sheet.

### Payment and supplier confirmation

Trigger: pay. Validate guest/terms → server validates offer and amount → initiate existing Razorpay flow → disable repeat submission → provider return enters verification page → server status is authoritative → present confirmed/pending/review/failed as distinct states. A webhook arriving later updates status and customer page; no optimistic success. Mobile keeps status content readable and makes retry/check status a large action.

### Wishlist and account

Trigger: save. If guest, preserve pending save and show sign-in choice; on auth return, persist through supported data layer. Success/error feedback reflects actual server result. Remove offers brief undo only if persistence supports safe restore. Profile update saves through existing API, displays field errors, then success toast. Logout clears session and routes to public home/login with safe return state.

## 16. SEO, performance, and metadata

Titles: `[Property or Destination] | Staylane`; public root `Discover Extraordinary Stays | Staylane`; account/admin/auth pages should have suitable no-index policy where appropriate. Unique page description based on real content; canonical URLs for destination and property; Open Graph title/image only for approved content. Avoid indexing private booking details and user data. Use server-rendered metadata and heading hierarchy. Optimize responsive hero images (`sizes`, modern formats, explicit dimensions), lazy-load below-fold photography, eager-load only LCP hero, reserve aspect ratios to prevent layout shift. Avoid loading third-party maps/fonts until needed. Skeletons match final geometry; avoid long fake progress timers. Track web vitals and ensure search controls remain interactive while nonessential imagery loads.

## 17. Acceptance checklist

- [ ] Homepage first viewport matches stated image, headline, search, spacing, and responsive behavior.
- [ ] Every page in sitemap is mapped to an existing route, a planned route, or explicitly deferred dependency.
- [ ] Search, filters, dates, guests, and sorting only send supported provider fields and preserve URL state.
- [ ] Every displayed hotel fact/rating/review/price/availability/policy is sourced; unsupported facts are omitted.
- [ ] No invented counts, discounts, urgency, review quotes, loyalty points, tax inclusions, or support SLA.
- [ ] Room/rate selection is revalidated server-side; changed offers require explicit acceptance.
- [ ] Guest validation, duplicate prevention, Razorpay initiation, webhook verification, and supplier states follow existing contracts.
- [ ] Confirmed, pending, needs-review, and failed pages are visually and semantically distinct and truthfully server-driven.
- [ ] Wishlist and profile actions persist and show outcomes from authoritative responses.
- [ ] Admin routes and mutations enforce existing server authorization.
- [ ] All loading, empty, partial, offline, API, validation, and recovery states are designed.
- [ ] Desktop/tablet/mobile layouts work at breakpoints; no horizontal overflow; touch targets >=44 px.
- [ ] Keyboard, screen reader, focus, contrast, reduced motion, dialogs, and form errors meet WCAG AA expectations.
- [ ] Metadata, responsive image behavior, lazy loading, and layout stability are specified.
- [ ] No frontend/backend contract or database change is implied by visual design alone.

## 18. Open implementation dependencies

Before representing feature data, map each screen field to its existing LiteAPI/Supabase/Razorpay source and confirm status semantics with the backend. Confirm whether live booking, cancellation, refunds, reviews, map/location, destination collections, admin metrics, email delivery state, and review eligibility are currently supported. If not, keep the designed page state explanatory and omit unavailable action/data until the capability exists. The current route inventory does not include the full sitemap; this specification is the target product map, not evidence those routes or operations already exist.
