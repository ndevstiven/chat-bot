import { Body, Controller, Get, Post } from "@nestjs/common";
import { CurrentUser, RequestUser } from "../../common/decorators/current-user.decorator";
import { Public } from "../../common/decorators/public.decorator";
import { LoginDto } from "./dto/login.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { SwitchTenantDto } from "./dto/switch-tenant.dto";
import { ForgotPasswordDto } from "./dto/forgot-password.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { VerifyMfaDto } from "./dto/verify-mfa.dto";
import { AuthService } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post("login")
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Public()
  @Post("mfa/verify")
  verifyMfa(@Body() dto: VerifyMfaDto) {
    return this.auth.verifyMfa(dto);
  }

  @Public()
  @Post("refresh")
  refresh(@Body() dto: RefreshTokenDto) {
    return this.auth.refresh(dto);
  }

  @Post("logout")
  logout(@CurrentUser() user: RequestUser, @Body() dto: Partial<RefreshTokenDto>) {
    return this.auth.logout(user.sub, dto.refreshToken);
  }

  @Post("switch-tenant")
  switchTenant(@CurrentUser() user: RequestUser, @Body() dto: SwitchTenantDto) {
    return this.auth.switchTenant(user.sub, dto);
  }

  @Public()
  @Post("forgot-password")
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgotPassword(dto);
  }

  @Public()
  @Post("reset-password")
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto);
  }

  @Get("me")
  me(@CurrentUser() user: RequestUser) {
    return { data: user };
  }
}
