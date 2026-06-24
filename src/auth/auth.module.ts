import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { LocalStrategy } from './strategies/local.strategy';
import { MemberRolesGuard } from './guards/member-roles.guard';
import { UsersModule } from '../modules/users/users.module';
import { BusinessesModule } from '../modules/businesses/businesses.module';
import { Member, MemberSchema } from '../modules/users/schemas/member.schema';
import {
  Business,
  BusinessSchema,
} from '../modules/businesses/schemas/business.schema';

@Module({
  imports: [
    UsersModule, // Import UsersModule to get access to User model
    forwardRef(() => BusinessesModule), // Use forwardRef to break circular dependency
    MongooseModule.forFeature([
      { name: Member.name, schema: MemberSchema },
      { name: Business.name, schema: BusinessSchema },
    ]),
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET') || 'your-secret-key',
        signOptions: {
          expiresIn: (configService.get<string>('JWT_EXPIRES_IN') ||
            '7d') as any,
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, LocalStrategy, MemberRolesGuard],
  exports: [AuthService, MemberRolesGuard],
})
export class AuthModule {}
