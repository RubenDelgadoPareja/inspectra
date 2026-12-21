import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { TokenService } from '../../domain/ports/security';

@Injectable()
export class JwtTokenService implements TokenService {
  constructor(private readonly jwt: JwtService) {}

  issueAccessToken(userId: string, email: string): string {
    return this.jwt.sign({ sub: userId, email });
  }
}
