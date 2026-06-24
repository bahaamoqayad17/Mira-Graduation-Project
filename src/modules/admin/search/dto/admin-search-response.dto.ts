import { ApiProperty } from '@nestjs/swagger';

export class AdminSearchResultDto {
  @ApiProperty()
  type: string;

  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ required: false, nullable: true })
  subtitle?: string | null;

  @ApiProperty()
  href: string;

  @ApiProperty({ type: [String] })
  matchedFields: string[];
}

export class AdminSearchResponseDto {
  @ApiProperty()
  query: string;

  @ApiProperty({ type: [AdminSearchResultDto] })
  results: AdminSearchResultDto[];
}
