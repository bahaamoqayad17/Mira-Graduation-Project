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
import { PayoutsService } from './payouts.service';
import { CreatePayoutDto } from './dto/create-payout.dto';
import { UpdatePayoutDto } from './dto/update-payout.dto';
import { PayoutResponseDto } from './dto/payout-response.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { GetUser } from '../../auth/decorators/get-user.decorator';

@ApiTags('Payouts')
@Controller('payouts')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class PayoutsController {
  constructor(private readonly payoutsService: PayoutsService) {}

  @Post()
  @Roles('admin', 'owner')
  @ApiOperation({ summary: 'Create a new payout' })
  @ApiResponse({ status: 201, type: PayoutResponseDto })
  create(@Body() createPayoutDto: CreatePayoutDto, @GetUser() user: any) {
    const businessId = user.business?._id || user.business;
    return this.payoutsService.create(createPayoutDto, businessId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all payouts' })
  @ApiQuery({ name: 'businessId', required: false })
  @ApiResponse({ status: 200, type: [PayoutResponseDto] })
  findAll(@Query('businessId') businessId?: string) {
    return this.payoutsService.findAll(businessId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a payout by ID' })
  @ApiResponse({ status: 200, type: PayoutResponseDto })
  @ApiResponse({ status: 404, description: 'Payout not found' })
  findOne(@Param('id') id: string) {
    return this.payoutsService.findOne(id);
  }

  @Patch(':id')
  @Roles('admin', 'owner')
  @ApiOperation({ summary: 'Update a payout' })
  @ApiResponse({ status: 200, type: PayoutResponseDto })
  @ApiResponse({ status: 404, description: 'Payout not found' })
  update(@Param('id') id: string, @Body() updatePayoutDto: UpdatePayoutDto) {
    return this.payoutsService.update(id, updatePayoutDto);
  }

  @Delete(':id')
  @Roles('admin', 'owner')
  @ApiOperation({ summary: 'Delete a payout' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404, description: 'Payout not found' })
  remove(@Param('id') id: string) {
    return this.payoutsService.remove(id);
  }
}
