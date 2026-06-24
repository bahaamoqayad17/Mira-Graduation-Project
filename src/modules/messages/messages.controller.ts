import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { UpdateMessageDto } from './dto/update-message.dto';
import { MessageResponseDto } from './dto/message-response.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { GetUser } from '../../auth/decorators/get-user.decorator';
import { Types } from 'mongoose';

@ApiTags('Messages')
@Controller('messages')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  @Roles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({ summary: 'Create a new message' })
  @ApiResponse({ status: 201, type: MessageResponseDto })
  create(@Body() createMessageDto: CreateMessageDto, @GetUser() user: any) {
    const businessId = user.business?._id || user.business;
    return this.messagesService.create(createMessageDto, businessId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all messages' })
  @ApiQuery({ name: 'conversationId', required: false })
  @ApiResponse({ status: 200, type: [MessageResponseDto] })
  findAll(@Query('conversationId') conversationId?: Types.ObjectId) {
    return this.messagesService.findAll(conversationId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a message by ID' })
  @ApiResponse({ status: 200, type: MessageResponseDto })
  @ApiResponse({ status: 404, description: 'Message not found' })
  findOne(@Param('id') id: string) {
    return this.messagesService.findOne(id);
  }

  @Patch(':id')
  @Roles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({ summary: 'Update a message' })
  @ApiResponse({ status: 200, type: MessageResponseDto })
  @ApiResponse({ status: 404, description: 'Message not found' })
  update(@Param('id') id: string, @Body() updateMessageDto: UpdateMessageDto) {
    return this.messagesService.update(id, updateMessageDto);
  }

  @Delete(':id')
  @Roles('admin', 'owner')
  @ApiOperation({ summary: 'Delete a message' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404, description: 'Message not found' })
  remove(@Param('id') id: string) {
    return this.messagesService.remove(id);
  }
}
