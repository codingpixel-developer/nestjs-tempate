import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import jwtConfig from '../../config/jwt.config';
import { TokenUse } from '../enums/token-use.enum';
import { UsersService } from '@/users/providers/users.service/users.service';
import { UserType } from '@/users/enums/user-type.enum';
import { AdminService } from '@/admin/providers/admin.service/admin.service';
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    @Inject(jwtConfig.KEY)
    private readonly jwtConfiguration: ConfigType<typeof jwtConfig>,
    private readonly adminService: AdminService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException();
    }

    let payload: { id: number; token_use?: TokenUse };
    try {
      payload = await this.jwtService.verifyAsync(token, {
        secret: this.jwtConfiguration.secretAdmin,
        audience: this.jwtConfiguration.audience,
        issuer: this.jwtConfiguration.issuer,
      });
    } catch {
      throw new UnauthorizedException();
    }
    // "Must be access", not "must not be refresh": tokens minted before the
    // claim existed are refused too.
    if (payload.token_use !== TokenUse.Access) {
      throw new UnauthorizedException();
    }

    const admin = await this.adminService.findById(payload.id);

    if (!admin) {
      throw new UnauthorizedException();
    }
    request['admin'] = admin;

    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
