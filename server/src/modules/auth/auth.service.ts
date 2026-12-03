import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { User } from '../identity/entities/user.entity';
import { JwtService } from '@nestjs/jwt';
import { AUTH_CONFIG_KEY, type AuthConfig } from '../../config/auth.config';
import { EventService } from '../../infra/event/event.service';
import { UserService } from '../identity/resources/user/user.service';
import { HOUR } from '../../shared/utils/number.util';
import { LoggerService } from '../../infra/logger/logger.service';
import { Store } from '../../infra/store/store.interface';
import { SessionService } from './resources/session/session.service';
import {
  JwtRefreshAuthResult,
  JwtRefreshPayload,
} from './interfaces/jwt-refresh.interface';
import { randomUUID } from 'crypto';
import { JwtAccessPayload } from './interfaces/jwt-access.interface';
import {
  UserDisabledException,
  UserNoPasswordException,
  UserInvitedException,
  UserNotFoundException,
  UserInvalidPasswordException,
} from '../identity/classes/exceptions/user.exception';
import { CacheService } from '../../infra/cache/cache.service';
import { UserStatus } from '../identity/enums/user-status.enum';
import { SignUpDto } from './dto/sign-up.dto';
import { RolesData } from '../../database/default/data/access-control/roles.data';

type UserCache = {
  id: string;
  name: string;
};

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH_CONFIG_KEY) private authConfig: AuthConfig,
    private event: EventService,
    private cache: CacheService,
    private logger: LoggerService,
    private jwtService: JwtService,
    private userService: UserService,
    private sessionService: SessionService,
  ) {}

  // ================================================================
  // Sign in
  // ----------------------------------------------------------------
  async signIn(user: User, client: NonNullable<Store['client']>) {
    const sessionId = randomUUID();

    const [accessToken, refreshToken] = await Promise.all([
      this.signAccessToken({ sid: sessionId, sub: user.id }),
      this.signRefreshToken({ sid: sessionId, sub: user.id }),
    ]);

    const session = await this.sessionService.create({
      id: sessionId,
      userId: user.id,
      refreshTokenHash: this.sessionService.hashRefreshToken(refreshToken),
      clientId: client.id,
      clientLabel: client.label,
      clientType: client.type,
      clientDevice: client.device,
      browser: client.browser,
      os: client.os,
      osVersion: client.osVersion,
      ipAddress: client.ipAddress,
      userAgent: client.userAgent,
      expiresAt: new Date(
        Date.now() + this.authConfig.jwt.refresh.expire * 1000,
      ),
      isActive: true,
      lastUsedAt: new Date(),
    });

    this.event.emitAuditActivityLog({
      module: 'auth',
      action: 'signIn',
      actor: { type: 'user', id: user.id, name: user.username },
    });

    this.event.emit('auth.signIn', {
      userId: session.userId,
      email: user.email,
      date: new Date(),
      client: {
        label: client.label,
        type: client.type,
        browser: client.browser,
        os: client.os,
        osVersion: client.osVersion,
        ipAddress: client.ipAddress,
      },
    });

    return {
      user,
      tokens: { access: accessToken, refresh: refreshToken },
    };
  }

  // ================================================================
  // Sign up
  // ----------------------------------------------------------------
  async signUp(dto: SignUpDto) {
    // Public registration always creates an active "Member" account.
    // Roles/status are never taken from the request.
    const user = await this.userService.create({
      username: dto.username,
      email: dto.email,
      password: dto.password,
      roles: [{ name: RolesData.MEMBER }],
      status: UserStatus.ACTIVE,
    });

    this.event.emitAuditActivityLog({
      module: 'auth',
      action: 'signUp',
      actor: { type: 'user', id: user.id, name: user.username },
      resourceId: user.id,
      resourceType: 'User',
    });

    return user;
  }

  // ================================================================
  // Refresh
  // ----------------------------------------------------------------
  async refresh({ token, payload }: JwtRefreshAuthResult, _?: Store['client']) {
    const session = await this.sessionService.validate(
      payload.session.id,
      token,
    );

    // TODO: detect missmatch device as malicious activity

    const [accessToken, newRefreshToken] = await Promise.all([
      this.signAccessToken({ sid: session.id, sub: payload.user.id }),
      this.signRefreshToken({ sid: session.id, sub: payload.user.id }),
    ]);

    await this.sessionService.rotate(session.id, newRefreshToken);

    return {
      tokens: { access: accessToken, refresh: newRefreshToken },
    };
  }

  // ================================================================
  // Sign out
  // ----------------------------------------------------------------
  async signOut(sessionId: string) {
    const result = await this.sessionService.revokeById(sessionId);

    this.event.emitAuditActivityLog({ module: 'auth', action: 'signOut' });

    if (!result.affected)
      this.logger.debug(
        `Session ${sessionId} signOut not found or already revoked`,
        this.constructor.name,
      );
  }

  async signOutAll(userId: string, excludedSessionIds: string[] = []) {
    const result = await this.sessionService.revokeManyByUser(
      userId,
      excludedSessionIds,
    );

    this.event.emitAuditActivityLog({ module: 'auth', action: 'signOutAll' });

    this.logger.debug(
      `Signed out ${result.affected ?? 0} session(s) for user ${userId}`,
      this.constructor.name,
    );
  }

  // ================================================================
  // Strategy validation
  // ----------------------------------------------------------------
  async validateLocalStrategy(username: string, password: string) {
    const user = await this.userService
      .findByUsernameOrEmail(username)
      .catch(() => null);

    if (!user) throw new UserNotFoundException();
    if (!user.password) throw new UserNoPasswordException(user);

    const passwordValid = await bcrypt.compare(password, user.password);
    if (!passwordValid) throw new UserInvalidPasswordException(user);

    this.validateUser(user);
    return user;
  }

  async validateJwtAccessStrategy(userId: string) {
    let userCache = await this.cache.get<UserCache>((k) => k.user(userId));

    if (!userCache) {
      this.logger.debug(
        `User cache missed for "${userId}"`,
        this.constructor.name,
      );
      const user = await this.userService.findById(userId).catch(() => null);
      if (!user) throw new UnauthorizedException();
      this.validateUser(user);

      userCache = { id: user.id, name: user.username };
      await this.cache.set((k) => k.user(userId), userCache, 1 * HOUR);
    }

    return userCache;
  }

  private validateUser(user: User) {
    if (user.status === UserStatus.INVITED)
      throw new UserInvitedException(user);
    if (user.status === UserStatus.DISABLED)
      throw new UserDisabledException(user);
  }

  async invalidateUsers(...userIds: string[]) {
    await this.cache.delMany((k) => userIds.map((id) => k.user(id)));
    this.logger.debug(
      `User cache invalidated: ${userIds.join(', ')}`,
      this.constructor.name,
    );
  }

  // ================================================================
  // Utils
  // ----------------------------------------------------------------
  private signAccessToken(payload: JwtAccessPayload) {
    return this.jwtService.signAsync(payload, {
      secret: this.authConfig.jwt.access.secret,
      expiresIn: this.authConfig.jwt.access.expire,
      issuer: this.authConfig.jwt.issuer,
    });
  }

  private signRefreshToken(payload: JwtRefreshPayload) {
    return this.jwtService.signAsync(payload, {
      secret: this.authConfig.jwt.refresh.secret,
      expiresIn: this.authConfig.jwt.refresh.expire,
      issuer: this.authConfig.jwt.issuer,
    });
  }
}