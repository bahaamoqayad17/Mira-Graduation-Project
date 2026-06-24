# Lucien AI Frontend

Frontend for Lucien AI, powered by Mira. This repo contains the marketing site,
auth/onboarding, business dashboard, feedback collection, support tickets, and
admin UI shell.

This README is written as a handoff doc for both engineers and coding agents.

## 1) Product Scope

Main surfaces in this project:

- Public marketing site (`/`, `/pricing`, `/faq`, `/contact`, legal pages)
- Auth pages (`/login`, `/register`, password reset screens)
- Multi-step onboarding (`/onboarding`)
- Business dashboard (`/dashboard/*`)
  - Conversations, bookings, customers, team, services, payments, settings
  - Feedback dashboard (`/dashboard/feedback`)
  - Support tickets and threaded replies (`/dashboard/support-tickets`)
- Public feedback forms (`/feedback/customer`, `/feedback/provider`)
- Admin area (`/admin/*`, currently mostly UI scaffolding/mock data)

## 2) Stack

- Next.js 16 (App Router)
- React 19 + TypeScript
- Tailwind CSS + shadcn/ui components (in `components/ui`)
- Framer Motion for animations
- Axios (server-side API client in `lib/axios.ts`)
- `sonner` + custom toasts
- `react-phone-number-input`
- `qrcode.react` for dashboard-generated feedback QR links

## 3) High-Level Architecture

### UI/Data pattern

The codebase mostly follows:

1. Server page fetches data via server actions from `actions/*`
2. Data is passed into a client component (`client.tsx`) for interactions
3. Mutations happen through server actions
4. Successful mutations call `revalidatePath` helpers in `actions/revalidate.ts`

### API integration

- Server actions call backend endpoints via `lib/axios.ts`
- Auth/session is cookie-based (`session`, `business_id`)
- Axios request interceptor attaches:
  - `Authorization: Bearer <session>`
  - `X-Business-ID: <business_id>` when available
- Axios response interceptor handles `401`, clears cookies, and throws unauthorized errors

### Route protection

- `proxy.ts` protects `/dashboard/:path*`
- If session token is missing/expired, user is redirected to `/login?next=<requested-path>`
- Login page honors `next` query param and redirects after successful login

## 4) Directory Map

```txt
app/
  (home)/                # marketing pages and shared public layout
  feedback/              # public customer/provider feedback forms
  login/ register/       # auth screens
  onboarding/            # onboarding wizard (5 steps)
  dashboard/             # business dashboard pages
    feedback/            # feedback lists and details
    support-tickets/     # support ticket list/new/detail/thread
  admin/                 # admin UI shell and pages
actions/                 # server actions (API access + mutations + revalidation)
components/
  dashboard/             # dashboard helpers such as FeedbackLinkModal
  landing/               # marketing sections
  Onboarding/            # onboarding step components
  layout/                # header/footer/dashboard/admin layouts
  ui/                    # shadcn-style primitives
lib/
  axios.ts               # API client + cookie/token handling
  backend-assets.ts      # resolves backend attachment URLs with IMAGE_URL
  s3.ts, s3-utils.ts     # optional S3 helpers
types/                   # API/domain types
proxy.ts                 # route guard for dashboard
```

## 5) Core Flows

### Authentication

- Register: `auth/register` (stores `session` cookie)
- Login: `auth/login` (stores `session` and `business_id`)
- Profile: `auth/profile`
- Change password: `auth/change-password`

### Onboarding (5 steps)

1. Business setup
2. AI personality
3. Payments (Stripe connect)
4. Calendar provider
5. Plan selection + Stripe subscription checkout

Plan selection is the last step and requires completed subscription (`subscriptionPaid`) before finishing setup.

### Dashboard modules

Dashboard pages consume server actions from:

- `business-actions.ts` (overview and business info)
- `booking-actions.ts`
- `customer-actions.ts`
- `service-actions.ts` (+ categories)
- `team-members-actions.ts`
- `availability-actions.ts`
- `conversations-actions.ts`
- `knowledge-base-actions.ts`
- `payment-actions.ts`
- `ai-actions.ts`
- `feedback-actions.ts`
- `support-ticket-actions.ts`

### Feedback

- Public customer feedback: `/feedback/customer`
- Public provider feedback: `/feedback/provider`
- Dashboard feedback lists/details: `/dashboard/feedback`
- Dashboard users can generate customer/provider feedback links with QR codes
- Tokenized feedback links are validated by the backend and submitted back as
  `feedbackToken`
- Public/business-specific links collect contact/shop context when the token does
  not identify a specific customer or provider
- Attachments are submitted with `multipart/form-data` using the `attachments`
  field

### Support Tickets

- Ticket list: `/dashboard/support-tickets`
- New ticket: `/dashboard/support-tickets/new`
- Ticket detail/thread: `/dashboard/support-tickets/:id`
- Tickets support `tags`, `sourcePage`, and flexible `context`
- Replies can include attachments
- Closed tickets are read-only in the dashboard and cannot receive new replies

## 6) Caching and Revalidation Strategy

Current best-practice direction in this repo:

- Do not globally disable caching at root layout
- Use targeted invalidation after successful mutations
- Centralize route invalidation in `actions/revalidate.ts`

When adding a new mutation:

1. Add or reuse a helper in `actions/revalidate.ts`
2. Call it only on mutation success
3. Revalidate only affected routes, not the whole app

## 7) Environment Variables

Create a `.env.local` (or `.env`) file.

### Required for core app

- `API_URL`
  - Base URL for backend API used by server actions
  - Example local value: `http://localhost:4000/api/v1`

- `IMAGE_URL`
  - Base URL for backend-served uploads/attachments
  - Used by `lib/backend-assets.ts`
  - Example local value: `http://localhost:4000`
  - Example production value: `https://api.textmira.com`

Attachment records from the backend may return relative paths such as
`/uploads/feedback/file.png`. The frontend resolves those paths against
`IMAGE_URL`.

### Optional / feature-specific

- `NEXT_PUBLIC_AWS_REGION`
- `NEXT_PUBLIC_AWS_ACCESS_KEY_ID`
- `NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY`
- `NEXT_PUBLIC_AWS_S3_BUCKET_NAME`
  - Needed only for S3 helper flows in `lib/s3.ts` and `lib/s3-utils.ts`

- `NEXT_PUBLIC_MONGODB_URI`
  - Present in `lib/mongo.ts` but currently not used by active app flows

## 8) Local Development

### Prerequisites

- Node.js 20+ recommended
- npm or pnpm (repo includes `pnpm-lock.yaml`)

### Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Useful scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## 9) Docker Image Builds

The GitHub Actions workflow builds and pushes Docker images for these channels:

- `dev`
- `stg`
- `prod`

The workflow passes both `API_URL` and `IMAGE_URL` as Docker build args. The
Dockerfile also exposes both values at runtime.

| Channel | API_URL | IMAGE_URL |
| --- | --- | --- |
| `dev` | `https://dev-api.textmira.com/api/v1` | `https://dev-api.textmira.com` |
| `stg` | `https://stg-api.textmira.com/api/v1` | `https://stg-api.textmira.com` |
| `prod` | `https://api.textmira.com/api/v1` | `https://api.textmira.com` |

## 10) Contribution Guidelines (for humans and agents)

### Data + UI conventions

- Add/update API contracts in `types/*` first
- Keep API calls inside `actions/*` (not directly in client components)
- Prefer server page data fetching + client component rendering for interactive pages
- Return structured `{ success, data }` or `{ error }` from actions

### Revalidation conventions

- Every write action should revalidate impacted routes
- Keep revalidation rules centralized in `actions/revalidate.ts`

### Auth/error behavior

- Preserve `401` handling behavior from `lib/axios.ts`
- Preserve dashboard redirect behavior in `proxy.ts`
- When adding protected areas outside `/dashboard`, extend route matcher accordingly

### Upload conventions

- Use JSON requests when there are no files
- Use `FormData` when files are present
- Append files as `attachments`
- Stringify nested fields like `tags` and `context` when using multipart
- Do not manually set `Content-Type` for `FormData`; let Axios/browser set the
  boundary

### Attachment URL conventions

- Use `getAttachmentHref` from `lib/backend-assets.ts`
- Do not manually concatenate backend upload URLs in components

## 11) Known Gaps / Technical Debt

These are important for new contributors:

- Admin section is mostly static/mock and not protected by `proxy.ts`
- `next.config.mjs` has `typescript.ignoreBuildErrors = true` (risky for CI/prod quality)
- `actions/auth-actions.ts` has leftover helper (`shouldTryNextEndpoint`) not used
- `components/layout/Header.tsx` logout handler is stubbed
- Password reset pages are currently UI-only (no backend integration)
- `lib/mongo.ts` appears legacy/unused and references models not present
- There are some text encoding artifacts in a few UI strings
- Full lint/typecheck still has unrelated legacy issues in older areas of the app
- Admin-side support ticket management is backend/admin scope; dashboard users
  can view/reply unless the ticket is closed

## 12) Suggested Next Improvements

1. Enforce type-safe builds by removing `ignoreBuildErrors`
2. Add real test coverage (unit + integration for server actions and key pages)
3. Complete logout flow and password reset backend integration
4. Add auth guard strategy for admin routes if required
5. Move toward tagged caching (`revalidateTag`) for finer invalidation

## 13) Quick Onboarding Checklist

For a new contributor/agent starting work:

1. Configure `API_URL` and `IMAGE_URL`
2. Run app and verify login + dashboard
3. Understand `actions/*` + `lib/axios.ts` flow
4. Follow route-level revalidation pattern for all writes
5. Confirm any new endpoint with backend contract before UI changes
