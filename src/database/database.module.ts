import { Module, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule, InjectConnection } from '@nestjs/mongoose';
import { Connection, ConnectionStates } from 'mongoose';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.getOrThrow<string>('DATABASE_URL'),
      }),
    }),
  ],
})
export class DatabaseModule implements OnModuleInit {
  private readonly logger = new Logger('MongoDB');

  constructor(@InjectConnection() private connection: Connection) {}

  onModuleInit() {
    this.setupConnectionLogging();
  }

  private setupConnectionLogging() {
    // Log initial connection attempt
    this.logger.log('Attempting to connect to MongoDB...');

    // Connection successful
    this.connection.on('connected', () => {
      this.logger.log('MongoDB connected successfully');
    });

    // Connection error
    this.connection.on('error', (err: Error) => {
      this.logger.error(`MongoDB connection error: ${err.message}`, err.stack);
    });

    // Connection disconnected
    this.connection.on('disconnected', () => {
      this.logger.warn('MongoDB disconnected');
    });

    // Connection reconnected
    this.connection.on('reconnected', () => {
      this.logger.log('MongoDB reconnected');
    });

    // Check if already connected
    if (this.connection.readyState === ConnectionStates.connected) {
      this.logger.log('MongoDB already connected');
    }
  }
}
