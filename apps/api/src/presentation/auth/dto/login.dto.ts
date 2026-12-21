import { IsEmail, IsString } from 'class-validator';
import { Trim } from '../../common/decorators/trim.decorator';

export class LoginDto {
  @Trim()
  @IsEmail()
  email!: string;

  @IsString()
  password!: string;
}
