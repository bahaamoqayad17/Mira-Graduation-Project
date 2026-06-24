# Lucien AI Backend

Backend API for multi-tenant service businesses with booking, payments, messaging, conversations, and a runtime-driven AI assistant named Mira.

The current AI architecture is centered on the Mira runtime. The older dispatcher, orchestrator, humanizer, and path-based routing stack has been removed from the active flow.

## Overview

This project provides:

- business management, onboarding, team members, business hours, and AI settings
- customers, conversations, and message history
- categories and services
- bookings, waitlist flows, and payment state
- Twilio, Stripe, and Square integrations
- a runtime AI assistant that can:
  - answer business questions
  - guide discovery
  - browse services and categories
  - check availability
  - book, reschedule, cancel, and manage waitlist flows
  - adapt tone to the business while preserving operational accuracy

## Tech Stack

- `NestJS` + `TypeScript`
- `MongoDB` + `Mongoose`
- `OpenRouter` for LLM routing across manager, formatter, voice, memory, and embeddings
- `Qdrant` for vector style memory / example reply retrieval
- `Stripe` for checkout and payment status
- `Twilio` for SMS and webhook flows
- `Square` for provider-backed calendar and booking sync
- `nestjs-pino` for request-aware logging

## Runtime Conventions

- global prefix: `/api`
- API versioning: URI style under `/v1`
- Swagger docs available outside production at `/api/docs`
- most tenant-scoped routes require `X-Business-ID`
- protected routes use JWT auth and role guards

## High-Level Architecture

### Core Entry Points

- app bootstrap: `src/main.ts`
- root module: `src/app.module.ts`
- database module: `src/database/database.module.ts`

### Main Domain Modules

- `src/modules/businesses`
- `src/modules/customers`
- `src/modules/categories`
- `src/modules/services`
- `src/modules/bookings`
- `src/modules/payments`
- `src/modules/conversations`
- `src/modules/messages`
- `src/modules/users`
- `src/modules/dashboard`
- `src/modules/feedback`
- `src/modules/support-tickets`

### AI Modules

- main AI module: `src/modules/ai/ai.module.ts`
- public AI conversation endpoint: `src/modules/ai/conversation/conversation.controller.ts`
- runtime entry service: `src/modules/ai/agent-runtime/services/mira-conversation.service.ts`
- runtime orchestration: `src/modules/ai/agent-runtime/services/mira-runner.service.ts`
- runtime state persistence: `src/modules/ai/agent-runtime/services/mira-agent-state.service.ts`
- runtime tool normalization / safety: `src/modules/ai/agent-runtime/services/mira-tool-registry.service.ts`
- runtime voice rewrite: `src/modules/ai/agent-runtime/services/mira-voice.service.ts`
- Mira manager agent and prompt:
  - `src/modules/ai/agents/mira/mira-manager.agent.ts`
  - `src/modules/ai/agents/mira/mira-manager.prompt.ts`
- Mira formatter agent for post-tool replies:
  - `src/modules/ai/agents/mira/mira-formatter.agent.ts`
- tool system: `src/modules/ai/tools`
- context building: `src/modules/ai/context`
- vector style memory and example replies: `src/modules/ai/vector-style`
- soft preference memory extraction: `src/modules/ai/agents/memory`

## Current AI Architecture

The current AI flow is runtime-first and tool-driven.

### Mira Runtime

The active AI conversation path is:

1. inbound message reaches `POST /api/v1/ai/conversation`
2. `ConversationController` resolves or creates the customer + conversation and stores the inbound message
3. `MiraConversationService` receives the normalized runtime request
4. `MiraRunnerService` builds business, catalog, knowledge-base, and customer context
5. the runner loads recent conversation history and persisted runtime state
6. `MiraManagerAgent` runs the prompt + tool loop
7. `MiraToolRegistryService` normalizes tool arguments and blocks invalid ambiguous availability calls
8. when tools ran, `MiraFormatterAgent` turns live tool results into the structured guest-facing reply
9. `MiraVoiceService` applies the final business voice while preserving structured content
10. the final message is returned, stored as an outbound message, and annotated with response metadata

### No Legacy Dispatcher

The project no longer relies on:

- legacy conversation dispatcher
- intent orchestrator agent stack
- legacy humanizer agent stack
- deterministic path handlers for FAQ / booking / reschedule / cancel / waitlist flows

All active AI conversation behavior now runs through the Mira runtime.

## Mira Behavior Model

Mira is designed as a host-style assistant, not a transactional support bot.

### Core Interaction Philosophy

Mira follows:

- `receive -> connect -> guide -> handle`

Behaviorally this means:

- start human, then become precise
- do not rush into booking when the guest is clearly opening conversation
- do not drag out the flow when intent is clear
- guide vague requests into categories or clearer service choices
- become direct and efficient once the request is actionable

### Prompt Responsibilities

The manager prompt currently handles orchestration:

- host-style tone and conversational behavior
- first-touch introduction behavior
- onboarding prompts for guest or unnamed customers
- category-first browsing when the service catalog is large
- ambiguity handling using the actual loaded service catalog
- service clarification before availability when wording could match multiple real services
- booking acceleration when recent conversation state or booking history gives enough confidence
- provider selection before availability or booking
- deciding whether to answer directly or call a tool

The formatter prompt handles post-tool output shape:

- availability/openings formatting
- booking confirmation blocks
- payment status lines
- provider display in openings and confirmation messages
- keeping completed booking replies short and final

### Voice Rewrite

`MiraVoiceService` applies the final business-owner style rewrite while preserving facts such as:

- service names
- times
- prices
- links
- payment state
- booking state
- provider names
- confirmation block structure

It also normalizes the final outgoing response for chat usability, including 12-hour user-facing time formatting.

## AI Tooling

The tool layer remains the source of truth for live operational actions.

Current tools include:

- `get_availability`
- `schedule_booking`
- `update_customer_identity`
- `check_payment_status`
- `waitlist_management`

Tool handlers live in:

- `src/modules/ai/tools/handlers/availability.tool.ts`
- `src/modules/ai/tools/handlers/booking.tool.ts`
- `src/modules/ai/tools/handlers/update-customer-identity.tool.ts`
- `src/modules/ai/tools/handlers/check-payment-status.tool.ts`
- `src/modules/ai/tools/handlers/waitlist.tool.ts`

### Tool Principles

- live truth comes from tools
- stable business truth comes from context
- provider differences belong in the tool/provider layer, not in conversational flow assumptions
- booking/payment side effects must remain deterministic

## Provider Abstraction

Provider differences are represented in the runtime through:

- `src/modules/ai/agent-runtime/providers/booking-provider.interface.ts`
- `src/modules/ai/agent-runtime/providers/native-booking.provider.ts`
- `src/modules/ai/agent-runtime/providers/square-booking.provider.ts`
- `src/modules/ai/agent-runtime/providers/booking-provider.registry.ts`

The prompt should not branch conversationally on provider unless tool results require it.

## Context Building

Context is built in `ContextService` and includes:

- business profile and description
- business hours
- AI settings
- services and categories
- knowledge-base content
- customer profile and learned memory
- provider-aware business metadata

Important files:

- `src/modules/ai/context/context.service.ts`
- `src/modules/ai/context/builders/business-context.builder.ts`
- `src/modules/ai/context/builders/customer-context.builder.ts`
- `src/modules/ai/context/builders/knowledge-base.builder.ts`

## Customer Memory and Booking Insights

There are now two different kinds of customer intelligence in the system.

### 1. Soft Memory

Soft memory is extracted from conversation text by the memory agent and stored on the customer profile.

Examples:

- tone
- preferred time window
- communication style
- preferred contact method
- booking lead time
- visit goals
- inferred needs
- pain points

Relevant files:

- `src/modules/ai/agents/memory/memory.agent.ts`
- `src/modules/ai/agents/memory/memory.prompt.ts`
- `src/modules/ai/agents/memory/memory.types.ts`

### 2. Booking Insights

Booking insights are not inferred by the LLM. They are computed from real booking history and materialized onto the customer document.

Currently stored:

- `lastServiceBooked`
- `mostFrequentService`
- `serviceFrequencyMap`
- `preferredCategory`
- `categoryFrequencyMap`
- `serviceConsistencyScore`
- `categoryConsistencyScore`
- `lastBookingStatus`

These are stored in the customer schema and refreshed after booking mutations.

Relevant files:

- `src/modules/customers/schemas/customer.schema.ts`
- `src/modules/customers/customer-booking-insights.service.ts`
- `src/modules/bookings/bookings.service.ts`
- `src/modules/ai/tools/handlers/booking.tool.ts`

### Why This Split Matters

This split keeps:

- fuzzy human preferences in the memory layer
- deterministic booking history in a materialized booking profile

That improves both performance and correctness.

## Conversation State

In addition to customer profile data, Mira keeps lightweight per-conversation runtime memory in `Conversation.aiState.agentRuntime`.

Examples:

- whether Mira has introduced herself
- conversation mode
- last tools used
- last service discussed
- last category discussed

Relevant files:

- `src/modules/conversations/schemas/conversation.schema.ts`
- `src/modules/ai/agent-runtime/services/mira-agent-state.service.ts`
- `src/modules/ai/agents/mira/types/mira-agent.types.ts`

## Booking and Payment Behavior

Booking behavior still depends on business AI settings, especially `askForPaymentBeforeConfirm`.

Current behavior:

- if upfront payment is required and Stripe is available, the system creates payment links and keeps messaging accurate about confirmation status
- if upfront payment is not required, bookings can be confirmed directly

Relevant files:

- `src/modules/businesses/schemas/ai-settings.schema.ts`
- `src/modules/ai/tools/handlers/booking.tool.ts`
- `src/modules/ai/tools/handlers/check-payment-status.tool.ts`

## Main API Areas

Controllers include:

- `auth`
- `users`
- `businesses`
- `team-members`
- `customers`
- `categories`
- `services`
- `bookings`
- `waitlist`
- `payments`
- `payouts`
- `conversations`
- `messages`
- `notifications`
- `ai/conversation`
- `knowledge-base`
- `dashboard`
- `feedback/customer`
- `feedback/provider`
- `feedback/barber` legacy compatibility alias
- `support-tickets`
- public webhooks for `stripe`, `twilio`, and `square`

## Uploads and Attachments

Feedback and support ticket attachments are currently stored on local disk under `uploads`.

The app serves these files statically from:

```txt
/uploads
```

For production, make sure the `uploads` directory is backed by persistent storage, or move attachment storage to object storage before running multiple ephemeral instances.

## Local Development

### Prerequisites

- Node.js current LTS recommended
- `pnpm`
- MongoDB
- optional local access to Qdrant, Twilio, Stripe, and Square depending on the flows you want to test

### Install

```bash
pnpm install
```

### Run

```bash
# development (watch)
pnpm dev

# normal start
pnpm start

# production build + start
pnpm build
pnpm start:prod
```

### Tests and Lint

```bash
pnpm lint
pnpm test
pnpm test:e2e
pnpm test:cov
```

### Useful Script

```bash
pnpm twilio:create-subaccount
pnpm ai:reset-conversation
pnpm support-ticket:action
pnpm knowledge:backfill-vectors
```

### OpenRouter Smoke Test

```bash
# Uses the configured OpenRouter manager model.
pnpm ai:test-llm -- --scope=manager

# Tool-call shape test.
pnpm ai:test-llm -- --scope=manager --tool-test

# Test with a temporary model override.
pnpm ai:test-llm -- --scope=manager --model=moonshotai/kimi-k2.6
```

### Conversation Cost Estimate

```bash
# Reads scripts/tmp/conversation.log by default, or pass --file=<path>.
pnpm ai:estimate-cost -- --file=scripts/tmp/conversation.log

# Pipe logs directly.
cat production.log | pnpm ai:estimate-cost -- --file=-

# Use bundled fallback OpenRouter prices if you are offline.
pnpm ai:estimate-cost -- --file=scripts/tmp/conversation.log --offline-pricing
```

## Environment Variables

`NODE_ENV` determines which env file is loaded, usually `.env.development` or `.env.production`.

### Core

- `DATABASE_URL`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `PORT`
- `CORS_ORIGIN` currently documented for future tightening; runtime CORS is presently configured as `*`
- `PUBLIC_APP_BASE_URL`
- `PUBLIC_API_BASE_URL`

### LLM / AI

- `OPENROUTER_API_KEY`
- `OPENROUTER_MODEL`
- `OPENROUTER_MANAGER_MODEL`
- `OPENROUTER_FORMATTER_MODEL`
- `OPENROUTER_VOICE_MODEL`
- `OPENROUTER_MEMORY_MODEL`
- `OPENROUTER_PROVIDER_ORDER`
- `OPENROUTER_PROVIDER_ONLY`
- `OPENROUTER_MANAGER_PROVIDER_ORDER`
- `OPENROUTER_MANAGER_PROVIDER_ONLY`
- `OPENROUTER_FORMATTER_PROVIDER_ORDER`
- `OPENROUTER_FORMATTER_PROVIDER_ONLY`
- `OPENROUTER_VOICE_PROVIDER_ORDER`
- `OPENROUTER_VOICE_PROVIDER_ONLY`
- `OPENROUTER_MEMORY_PROVIDER_ORDER`
- `OPENROUTER_MEMORY_PROVIDER_ONLY`
- `OPENROUTER_MANAGER_ROUTING`
- `OPENROUTER_FORMATTER_ROUTING`
- `OPENROUTER_VOICE_ROUTING`
- `OPENROUTER_MEMORY_ROUTING`
- `OPENROUTER_ALLOW_FALLBACKS`
- `OPENROUTER_ZDR`
- `OPENROUTER_CACHE_SYSTEM_PROMPT`
- `OPENROUTER_MAX_TOKENS`
- `OPENROUTER_TEMPERATURE`
- `OPENROUTER_TIMEOUT`
- `OPENROUTER_HTTP_REFERER`
- `OPENROUTER_APP_TITLE`

Use `OPENROUTER_*_PROVIDER_ONLY` when you want to allow multiple providers and let OpenRouter choose the fastest by `OPENROUTER_*_ROUTING=latency` or the highest throughput by `OPENROUTER_*_ROUTING=throughput`.

Use `OPENROUTER_*_PROVIDER_ORDER` only when you want to manually pin provider priority. If provider order is set, it takes precedence over provider-only routing.

### Vector / Style

- `QDRANT_URL`
- `QDRANT_API_KEY`
- `QDRANT_AUTH_MODE`
- `QDRANT_COLLECTION_NAME`
- `QDRANT_EMBEDDING_DIMENSION`
- `QDRANT_DISTANCE`
- `QDRANT_TIMEOUT_MS`
- `QDRANT_MAX_CONNECTIONS`
- `QDRANT_ENABLED`

### Stripe

- `STRIPE_SECRET_KEY`
- `STRIPE_PUBLISH_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_WEBHOOK_SECRET_PLATFORM`
- `STRIPE_WEBHOOK_SECRET_CONNECT`
- `STRIPE_CHECKOUT_SUCCESS_URL`
- `STRIPE_CHECKOUT_CANCEL_URL`
- `STRIPE_ENABLED`

### Twilio

- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_ENABLED`
- `TWILIO_SMS_WEBHOOK_URL`
- `TWILIO_STATUS_WEBHOOK_URL`
- `TWILIO_VOICE_WEBHOOK_URL`
- `TWILIO_DEFAULT_COUNTRY`

### Square

- `SQUARE_APPLICATION_ID`
- `SQUARE_APPLICATION_SECRET`
- `SQUARE_OAUTH_REDIRECT_URI`
- `SQUARE_ENVIRONMENT`
- `SQUARE_ENABLED`
- `SQUARE_WEBHOOK_SIGNATURE_KEY`

### Feedback and Support

- `FEEDBACK_TOKEN_SECRET`
- `CUSTOMER_FEEDBACK_TOKEN_SECRET` legacy/fallback token secret
- `CUSTOMER_FEEDBACK_FLOW_THRESHOLD`

### Runtime Flags

- `AI_BG_QUEUE_ENABLED`

## Current AI Flow Details

For `POST /api/v1/ai/conversation`:

1. inbound message is stored in `messages`
2. `ConversationController` resolves customer identity from `customerId` or `phoneNumber`, then finds or creates the conversation
3. `MiraConversationService` delegates to `MiraRunnerService`
4. `MiraRunnerService` builds runtime context
5. customer booking insights and soft memory are loaded through context
6. recent message history and runtime conversation state are loaded
7. Mira manager prompt runs with:
   - business truth
   - catalog truth
   - knowledge base
   - booking insights
   - current conversation memory
8. the manager may call tools for live truth
9. if tools ran, `MiraFormatterAgent` formats the tool result into the structured guest-facing reply
10. `MiraVoiceService` applies the final business-style rewrite while preserving facts and structured blocks
11. the controller stores the outbound AI message and returns response metadata and tool calls to the API caller

## Engineering Guidance

### If you add a new AI tool

1. implement a new handler in `src/modules/ai/tools/handlers`
2. register it through `ToolsModule` / `ToolsService`
3. ensure business scoping and deterministic side effects
4. update manager prompt guidance if the tool changes decisions or tool choice
5. update formatter prompt guidance if the tool changes post-tool user-facing output

### If you add new booking-derived insights

1. add fields to `Customer.bookingInsights`
2. update `CustomerBookingInsightsService`
3. refresh after booking mutations
4. surface the fields through customer context
5. update the prompt only after the fields are real and persisted

### If you add new soft memory fields

1. update:
   - `memory.types.ts`
   - `memory.prompt.ts`
   - customer schema
   - customer context
2. keep them preference-like, not operational facts
3. do not use the LLM to own deterministic booking history

### Stability Rules

- always scope DB operations by business where applicable
- keep booking/payment side effects in the tool and service layer
- treat tools as live truth
- treat context as stable truth
- keep user-facing time formatting in 12-hour AM/PM format
- avoid reintroducing dispatcher/path-style branching into the new runtime

## Troubleshooting

- AI feels like it is ignoring tone or style:
  - check vector style availability and business AI settings
  - check that `MiraVoiceService` is active in the runtime path

- AI answers with stale booking patterns:
  - verify booking insights are being refreshed after booking writes
  - check `Customer.bookingInsights.updatedAt`

- AI asks for a service that should already be obvious:
  - inspect customer booking insights and runtime conversation state
  - inspect prompt behavior for ambiguity handling and category routing

- payment link not generated:
  - verify Stripe Connect is configured and fully onboarded
  - verify `askForPaymentBeforeConfirm` is enabled for the business

- no vector style effect:
  - verify Qdrant configuration and collection availability

## License

Private / internal project.
