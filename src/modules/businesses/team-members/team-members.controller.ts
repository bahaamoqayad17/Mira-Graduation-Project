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
  ApiHeader,
} from '@nestjs/swagger';
import { Types } from 'mongoose';
import { TeamMembersService } from './team-members.service';
import { CreateTeamMemberDto } from '../dto/create-team-member.dto';
import { UpdateTeamMemberDto } from '../dto/update-team-member.dto';
import { UpdateAvailabilityDto } from '../dto/update-availability.dto';
import { TeamMemberResponseDto } from '../dto/team-member-response.dto';
import { TeamMemberDetailResponseDto } from '../dto/team-member-detail-response.dto';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { MemberRolesGuard } from '../../../auth/guards/member-roles.guard';
import { MemberRoles } from '../../../auth/decorators/member-roles.decorator';
import { GetBusinessId } from '../decorators/get-business-id.decorator';

@ApiTags('Team Members')
@Controller('team-members')
@UseGuards(JwtAuthGuard, MemberRolesGuard)
@ApiBearerAuth()
@ApiHeader({
  name: 'X-Business-ID',
  description: 'Business ID',
  required: true,
})
export class TeamMembersController {
  constructor(private readonly teamMembersService: TeamMembersService) {}

  @Post()
  @MemberRoles('admin', 'owner', 'manager')
  @ApiOperation({
    summary: 'Create a team member',
    description:
      'Creates a new user (default password: 123456789) and adds them as a member of the business.',
  })
  @ApiResponse({ status: 201, type: TeamMemberResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiResponse({ status: 409, description: 'Email already in use' })
  create(
    @GetBusinessId() businessId: Types.ObjectId,
    @Body() createTeamMemberDto: CreateTeamMemberDto,
  ) {
    return this.teamMembersService.create(businessId, createTeamMemberDto);
  }

  @Get()
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({ summary: 'List all team members for the business' })
  @ApiResponse({ status: 200, type: [TeamMemberResponseDto] })
  findAll(@GetBusinessId() businessId: Types.ObjectId) {
    return this.teamMembersService.findAll(businessId);
  }

  @Get(':id')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Get a team member by ID',
    description:
      'Returns team member with total bookings, total revenue, working schedule, and most used services.',
  })
  @ApiResponse({ status: 200, type: TeamMemberDetailResponseDto })
  @ApiResponse({ status: 404, description: 'Team member not found' })
  findOne(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
  ) {
    return this.teamMembersService.findOne(businessId, id);
  }

  @Patch(':id')
  @MemberRoles('admin', 'owner', 'manager')
  @ApiOperation({ summary: 'Update a team member' })
  @ApiResponse({ status: 200, type: TeamMemberDetailResponseDto })
  @ApiResponse({ status: 404, description: 'Team member not found' })
  @ApiResponse({ status: 409, description: 'Email already in use' })
  update(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
    @Body() updateTeamMemberDto: UpdateTeamMemberDto,
  ) {
    return this.teamMembersService.update(businessId, id, updateTeamMemberDto);
  }

  @Delete(':id')
  @MemberRoles('admin', 'owner', 'manager')
  @ApiOperation({
    summary: 'Remove a team member',
    description:
      'Removes the member from the business and deletes the associated user and their availability.',
  })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404, description: 'Team member not found' })
  remove(@GetBusinessId() businessId: Types.ObjectId, @Param('id') id: string) {
    return this.teamMembersService.remove(businessId, id);
  }

  @Get(':id/availability')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({ summary: 'Get availability for a team member' })
  @ApiResponse({
    status: 200,
    description: 'Returns weekly availability or null if not set',
  })
  @ApiResponse({ status: 404, description: 'Team member not found' })
  getAvailability(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
  ) {
    return this.teamMembersService.getAvailability(businessId, id);
  }

  @Patch(':id/availability')
  @MemberRoles('admin', 'owner', 'manager')
  @ApiOperation({ summary: 'Update availability for a team member' })
  @ApiResponse({
    status: 200,
    description: 'Returns the saved weekly availability',
  })
  @ApiResponse({ status: 404, description: 'Team member not found' })
  updateAvailability(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
    @Body() updateAvailabilityDto: UpdateAvailabilityDto,
  ) {
    return this.teamMembersService.updateAvailability(
      businessId,
      id,
      updateAvailabilityDto,
    );
  }
}
