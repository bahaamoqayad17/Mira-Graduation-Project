import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { BusinessesModule } from './modules/businesses/businesses.module';
import { CustomersModule } from './modules/customers/customers.module';
import { ServicesModule } from './modules/services/services.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { ConversationsModule } from './modules/conversations/conversations.module';
import { MessagesModule } from './modules/messages/messages.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { AdminModule } from './modules/admin/admin.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { SupportTicketsModule } from './modules/support-tickets/support-tickets.module';
import { ProviderModule } from './modules/provider/provider.module';
import { AIModule } from './modules/ai/ai.module';
import { VectorStyleModule } from './modules/ai/vector-style/vector-style.module';
import { SharedModule } from './shared/shared.module';
import { ScheduleModule } from '@nestjs/schedule';
import integrationsConfig from './config/integrations.config';
import { RequestContextMiddleware } from './shared/middleware/request-context.middleware';
import { OpenwaModule } from './integrations/openwa/openwa.module';
// import configuration from './config/configuration.config';

const appEnv = process.env.APP_ENV?.trim();
const nodeEnv = process.env.NODE_ENV?.trim() || 'development';
const isProduction = nodeEnv === 'production';
const envFilePath = appEnv
  ? [`.env.${appEnv}`, `.env.${nodeEnv}`, '.env']
  : [`.env.${nodeEnv}`, '.env'];

function parseBoolean(value?: string): boolean | undefined {
  if (!value) {
    return undefined;
  }

  const normalized = value.trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) {
    return true;
  }
  if (['0', 'false', 'no', 'off'].includes(normalized)) {
    return false;
  }

  return undefined;
}

const prettyLogsFlag = parseBoolean(process.env.LOG_PRETTY);
const usePrettyLogs = prettyLogsFlag ?? !isProduction;
const logLevel =
  process.env.LOG_LEVEL?.trim() || (isProduction ? 'info' : 'debug');

@Module({
  imports: [
    // Config Module - must be first
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath,
      load: [integrationsConfig],
    }),
    // Logger Module (Pino)
    LoggerModule.forRootAsync({
      useFactory: () => ({
        pinoHttp: {
          level: logLevel,
          transport: usePrettyLogs
            ? {
                target: 'pino-pretty',
                options: {
                  colorize: true,
                  singleLine: false,
                  translateTime: 'SYS:standard',
                  ignore: 'pid,hostname',
                },
              }
            : undefined,
          serializers: {
            req: (req: any) => ({
              id: req.id,
              method: req.method,
              url: req.url,
              query: req.query,
            }),
            res: (res: any) => ({
              statusCode: res.statusCode,
            }),
          },
        },
      }),
    }),
    // Rate Limiter
    ThrottlerModule.forRootAsync({
      useFactory: () => ({
        throttlers: [
          {
            ttl: 60000, // Time window in milliseconds (60 seconds)
            limit: 200, // Maximum number of requests per window
          },
        ],
      }),
    }),
    // Schedule Module for cron jobs
    ScheduleModule.forRoot(),
    DatabaseModule,
    HealthModule,
    // Feature Modules
    UsersModule,
    BusinessesModule,
    CustomersModule,
    ServicesModule,
    BookingsModule,
    PaymentsModule,
    ConversationsModule,
    MessagesModule,
    NotificationsModule,
    DashboardModule,
    AdminModule,
    CategoriesModule,
    FeedbackModule,
    SupportTicketsModule,
    ProviderModule,
    AIModule,
    VectorStyleModule,
    OpenwaModule,
    SharedModule,
    // Auth Module (depends on UsersModule)
    AuthModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    RequestContextMiddleware,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestContextMiddleware).forRoutes('*');
  }
}
