import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateWebsiteDto {
  // Length is enforced by the Url value object, after normalization
  @IsString()
  url!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;
}
