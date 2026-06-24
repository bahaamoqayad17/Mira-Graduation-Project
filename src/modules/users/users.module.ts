import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from './schemas/user.schema';
import { Member, MemberSchema } from './schemas/member.schema';
import {
  StaffAvailability,
  StaffAvailabilitySchema,
} from './schemas/staff-availability.schema';
import {
  StaffTimeOff,
  StaffTimeOffSchema,
} from './schemas/staff-time-off.schema';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Member.name, schema: MemberSchema },
      { name: StaffAvailability.name, schema: StaffAvailabilitySchema },
      { name: StaffTimeOff.name, schema: StaffTimeOffSchema },
    ]),
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService, MongooseModule], // Export so other modules can use User model
})
export class UsersModule {}
