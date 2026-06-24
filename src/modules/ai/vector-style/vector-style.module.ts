import { Module } from '@nestjs/common';
import { EmbeddingsService } from './embeddings.service';
import { QdrantService } from './qdrant.service';
import { VectorStyleService } from './vector-style.service';
import { KnowledgeVectorService } from './knowledge-vector.service';
import { AIVoiceController } from './ai-voice.controller';
import { AuthModule } from '../../../auth/auth.module';
import { UsersModule } from '../../users/users.module';
import { ContextModule } from '../context/context.module';

@Module({
  imports: [AuthModule, UsersModule, ContextModule],
  controllers: [AIVoiceController],
  providers: [
    EmbeddingsService,
    QdrantService,
    VectorStyleService,
    KnowledgeVectorService,
  ],
  exports: [
    EmbeddingsService,
    QdrantService,
    VectorStyleService,
    KnowledgeVectorService,
  ],
})
export class VectorStyleModule {}
