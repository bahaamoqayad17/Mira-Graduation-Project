import { IsString, IsOptional, IsBoolean, IsArray } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCustomerDto {
  @ApiProperty({ example: 'John Doe' })
  @IsString()
  name: string;

  @ApiProperty({ example: '+1234567890' })
  @IsString()
  mobile_number: string;

  @ApiProperty({ example: 'john@example.com', required: false })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  vip?: boolean;

  @ApiProperty({ type: [String], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiProperty({ type: [String], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferences?: string[];

  @ApiProperty({
    description: 'Learned: tone (friendly, formal, direct)',
    required: false,
  })
  @IsOptional()
  @IsString()
  tone?: string;

  @ApiProperty({
    description: 'Learned: preferred time window',
    required: false,
  })
  @IsOptional()
  @IsString()
  preferredTimeWindow?: string;

  @ApiProperty({ description: 'Learned: preferred service', required: false })
  @IsOptional()
  @IsString()
  preferredService?: string;

  @ApiProperty({ description: 'Learned: preferred staff', required: false })
  @IsOptional()
  @IsString()
  preferredStaff?: string;

  @ApiProperty({
    description: 'Learned: preferred contact method (sms, call, email)',
    required: false,
  })
  @IsOptional()
  @IsString()
  preferredContactMethod?: string;

  @ApiProperty({
    description: 'Learned: communication style (brief, balanced, detailed)',
    required: false,
  })
  @IsOptional()
  @IsString()
  communicationStyle?: string;

  @ApiProperty({
    description:
      'Learned: booking lead time (same_day, few_days, weekly, flexible)',
    required: false,
  })
  @IsOptional()
  @IsString()
  bookingLeadTime?: string;

  @ApiProperty({
    description: 'Learned: budget preference (budget, balanced, premium)',
    required: false,
  })
  @IsOptional()
  @IsString()
  budgetPreference?: string;

  @ApiProperty({
    type: [String],
    description: 'Learned: preferred days of week',
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredDays?: string[];

  @ApiProperty({
    type: [String],
    description: 'Learned: visit goals or occasions',
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  visitGoals?: string[];

  @ApiProperty({
    type: [String],
    description: 'Learned: constraints or things to avoid',
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  avoidNotes?: string[];

  @ApiProperty({
    type: [String],
    description: 'Learned: inferred needs/goals',
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  inferredNeeds?: string[];

  @ApiProperty({
    type: [String],
    description: 'Learned: pain points',
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  painPoints?: string[];

  @ApiProperty({
    type: [String],
    description: 'Learned: objections/blockers',
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  objections?: string[];

  @ApiProperty({
    type: [String],
    description: 'Learned: decision drivers',
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  decisionDrivers?: string[];

  @ApiProperty({
    description: 'Learned: engagement level (low, medium, high)',
    required: false,
  })
  @IsOptional()
  @IsString()
  engagementLevel?: string;

  @ApiProperty({
    type: [String],
    description: 'Learned: notes from interactions',
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  memoryNotes?: string[];
}
