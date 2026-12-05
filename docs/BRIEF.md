# Haqdar: project brief

**Softcom '27 (ACM GIKI) · Track: Jugaad 2.0**
Live: https://haqdar-red.vercel.app · Repo: https://github.com/M-uzair-abbasi/Haqdar · Video: [add link]

Haqdar (حقدار, "rightful owner") checks a Pakistani electricity or gas bill for known overcharging patterns. It then writes a bilingual complaint the consumer can file with NEPRA in a few minutes.

## 1. Problem

**Rs 3.572 billion** was overcharged to **3,080,186** consumers in six months of FY24, using patterns that NEPRA's own inquiry documented (figures from NEPRA's public FY24 reporting, as cited in the README). Most consumers never find out they were overcharged. Those who do find tariff slabs, SROs and the filing process hard to follow, so the money is rarely claimed back.

## 2. Who it's for

Household electricity and gas consumers, especially lifeline and protected-slab households, whom a slab jump or an illegal charge hurts most. It also serves anyone helping a family member file a complaint. No account or legal knowledge is needed. The complaint comes in English and Urdu.

## 3. What it does

1. The user enters about six fields from the bill. For IESCO, the app can fetch the bill instead (see section 5).
2. Five deterministic rules check the bill. Each finding states the regulation it relies on, a confidence level and the estimated overcharge.

| # | Rule | Confidence | What it catches |
|---|---|---|---|
| 1 | Extended Billing Cycle | high / medium | Billing cycle longer than 30 days, pushing usage into a higher slab. High when both cycle dates or a previous bill are available; medium when inferred from 12-month history. |
| 2 | Suspicious Slab Threshold | medium | Units 1 to 10 above a slab boundary (200, 300, 400, 500, 700). The remedy is to ask for a physical meter check. |
| 3 | FPA on Lifeline | high | Fuel Price Adjustment charged to a lifeline consumer (SRO 1142(I)/2020). |
| 4 | Chained Estimated Readings | medium | Three or more estimated bills in a row. The amount is an estimate (10% of the bill). |
| 5 | PUG Charge | high | Unexplained "Passed Unregistered Gas" charge on SNGPL or SSGC bills. |

3. It builds a **bilingual complaint** (English and Urdu, Noto Nastaliq) addressed to NEPRA, or to OGRA for gas bills, and offers it as a PDF.
4. **Filing:** a checklist first reminds the user to complain to the DISCO (for IESCO: 118 / SMS 8118) and get a tracking number, which NEPRA requires. Then either the NEPRA web portal opens with the complaint text on the clipboard, or the Asaan Approach app instructions appear.
5. The **dashboard** shows each bill and complaint, plus a 15-day clock that starts when the complaint is marked filed.

Sample run (manual entry, LESCO, 203 units, Rs 9,800, lifeline, last 3+ readings estimated, FPA Rs 350, cycle 20 Oct to 28 Nov 2026): 4 violations totalling Rs 9,902. Two are high confidence (39-day cycle; FPA on lifeline) and two are medium (slab threshold; chained estimates).

## 4. Why it's Jugaad

Pakistan's billing system has no API, NEPRA's portal has CAPTCHA and OTP, and most consumers can't read a tariff schedule. Haqdar works around all three with what already exists:

- **No API? Read the public bill page.** The IESCO auto-fetch scrapes the same page consumers open in a browser.
- **Can't auto-file? Do everything except the CAPTCHA.** The complaint text goes to the clipboard and the official portal or the Asaan Approach app opens, so filing takes one paste.
- **No expensive AI.** Five deterministic rules taken from NEPRA's own inquiry findings. They cost nothing to run, and every finding cites the regulation it relies on.

## 5. How it works

- **Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, framer-motion, @react-pdf/renderer for the PDF, cheerio for HTML parsing, recharts for the impact page. Deployed on Vercel.
- **Rules:** `lib/detection/` holds one file per rule. `index.ts` runs them and decides which tier of rule 1 applies. Bills are recomputed from the FY2024-25 tariff slabs in `lib/slabs.ts`.
- **Storage:** an in-memory store (`lib/store.ts`, JavaScript Maps) with one seeded demo user. There is no database. The data shapes mirror a Supabase schema, so a database can be added later.
- **IESCO auto-fetch (Pro tier):** `lib/scrapers/iesco.ts` fetches the bill from IESCO's public portal (GET, with an ASP.NET postback fallback) and pre-fills the form, including 12 months of history. Results are cached for 24 hours, keyed by a hash of the DISCO and reference number. If the server can't reach IESCO, the browser retries through public CORS proxies. The tier gate is enforced in the UI and on the server (`/api/fetchBill` returns HTTP 403 for free users).

## 6. Data handling and privacy

- **No accounts and no login.** Everyone acts as a single seeded demo user.
- **What is kept, in server memory only:**
  - the bill fields you enter or fetch (DISCO, reference number, units, amount, tariff, reading type, dates, FPA, PUG, and history when fetched);
  - the findings;
  - complaints: the name, CNIC, mobile, email and address typed on the complaint page, plus the complaint text.

  Nothing is written to a database or disk, so everything disappears when the server restarts.
- **What leaves the app:**
  - the IESCO reference number goes to IESCO's bill portal, and to the public CORS proxies (corsproxy.io, allorigins, codetabs, thingproxy, cors.sh) if the browser fallback is used;
  - the complaint text goes to the clipboard, and the user pastes it into NEPRA's portal themselves.

  The app submits nothing to NEPRA on the user's behalf.

## 7. Hackathon history

- **Micathon'26** (Microsoft Club, GIKI, April 2026, theme "Money Moves"): the original build, with the five rules, the complaint PDF and the IESCO auto-fetch.
- **Softcom '27** (ACM GIKI, Jugaad 2.0): changes made for this submission:
  - The footer and README now present it as a Softcom '27 Jugaad 2.0 submission and say where it started.
  - **Fix:** Next.js had pre-rendered `/api/dashboard`, `/api/user` and `/api/impact` at build time, so the dashboard and the tier toggle showed stale data in production. They are now always computed live (`force-dynamic`).
  - **Fix:** on Vercel, each API route runs as a separate function and they don't share memory, so the results page showed "not found" after an audit. Now the browser keeps a copy of its own audit and complaint (sessionStorage) and sends it back when a route needs it. The server recomputes the findings itself instead of trusting the copy, and never stores a complaint sent by the browser.
  - The demo script now uses manual entry, because the old IESCO demo reference is no longer served.

## 8. Limitations

- **Payments:** none are real; Free, Pro and Business are a demo toggle.
- **Users:** a single demo user and no authentication.
- **Filing:** copy and paste, because NEPRA's portal requires CAPTCHA and OTP.
- **IESCO auto-fetch:**
  - IESCO is the only DISCO it supports, and it depends on IESCO's portal staying the same.
  - It only works from Pakistani networks; from Vercel's Mumbai region it times out.
- **Storage:** the in-memory store is fine for a demo, not for real use; a database (the shapes mirror Supabase) is the next step.
- **Estimated findings:** rules 2 and 4 suggest an overcharge rather than prove one, which is why they are marked medium confidence.
- **Tariffs:** the slabs are FY2024-25 and need updating when tariffs change.
- **15-day clock:** it counts calendar days, while NEPRA's rule is 15 working days.
- **Impact page:** its counters (bills audited, overcharges found, refunds) are seeded demo figures, not real usage.
