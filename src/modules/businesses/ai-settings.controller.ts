import { Controller, Get, Patch, Body, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { Types } from 'mongoose';
import { BusinessesService } from './businesses.service';
import { AISettingsResponseDto } from './dto/ai-settings-response.dto';
import { UpdateAISettingsDto } from './dto/update-ai-settings.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { MemberRolesGuard } from '../../auth/guards/member-roles.guard';
import { MemberRoles } from '../../auth/decorators/member-roles.decorator';
import { GetBusinessId } from './decorators/get-business-id.decorator';
import { AISettingsDocument } from './schemas/ai-settings.schema';

type AISettingsWithTimestamps = AISettingsDocument & {
  createdAt?: Date;
  updatedAt?: Date;
};

function toResponseDto(doc: AISettingsWithTimestamps): AISettingsResponseDto {
  return {
    id: doc._id.toString(),
    tone: doc.tone,
    responseLength: doc.responseLength,
    useEmojis: doc.useEmojis,
    alwaysGreetByName: doc.alwaysGreetByName,
    greetingMessage: doc.greetingMessage,
    fallbackMessage: doc.fallbackMessage,
    customPrompt: doc.customPrompt,
    askForPaymentBeforeConfirm: doc.askForPaymentBeforeConfirm,
    createdAt: doc.createdAt?.toISOString(),
    updatedAt: doc.updatedAt?.toISOString(),
  };
}

@ApiTags('AI Settings')
@Controller('businesses/ai/settings')
@UseGuards(JwtAuthGuard, MemberRolesGuard)
@ApiBearerAuth()
@ApiHeader({
  name: 'X-Business-ID',
  description: 'Business ID (MongoDB ObjectId). Required.',
  required: true,
})
export class AISettingsController {
  constructor(private readonly businessesService: BusinessesService) {}

  @Get()
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Get or create AI settings',
    description:
      'Returns AI settings for the business. Creates with defaults if none exist (one per business). Requires X-Business-ID header.',
  })
  @ApiResponse({
    status: 200,
    type: AISettingsResponseDto,
    description: 'AI settings (existing or newly created)',
  })
  @ApiResponse({ status: 400, description: 'Invalid or missing X-Business-ID' })
  async getOrCreate(
    @GetBusinessId() businessId: Types.ObjectId,
  ): Promise<AISettingsResponseDto> {
    const settings =
      await this.businessesService.getOrCreateAISettings(businessId);
    return toResponseDto(settings);
  }

  @Patch()
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Update AI settings',
    description:
      'Partially update AI settings for the business. Creates settings first if none exist. Requires X-Business-ID header.',
  })
  @ApiResponse({
    status: 200,
    type: AISettingsResponseDto,
    description: 'Updated AI settings',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input or missing X-Business-ID',
  })
  async update(
    @GetBusinessId() businessId: Types.ObjectId,
    @Body() dto: UpdateAISettingsDto,
  ): Promise<AISettingsResponseDto> {
    const settings = await this.businessesService.updateAISettings(
      businessId,
      dto,
    );
    return toResponseDto(settings);
  }
}
