# Learner Registration Portal

A Next.js registration site that saves learners to Supabase and emails course details through Resend. Designed for deployment on Vercel.

## Included
- Responsive learner registration page
- Server-side validation and Supabase insert
- Confirmation email with course fee, payment instructions, Zoom link and WhatsApp payment-proof link
- SQL schema with Row Level Security enabled

## Course details preconfigured
- Course: Thok Nath learning
- Fee: 25 USD
- CBE account: 1000734401394
- Telebirr: +251994822308
- Zoom meeting ID: 862 0450 9788
- Zoom passcode: 0tnL6w
- WhatsApp payment-proof number: +25194822308

The registration confirmation email includes the fee, payment instructions, Zoom join link, meeting ID/passcode, and a WhatsApp link with a prewritten message. Learners must attach their payment screenshot manually in WhatsApp.

## 1. Configure Supabase
1. Create a Supabase project.
2. Open **SQL Editor** and run `supabase-schema.sql`.
3. In **Project Settings → API**, copy the Project URL and `service_role` key.
4. Keep the service-role key private. It is used only by the server API route.

## 2. Configure email with Resend
1. Create a Resend account and verify a domain you control.
2. Create an API key.
3. Set `EMAIL_FROM` to an address on that verified domain, for example `Thok Naath <registration@yourdomain.com>`.

Email delivery will not work until the sending domain is verified and the API key/from address are correct.

## 3. Add environment variables
Copy `.env.example` to `.env.local` and fill in every value:

- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY`
- `EMAIL_FROM`
- `COURSE_NAME`
- `COURSE_FEE`
- `PAYMENT_INSTRUCTIONS`
- `ZOOM_MEETING_URL`
- `ZOOM_MEETING_ID`
- `ZOOM_PASSCODE`
- `WHATSAPP_NUMBER` (international format, digits only; e.g. `2519XXXXXXXX`)

The course fee and payment instructions are sent in the confirmation email. The Zoom URL is included in that email. The WhatsApp link opens a chat with a prewritten message asking the learner to send payment proof and include their registration reference.

## 4. Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## 5. Deploy to Vercel
1. Push this folder to a private or public GitHub repository.
2. In Vercel, import the repository as a Next.js project.
3. Add all variables from `.env.example` in **Project Settings → Environment Variables**.
4. Deploy. Redeploy whenever environment variables change.

## Important before launch
- Confirm that the supplied bank and Telebirr details are correct and intended to be shared with every registrant.
- Confirm that the Zoom meeting is intended for every registered learner. The provided meeting ID and passcode are included in the confirmation email.
- Test registration using an email address you control.
- Add an admin-only dashboard or use the Supabase dashboard to review registrations. Do not expose the service-role key or learner records to the browser.
- Consider adding rate limiting/CAPTCHA before public launch to reduce automated spam.
- This starter sends the Zoom link to every registered learner. If you want to send it only after payment verification, change the email workflow before launch.
