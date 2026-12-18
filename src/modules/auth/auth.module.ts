import {
  Body,
  Controller,
  Injectable,
  Module,
  NotImplementedException,
  Post,
} from '@nestjs/common';
import { ApiNotImplementedResponse } from '@nestjs/swagger';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, Matches } from 'class-validator';

/** Placeholder DTOs. TODO: wallet signature / email verification flows (see README roadmap). */
export class RegisterDto {
  @IsEmail({}, { message: 'Enter a valid email address.' })
  email!: string;
}

export class WalletLoginDto {
  @IsString({ message: 'Enter a valid Stellar wallet public key.' })
  @Matches(/^G[A-Z2-7]{55}$/, {
    message: 'Enter a valid Stellar wallet public key.',
  })
  publicKey!: string;

  @IsString({ message: 'Enter a valid wallet signature.' })
  @IsNotEmpty({ message: 'Enter a valid wallet signature.' })
  signature!: string;
}

@Injectable()
export class AuthService {
  // No partial auth is implemented on purpose: nothing here grants access.
  register(_dto: RegisterDto): never {
    throw new NotImplementedException('Registration is not implemented yet');
  }

  walletLogin(_dto: WalletLoginDto): never {
    throw new NotImplementedException('Wallet login is not implemented yet');
  }
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @ApiNotImplementedResponse({
    description: 'Registration is not implemented yet.',
  })
  @ApiOperation({ summary: 'Register a user' })
  @ApiResponse({
    status: 501,
    description: 'Registration is not implemented yet.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: { email: { type: 'string' } },
      required: ['email'],
    },
  })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('wallet-login')
  @ApiNotImplementedResponse({
    description: 'Wallet login is not implemented yet.',
  })
  @ApiOperation({ summary: 'Log in with a wallet' })
  @ApiResponse({
    status: 501,
    description: 'Wallet login is not implemented yet.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        publicKey: { type: 'string' },
        signature: { type: 'string' },
      },
      required: ['publicKey', 'signature'],
    },
  })
  walletLogin(@Body() dto: WalletLoginDto) {
    return this.auth.walletLogin(dto);
  }
}

@Module({
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
