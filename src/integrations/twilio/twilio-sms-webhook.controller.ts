import { Controller, Post, Req, Res, Logger } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import type { Request, Response } from 'express';
import { TwilioService } from './twilio.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  AIBackgroundQueueService,
  MiraConversationService,
} from 'src/modules/ai/agent-runtime';
import type { ChatResponse } from 'src/modules/ai/agent-runtime';
import { AICostService } from 'src/modules/ai/cost/ai-cost.service';
import {
  Business,
  BusinessDocument,
} from 'src/modules/businesses/schemas/business.schema';
import {
  BusinessChannel,
  BusinessChannelDocument,
} from 'src/modules/businesses/schemas/business-channel.schema';
import {
  AISettings,
  AISettingsDocument,
} from 'src/modules/businesses/schemas/ai-settings.schema';
import {
  Message,
  MessageDocument,
  MessageAiUsage,
} from 'src/modules/messages/schemas/message.schema';
import { buildMessageCostSummary } from '../../modules/messages/utils/message-cost.util';
import {
  Customer,
  CustomerDocument,
} from 'src/modules/customers/schemas/customer.schema';
import {
  Conversation,
  ConversationDocument,
} from 'src/modules/conversations/schemas/conversation.schema';
import { FeedbackService } from 'src/modules/feedback/feedback.service';
import { MiraDemoLimitService } from 'src/modules/businesses/mira-demo-limit.service';
import { MiraCentralRuntimeService } from 'src/modules/mira-central/mira-central-runtime.service';
import {
  MIRA_CENTRAL_DEFAULT_SMS_NUMBER,
  MIRA_CENTRAL_SMS_NUMBER_ENV_KEY,
} from 'src/shared/constants/mira-central.constants';

type AsyncSmsReplyJobInput = {
  traceId: string;
  messageSid?: string;
  businessId: Types.ObjectId;
  customerId: Types.ObjectId;
  conversationId: Types.ObjectId;
  inboundMessageId: Types.ObjectId;
  inboundFrom: string;
  inboundTo: string;
  inboundBody: string;
  twilioMobileNumber?: string;
};

type TwilioStatusCallbackPayload = {
  messageSid: string;
  status: string;
  errorCode?: string;
  cost?: number;
};

type DeliveryStatusCheckJobInput = {
  traceId: string;
  outboundMessageId: Types.ObjectId;
  outboundMessageSid: string;
  businessId: Types.ObjectId;
  conversationId: Types.ObjectId;
  to: string;
  from: string;
  body: string;
  checksRemaining: number;
  allowDirectRetry: boolean;
};

type FeedbackFollowUpPrompt = {
  message: string;
  token: string;
  completedBookingFlows: number;
};

@Controller('webhooks/twilio')
export class TwilioSmsWebhookController {
  private readonly logger = new Logger(TwilioSmsWebhookController.name);
  private static readonly DEFAULT_SMS_EMPTY_FALLBACK =
    'Thank you for your message.';
  private static readonly DEFAULT_SMS_ERROR_FALLBACK =
    'Thank you for your message. We will respond to you shortly.';

  constructor(
    private readonly twilioService: TwilioService,
    private readonly moduleRef: ModuleRef,
    @InjectModel(Business.name) private businessModel: Model<BusinessDocument>,
    @InjectModel(BusinessChannel.name)
    private businessChannelModel: Model<BusinessChannelDocument>,
    @InjectModel(AISettings.name)
    private aiSettingsModel: Model<AISettingsDocument>,
    @InjectModel(Message.name) private messageModel: Model<MessageDocument>,
    @InjectModel(Customer.name)
    private customerModel: Model<CustomerDocument>,
    @InjectModel(Conversation.name)
    private conversationModel: Model<ConversationDocument>,
    private readonly feedbackService: FeedbackService,
  ) {}

  @Post('sms')
  async handleIncomingSms(@Req() req: Request, @Res() res: Response) {
    const startedAt = Date.now();
    let traceId = `no-sid-${startedAt}`;
    try {
      const { From, To, Body, MessageSid } = req.body as {
        From: string;
        To: string;
        Body: string;
        MessageSid: string;
      };
      const AccountSid = this.toNonEmptyString(
        (req.body as Record<string, unknown>)?.AccountSid,
      );
      const MessagingServiceSid = this.toNonEmptyString(
        (req.body as Record<string, unknown>)?.MessagingServiceSid,
      );
      traceId = MessageSid || traceId;
      this.logIncomingRequestDebug(
        req,
        { From, To, Body, MessageSid },
        traceId,
      );
      this.logVerbose(
        `[SMS:${traceId}] Inbound: From=${this.maskPhoneNumber(From)}, To=${this.maskPhoneNumber(To)}, SID=${MessageSid}`,
      );
      this.logVerbose(
        `[SMS:${traceId}] Step 1 lookup business by destination number`,
      );

      if (this.isMiraSystemSmsNumber(To)) {
        this.logVerbose(
          `[SMS:${traceId}] Mira system SMS number matched, routing to central gateway flow`,
        );
        return this.handleCentralIncomingSms({
          req,
          res,
          traceId,
          from: From,
          to: To,
          body: Body,
          startedAt,
        });
      }

      if (await this.isMiraManagedInboundSenderNumber(From)) {
        this.logger.warn(
          `[SMS:${traceId}] Inbound SMS came from a Mira-managed/internal number ${this.maskPhoneNumber(From)}. Acknowledging webhook without reply to prevent loop.`,
        );
        this.emitConsoleLog(
          'warn',
          `[SMS:${traceId}] Internal sender SMS acknowledged without reply`,
          {
            traceId,
            from: this.maskPhoneNumber(From),
            to: this.maskPhoneNumber(To),
            messageSid: MessageSid,
            reason: 'internal_managed_sender_guard',
          },
        );
        return res.status(200).type('text/xml').send('<Response></Response>');
      }

      // 1. Find business by "To" phone number
      const business = await this.findBusinessForInboundWebhook(To);

      if (!business) {
        this.logger.warn(
          `[SMS:${traceId}] No business found for destination ${this.maskPhoneNumber(To)}. Acknowledging webhook without reply.`,
        );
        this.emitConsoleLog(
          'warn',
          `[SMS:${traceId}] Unmapped inbound SMS acknowledged without reply`,
          {
            traceId,
            from: this.maskPhoneNumber(From),
            to: this.maskPhoneNumber(To),
            messageSid: MessageSid,
            reason: 'unmapped_destination_number',
          },
        );
        return res.status(200).type('text/xml').send('<Response></Response>');
      }
      this.logVerbose(
        `[SMS:${traceId}] Matched business=${business._id.toString()} calendarProvider=${business.calendar_provider ?? 'n/a'}`,
      );

      const twilioMobileNumber = business.twilioMobileNumber;

      // 2. Verify Twilio signature using the MAIN account token from env
      let isValid = false;
      const twilioSignature = req.get('X-Twilio-Signature') || '';
      const candidateUrls = this.buildWebhookUrlCandidates(req);
      this.logVerbose(
        `[SMS:${traceId}] Step 2 signature verification signaturePresent=${!!twilioSignature} candidateUrls=${candidateUrls.length}`,
      );
      try {
        for (const url of candidateUrls) {
          if (
            this.verifyMainAccountWebhookSignature(
              twilioSignature,
              url,
              req.body as Record<string, string>,
            )
          ) {
            isValid = true;
            this.logVerbose(
              `[SMS:${traceId}] Twilio signature verified using URL: ${url}`,
            );
            break;
          }
        }
      } catch (verifyError) {
        this.logger.error(
          `[SMS:${traceId}] Webhook verification error , verifyError,=${verifyError}`,
        );
        isValid = false;
      }

      if (!isValid) {
        this.logger.warn(
          `[SMS:${traceId}] Invalid Twilio signature for business=${business._id.toString()} to=${this.maskPhoneNumber(To)} from=${this.maskPhoneNumber(From)} accountSid=${AccountSid ?? 'n/a'} messagingServiceSid=${MessagingServiceSid ?? 'n/a'}. Checked URLs: ${candidateUrls.join(', ')}`,
        );
        return res.status(401).send('Unauthorized');
      }

      this.logVerbose(`[SMS:${traceId}] Signature valid for business`);

      const statusPayload = this.extractTwilioStatusCallbackPayload(
        req.body as Record<string, unknown>,
      );
      if (statusPayload) {
        this.logVerbose(
          `[SMS:${traceId}] Status callback received sid=${statusPayload.messageSid} status=${statusPayload.status} errorCode=${statusPayload.errorCode ?? 'n/a'}`,
        );
        await this.applyTwilioStatusCallback(statusPayload, traceId);
        return res.status(200).type('text/xml').send('<Response></Response>');
      }

      // 3. Idempotency: check if MessageSid already processed
      this.logVerbose(`[SMS:${traceId}] Step 3 idempotency check`);
      const existingMessage = await this.messageModel.findOne({
        'twilio.messageSid': MessageSid,
      });

      if (existingMessage) {
        this.logVerbose(
          `[SMS:${traceId}] Message already processed as ${existingMessage._id.toString()}`,
        );
        return res.status(200).send('<Response></Response>');
      }

      // 4. Find or create Customer by phone number
      this.logVerbose(`[SMS:${traceId}] Step 4 find/create customer`);
      let customer = await this.customerModel.findOne({
        business: business._id,
        mobile_number: From,
      });

      if (!customer) {
        customer = await this.customerModel.create({
          business: business._id,
          mobile_number: From,
          name: 'Guest',
        });
        const customerId = customer._id.toString();
        this.logVerbose(`[SMS:${traceId}] Created new customer: ${customerId}`);
      } else {
        this.logVerbose(
          `[SMS:${traceId}] Reusing existing customer: ${customer._id.toString()}`,
        );
      }

      // 5. Find or create Conversation thread
      this.logVerbose(`[SMS:${traceId}] Step 5 find/create conversation`);
      let conversation = await this.conversationModel.findOne({
        business: business._id,
        customer: customer._id,
        channel: 'sms',
      });

      if (!conversation) {
        conversation = await this.conversationModel.create({
          business: business._id,
          customer: customer._id,
          channel: 'sms',
          status: 'active',
        });
        this.logVerbose(
          `[SMS:${traceId}] Created new conversation: ${conversation._id.toString()}`,
        );
      } else {
        this.logVerbose(
          `[SMS:${traceId}] Reusing conversation: ${conversation._id.toString()}`,
        );
      }

      const demoLimitService = this.getMiraDemoLimitService();
      if (demoLimitService) {
        const messageLimit = await demoLimitService.checkConversationAccess({
          businessId: business._id,
          customerId: customer._id,
        });

        if (!messageLimit.allowed) {
          this.logVerbose(
            `[SMS:${traceId}] Demo access blocked for customer=${customer._id.toString()} reason=${messageLimit.reason ?? 'unknown'} limit=${messageLimit.limit ?? 'n/a'} used=${messageLimit.used ?? 'n/a'} notify=${messageLimit.shouldSendNotice === true}`,
          );

          if (messageLimit.shouldSendNotice && messageLimit.message) {
            await this.createImmediateOutboundMessage({
              businessId: business._id,
              conversationId: conversation._id,
              content: messageLimit.message,
            });
            await demoLimitService.markLimitNoticeSent({
              businessId: business._id,
              customerId: customer._id,
            });
            return res
              .status(200)
              .type('text/xml')
              .send(this.buildTwimlMessageResponse(messageLimit.message));
          }

          return res.status(200).type('text/xml').send('<Response></Response>');
        }
      }

      // 6. Save inbound message
      this.logVerbose(
        `[SMS:${traceId}] Step 6 persist inbound message bodyLen=${Body?.length ?? 0}`,
      );
      const inboundMessage = await this.messageModel.create({
        business: business._id,
        conversation: conversation._id,
        direction: 'inbound',
        sender: {
          kind: 'customer',
          ref: customer._id,
        },
        content: Body,
        twilio: {
          messageSid: MessageSid,
          status: 'received',
        },
      });

      this.logVerbose(
        `[SMS:${traceId}] Saved inbound message: ${inboundMessage._id.toString()}`,
      );

      this.logVerbose(
        `[SMS:${traceId}] Step 7 enqueue async AI + outbound send`,
      );
      this.enqueueAsyncSmsReply({
        traceId,
        messageSid: MessageSid,
        businessId: business._id,
        customerId: customer._id,
        conversationId: conversation._id,
        inboundMessageId: inboundMessage._id,
        inboundFrom: From,
        inboundTo: To,
        inboundBody: Body ?? '',
        twilioMobileNumber: twilioMobileNumber || To,
      });

      this.logger.log(
        `[SMS:${traceId}] Webhook ack in ${Date.now() - startedAt}ms (async reply queued)`,
      );
      return res.status(200).type('text/xml').send('<Response></Response>');
    } catch (error) {
      this.logger.error(`[SMS:${traceId}] Webhook error: ${error}`);
      // Still return 200 so Twilio doesn't retry
      return res.status(200).type('text/xml').send('<Response></Response>');
    }
  }

  @Post('status')
  async handleStatusCallback(@Req() req: Request, @Res() res: Response) {
    const startedAt = Date.now();
    const body = req.body as Record<string, unknown>;
    const messageSid =
      this.toNonEmptyString(body.MessageSid) ||
      this.toNonEmptyString(body.SmsSid);

    const traceId = messageSid || `status-${startedAt}`;

    try {
      const from = this.toNonEmptyString(body.From);
      const to = this.toNonEmptyString(body.To);
      const accountSid = this.toNonEmptyString(body.AccountSid);

      this.logIncomingRequestDebug(
        req,
        {
          From: from,
          To: to,
          MessageSid: messageSid,
        },
        traceId,
      );

      this.logVerbose(
        `[SMS:${traceId}] Status endpoint lookup business from callback payload`,
      );

      const business = await this.findBusinessForStatusCallback({
        to,
        from,
      });

      if (!business) {
        this.logger.warn(
          `[SMS:${traceId}] No business found for status callback from=${this.maskPhoneNumber(from)} to=${this.maskPhoneNumber(to)}. Acknowledging webhook without processing.`,
        );
        this.emitConsoleLog(
          'warn',
          `[SMS:${traceId}] Unmapped Twilio status callback acknowledged without processing`,
          {
            traceId,
            from: this.maskPhoneNumber(from),
            to: this.maskPhoneNumber(to),
            messageSid: messageSid,
            reason: 'unmapped_destination_number',
          },
        );
        return res.status(200).type('text/xml').send('<Response></Response>');
      }

      let isValid = false;
      const twilioSignature = req.get('X-Twilio-Signature') || '';
      const candidateUrls = this.buildWebhookUrlCandidates(req);
      this.logVerbose(
        `[SMS:${traceId}] Status endpoint signature verification signaturePresent=${!!twilioSignature} candidateUrls=${candidateUrls.length}`,
      );
      try {
        for (const url of candidateUrls) {
          if (
            this.verifyMainAccountWebhookSignature(
              twilioSignature,
              url,
              req.body as Record<string, string>,
            )
          ) {
            isValid = true;
            this.logVerbose(
              `[SMS:${traceId}] Status endpoint signature verified using URL: ${url}`,
            );
            break;
          }
        }
      } catch (verifyError) {
        this.logger.error(
          `[SMS:${traceId}] Status endpoint verification error: ${verifyError}`,
        );
        isValid = false;
      }

      if (!isValid) {
        this.logger.warn(
          `[SMS:${traceId}] Invalid Twilio status callback signature. Checked URLs: ${candidateUrls.join(', ')}`,
        );
        return res.status(401).send('Unauthorized');
      }

      const statusPayload = this.extractTwilioStatusCallbackPayload(body);
      if (!statusPayload) {
        this.logger.warn(
          `[SMS:${traceId}] Status endpoint payload missing MessageStatus/MessageSid`,
        );
        return res.status(200).type('text/xml').send('<Response></Response>');
      }

      this.logVerbose(
        `[SMS:${traceId}] Status callback received sid=${statusPayload.messageSid} status=${statusPayload.status} errorCode=${statusPayload.errorCode ?? 'n/a'}`,
      );
      this.emitConsoleLog(
        'log',
        `[SMS:${traceId}] Twilio status callback received`,
        {
          traceId,
          businessId: business._id.toString(),
          messageSid: statusPayload.messageSid,
          status: statusPayload.status,
          errorCode: statusPayload.errorCode,
          from: this.maskPhoneNumber(from),
          to: this.maskPhoneNumber(to),
          accountSid: this.maskSecret(accountSid),
        },
      );
      await this.applyTwilioStatusCallback(statusPayload, traceId);

      this.logVerbose(
        `[SMS:${traceId}] Status endpoint ack in ${Date.now() - startedAt}ms`,
      );
      return res.status(200).type('text/xml').send('<Response></Response>');
    } catch (error) {
      this.logger.error(`[SMS:${traceId}] Status endpoint error: ${error}`);
      return res.status(200).type('text/xml').send('<Response></Response>');
    }
  }

  private enqueueAsyncSmsReply(job: AsyncSmsReplyJobInput): void {
    const queue = this.getBackgroundQueue();
    const run = async () => this.processAsyncSmsReply(job);

    if (queue) {
      queue.enqueue(`sms.reply.${job.traceId}`, run, {
        priority: 1,
        dedupeKey: job.messageSid ? `sms.reply.${job.messageSid}` : undefined,
      });
      this.logVerbose(`[SMS:${job.traceId}] Async reply job enqueued`);
      return;
    }

    this.logger.warn(
      `[SMS:${job.traceId}] AIBackgroundQueueService unavailable; running async reply via setImmediate`,
    );
    setImmediate(() => {
      void run().catch((error) => {
        this.logger.error(
          `[SMS:${job.traceId}] Async reply job failed : ${error}`,
        );
      });
    });
  }

  private async handleCentralIncomingSms(input: {
    req: Request;
    res: Response;
    traceId: string;
    from?: string;
    to?: string;
    body?: string;
    startedAt: number;
  }): Promise<Response> {
    const twilioSignature = input.req.get('X-Twilio-Signature') || '';
    const candidateUrls = this.buildWebhookUrlCandidates(input.req);
    const isValid = candidateUrls.some((url) =>
      this.verifyMainAccountWebhookSignature(
        twilioSignature,
        url,
        input.req.body as Record<string, string>,
      ),
    );
    if (!isValid) {
      this.logger.warn(
        `[SMS:${input.traceId}] Invalid Twilio signature for central SMS number`,
      );
      return input.res.status(401).send('Unauthorized');
    }

    const runtimeService = this.getMiraCentralRuntimeService();
    const reply = runtimeService
      ? await runtimeService.handleMessage({
          message: input.body ?? '',
          channel: 'sms',
          source: 'twilio_central',
          phoneNumber: input.from,
          twilio: {
            inboundMessageSid: input.traceId,
            from: input.from,
            to: input.to,
          },
        })
      : {
          flow: 'unknown',
          responseKey: 'central.gateway.unavailable',
          response:
            "Hi, I'm Mira. The central assistant is not ready yet, but you've reached the right number. Please try again shortly.",
          currentAgent: 'central_manager',
          channel: 'sms' as const,
          conversationId: '',
          trace: {
            runtime: 'mira_central' as const,
            scope: 'central' as const,
            step: 'gateway' as const,
            agent: 'central_manager',
          },
        };

    this.logVerbose(
      `[SMS:${input.traceId}] Central SMS reply flow=${reply.flow} responseKey=${reply.responseKey}`,
    );

    this.logger.log(
      `[SMS:${input.traceId}] Central SMS webhook ack in ${Date.now() - input.startedAt}ms`,
    );
    return input.res
      .status(200)
      .type('text/xml')
      .send(this.buildTwimlMessageResponse(reply.response));
  }

  private async processAsyncSmsReply(
    job: AsyncSmsReplyJobInput,
  ): Promise<void> {
    const startedAt = Date.now();

    // 1. Call Mira runtime conversation service to generate a response
    let aiResponse: {
      response: string;
      toolCalls?: ChatResponse['toolCalls'];
      usage?: ChatResponse['usage'];
      usageCalls?: ChatResponse['usageCalls'];
      status?: 'success' | 'failed' | 'partial';
    };
    const aiStartedAt = new Date();
    try {
      const aiStartedAt = Date.now();
      this.logVerbose(`[SMS:${job.traceId}] Async step 1 dispatch AI response`);
      const conversationService = this.getMiraConversationService();
      if (conversationService) {
        const result = await conversationService.handle({
          message: job.inboundBody,
          businessId: job.businessId,
          customerId: job.customerId,
          conversationId: job.conversationId,
        });
        const generated = (result.response ?? '').trim();
        aiResponse = {
          response:
            generated ||
            (await this.resolveAiFallbackMessage(job.businessId, 'empty')),
          toolCalls: generated ? result.toolCalls : undefined,
          usage: result.usage,
          usageCalls: result.usageCalls,
          status: generated ? 'success' : 'partial',
        };
        this.logVerbose(
          `[SMS:${job.traceId}] Async AI response generated in ${Date.now() - aiStartedAt}ms len=${aiResponse.response.length} preview="${this.safePreview(aiResponse.response)}"`,
        );
      } else {
        throw new Error('MiraConversationService not available');
      }
    } catch (aiError) {
      this.logger.error(
        `[SMS:${job.traceId}] Async AI generation failed, using fallback: ${aiError}`,
      );
      aiResponse = {
        response: await this.resolveAiFallbackMessage(job.businessId, 'error'),
        usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
        usageCalls: [],
        status: 'failed',
      };
    }

    // 2. Save outbound AI message
    const aiFinishedAt = new Date();
    const costService = this.getAICostService();
    const aiUsage = costService?.buildMessageUsage({
      status: aiResponse.status,
      triggeredByMessage: job.inboundMessageId,
      startedAt: aiStartedAt,
      finishedAt: aiFinishedAt,
      usage: aiResponse.usage,
      usageCalls: aiResponse.usageCalls,
      toolCalls: aiResponse.toolCalls,
    });
    const outboundMessage = await this.messageModel.create({
      business: job.businessId,
      conversation: job.conversationId,
      direction: 'outbound',
      sender: {
        kind: 'ai',
        label: 'Mira',
      },
      content: aiResponse.response,
      aiUsage,
      cost: aiUsage ? buildMessageCostSummary({ aiUsage }) : undefined,
      twilio: {
        status: 'pending',
      },
    });

    this.logVerbose(
      `[SMS:${job.traceId}] Async outbound message saved: ${outboundMessage._id.toString()}`,
    );

    // 3. Send SMS reply via main account credentials
    let sentMessage: { sid?: string; status?: string; cost?: number } | null =
      null;
    const configuredFromNumber = job.twilioMobileNumber || job.inboundTo;
    const directFromNumber = job.inboundTo || configuredFromNumber;
    try {
      const sendResult = await this.sendSmsReplyUsingPreferredNumber({
        traceId: job.traceId,
        businessId: job.businessId,
        conversationId: job.conversationId,
        configuredFromNumber,
        directFromNumber,
        to: job.inboundFrom,
        body: aiResponse.response,
      });
      sentMessage = sendResult.message;

      if (!sentMessage) {
        throw new Error('Twilio send did not return message SID');
      }

      this.logVerbose(
        `[SMS:${job.traceId}] Async sent via Twilio sid=${sentMessage?.sid} status=${sentMessage?.status ?? 'unknown'}`,
      );
      this.emitConsoleLog(
        'log',
        `[SMS:${job.traceId}] Async send via Twilio succeeded`,
        {
          traceId: job.traceId,
          outboundMessageId: outboundMessage._id.toString(),
          twilioMessageSid: sentMessage?.sid,
          status: sentMessage?.status ?? 'unknown',
          from: this.maskPhoneNumber(directFromNumber),
          to: this.maskPhoneNumber(job.inboundFrom),
        },
      );

      if (sentMessage?.sid) {
        await this.updateMessageTwilioState(outboundMessage._id, {
          messageSid: sentMessage.sid,
          status: sentMessage.status || 'sent',
          cost: sentMessage.cost,
        });
        this.enqueueDeliveryStatusCheck({
          traceId: job.traceId,
          outboundMessageId: outboundMessage._id,
          outboundMessageSid: sentMessage.sid,
          businessId: job.businessId,
          conversationId: job.conversationId,
          to: job.inboundFrom,
          from: directFromNumber,
          body: aiResponse.response,
          checksRemaining: 3,
          allowDirectRetry: sendResult.usedMessagingService,
        });
        await this.enqueueFeedbackFollowUpIfEligible(
          job,
          directFromNumber,
          aiResponse,
        );
      }
    } catch (twilioError) {
      this.logger.error(
        `[SMS:${job.traceId}] Async send via Twilio failed: ${this.describeError(twilioError)}`,
        twilioError instanceof Error ? twilioError.stack : undefined,
      );
      this.emitConsoleLog(
        'error',
        `[SMS:${job.traceId}] Async send via Twilio failed`,
        {
          traceId: job.traceId,
          businessId: job.businessId.toString(),
          conversationId: job.conversationId.toString(),
          inboundFrom: this.maskPhoneNumber(job.inboundFrom),
          inboundTo: this.maskPhoneNumber(job.inboundTo),
          configuredFromNumber: this.maskPhoneNumber(configuredFromNumber),
          directFromNumber: this.maskPhoneNumber(directFromNumber),
          messagingServiceSid:
            this.twilioService.getDefaultMessagingServiceSid(),
          errorMessage: this.describeError(twilioError),
          error: this.serializeError(twilioError),
        },
      );
      await this.updateMessageTwilioState(outboundMessage._id, {
        status: 'failed',
      });
    }

    // 4. Update conversation metadata
    await this.conversationModel.updateOne(
      { _id: job.conversationId },
      {
        lastMessageAt: new Date(),
        lastMessagePreview: aiResponse.response.substring(0, 100),
      },
    );

    this.logger.log(
      `[SMS:${job.traceId}] Async flow finished in ${Date.now() - startedAt}ms`,
    );
  }

  private async enqueueFeedbackFollowUpIfEligible(
    job: AsyncSmsReplyJobInput,
    fromNumber: string,
    aiResponse: {
      response: string;
      toolCalls?: ChatResponse['toolCalls'];
    },
  ): Promise<void> {
    if (!aiResponse.toolCalls?.length) {
      return;
    }

    const prompt =
      await this.feedbackService.buildCustomerFeedbackPromptIfEligible({
        businessId: job.businessId,
        customerId: job.customerId,
        conversationId: job.conversationId,
        toolCalls: aiResponse.toolCalls,
      });
    if (!prompt) {
      return;
    }

    const run = async () =>
      this.sendFeedbackFollowUpSms(job, fromNumber, prompt);
    const queue = this.getBackgroundQueue();
    if (queue) {
      queue.enqueue(`sms.feedback.${job.customerId.toString()}`, run, {
        priority: 2,
        maxAttempts: 2,
        delayMs: 5000,
        dedupeKey: `sms.feedback.${job.businessId.toString()}.${job.customerId.toString()}`,
      });
      this.logVerbose(
        `[SMS:${job.traceId}] Feedback follow-up SMS queued after threshold=${prompt.completedBookingFlows}`,
      );
      return;
    }

    setTimeout(() => {
      void run().catch((error) => {
        this.logger.error(
          `[SMS:${job.traceId}] Feedback follow-up SMS failed: ${this.describeError(error)}`,
        );
      });
    }, 5000);
  }

  private async sendFeedbackFollowUpSms(
    job: AsyncSmsReplyJobInput,
    fromNumber: string,
    prompt: FeedbackFollowUpPrompt,
  ): Promise<void> {
    const outboundMessage = new this.messageModel({
      business: job.businessId,
      conversation: job.conversationId,
      direction: 'outbound',
      sender: {
        kind: 'ai',
        label: 'Mira',
      },
      content: prompt.message,
      meta: {
        responseKey: 'feedback.request.follow_up',
        intent: 'feedback',
        responseKind: 'transactional',
        humanizationMode: 'skip',
      },
      twilio: {
        status: 'pending',
      },
    });
    await outboundMessage.save();

    const configuredFromNumber = job.twilioMobileNumber || job.inboundTo;
    const directFromNumber =
      fromNumber || job.inboundTo || configuredFromNumber;
    const sendResult = await this.sendSmsReplyUsingPreferredNumber({
      traceId: job.traceId,
      businessId: job.businessId,
      conversationId: job.conversationId,
      configuredFromNumber,
      directFromNumber,
      to: job.inboundFrom,
      body: prompt.message,
    });
    const sentMessage = sendResult.message;

    if (!sentMessage?.sid) {
      await this.updateMessageTwilioState(outboundMessage._id, {
        status: 'failed',
      });
      throw new Error(
        'Twilio feedback follow-up send did not return message SID',
      );
    }

    await this.updateMessageTwilioState(outboundMessage._id, {
      messageSid: sentMessage.sid,
      status: sentMessage.status || 'sent',
      cost: sentMessage.cost,
    });
    this.enqueueDeliveryStatusCheck({
      traceId: job.traceId,
      outboundMessageId: outboundMessage._id,
      outboundMessageSid: sentMessage.sid,
      businessId: job.businessId,
      conversationId: job.conversationId,
      to: job.inboundFrom,
      from: directFromNumber,
      body: prompt.message,
      checksRemaining: 3,
      allowDirectRetry: sendResult.usedMessagingService,
    });
    await this.conversationModel.updateOne(
      { _id: job.conversationId },
      {
        lastMessageAt: new Date(),
        lastMessagePreview: prompt.message.substring(0, 100),
      },
    );
    this.logVerbose(
      `[SMS:${job.traceId}] Feedback follow-up SMS sent sid=${sentMessage.sid}`,
    );
  }

  private getBackgroundQueue(): AIBackgroundQueueService | null {
    try {
      return this.moduleRef.get(AIBackgroundQueueService, { strict: false });
    } catch {
      return null;
    }
  }

  private enqueueDeliveryStatusCheck(job: DeliveryStatusCheckJobInput): void {
    const queue = this.getBackgroundQueue();
    const run = async () => this.processDeliveryStatusCheck(job);

    if (queue) {
      queue.enqueue(`sms.delivery.${job.outboundMessageSid}`, run, {
        priority: 2,
        delayMs: 30_000,
        dedupeKey: `sms.delivery.${job.outboundMessageSid}.${job.checksRemaining}`,
      });
      this.logVerbose(
        `[SMS:${job.traceId}] Delivery check enqueued sid=${job.outboundMessageSid} checksRemaining=${job.checksRemaining}`,
      );
      return;
    }

    setTimeout(() => {
      void run().catch((error) => {
        this.logger.error(
          `[SMS:${job.traceId}] Delivery check failed sid=${job.outboundMessageSid} , error:${error}`,
        );
      });
    }, 30_000);
  }

  private async processDeliveryStatusCheck(
    job: DeliveryStatusCheckJobInput,
  ): Promise<void> {
    const twilioMessage = await this.twilioService.fetchMessageViaMainAccount(
      job.outboundMessageSid,
    );
    const remoteStatus = (twilioMessage.status ?? '').toLowerCase();

    await this.updateMessageTwilioState(job.outboundMessageId, {
      status: remoteStatus || twilioMessage.status || 'unknown',
      cost: twilioMessage.cost,
    });

    this.logVerbose(
      `[SMS:${job.traceId}] Delivery check sid=${job.outboundMessageSid} status=${remoteStatus || 'unknown'} errorCode=${twilioMessage.errorCode ?? 'n/a'}`,
    );
    this.emitConsoleLog('log', `[SMS:${job.traceId}] Delivery status fetched`, {
      traceId: job.traceId,
      outboundMessageId: job.outboundMessageId.toString(),
      outboundMessageSid: job.outboundMessageSid,
      status: remoteStatus || twilioMessage.status || 'unknown',
      errorCode: twilioMessage.errorCode,
      errorMessage: twilioMessage.errorMessage,
      checksRemaining: job.checksRemaining,
      allowDirectRetry: job.allowDirectRetry,
      from: this.maskPhoneNumber(job.from),
      to: this.maskPhoneNumber(job.to),
    });

    if (this.isTwilioPendingStatus(remoteStatus)) {
      if (job.checksRemaining <= 0) {
        if (job.allowDirectRetry) {
          this.logger.warn(
            `[SMS:${job.traceId}] Delivery stayed pending via messaging service; retrying direct from-number sid=${job.outboundMessageSid} status=${remoteStatus}`,
          );
          this.emitConsoleLog(
            'warn',
            `[SMS:${job.traceId}] Delivery stayed pending; scheduling direct retry`,
            {
              traceId: job.traceId,
              outboundMessageSid: job.outboundMessageSid,
              status: remoteStatus,
              errorCode: twilioMessage.errorCode,
              errorMessage: twilioMessage.errorMessage,
              from: this.maskPhoneNumber(job.from),
              to: this.maskPhoneNumber(job.to),
            },
          );
          await this.retryDirectFromNumber(job, 'stuck_pending');
          return;
        }
        this.logger.warn(
          `[SMS:${job.traceId}] Delivery status stayed pending sid=${job.outboundMessageSid} status=${remoteStatus}`,
        );
        this.emitConsoleLog(
          'warn',
          `[SMS:${job.traceId}] Delivery status still pending after checks`,
          {
            traceId: job.traceId,
            outboundMessageSid: job.outboundMessageSid,
            status: remoteStatus,
            errorCode: twilioMessage.errorCode,
            errorMessage: twilioMessage.errorMessage,
            checksRemaining: job.checksRemaining,
          },
        );
        return;
      }
      this.emitConsoleLog(
        'log',
        `[SMS:${job.traceId}] Delivery still pending; requeueing status check`,
        {
          traceId: job.traceId,
          outboundMessageSid: job.outboundMessageSid,
          status: remoteStatus,
          nextChecksRemaining: job.checksRemaining - 1,
        },
      );
      this.enqueueDeliveryStatusCheck({
        ...job,
        checksRemaining: job.checksRemaining - 1,
      });
      return;
    }

    if (!this.isTwilioFailureStatus(remoteStatus)) {
      return;
    }

    if (!job.allowDirectRetry) {
      this.logger.warn(
        `[SMS:${job.traceId}] Delivery failed sid=${job.outboundMessageSid} status=${remoteStatus} errorCode=${twilioMessage.errorCode ?? 'n/a'}`,
      );
      this.emitConsoleLog(
        'warn',
        `[SMS:${job.traceId}] Delivery failed with no retry path`,
        {
          traceId: job.traceId,
          outboundMessageSid: job.outboundMessageSid,
          status: remoteStatus,
          errorCode: twilioMessage.errorCode,
          errorMessage: twilioMessage.errorMessage,
          from: this.maskPhoneNumber(job.from),
          to: this.maskPhoneNumber(job.to),
        },
      );
      return;
    }

    this.logger.warn(
      `[SMS:${job.traceId}] Delivery failed via messaging service; retrying direct from-number sid=${job.outboundMessageSid} status=${remoteStatus}`,
    );
    this.emitConsoleLog(
      'warn',
      `[SMS:${job.traceId}] Delivery failed; attempting direct retry`,
      {
        traceId: job.traceId,
        outboundMessageSid: job.outboundMessageSid,
        status: remoteStatus,
        errorCode: twilioMessage.errorCode,
        errorMessage: twilioMessage.errorMessage,
        from: this.maskPhoneNumber(job.from),
        to: this.maskPhoneNumber(job.to),
        messagingServiceSid: this.twilioService.getDefaultMessagingServiceSid(),
      },
    );
    await this.retryDirectFromNumber(job, 'delivery_failed');
  }

  private async retryDirectFromNumber(
    job: DeliveryStatusCheckJobInput,
    reason: 'delivery_failed' | 'stuck_pending',
  ): Promise<void> {
    const retryMessage = await this.messageModel.create({
      business: job.businessId,
      conversation: job.conversationId,
      direction: 'outbound',
      sender: {
        kind: 'ai',
        label: 'Mira',
      },
      content: job.body,
      twilio: {
        status: reason === 'stuck_pending' ? 'retry_pending' : 'retry_failed',
      },
    });

    try {
      this.emitConsoleLog(
        'log',
        `[SMS:${job.traceId}] Direct from-number retry attempt`,
        {
          traceId: job.traceId,
          retryMessageId: retryMessage._id.toString(),
          reason,
          from: this.maskPhoneNumber(job.from),
          to: this.maskPhoneNumber(job.to),
          bodyLength: job.body.length,
        },
      );
      const retryResult = await this.twilioService.sendSmsViaMainAccount(
        job.from,
        job.to,
        job.body,
      );

      await this.updateMessageTwilioState(retryMessage._id, {
        messageSid: retryResult.sid,
        status: retryResult.status || 'sent',
        cost: retryResult.cost,
      });

      this.logger.log(
        `[SMS:${job.traceId}] Direct from-number retry sent sid=${retryResult.sid} status=${retryResult.status ?? 'unknown'}`,
      );
      this.emitConsoleLog(
        'log',
        `[SMS:${job.traceId}] Direct from-number retry succeeded`,
        {
          traceId: job.traceId,
          retryMessageId: retryMessage._id.toString(),
          retrySid: retryResult.sid,
          status: retryResult.status ?? 'unknown',
          reason,
          from: this.maskPhoneNumber(job.from),
          to: this.maskPhoneNumber(job.to),
        },
      );

      if (retryResult.sid) {
        this.enqueueDeliveryStatusCheck({
          traceId: job.traceId,
          outboundMessageId: retryMessage._id,
          outboundMessageSid: retryResult.sid,
          businessId: job.businessId,
          conversationId: job.conversationId,
          to: job.to,
          from: job.from,
          body: job.body,
          checksRemaining: 2,
          allowDirectRetry: false,
        });
      }
    } catch (retryError) {
      this.logger.error(
        `[SMS:${job.traceId}] Direct from-number retry failed: ${retryError}`,
      );
      this.emitConsoleLog(
        'error',
        `[SMS:${job.traceId}] Direct from-number retry failed`,
        {
          traceId: job.traceId,
          retryMessageId: retryMessage._id.toString(),
          reason,
          from: this.maskPhoneNumber(job.from),
          to: this.maskPhoneNumber(job.to),
          errorMessage: this.describeError(retryError),
          error: this.serializeError(retryError),
        },
      );
      await this.updateMessageTwilioState(retryMessage._id, {
        status: 'failed',
      });
    }
  }

  private async findBusinessForInboundWebhook(
    to?: string,
  ): Promise<BusinessDocument | null> {
    const destinationNumber = this.toNonEmptyString(to);
    if (!destinationNumber) {
      return null;
    }

    return this.findBusinessByOwnedSmsNumber(destinationNumber);
  }

  private async findBusinessForStatusCallback(input: {
    to?: string;
    from?: string;
  }): Promise<BusinessDocument | null> {
    const destinationNumber = this.toNonEmptyString(input.to);
    if (destinationNumber) {
      const destinationBusiness =
        await this.findBusinessByOwnedSmsNumber(destinationNumber);
      if (destinationBusiness) {
        return destinationBusiness;
      }
    }

    const senderNumber = this.toNonEmptyString(input.from);
    if (senderNumber) {
      return this.findBusinessByOwnedSmsNumber(senderNumber);
    }

    return null;
  }

  private async findBusinessByOwnedSmsNumber(
    phoneNumber: string,
  ): Promise<BusinessDocument | null> {
    const phoneVariants = this.buildPhoneVariants(phoneNumber);
    if (phoneVariants.length === 0) {
      return null;
    }

    const channel = await this.businessChannelModel
      .findOne({
        provider: 'twilio',
        type: 'sms',
        status: 'active',
        phoneNumber: { $in: phoneVariants },
      })
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    if (!channel?.business) {
      return null;
    }

    if (channel?.business) {
      return this.businessModel.findById(channel.business).exec();
    }

    return this.businessModel
      .findOne({
        twilioMobileNumber: { $in: phoneVariants },
      })
      .exec();
  }

  private async sendSmsReplyUsingPreferredNumber(input: {
    traceId: string;
    businessId: Types.ObjectId;
    conversationId: Types.ObjectId;
    configuredFromNumber?: string;
    directFromNumber?: string;
    to: string;
    body: string;
  }): Promise<{
    message: { sid?: string; status?: string; cost?: number } | null;
    usedMessagingService: boolean;
  }> {
    const directFromNumber = this.toNonEmptyString(input.directFromNumber);
    const configuredFromNumber = this.toNonEmptyString(
      input.configuredFromNumber,
    );
    const effectiveFromNumber = directFromNumber || configuredFromNumber;

    if (!effectiveFromNumber) {
      throw new Error(
        'No direct sender number is available for this SMS conversation.',
      );
    }

    const directSendStartedAt = Date.now();
    this.logVerbose(
      `[SMS:${input.traceId}] Async step 3 direct send from=${this.maskPhoneNumber(effectiveFromNumber)} to=${this.maskPhoneNumber(input.to)}`,
    );
    this.emitConsoleLog(
      'log',
      `[SMS:${input.traceId}] Direct from-number send attempt`,
      {
        traceId: input.traceId,
        businessId: input.businessId.toString(),
        conversationId: input.conversationId.toString(),
        from: this.maskPhoneNumber(effectiveFromNumber),
        to: this.maskPhoneNumber(input.to),
        bodyLength: input.body.length,
      },
    );

    const result = await this.twilioService.sendSmsViaMainAccount(
      effectiveFromNumber,
      input.to,
      input.body,
    );
    this.logVerbose(
      `[SMS:${input.traceId}] Async step 3 direct send completed in ${Date.now() - directSendStartedAt}ms`,
    );
    return {
      message: result as { sid?: string; status?: string },
      usedMessagingService: false,
    };
  }

  private extractTwilioStatusCallbackPayload(
    payload: Record<string, unknown>,
  ): TwilioStatusCallbackPayload | null {
    const messageStatus = this.toNonEmptyString(payload.MessageStatus);
    if (!messageStatus) {
      return null;
    }

    const messageSid =
      this.toNonEmptyString(payload.MessageSid) ||
      this.toNonEmptyString(payload.SmsSid);
    if (!messageSid) {
      return null;
    }

    return {
      messageSid,
      status: messageStatus,
      errorCode: this.toNonEmptyString(payload.ErrorCode),
      cost: this.toTwilioCost(payload.Price),
    };
  }

  private async applyTwilioStatusCallback(
    payload: TwilioStatusCallbackPayload,
    traceId: string,
  ): Promise<void> {
    const existingMessage = await this.messageModel
      .findOne({ 'twilio.messageSid': payload.messageSid })
      .select('_id')
      .lean()
      .exec();

    if (!existingMessage?._id) {
      this.logVerbose(
        `[SMS:${traceId}] Status callback has no matching message for sid=${payload.messageSid}`,
      );
      this.emitConsoleLog(
        'warn',
        `[SMS:${traceId}] Status callback had no matching local message`,
        {
          traceId,
          messageSid: payload.messageSid,
          status: payload.status,
          errorCode: payload.errorCode,
        },
      );
      return;
    }

    const updateResult = await this.updateMessageTwilioState(
      existingMessage._id,
      {
        status: payload.status,
        cost: payload.cost,
      },
    );

    if (updateResult.matchedCount === 0) {
      return;
    }

    this.logVerbose(
      `[SMS:${traceId}] Updated message status sid=${payload.messageSid} -> ${payload.status}`,
    );
    this.emitConsoleLog(
      'log',
      `[SMS:${traceId}] Local message status updated from Twilio callback`,
      {
        traceId,
        messageSid: payload.messageSid,
        status: payload.status,
        errorCode: payload.errorCode,
        matchedCount: updateResult.matchedCount,
        modifiedCount: updateResult.modifiedCount,
      },
    );
  }

  private getMiraConversationService(): MiraConversationService | null {
    try {
      return this.moduleRef.get(MiraConversationService, { strict: false });
    } catch {
      return null;
    }
  }

  private getMiraCentralRuntimeService(): MiraCentralRuntimeService | null {
    try {
      return this.moduleRef.get(MiraCentralRuntimeService, { strict: false });
    } catch {
      return null;
    }
  }

  private getMiraDemoLimitService(): MiraDemoLimitService | null {
    try {
      return this.moduleRef.get(MiraDemoLimitService, { strict: false });
    } catch {
      return null;
    }
  }

  private async createImmediateOutboundMessage(input: {
    businessId: Types.ObjectId;
    conversationId: Types.ObjectId;
    content: string;
  }): Promise<void> {
    await this.messageModel.create({
      business: input.businessId,
      conversation: input.conversationId,
      direction: 'outbound',
      sender: {
        kind: 'ai',
        label: 'Mira',
      },
      content: input.content,
      twilio: {
        status: 'twiml',
      },
    });

    await this.conversationModel.updateOne(
      { _id: input.conversationId },
      {
        lastMessageAt: new Date(),
        lastMessagePreview: input.content.substring(0, 100),
      },
    );
  }

  private async updateMessageTwilioState(
    messageId: Types.ObjectId,
    patch: {
      messageSid?: string;
      status?: string;
      cost?: number;
    },
  ): Promise<{ matchedCount: number; modifiedCount: number }> {
    const existing = await this.messageModel
      .findById(messageId)
      .select('aiUsage twilio')
      .lean()
      .exec();

    if (!existing) {
      return { matchedCount: 0, modifiedCount: 0 };
    }

    const nextTwilio = {
      messageSid: patch.messageSid ?? existing.twilio?.messageSid,
      status: patch.status ?? existing.twilio?.status,
      cost: patch.cost ?? existing.twilio?.cost,
    };

    const set: Record<string, unknown> = {
      cost: buildMessageCostSummary({
        aiUsage: existing.aiUsage as MessageAiUsage | undefined,
        twilio: nextTwilio,
      }),
    };

    if (patch.messageSid !== undefined) {
      set['twilio.messageSid'] = patch.messageSid;
    }
    if (patch.status !== undefined) {
      set['twilio.status'] = patch.status;
    }
    if (patch.cost !== undefined) {
      set['twilio.cost'] = patch.cost;
    }

    const result = await this.messageModel
      .updateOne({ _id: messageId }, { $set: set })
      .exec();

    return {
      matchedCount: Number(result.matchedCount ?? 0),
      modifiedCount: Number(result.modifiedCount ?? 0),
    };
  }

  private buildTwimlMessageResponse(message: string): string {
    return `<Response><Message>${this.escapeXml(message)}</Message></Response>`;
  }

  private toTwilioCost(value: unknown): number | undefined {
    if (typeof value !== 'number' && typeof value !== 'string') {
      return undefined;
    }

    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      return undefined;
    }

    return Math.round((Math.abs(parsed) + Number.EPSILON) * 1000000) / 1000000;
  }

  private async resolveAiFallbackMessage(
    businessId: Types.ObjectId,
    reason: 'empty' | 'error',
  ): Promise<string> {
    const defaultMessage =
      reason === 'error'
        ? TwilioSmsWebhookController.DEFAULT_SMS_ERROR_FALLBACK
        : TwilioSmsWebhookController.DEFAULT_SMS_EMPTY_FALLBACK;
    try {
      const settings = await this.aiSettingsModel
        .findOne({ business: businessId })
        .select('fallbackMessage')
        .lean()
        .exec();
      const customFallback = settings?.fallbackMessage?.trim();
      return customFallback || defaultMessage;
    } catch (error) {
      this.logger.warn(
        '[SMS] Failed to resolve AI fallback message, using default',
        error,
      );
      return defaultMessage;
    }
  }

  private buildWebhookUrlCandidates(req: Request): string[] {
    const pathCandidates = [
      req.originalUrl,
      req.url,
      req.get('x-original-uri'),
      req.get('x-forwarded-uri'),
      req.get('x-rewrite-url'),
      '/api/v1/webhooks/twilio/sms',
      '/webhooks/twilio/sms',
    ]
      .map((value) => this.normalizeWebhookPathCandidate(value))
      .filter((value): value is string => !!value);

    const protoCandidates = [
      ...this.splitHeaderValues(req.get('x-forwarded-proto')),
      req.protocol?.trim(),
      'https',
      'http',
    ].filter((value): value is string => !!value);

    const hostCandidates = [
      ...this.splitHeaderValues(req.get('x-forwarded-host')),
      req.get('x-original-host')?.trim(),
      req.get('host')?.trim(),
    ]
      .map((value) => value?.trim())
      .filter((value): value is string => !!value);

    const configuredUrlCandidates = [
      process.env.TWILIO_SMS_WEBHOOK_URL?.trim(),
      process.env.PUBLIC_API_BASE_URL?.trim()
        ? `${process.env.PUBLIC_API_BASE_URL.trim().replace(/\/+$/, '')}/api/v1/webhooks/twilio/sms`
        : undefined,
      process.env.API_BASE_URL?.trim()
        ? `${process.env.API_BASE_URL.trim().replace(/\/+$/, '')}/api/v1/webhooks/twilio/sms`
        : undefined,
    ].filter((value): value is string => !!value);

    const set = new Set<string>();

    for (const configured of configuredUrlCandidates) {
      this.addWebhookUrlVariants(set, configured);
    }

    for (const proto of protoCandidates) {
      for (const host of hostCandidates) {
        for (const path of pathCandidates) {
          this.addWebhookUrlVariants(set, `${proto}://${host}${path}`);
        }
      }
    }

    return Array.from(set);
  }

  private splitHeaderValues(value?: string): string[] {
    return (value ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  private normalizeWebhookPathCandidate(value?: string): string | undefined {
    if (!value) {
      return undefined;
    }

    const trimmed = value.trim();
    if (!trimmed) {
      return undefined;
    }

    if (/^https?:\/\//i.test(trimmed)) {
      try {
        const parsed = new URL(trimmed);
        return `${parsed.pathname}${parsed.search}`;
      } catch {
        return undefined;
      }
    }

    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  }

  private addWebhookUrlVariants(target: Set<string>, rawUrl?: string): void {
    if (!rawUrl) {
      return;
    }

    const trimmed = rawUrl.trim();
    if (!trimmed) {
      return;
    }

    const normalized = trimmed.replace(/(?<!:)\/{2,}/g, '/');
    target.add(normalized);

    if (normalized.endsWith('/')) {
      target.add(normalized.replace(/\/+$/, ''));
      return;
    }

    target.add(`${normalized}/`);
  }

  private verifyMainAccountWebhookSignature(
    signature: string,
    url: string,
    params: Record<string, string>,
  ): boolean {
    const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();

    if (!authToken || !signature || !url) {
      return false;
    }

    try {
      return this.twilioService.verifyWebhookSignature(
        authToken,
        signature,
        url,
        params,
      );
    } catch (error) {
      this.logger.error('[SMS] Main webhook verification error', error);
    }

    return false;
  }

  private isMiraSystemSmsNumber(phone?: string): boolean {
    const normalizedPhone = this.normalizePhoneForComparison(phone);
    if (!normalizedPhone) {
      return false;
    }

    const centralNumber = this.normalizePhoneForComparison(
      process.env[MIRA_CENTRAL_SMS_NUMBER_ENV_KEY] ??
        MIRA_CENTRAL_DEFAULT_SMS_NUMBER,
    );
    return Boolean(centralNumber) && normalizedPhone === centralNumber;
  }

  private async isMiraManagedInboundSenderNumber(
    phone?: string,
  ): Promise<boolean> {
    const normalizedPhone = this.normalizePhoneForComparison(phone);
    if (!normalizedPhone) {
      return false;
    }

    if (
      this.getConfiguredInternalManagedSmsNumbers().includes(normalizedPhone)
    ) {
      return true;
    }

    const phoneVariants = Array.from(
      new Set(
        [phone, normalizedPhone, normalizedPhone ? `+${normalizedPhone}` : '']
          .map((value) => this.toNonEmptyString(value))
          .filter((value): value is string => !!value),
      ),
    );

    if (phoneVariants.length === 0) {
      return false;
    }

    const [channelExists, businessExists] = await Promise.all([
      this.businessChannelModel.exists({
        provider: 'twilio',
        type: 'sms',
        status: 'active',
        phoneNumber: { $in: phoneVariants },
      }),
      this.businessModel.exists({
        twilioMobileNumber: { $in: phoneVariants },
      }),
    ]);

    return Boolean(channelExists || businessExists);
  }

  private getConfiguredInternalManagedSmsNumbers(): string[] {
    return [
      process.env[MIRA_CENTRAL_SMS_NUMBER_ENV_KEY],
      MIRA_CENTRAL_DEFAULT_SMS_NUMBER,
    ]
      .join(',')
      .split(',')
      .map((value) => this.normalizePhoneForComparison(value))
      .filter((value): value is string => !!value);
  }

  private normalizePhoneForComparison(phone?: string): string {
    return (phone ?? '').replace(/\D/g, '');
  }

  private buildPhoneVariants(phone?: string): string[] {
    const original = this.toNonEmptyString(phone);
    const normalized = this.normalizePhoneForComparison(phone);
    return Array.from(
      new Set(
        [
          original,
          normalized,
          normalized ? `+${normalized}` : undefined,
        ].filter((value): value is string => !!value),
      ),
    );
  }

  private logIncomingRequestDebug(
    req: Request,
    payload: { From?: string; To?: string; Body?: string; MessageSid?: string },
    traceId: string,
  ): void {
    const meta = {
      method: req.method,
      originalUrl: req.originalUrl || req.url,
      protocol: req.protocol,
      host: req.get('host'),
      forwardedProto: req.get('x-forwarded-proto'),
      forwardedHost: req.get('x-forwarded-host'),
      ip: req.ip,
      userAgent: req.get('user-agent'),
      contentType: req.get('content-type'),
      hasTwilioSignature: !!req.get('X-Twilio-Signature'),
      bodyKeys: Object.keys((req.body ?? {}) as Record<string, unknown>),
      from: this.maskPhoneNumber(payload.From),
      to: this.maskPhoneNumber(payload.To),
      sid: payload.MessageSid,
      bodyLength: payload.Body?.length ?? 0,
      bodyPreview: this.safePreview(payload.Body),
    };

    this.logVerbose(
      `[SMS:${traceId}] Incoming webhook meta ${JSON.stringify(meta)}`,
    );
  }

  private getAICostService(): AICostService | null {
    try {
      return this.moduleRef.get(AICostService, { strict: false });
    } catch {
      return null;
    }
  }

  private logVerbose(message: string): void {
    this.logger.debug(message);
  }

  private safePreview(value?: string, max = 80): string {
    if (!value) return '';
    const compact = value.replace(/\s+/g, ' ').trim();
    return compact.length > max ? `${compact.slice(0, max)}...` : compact;
  }

  private escapeXml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  private maskPhoneNumber(phone?: string): string {
    if (!phone) return '';
    const digits = phone.replace(/\D/g, '');
    if (digits.length <= 4) return phone;
    // const last4 = digits.slice(-4);
    return `***${digits}`;
  }

  private toNonEmptyString(value: unknown): string | undefined {
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
  }

  private describeError(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    if (typeof error === 'string') {
      return error;
    }

    if (error && typeof error === 'object') {
      const maybeError = error as {
        message?: unknown;
        code?: unknown;
        status?: unknown;
        moreInfo?: unknown;
      };
      const parts = [
        typeof maybeError.message === 'string' ? maybeError.message : undefined,
        maybeError.code !== undefined
          ? `code=${String(maybeError.code)}`
          : undefined,
        maybeError.status !== undefined
          ? `status=${String(maybeError.status)}`
          : undefined,
        typeof maybeError.moreInfo === 'string'
          ? `moreInfo=${maybeError.moreInfo}`
          : undefined,
      ].filter(Boolean);

      if (parts.length > 0) {
        return parts.join(' ');
      }
    }

    return 'Unknown error';
  }

  private serializeError(error: unknown): Record<string, unknown> | string {
    if (error instanceof Error) {
      const typedError = error as Error & {
        code?: number | string;
        status?: number | string;
        moreInfo?: string;
      };
      return {
        name: error.name,
        message: error.message,
        stack: error.stack,
        code: typedError.code,
        status: typedError.status,
        moreInfo: typedError.moreInfo,
      };
    }

    if (typeof error === 'string') {
      return error;
    }

    if (error && typeof error === 'object') {
      const maybeError = error as {
        name?: unknown;
        message?: unknown;
        code?: unknown;
        status?: unknown;
        moreInfo?: unknown;
        stack?: unknown;
      };
      return {
        name:
          typeof maybeError.name === 'string'
            ? maybeError.name
            : 'UnknownError',
        message:
          typeof maybeError.message === 'string'
            ? maybeError.message
            : undefined,
        code: maybeError.code,
        status: maybeError.status,
        moreInfo:
          typeof maybeError.moreInfo === 'string'
            ? maybeError.moreInfo
            : undefined,
        stack:
          typeof maybeError.stack === 'string' ? maybeError.stack : undefined,
      };
    }

    return String(error);
  }

  private emitConsoleLog(
    _level: 'log' | 'warn' | 'error',
    message: string,
    details?: Record<string, unknown>,
  ): void {
    const formattedMessage = details
      ? `${message} ${JSON.stringify(details)}`
      : message;
    // Keep structured trace data available without duplicating primary warn/error logs.
    this.logger.debug(formattedMessage);
  }

  private maskSecret(value?: string): string | undefined {
    if (!value) {
      return value;
    }

    if (value.length <= 8) {
      return value;
    }

    return `${value.slice(0, 4)}...${value.slice(-4)}`;
  }

  private isTwilioPendingStatus(status?: string): boolean {
    if (!status) return false;
    return ['accepted', 'queued', 'sending', 'scheduled'].includes(status);
  }

  private isTwilioFailureStatus(status?: string): boolean {
    if (!status) return false;
    return ['failed', 'undelivered', 'canceled'].includes(status);
  }
}
