import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Inject,
  Injectable,
  Post,
  Headers,
} from '@nestjs/common';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';
import { resolveLocale, translate } from '@/i18n/messages';

export const PASSWORD_RESET_HANDLER = 'PASSWORD_RESET_HANDLER';

/** Thrown by the handler when a reset token is invalid or expired; any other error is a server failure. */
export class InvalidPasswordResetTokenError extends Error {}

/** Implemented by the auth service that owns `resetPassword()`. */
export interface PasswordResetHandler {
  resetPassword(token: string, newPassword: string): Promise<void>;
}

export class ConfirmPasswordResetDto {
  @IsNotEmpty({ message: translate('en', 'auth.reset.tokenRequired') })
  @IsString({ message: 'Enter a valid password reset token.' })
  token!: string;

  @MinLength(8, { message: translate('en', 'validation.password.minLength') })
  @IsString({ message: 'Enter a valid password.' })
  password!: string;
}

@Injectable()
@Controller('auth/password-reset')
export class PasswordResetController {
  constructor(
    @Inject(PASSWORD_RESET_HANDLER)
    private readonly handler: PasswordResetHandler,
  ) {}

  @Post('confirm')
  @HttpCode(204)
  async confirm(
    @Body() body: ConfirmPasswordResetDto,
    @Headers('accept-language') acceptLanguage?: string,
  ): Promise<void> {
    const locale = resolveLocale(acceptLanguage);
    // Body shape is enforced by ConfirmPasswordResetDto and the global ValidationPipe.
    try {
      await this.handler.resetPassword(body.token, body.password);
    } catch (error) {
      if (!(error instanceof InvalidPasswordResetTokenError)) throw error;
      throw new BadRequestException(translate(locale, 'auth.reset.invalid'));
    }
  }
}
