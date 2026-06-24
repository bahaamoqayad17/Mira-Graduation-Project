import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { AIService } from './ai.service';
import { CreateKnowledgeBaseItemDto } from './dto/create-knowledge-base-item.dto';
import { UpdateKnowledgeBaseItemDto } from './dto/update-knowledge-base-item.dto';
import { KnowledgeBaseItemResponseDto } from './dto/knowledge-base-item-response.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { MemberRolesGuard } from '../../auth/guards/member-roles.guard';
import { MemberRoles } from '../../auth/decorators/member-roles.decorator';
import { GetBusinessId } from '../businesses/decorators/get-business-id.decorator';
import { Types } from 'mongoose';

@ApiTags('AI / Knowledge Base')
@Controller('knowledge-base')
@UseGuards(JwtAuthGuard, MemberRolesGuard)
@ApiBearerAuth()
export class AIController {
  constructor(private readonly aiService: AIService) {}

  @Post()
  @MemberRoles('admin', 'owner', 'manager')
  @ApiOperation({ summary: 'Create a new knowledge base item' })
  @ApiResponse({ status: 201, type: KnowledgeBaseItemResponseDto })
  create(
    @Body() createDto: CreateKnowledgeBaseItemDto,
    @GetBusinessId() businessId: Types.ObjectId,
  ) {
    return this.aiService.create(createDto, businessId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all knowledge base items' })
  @ApiQuery({ name: 'businessId', required: false })
  @ApiQuery({
    name: 'type',
    required: false,
    enum: ['faq', 'policy', 'service_info', 'custom'],
  })
  @ApiResponse({ status: 200, type: [KnowledgeBaseItemResponseDto] })
  findAll(@GetBusinessId() businessId: Types.ObjectId) {
    return this.aiService.findAll(businessId);
  }

  @Patch(':id')
  @MemberRoles('admin', 'owner', 'manager')
  @ApiOperation({ summary: 'Update a knowledge base item' })
  @ApiResponse({ status: 200, type: KnowledgeBaseItemResponseDto })
  @ApiResponse({ status: 404, description: 'Knowledge base item not found' })
  update(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
    @Body() updateDto: UpdateKnowledgeBaseItemDto,
  ) {
    return this.aiService.update(businessId, id, updateDto);
  }

  @Patch(':id/toggle')
  @MemberRoles('admin', 'owner', 'manager')
  @ApiOperation({ summary: 'Toggle a knowledge base item active status' })
  @ApiResponse({ status: 200, type: KnowledgeBaseItemResponseDto })
  @ApiResponse({ status: 404, description: 'Knowledge base item not found' })
  toggle(@GetBusinessId() businessId: Types.ObjectId, @Param('id') id: string) {
    return this.aiService.toggle(businessId, id);
  }

  @Delete(':id')
  @MemberRoles('admin', 'owner')
  @ApiOperation({ summary: 'Delete a knowledge base item' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404, description: 'Knowledge base item not found' })
  remove(@GetBusinessId() businessId: Types.ObjectId, @Param('id') id: string) {
    return this.aiService.remove(businessId, id);
  }
}
