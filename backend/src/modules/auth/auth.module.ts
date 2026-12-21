import { forwardRef, Module } from '@nestjs/common';

import { UsersModule } from '../user/infrastructure/persistence/users.module';

import { RegisterUserUseCase } from './application/use-cases/register-user.use-case';

import { Argon2PasswordHasherService } from './infrastructure/crypto/argon2-password-hasher.service';
import { PASSWORD_HASHER } from './application/ports/password-hasher.port';

import { UuidIdGeneratorService } from './infrastructure/id/uuid-id-generator.service';
import { ID_GENERATOR } from './application/ports/id-generator.port';

import { AuthController } from './presentation/controllers/auth.controller';
import { DEVICE_REPOSITORY } from './domain/repositories/device.repository';
import { DataSource } from 'typeorm';
import { DeviceRepositoryImpl } from './infrastructure/persistence/repositories/device.repository.impl';
import { DeviceOrmEntity } from './infrastructure/persistence/entities/device.orm-entity';
import { SESSION_REPOSITORY } from './domain/repositories/session.repository';
import { SessionRepositoryImpl } from './infrastructure/persistence/repositories/session.repository.impl';
import { SessionOrmEntity } from './infrastructure/persistence/entities/session.orm-entity';
import { SESSION_TOKEN_REPOSITORY } from './domain/repositories/session-token.repository';
import { SessionTokenRepositoryImpl } from './infrastructure/persistence/repositories/session-token.repository.impl';
import { SessionTokenOrmEntity } from './infrastructure/persistence/entities/session-token.orm-entity';
import { RefreshTokenGeneratorService } from './infrastructure/crypto/refresh-token-generator.service';
import { REFRESH_TOKEN_GENERATOR } from './application/ports/refresh-token-generator.port';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtAccessTokenService } from './infrastructure/token/jwt-access-token.service';
import { ACCESS_TOKEN_SERVICE } from './application/ports/access-token.port';
import { LoginUseCase } from './application/use-cases/login.use-case';
import { StringValue } from 'ms';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RefreshTokenRotationService } from './application/services/refresh-token-rotation.service';
import { RefreshSessionUseCase } from './application/use-cases/refresh-session.use-case';
import { LogoutSessionUseCase } from './application/use-cases/logout-session.use-case';
import { JwtAuthGuard } from './presentation/http/guards/jwt-auth-guard';
import { SessionAuthenticationService } from './application/services/session-authentication.service';
import { PermissionGuard } from '../authorization/presentation/guards/permission.guard';
import { AuthorizationModule } from '../authorization/infrastructure/authorization.module';
import { ListSessionsUseCase } from './application/use-cases/list-sessions.use-case';
import { GetSessionUseCase } from './application/use-cases/get-session.use-case';
import { RevokeSessionUseCase } from './application/use-cases/revoke-session.use-case';
import { RevokeOtherSessionsUseCase } from './application/use-cases/revoke-other-sessions.use-case';
import { SharedModule } from '../../shared/shared.module';
import { ListDevicesUseCase } from './application/use-cases/list-devices.use-case';
import { GetDeviceUseCase } from './application/use-cases/get-device.use-case';
import { RevokeDeviceUseCase } from './application/use-cases/revoke-device.use-case';
import { ForgotPasswordUseCase } from './application/use-cases/forgot-password.use-case';
import { ResetPasswordUseCase } from './application/use-cases/reset-password.use-case';
import { VerifyEmailUseCase } from './application/use-cases/verify-email.use-case';
import { ResendVerificationUseCase } from './application/use-cases/resend-verification.use-case';
import { RequestRegistrationOtpUseCase } from './application/use-cases/request-registration-otp.use-case';
import { VerifyRegistrationOtpUseCase } from './application/use-cases/verify-registration-otp.use-case';
import { ResendRegistrationOtpUseCase } from './application/use-cases/resend-registration-otp.use-case';
import { CompleteRegistrationUseCase } from './application/use-cases/complete-registration.use-case';

import { SECURE_TOKEN_GENERATOR } from './application/ports/secure-token-generator.port';
import { SecureTokenGeneratorService } from './infrastructure/security/secure-token-generator.service';
import { ResendEmailProvider } from './infrastructure/email/resend-email.provider';
import { EMAIL_PROVIDER } from './application/ports/email-provider.port';
import { VerificationTokenOrmEntity } from './infrastructure/persistence/entities/verification-token.orm-entity';
import { LoginAttemptOrmEntity } from './infrastructure/persistence/entities/login-attempt.orm-entity';
import { LoginSecurityService } from './application/services/login-security.service';
import { RedisRateLimiterService } from '../../shared/infrastructure/redis/redis-rate-limiter.service';
import { RATE_LIMITER } from './application/ports/rate-limiter';
import { SessionController } from './presentation/controllers/session.controller';
import { DeviceController } from './presentation/controllers/device.controller';
import { CreateApiKeyUseCase } from './application/use-cases/create-api-key.use-case';
import { ListApiKeysUseCase } from './application/use-cases/list-api-keys.use-case';
import { GetApiKeyUseCase } from './application/use-cases/get-api-key.use-case';
import { RevokeApiKeyUseCase } from './application/use-cases/revoke-api-key.use-case';
import { ApiKeysController } from './presentation/controllers/api-keys.controller';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { ApiKeyUsageService } from './application/services/api-key-usage.service';
import { OTP_GENERATOR } from './application/ports/otp-generator.port';
import { CryptoOtpGeneratorService } from './infrastructure/crypto/crypto-otp-generator.service';
import { OTP_HASHER } from './application/ports/otp-hasher.port';
import { OtpHasherService } from './infrastructure/crypto/otp-hasher.service';
import { REGISTRATION_CHALLENGE_REPOSITORY } from './domain/repositories/registration-challenge.repository';
import { RegistrationChallengeRepositoryImpl } from './infrastructure/persistence/repositories/registration-challenge.repository.impl';
import { RegistrationChallengeOrmEntity } from './infrastructure/persistence/entities/registration-challenge.orm-entity';
import { WorkspaceModule } from '../workspace/workspace.module';

@Module({
  imports: [
    forwardRef(() => UsersModule),
    forwardRef(() => AuditLogModule),
    forwardRef(() => AuthorizationModule),
    SharedModule,
    WorkspaceModule,

    TypeOrmModule.forFeature([
      DeviceOrmEntity,
      SessionOrmEntity,
      SessionTokenOrmEntity,
      VerificationTokenOrmEntity,
      LoginAttemptOrmEntity,
      RegistrationChallengeOrmEntity,
    ]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('jwt.accessSecret'),
        signOptions: {
          expiresIn: configService.getOrThrow<StringValue>(
            'jwt.accessExpiresIn',
          ),
        },
      }),
    }),
  ],
  controllers: [
    AuthController,
    SessionController,
    DeviceController,
    ApiKeysController,
  ],
  providers: [
    RegisterUserUseCase,
    LoginUseCase,
    RefreshSessionUseCase,
    LogoutSessionUseCase,

    ForgotPasswordUseCase,
    ResetPasswordUseCase,

    VerifyEmailUseCase,
    ResendVerificationUseCase,

    RequestRegistrationOtpUseCase,
    VerifyRegistrationOtpUseCase,
    ResendRegistrationOtpUseCase,
    CompleteRegistrationUseCase,

    ListSessionsUseCase,
    GetSessionUseCase,
    RevokeSessionUseCase,
    RevokeOtherSessionsUseCase,

    ListDevicesUseCase,
    GetDeviceUseCase,
    RevokeDeviceUseCase,

    CreateApiKeyUseCase,
    ListApiKeysUseCase,
    GetApiKeyUseCase,
    RevokeApiKeyUseCase,

    LoginSecurityService,
    RefreshTokenRotationService,
    SessionAuthenticationService,
    ApiKeyUsageService,

    JwtAccessTokenService,
    RefreshTokenGeneratorService,

    JwtAuthGuard,
    PermissionGuard,
    Argon2PasswordHasherService,

    ResendEmailProvider,

    {
      provide: OTP_GENERATOR,
      useClass: CryptoOtpGeneratorService,
    },
    {
      provide: OTP_HASHER,
      useClass: OtpHasherService,
    },
    {
      provide: REGISTRATION_CHALLENGE_REPOSITORY,
      useClass: RegistrationChallengeRepositoryImpl,
    },

    {
      provide: EMAIL_PROVIDER,
      useExisting: ResendEmailProvider,
    },
    {
      provide: PASSWORD_HASHER,
      useExisting: Argon2PasswordHasherService,
    },

    RedisRateLimiterService,
    {
      provide: RATE_LIMITER,
      useExisting: RedisRateLimiterService,
    },

    UuidIdGeneratorService,
    {
      provide: ID_GENERATOR,
      useExisting: UuidIdGeneratorService,
    },

    RefreshTokenGeneratorService,
    {
      provide: REFRESH_TOKEN_GENERATOR,
      useExisting: RefreshTokenGeneratorService,
    },

    SecureTokenGeneratorService,

    {
      provide: SECURE_TOKEN_GENERATOR,
      useExisting: SecureTokenGeneratorService,
    },

    JwtAccessTokenService,
    {
      provide: ACCESS_TOKEN_SERVICE,
      useExisting: JwtAccessTokenService,
    },

    {
      provide: DEVICE_REPOSITORY,
      inject: [DataSource],
      useFactory: (dataSource: DataSource) =>
        new DeviceRepositoryImpl(dataSource.getRepository(DeviceOrmEntity)),
    },
    {
      provide: SESSION_REPOSITORY,
      inject: [DataSource],
      useFactory: (dataSource: DataSource) =>
        new SessionRepositoryImpl(dataSource.getRepository(SessionOrmEntity)),
    },
    {
      provide: SESSION_TOKEN_REPOSITORY,
      inject: [DataSource],
      useFactory: (dataSource: DataSource) =>
        new SessionTokenRepositoryImpl(
          dataSource.getRepository(SessionTokenOrmEntity),
        ),
    },
  ],

  exports: [
    JwtAuthGuard,
    PermissionGuard,
    SessionAuthenticationService,
    EMAIL_PROVIDER,
    ACCESS_TOKEN_SERVICE,
    PASSWORD_HASHER,
  ],
})
export class AuthModule {}
