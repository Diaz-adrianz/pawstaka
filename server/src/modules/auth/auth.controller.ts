import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  Inject,
  ParseBoolPipe,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { LocalGuard } from './guards/local.guard';
import { SignUpDto } from './dto/sign-up.dto';
import { AuthService } from './auth.service';
import { User } from '../identity/entities/user.entity';
import { ReqUser } from '../../common/decorators/req-user.decorator';
import { ResSuccess } from '../../common/decorators/res-success.decorator';
import { UserService } from '../identity/resources/user/user.service';
import { StoreService } from '../../infra/store/store.service';
import { JwtRefreshGuard } from './guards/jwt-refresh.guard';
import { type JwtRefreshAuthResult } from './interfaces/jwt-refresh.interface';
import { type JwtAccessAuthResult } from './interfaces/jwt-access.interface';
import { type Response } from 'express';
import {
  CookieKeys,
  CookiePath,
} from '../../shared/constants/cookie-keys.constant';
import { AUTH_CONFIG_KEY, type AuthConfig } from '../../config/auth.config';
import { NoAuth } from '../../common/decorators/no-auth.decorator';
import { ResourceQuery } from '../../shared/classes/resource-query.class';

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AUTH_CONFIG_KEY) private authConfig: AuthConfig,
    private authService: AuthService,
    private userService: UserService,
    private store: StoreService,
  ) {}

  // ================================================================
  // Sign in
  // ----------------------------------------------------------------
  @NoAuth()
  @UseGuards(LocalGuard)
  @Post('sign-in')
  async signInLocal(
    @ReqUser() user: User,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.signIn(
      user,
      this.store.getOrThrow('client'),
    );
    this.setRefreshTokenCookie(res, result.tokens.refresh);
    return result;
  }

  // ================================================================
  // Sign up
  // ----------------------------------------------------------------
  @NoAuth()
  @ResSuccess({ message: 'Account created' })
  @Post('sign-up')
  async signUp(@Body() dto: SignUpDto) {
    const user = await this.authService.signUp(dto);
    return { id: user.id, username: user.username, email: user.email };
  }

  // ================================================================
  // Access and refresh tokens rotation
  // ----------------------------------------------------------------
  @NoAuth()
  @UseGuards(JwtRefreshGuard)
  @Post('/refresh')
  async refresh(
    @ReqUser() refreshAuthResult: JwtRefreshAuthResult,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.refresh(
      refreshAuthResult,
      this.store.get('client'),
    );
    this.setRefreshTokenCookie(res, result.tokens.refresh);
    return result;
  }

  // ================================================================
  // Sign out handlers
  // ----------------------------------------------------------------
  @ResSuccess({ message: 'Signed out' })
  @Post('/sign-out')
  async signOut(
    @ReqUser() { payload }: JwtAccessAuthResult,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.signOut(payload.session.id);
    this.clearRefreshTokenCookie(res);
    return;
  }

  @ResSuccess({ message: 'Signed out from all sessions' })
  @Post('/sign-out-all')
  async signOutAll(
    @ReqUser() { payload }: JwtAccessAuthResult,
    @Query('keepCurrent', new DefaultValuePipe(false), ParseBoolPipe)
    keepCurrent: boolean,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.signOutAll(
      payload.user.id,
      keepCurrent ? [payload.session.id] : [],
    );
    if (!keepCurrent) this.clearRefreshTokenCookie(res);
    return;
  }

  // ================================================================
  // Actor info
  // ----------------------------------------------------------------
  @Get('/me')
  async me(@ReqUser() { payload }: JwtAccessAuthResult) {
    const user = await this.userService.findOne(
      new ResourceQuery([['id', 'eq', payload.user.id]]),
    );
    return { user };
  }

  // ================================================================
  // Local utils
  // ----------------------------------------------------------------
  private setRefreshTokenCookie(res: Response, token: string) {
    res.cookie(CookieKeys.REFRESH_TOKEN, token, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: this.authConfig.jwt.refresh.expire * 1000,
      path: CookiePath.REFRESH_TOKEN,
    });
  }

  private clearRefreshTokenCookie(res: Response) {
    res.clearCookie(CookieKeys.REFRESH_TOKEN, {
      path: CookiePath.REFRESH_TOKEN,
    });
  }
}