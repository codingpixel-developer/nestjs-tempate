import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AccessTokenGuard } from './access-token.guard';
import { AdminGuard } from './admin.guard';

const config = {
  secret: 'user-secret',
  secretAdmin: 'admin-secret',
  secretRefresh: 'refresh-secret',
  audience: 'aud',
  issuer: 'iss',
};

const jwt = new JwtService({});
const sign = (payload: object, secret: string) =>
  jwt.signAsync(payload, {
    secret,
    audience: config.audience,
    issuer: config.issuer,
    expiresIn: 60,
  });

const ctx = (token: string) => {
  const request = { headers: { authorization: `Bearer ${token}` } };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
};

describe('AccessTokenGuard', () => {
  const usersService = { findById: jest.fn().mockResolvedValue({ id: 1 }) };
  const guard = new AccessTokenGuard(
    jwt,
    config as never,
    usersService as never,
  );

  it('accepts an access token', async () => {
    const token = await sign({ id: 1, token_use: 'access' }, config.secret);
    await expect(guard.canActivate(ctx(token))).resolves.toBe(true);
  });

  it('rejects a refresh token signed with the user secret', async () => {
    const token = await sign(
      { id: 1, jti: 'j', token_use: 'refresh' },
      config.secret,
    );
    await expect(guard.canActivate(ctx(token))).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a token with no token_use claim', async () => {
    const token = await sign({ id: 1, jti: 'j' }, config.secret);
    await expect(guard.canActivate(ctx(token))).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a refresh token signed with the refresh secret', async () => {
    const token = await sign(
      { id: 1, token_use: 'refresh' },
      config.secretRefresh,
    );
    await expect(guard.canActivate(ctx(token))).rejects.toThrow(
      UnauthorizedException,
    );
  });
});

describe('AdminGuard', () => {
  const adminService = { findById: jest.fn().mockResolvedValue({ id: 1 }) };
  const guard = new AdminGuard(jwt, config as never, adminService as never);

  it('accepts an admin access token', async () => {
    const token = await sign(
      { id: 1, isAdmin: true, token_use: 'access' },
      config.secretAdmin,
    );
    await expect(guard.canActivate(ctx(token))).resolves.toBe(true);
  });

  it('rejects a user access token', async () => {
    const token = await sign({ id: 1, token_use: 'access' }, config.secret);
    await expect(guard.canActivate(ctx(token))).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects an admin refresh token', async () => {
    const token = await sign(
      { id: 1, isAdmin: true, token_use: 'refresh' },
      config.secretAdmin,
    );
    await expect(guard.canActivate(ctx(token))).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
