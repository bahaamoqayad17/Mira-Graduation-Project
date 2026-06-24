import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Delete,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { BusinessesService } from './businesses.service';
import { CreateBusinessDto } from './dto/create-business.dto';
import { UpdateBusinessDto } from './dto/update-business.dto';
import { BusinessResponseDto } from './dto/business-response.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { MemberRolesGuard } from '../../auth/guards/member-roles.guard';
import { MemberRoles } from '../../auth/decorators/member-roles.decorator';
import { GetUser } from '../../auth/decorators/get-user.decorator';
import { GetBusinessId } from './decorators/get-business-id.decorator';
import type { UserDocument } from '../users/schemas/user.schema';
import { Types } from 'mongoose';

@ApiTags('Businesses')
@Controller('businesses')
@UseGuards(JwtAuthGuard, MemberRolesGuard)
@ApiBearerAuth()
export class BusinessesController {
  constructor(private readonly businessesService: BusinessesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new business' })
  @ApiResponse({ status: 201, type: BusinessResponseDto })
  create(
    @Body() createBusinessDto: CreateBusinessDto,
    @GetUser() user: UserDocument,
  ) {
    return this.businessesService.create(createBusinessDto, user);
  }

  @Get()
  @ApiOperation({ summary: 'Get all businesses' })
  @ApiResponse({ status: 200, type: [BusinessResponseDto] })
  findAll() {
    return this.businessesService.findAll();
  }

  @Get('info')
  @ApiOperation({ summary: 'Get business information' })
  @ApiResponse({ status: 200, type: BusinessResponseDto })
  @ApiResponse({ status: 404, description: 'Business not found' })
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Business ID',
    required: true,
  })
  findOne(@GetBusinessId() businessId: Types.ObjectId) {
    return this.businessesService.findOne(businessId);
  }

  @Patch()
  @MemberRoles('admin', 'owner', 'manager')
  @ApiOperation({ summary: 'Update business data' })
  @ApiResponse({ status: 200, type: BusinessResponseDto })
  @ApiResponse({ status: 404, description: 'Business not found' })
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Business ID',
    required: true,
  })
  update(
    @GetBusinessId() businessId: Types.ObjectId,
    @Body() updateBusinessDto: UpdateBusinessDto,
  ) {
    return this.businessesService.update(businessId, updateBusinessDto);
  }

  @Delete()
  @MemberRoles('admin', 'owner')
  @ApiOperation({ summary: 'Delete a business' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404, description: 'Business not found' })
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Business ID',
    required: true,
  })
  remove(@GetBusinessId() businessId: Types.ObjectId) {
    return this.businessesService.remove(businessId);
  }
}
