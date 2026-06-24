import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Types } from 'mongoose';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { MemberRolesGuard } from '../../auth/guards/member-roles.guard';
import { MemberRoles } from '../../auth/decorators/member-roles.decorator';
import { GetBusinessId } from '../businesses/decorators/get-business-id.decorator';
import { FeedbackService } from './feedback.service';
import { CreateCustomerFeedbackDto } from './dto/create-customer-feedback.dto';
import { CreateProviderFeedbackDto } from './dto/create-provider-feedback.dto';
import { CreateCustomerFeedbackTokenDto } from './dto/create-customer-feedback-token.dto';
import { CreateProviderFeedbackTokenDto } from './dto/create-provider-feedback-token.dto';

type UploadedFile = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer?: Buffer;
};

@ApiTags('Feedback')
@Controller()
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Post('feedback/customer')
  @UseInterceptors(FilesInterceptor('attachments', 5))
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        feedbackToken: { type: 'string' },
        business: { type: 'string' },
        customer: { type: 'string' },
        conversation: { type: 'string' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        phoneNumber: { type: 'string' },
        email: { type: 'string' },
        source: { type: 'string' },
        bookingExperience: { type: 'string' },
        understoodRequest: { type: 'string' },
        wouldUseAgain: { type: 'string' },
        likedMost: { type: 'string' },
        confusingOrNeedsImprovement: { type: 'string' },
        completedBookingFlows: { type: 'number' },
        attachments: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
      },
      required: ['bookingExperience'],
    },
  })
  @ApiOperation({ summary: 'Submit customer feedback' })
  async createCustomerFeedback(
    @Body() dto: CreateCustomerFeedbackDto,
    @UploadedFiles() files?: UploadedFile[],
  ) {
    const feedback = await this.feedbackService.createCustomerFeedback(dto);
    if (!files?.length) {
      return feedback;
    }
    return this.feedbackService.addAttachments(
      'customer',
      feedback._id.toString(),
      files,
      'customer',
    );
  }

  @Post('feedback/barber')
  @UseInterceptors(FilesInterceptor('attachments', 5))
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        business: { type: 'string' },
        providerUser: { type: 'string' },
        providerMember: { type: 'string' },
        feedbackToken: { type: 'string' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        shopName: { type: 'string' },
        instagram: { type: 'string' },
        city: { type: 'string' },
        phoneNumber: { type: 'string' },
        email: { type: 'string' },
        source: { type: 'string' },
        likelihoodOfUse: { type: 'string' },
        savesTime: { type: 'string' },
        miraClarity: { type: 'string' },
        bookingAccuracy: { type: 'string' },
        wouldPay: { type: 'string' },
        likedMost: { type: 'string' },
        confusingOrNeedsImprovement: { type: 'string' },
        oneThingForYes: { type: 'string' },
        completedBookingFlows: { type: 'number' },
        attachments: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
      },
      required: ['likelihoodOfUse'],
    },
  })
  @ApiOperation({ summary: 'Submit provider/business feedback alias' })
  async createLegacyProviderFeedback(
    @Body() dto: CreateProviderFeedbackDto,
    @UploadedFiles() files?: UploadedFile[],
  ) {
    const feedback = await this.feedbackService.createProviderFeedback(dto);
    if (!files?.length) {
      return feedback;
    }
    return this.feedbackService.addAttachments(
      'provider',
      feedback._id.toString(),
      files,
      'provider',
    );
  }

  @Post('feedback/provider')
  @UseInterceptors(FilesInterceptor('attachments', 5))
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        business: { type: 'string' },
        providerUser: { type: 'string' },
        providerMember: { type: 'string' },
        feedbackToken: { type: 'string' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        shopName: { type: 'string' },
        instagram: { type: 'string' },
        city: { type: 'string' },
        phoneNumber: { type: 'string' },
        email: { type: 'string' },
        source: { type: 'string' },
        likelihoodOfUse: { type: 'string' },
        savesTime: { type: 'string' },
        miraClarity: { type: 'string' },
        bookingAccuracy: { type: 'string' },
        wouldPay: { type: 'string' },
        likedMost: { type: 'string' },
        confusingOrNeedsImprovement: { type: 'string' },
        oneThingForYes: { type: 'string' },
        completedBookingFlows: { type: 'number' },
        attachments: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
      },
      required: ['likelihoodOfUse'],
    },
  })
  @ApiOperation({ summary: 'Submit provider/business feedback' })
  async createProviderFeedback(
    @Body() dto: CreateProviderFeedbackDto,
    @UploadedFiles() files?: UploadedFile[],
  ) {
    const feedback = await this.feedbackService.createProviderFeedback(dto);
    if (!files?.length) {
      return feedback;
    }
    return this.feedbackService.addAttachments(
      'provider',
      feedback._id.toString(),
      files,
      'provider',
    );
  }

  @Get('feedback/customer')
  @UseGuards(JwtAuthGuard, MemberRolesGuard)
  @MemberRoles('admin', 'owner', 'manager')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List customer feedback' })
  listCustomerFeedback() {
    return this.feedbackService.listCustomerFeedback();
  }

  @Get('feedback/customer/validate-token')
  @ApiOperation({ summary: 'Validate a Mira customer feedback token' })
  validateCustomerFeedbackToken(@Query('token') token: string) {
    return this.feedbackService.validateCustomerFeedbackToken(token);
  }

  @Post('feedback/customer/token')
  @UseGuards(JwtAuthGuard, MemberRolesGuard)
  @MemberRoles('admin', 'owner', 'manager')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a customer feedback token/link' })
  createCustomerFeedbackToken(
    @GetBusinessId() businessId: Types.ObjectId,
    @Body() dto: CreateCustomerFeedbackTokenDto,
  ) {
    return this.feedbackService.createCustomerFeedbackToken({
      businessId,
      ...dto,
    });
  }

  @Get('feedback/barber')
  @UseGuards(JwtAuthGuard, MemberRolesGuard)
  @MemberRoles('admin', 'owner', 'manager')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List provider feedback alias' })
  listLegacyProviderFeedback() {
    return this.feedbackService.listProviderFeedback();
  }

  @Get('feedback/provider')
  @UseGuards(JwtAuthGuard, MemberRolesGuard)
  @MemberRoles('admin', 'owner', 'manager')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List provider feedback' })
  listProviderFeedback() {
    return this.feedbackService.listProviderFeedback();
  }

  @Get('feedback/provider/validate-token')
  @ApiOperation({ summary: 'Validate a provider feedback token' })
  validateProviderFeedbackToken(@Query('token') token: string) {
    return this.feedbackService.validateProviderFeedbackToken(token);
  }

  @Post('feedback/provider/token')
  @UseGuards(JwtAuthGuard, MemberRolesGuard)
  @MemberRoles('admin', 'owner', 'manager')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a provider feedback token/link' })
  createProviderFeedbackToken(
    @GetBusinessId() businessId: Types.ObjectId,
    @Body() dto: CreateProviderFeedbackTokenDto,
  ) {
    return this.feedbackService.createProviderFeedbackToken({
      businessId,
      ...dto,
    });
  }

  @Get('feedback/customer/:id')
  @UseGuards(JwtAuthGuard, MemberRolesGuard)
  @MemberRoles('admin', 'owner', 'manager')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get customer feedback' })
  getCustomerFeedback(@Param('id') id: string) {
    return this.feedbackService.getCustomerFeedback(id);
  }

  @Get('feedback/barber/:id')
  @UseGuards(JwtAuthGuard, MemberRolesGuard)
  @MemberRoles('admin', 'owner', 'manager')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get provider feedback alias' })
  getLegacyProviderFeedback(@Param('id') id: string) {
    return this.feedbackService.getProviderFeedback(id);
  }

  @Get('feedback/provider/:id')
  @UseGuards(JwtAuthGuard, MemberRolesGuard)
  @MemberRoles('admin', 'owner', 'manager')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get provider feedback' })
  getProviderFeedback(@Param('id') id: string) {
    return this.feedbackService.getProviderFeedback(id);
  }

  @Post('feedback/customer/:id/attachments')
  @UseInterceptors(FilesInterceptor('attachments', 5))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        attachments: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
      },
    },
  })
  @ApiOperation({ summary: 'Upload customer feedback attachments' })
  addCustomerAttachments(
    @Param('id') id: string,
    @UploadedFiles() files: UploadedFile[],
  ) {
    return this.feedbackService.addAttachments(
      'customer',
      id,
      files ?? [],
      'customer',
    );
  }

  @Post('feedback/barber/:id/attachments')
  @UseInterceptors(FilesInterceptor('attachments', 5))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        attachments: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
      },
    },
  })
  @ApiOperation({ summary: 'Upload provider feedback attachments alias' })
  addLegacyProviderAttachments(
    @Param('id') id: string,
    @UploadedFiles() files: UploadedFile[],
  ) {
    return this.feedbackService.addAttachments(
      'provider',
      id,
      files ?? [],
      'provider',
    );
  }

  @Post('feedback/provider/:id/attachments')
  @UseInterceptors(FilesInterceptor('attachments', 5))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        attachments: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
      },
    },
  })
  @ApiOperation({ summary: 'Upload provider feedback attachments' })
  addProviderAttachments(
    @Param('id') id: string,
    @UploadedFiles() files: UploadedFile[],
  ) {
    return this.feedbackService.addAttachments(
      'provider',
      id,
      files ?? [],
      'provider',
    );
  }
}
