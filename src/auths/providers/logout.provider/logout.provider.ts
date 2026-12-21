import jwtConfig from '@/config/jwt.config';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { RefreshTokenStore } from '../refresh-token-store/refresh-token-store.service';
import { TokenUse } from '../../enums/token-use.enum';

@Injectable()
export class LogoutProvider {
  constructor(
    private readonly jwtService: JwtService,
    @Inject(jwtConfig.KEY)
    private readonly jwtConfiguration: ConfigType<typeof jwtConfig>,
    private readonly refreshTokenStore: RefreshTokenStore,
  ) {}

  async logout(refreshToken: string): Promise<{ message: string }> {
    try {
      const payload = await this.jwtService.verifyAsync<{
        id: number;
        jti: string;
        token_use?: TokenUse;
      }>(refreshToken, {
        secret: this.jwtConfiguration.secretRefresh,
        audience: this.jwtConfiguration.audience,
        issuer: this.jwtConfiguration.issuer,
      });
      if (payload.token_use !== TokenUse.Refresh) {
        throw new UnauthorizedException();
      }
      await this.refreshTokenStore.revoke(payload.id, payload.jti);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
    return { message: 'Logged out' };
  }

  async logoutAll(userId: number): Promise<{ message: string }> {
    await this.refreshTokenStore.revokeAll(userId);
    return { message: 'Logged out from all devices' };
  }
}
