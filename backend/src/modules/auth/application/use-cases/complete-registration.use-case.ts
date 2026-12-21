import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';

import { User } from '../../../user/domain/entities/user.entity';

import {
  USER_REPOSITORY,
  type UserRepository,
} from '../../../user/domain/repositories/user.repository';

import {
  REGISTRATION_CHALLENGE_REPOSITORY,
  type RegistrationChallengeRepository,
} from '../../domain/repositories/registration-challenge.repository';

import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '../ports/password-hasher.port';

import { ID_GENERATOR, type IdGenerator } from '../ports/id-generator.port';

import { OTP_HASHER, type OtpHasher } from '../ports/otp-hasher.port';

import { ConflictError } from '../../../../shared/application/errors/conflict.error';
import { AssignDefaultRoleToUserUseCase } from '../../../authorization/application/use-cases/assign-default-role-to-user.use-case';
import { CreateWorkspaceUseCase } from '../../../workspace/application/use-cases/create-workspace.use-case';
import {
  USER_PROFILE_REPOSITORY,
  type UserProfileRepository,
} from '../../../user/domain/repositories/user-profile.repository';
import { UserProfile } from '../../../user/domain/entities/user-profile.entity';

export interface CompleteRegistrationInput {
  registrationTicket: string;
  password: string;
  username?: string;
}

export interface CompleteRegistrationOutput {
  user: User;
  profile: UserProfile;
  workspace: Awaited<ReturnType<CreateWorkspaceUseCase['execute']>>;
}
@Injectable()
export class CompleteRegistrationUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,

    @Inject(USER_PROFILE_REPOSITORY)
    private readonly userProfileRepository: UserProfileRepository,

    @Inject(REGISTRATION_CHALLENGE_REPOSITORY)
    private readonly challengeRepository: RegistrationChallengeRepository,

    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasher,

    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGenerator,

    @Inject(OTP_HASHER)
    private readonly otpHasher: OtpHasher,

    private readonly assignDefaultRole: AssignDefaultRoleToUserUseCase,

    private readonly createWorkspace: CreateWorkspaceUseCase,
  ) {}

  async execute(
    input: CompleteRegistrationInput,
  ): Promise<CompleteRegistrationOutput> {
    // 1. Validate registration ticket
    const ticketHash = this.otpHasher.hash(input.registrationTicket);

    const challenge =
      await this.challengeRepository.findByTicketHash(ticketHash);

    const now = new Date();

    if (
      !challenge ||
      !challenge.isVerified() ||
      challenge.isConsumed() ||
      challenge.isTicketExpired(now)
    ) {
      throw new UnauthorizedException(
        'Registration ticket is invalid or expired',
      );
    }

    // 2. Validate email and username
    const email = challenge.email;
    const username = input.username?.trim() || undefined;

    const emailExists = await this.userRepository.existsByEmail(email);

    if (emailExists) {
      throw new ConflictError('Email is already registered');
    }

    if (username) {
      const usernameExists =
        await this.userRepository.existsByUsername(username);

      if (usernameExists) {
        throw new ConflictError('Username is already taken');
      }
    }

    // 3. Hash password
    const passwordHash = await this.passwordHasher.hash(input.password);

    // 4. Create User
    const user = User.create({
      id: this.idGenerator.generate(),
      email,
      username,
      passwordHash,
    });

    user.verifyEmail();

    const savedUser = await this.userRepository.save(user);

    const userId = savedUser.getId();

    // 5. Assign default system role
    await this.assignDefaultRole.execute(userId);

    // 6. Create User Profile
    const displayName = username ?? email.split('@')[0];

    const profile = UserProfile.create({
      id: this.idGenerator.generate(),
      userId,
      firstName: null,
      lastName: null,
      displayName,
      avatarUrl: null,
      phone: null,
      timezone: 'Asia/Ho_Chi_Minh',
      locale: 'en',
      dateOfBirth: null,
    });

    const savedProfile = await this.userProfileRepository.save(profile);

    // 7. Create Personal Workspace + OWNER membership
    const workspace = await this.createWorkspace.execute({
      userId,
      name: `${displayName}'s Workspace`,
    });

    // 8. Consume registration challenge
    challenge.consume(now);

    await this.challengeRepository.save(challenge);

    // 9. Return provisioned account
    return {
      user: savedUser,
      profile: savedProfile,
      workspace,
    };
  }
}
