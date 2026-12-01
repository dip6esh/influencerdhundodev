# Cookie Consent & Privacy: Follow-ups

Influencer Dhundo · Notes written 29 November 2026 · Code state: `Influencerdhundo_UI_REDESIGN_66_footer.zip`

## What is already done (version 66)

- Cookie bar text updated, dark strip, taller, with Accept all and Decline buttons of equal size and prominence.
- Analytics is now opt-in. Nothing is logged before the visitor clicks Accept all, or after Decline.
- The third-party location lookups (`ipwho.is`, `ipapi.co`) and the anonymous session ID run only after consent.
- Contact inquiries save only the enquiry itself (creator, contact type, business) when the visitor has not consented.
- A "Cookie Settings" link in the footer reopens the banner so the choice can be changed at any time. Declining clears stored analytics identifiers.
- Each choice is saved in the visitor's browser with a timestamp and policy version.

No Supabase changes were needed for any of this.

## To do later

### 1. Tighten Supabase access on the analytics tables (most important)

- In `supabase/schema.sql`, `website_visits` and `contact_inquiries` use `FOR ALL USING (true)` policies. Anyone with the public anon key can read, edit or delete every visit and every contact inquiry.
- These rows hold city, device and who contacted which creator.
- Plan: allow public **insert only**, and limit reading to the admin account.
- Before changing it, check how the admin dashboard reads these tables, so the change does not break it.
- The fix is a SQL script to run in the Supabase SQL editor.

### 2. Add a server-side consent log (optional but recommended)

- Today the consent record lives only in the visitor's browser, so it cannot prove consent if they clear their data.
- Plan: a new table (for example `consent_records`) storing the choice, timestamp, policy version and an anonymous ID.

### 3. Align the privacy policies

- The banner links to `https://www.guapd.com/privacy`, while the in-app page is `/privacy`.
- The in-app policy has only a general cookies line. Make both say the same thing about cookies and analytics: what is collected, why, and how to withdraw consent.

### 4. Check the published contact for privacy queries

- The DPDP Rules expect a published contact for privacy questions. The policy currently lists `influencerdhundo@gmail.com`. Confirm this is enough.

### 5. Legal review

- India's DPDP notice and consent duties apply from 13 May 2027.
- If visitors from the EU or UK are expected, the stricter cookie rules apply to them now.
- Have a qualified lawyer confirm the final setup. This note is not legal advice.

## Quick test checklist for version 66

- Open the site in a private window: the banner appears and no new rows appear in `website_visits`.
- Click Decline: still no rows. Click Accept all: the current page is recorded.
- Use the footer "Cookie Settings" link, switch to Decline: tracking stops.
- Reveal a contact while declined: a `contact_inquiries` row is saved with no session ID or location.
- Check the banner on mobile: the text wraps and the buttons sit below it.
