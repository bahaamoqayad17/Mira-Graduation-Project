import { PartialType } from '@nestjs/swagger';
import { CreateKnowledgeBaseItemDto } from './create-knowledge-base-item.dto';

export class UpdateKnowledgeBaseItemDto extends PartialType(
  CreateKnowledgeBaseItemDto,
) {}
