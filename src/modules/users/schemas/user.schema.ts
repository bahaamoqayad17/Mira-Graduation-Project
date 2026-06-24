import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as bcrypt from 'bcryptjs';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: [true, 'Please provide your name'] })
  name: string;

  @Prop({ required: [true, 'Please provide your mobile number'] })
  mobile_number: string;

  @Prop({
    required: [true, 'Please provide your email'],
    unique: true,
    lowercase: true,
    validate: {
      validator: function (email: string) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      },
      message: 'Please provide a valid email',
    },
  })
  email: string;

  @Prop({
    enum: ['admin', 'user', 'provider', 'owner'],
    default: 'user',
  })
  role: string;

  @Prop()
  bio: string;

  @Prop()
  avatar: string;

  @Prop({
    required: [true, 'Please provide a password'],
    minlength: 8,
    select: false,
  })
  password: string;

  @Prop({ default: false })
  isEmailVerified: boolean;

  @Prop({
    enum: ['active', 'disabled'],
    default: 'active',
  })
  status: string;

  @Prop()
  lastLogin?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Pre-save hook to hash password
UserSchema.pre('save', async function (this: UserDocument) {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// Method to compare password
UserSchema.methods.correctPassword = async function (
  candidatePassword: string,
  userPassword: string,
): Promise<boolean> {
  return await bcrypt.compare(candidatePassword, userPassword);
};
