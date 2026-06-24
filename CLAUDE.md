# CLAUDE.md

This file provides working notes for coding in this repository. It should track the codebase as it exists now, not older architectural experiments.

## Project Overview

Lucien AI is a NestJS backend for multi-tenant service businesses. It handles:

- authentication and team membership
- businesses, onboarding, business hours, and AI settings
- customers, conversations, and messages
- categories and services
- bookings, waitlist, payments, payouts, and dashboard reporting
- a runtime-driven AI assistant named Mira
- integrations with Stripe, Twilio, Square, and Qdrant

## Common Development Commands

### Running the Application
- `pnpm run dev` - Start development server with hot reload
- `pnpm run start` - Start Nest normally
- `pnpm run start:debug` - Start with debugger support
- `pnpm run start:prod` - Run compiled production build

### Building and Testing
- `pnpm run build` - Compile TypeScript to JavaScript
- `pnpm run lint` - Run ESLint and fix issues
- `pnpm run format` - Format source and test files with Prettier
- `pnpm run test` - Run Jest unit tests
- `pnpm run test:e2e` - Run end-to-end tests
- `pnpm run test:cov` - Run tests with coverage

### Useful Script
- `pnpm run twilio:create-subaccount` - Create a Twilio subaccount from the helper script in `scripts/`

## Runtime Conventions

- Global API prefix is `/api`
- URI versioning is enabled, so routes are under `/api/v1/...`
- Swagger is exposed outside production at `/api/docs`
- Most tenant-scoped routes require `X-Business-ID`
- Request logging uses `nestjs-pino`
- Request-scoped metadata is propagated through `RequestContextMiddleware`

## Current Architecture

### Root Composition

- `src/main.ts` boots the Nest app, validation, Swagger, CORS, compression, and exception filters
- `src/app.module.ts` wires feature modules, Pino logging, throttling, schedule jobs, config loading, and request context middleware
- `src/database/database.module.ts` owns the MongoDB connection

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

### AI Modules

- `src/modules/ai/ai.module.ts` wires the AI stack
- `src/modules/ai/conversation/conversation.controller.ts` is the authenticated dashboard chat endpoint
- `src/modules/ai/agent-runtime/services/mira-conversation.service.ts` maps runtime results into API responses
- `src/modules/ai/agent-runtime/services/mira-runner.service.ts` orchestrates context, history, runtime state, manager agent, voice rewrite, and background jobs
- `src/modules/ai/agents/mira/mira-manager.agent.ts` runs the prompt plus tool loop
- `src/modules/ai/agents/mira/mira-manager.prompt.ts` contains the large behavior prompt
- `src/modules/ai/agent-runtime/services/mira-voice.service.ts` rewrites outputs into business voice while preserving facts
- `src/modules/ai/context` builds business, catalog, knowledge-base, and customer context
- `src/modules/ai/tools` holds the live operational tool handlers
- `src/modules/ai/vector-style` handles Qdrant-backed example replies and preferred-response overrides
- `src/modules/ai/agents/memory` extracts soft customer memory from conversation turns

## AI Flow

The active AI architecture is Mira runtime first. The old dispatcher, orchestrator, humanizer, and path-handler stack is not the active flow anymore.

### Dashboard Chat Flow

For `POST /api/v1/ai/conversation`:

1. `ConversationController` resolves the customer from `customerId` or `phoneNumber`
2. it finds or creates the conversation
3. it stores the inbound message in `messages`
4. it calls `MiraConversationService`
5. `MiraConversationService` delegates to `MiraRunnerService`
6. `MiraRunnerService` builds context, loads message history, loads conversation runtime state, and resolves booking provider capabilities
7. `MiraManagerAgent` runs the manager prompt and may call tools through `MiraToolRegistryService`
8. `MiraVoiceService` rewrites the draft reply into the business voice
9. the controller stores the outbound AI message with metadata and returns the response

### SMS Flow

- Twilio inbound webhooks are handled by `src/integrations/twilio/twilio-sms-webhook.controller.ts`
- the webhook verifies the Twilio signature against the business subaccount token
- it resolves business, customer, and conversation from phone numbers
- it stores inbound messages
- it uses `MiraConversationService` for the AI turn
- it stores and sends the outbound SMS reply, with retry and delivery-status handling

### AI State and Memory

There are two different kinds of memory:

- soft customer memory on the customer document, extracted by `MemoryAgent`
- lightweight per-conversation runtime state in `Conversation.aiState.agentRuntime`

Booking-derived intelligence is stored separately on `Customer.bookingInsights` and refreshed from real booking history by `CustomerBookingInsightsService`.

## Tooling Model

The tool layer is the live source of truth for operational actions. Current tools are:

- `get_availability`
- `schedule_booking`
- `check_payment_status`
- `waitlist_management`

Important rules:

- stable business truth comes from context
- live operational truth comes from tools
- booking and payment side effects belong in tools and domain services
- provider-specific branching belongs in the provider/tool layer, not prompt assumptions

## Integrations

### Stripe

- `src/integrations/stripe/stripe.service.ts` handles Connect onboarding, checkout sessions, customer creation, webhook construction, and payment lookups
- `src/integrations/stripe/stripe-webhook.controller.ts` handles both platform and connect webhook flows
- Stripe webhooks also provision Twilio after SaaS subscription payment succeeds

### Twilio

- `src/integrations/twilio/twilio.service.ts` manages Twilio main-account access, subaccounts, phone provisioning, and message sending
- `src/integrations/twilio/twilio-sms-webhook.controller.ts` is the main inbound SMS runtime entrypoint

### Square

- `src/integrations/square/square-api.client.ts` wraps Square API calls for availability, bookings, catalog, customers, locations, and team members
- `src/integrations/square/square-sync.service.ts` syncs services, customers, and bookings into local MongoDB
- `src/integrations/square/square-webhook.service.ts` reacts to Square webhook events by syncing affected entities
- `src/integrations/square/square-sync.scheduler.ts` runs periodic Square sync jobs

### Qdrant

- `src/modules/ai/vector-style/qdrant.service.ts` maintains a single shared collection with tenant filtering by `businessId`
- `src/modules/ai/vector-style/vector-style.service.ts` stores preferred responses and retrieves stylistic examples
- `src/modules/ai/vector-style/embeddings.service.ts` uses OpenAI embeddings

## Patterns and Conventions

### Multi-Tenant Discipline

- Always scope reads and writes by business where applicable
- Do not trust naked IDs without business scoping
- Keep webhook resolution business-aware

### Booking Behavior

- local booking records remain the app's operational record
- Square-backed businesses may also mirror booking operations into Square
- `askForPaymentBeforeConfirm` controls whether booking creation also generates Stripe payment links
- payment confirmation should only be stated when tool truth confirms it

### Context and Cache Behavior

- `ContextService` builds and caches combined business/customer context
- cache invalidation matters after customer, service, category, or business changes
- `VectorStyleService` and runtime services also keep short-lived in-memory caches/queues

### Background Work

- `AIBackgroundQueueService` is used for runtime memory extraction, analytics logging, and cache cleanup
- `AuditBackgroundQueueService` is used for audit-log persistence

## Testing Reality

Tests are currently very light:

- one basic unit spec in `src/app.controller.spec.ts`
- one basic e2e spec in `test/app.e2e-spec.ts`

Be cautious when refactoring behavior-heavy areas, especially:

- `mira-manager.prompt.ts`
- `mira-manager.agent.ts`
- tool handlers
- Twilio webhook flow
- Stripe webhook flow
- Square sync logic

## Current Documentation Caveats

- The README is the main project document and should stay aligned with the runtime-first Mira architecture
- Any references to `ConversationDispatcher`, `OrchestratorAgent`, path handlers, or a separate humanizer stack describe older architecture and should not guide new work
- There is currently no `MiraPreludeService` in the active code path

## Deployment Notes

- the app assumes external dependencies such as MongoDB and optionally Qdrant are available
- feature availability depends heavily on env vars and third-party credentials
- `NODE_ENV` controls which env file is loaded
