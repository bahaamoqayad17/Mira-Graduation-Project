import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { Types } from 'mongoose';
import { VectorStyleService } from './vector-style.service';
import { PreferredResponseDto } from './dto/preferred-response.dto';
import { UpdateMessageDto } from './dto/update-message.dto';
import { GetAllVectorMessagesResponseDto } from './dto/vector-message-response.dto';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { MemberRolesGuard } from '../../../auth/guards/member-roles.guard';
import { MemberRoles } from '../../../auth/decorators/member-roles.decorator';
import { GetBusinessId } from '../../../modules/businesses/decorators/get-business-id.decorator';

@ApiTags('AI / Voice')
@Controller('businesses/ai')
@UseGuards(JwtAuthGuard, MemberRolesGuard)
@ApiBearerAuth()
@ApiHeader({
  name: 'X-Business-ID',
  description: 'Business ID (MongoDB ObjectId). Required.',
  required: true,
})
export class AIVoiceController {
  constructor(private readonly vectorStyleService: VectorStyleService) {}

  @Get('messages')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Get all vector DB messages for the business',
    description:
      'Returns all preferred responses and imported messages stored in the vector DB for this business (training examples).',
  })
  @ApiResponse({
    status: 200,
    type: GetAllVectorMessagesResponseDto,
    description: 'List of all messages (preferred + import) for the business',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid or missing X-Business-ID',
  })
  async getAllMessages(
    @GetBusinessId() businessId: Types.ObjectId,
  ): Promise<GetAllVectorMessagesResponseDto> {
    const messages = await this.vectorStyleService.getAllMessages(businessId);
    return { messages };
  }

  @Post('messages')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Add a new message (training / preferred)',
    description:
      'Add one message to the vector DB. Same shape as preferred response: userMessage, preferredResponse, optional originalResponse.',
  })
  @ApiResponse({
    status: 201,
    description: 'Message added; returns { id }',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input or missing X-Business-ID',
  })
  async addMessage(
    @GetBusinessId() businessId: Types.ObjectId,
    @Body() dto: PreferredResponseDto,
  ): Promise<{ id: string }> {
    return this.vectorStyleService.addMessage(businessId, {
      userMessage: dto.userMessage ?? '',
      originalResponse: dto.originalResponse ?? '',
      preferredResponse: dto.preferredResponse,
    });
  }

  @Patch('messages/:id')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Update an existing message',
    description:
      'Update a message by id. Re-embeds and upserts. All body fields are optional.',
  })
  @ApiResponse({ status: 200, description: 'Message updated' })
  @ApiResponse({ status: 404, description: 'Message not found' })
  @ApiResponse({ status: 400, description: 'Invalid input or X-Business-ID' })
  async updateMessage(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
    @Body() dto: UpdateMessageDto,
  ): Promise<void> {
    await this.vectorStyleService.updateMessage(businessId, id, {
      userMessage: dto.userMessage,
      originalResponse: dto.originalResponse,
      preferredResponse: dto.preferredResponse,
    });
  }

  @Delete('messages/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Delete a message',
    description:
      'Delete a message by id. Only deletes if it belongs to the business.',
  })
  @ApiResponse({ status: 204, description: 'Message deleted' })
  @ApiResponse({ status: 404, description: 'Message not found' })
  @ApiResponse({ status: 400, description: 'Invalid X-Business-ID' })
  async deleteMessage(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
  ): Promise<void> {
    await this.vectorStyleService.deleteMessage(businessId, id);
  }

  @Post('preferred-response')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Submit preferred response (correction)',
    description:
      'When the business owner does not like an AI response, they can submit the preferred/correct reply. It is stored in the vector DB and used to style future replies.',
  })
  @ApiResponse({
    status: 201,
    description: 'Preferred response stored; returns { id }',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input or missing X-Business-ID',
  })
  async preferredResponse(
    @GetBusinessId() businessId: Types.ObjectId,
    @Body() dto: PreferredResponseDto,
  ): Promise<{ id: string }> {
    return this.vectorStyleService.ingestPreferred(businessId, {
      userMessage: dto.userMessage ?? '',
      originalResponse: dto.originalResponse ?? '',
      preferredResponse: dto.preferredResponse,
    });
  }
}
