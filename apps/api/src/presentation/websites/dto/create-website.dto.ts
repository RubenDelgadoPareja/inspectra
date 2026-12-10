import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateWebsiteDto {
  @IsString()
  @MaxLength(2048)
  url!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;
}
