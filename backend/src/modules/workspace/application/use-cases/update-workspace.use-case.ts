import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { WorkspaceRole } from '../../domain/enums/workspace-role.enum';
import { WorkspaceStatus } from '../../domain/enums/workspace-status.enum';
import {
  WORKSPACE_REPOSITORY,
  type WorkspaceRepository,
} from '../../domain/repositories/workspace.repository';
import {
  WORKSPACE_MEMBER_REPOSITORY,
  type WorkspaceMemberRepository,
} from '../../domain/repositories/workspace-member.repository';

export interface UpdateWorkspaceInput {
  workspaceId: string;
  userId: string;
  name?: string;
  slug?: string;
  billingCountry?: string;
  logoUrl?: string | null;
}

@Injectable()
export class UpdateWorkspaceUseCase {
  private readonly logger = new Logger(UpdateWorkspaceUseCase.name);

  constructor(
    @Inject(WORKSPACE_REPOSITORY)
    private readonly workspaceRepository: WorkspaceRepository,

    @Inject(WORKSPACE_MEMBER_REPOSITORY)
    private readonly memberRepository: WorkspaceMemberRepository,
  ) {}

  async execute(input: UpdateWorkspaceInput) {
    try {
      const workspace = await this.workspaceRepository.findById(
        input.workspaceId,
      );

      if (!workspace) {
        throw new NotFoundException('Workspace not found');
      }

      if (workspace.getStatus() === WorkspaceStatus.ARCHIVED) {
        throw new ConflictException('Archived workspaces cannot be modified');
      }

      const member = await this.memberRepository.findByWorkspaceAndUser(
        input.workspaceId,
        input.userId,
      );

      if (
        !member ||
        ![WorkspaceRole.OWNER, WorkspaceRole.ADMIN].includes(member.getRole())
      ) {
        throw new ForbiddenException('Insufficient workspace permissions');
      }

      if (input.name !== undefined) {
        const trimmedName = input.name.trim();
        if (!trimmedName) {
          throw new BadRequestException('Workspace name cannot be empty');
        }
        workspace.updateName(trimmedName);
      }

      if (input.slug !== undefined) {
        const normalizedSlug = input.slug.trim().toLowerCase();
        if (!normalizedSlug) {
          throw new BadRequestException('Workspace slug cannot be empty');
        }
        if (normalizedSlug !== workspace.getSlug()) {
          const existing =
            await this.workspaceRepository.findBySlug(normalizedSlug);
          if (existing && existing.getId() !== workspace.getId()) {
            throw new ConflictException('Workspace slug is already in use');
          }
          if ('updateSlug' in workspace) {
            (
              workspace as unknown as { updateSlug: (v: string) => void }
            ).updateSlug(normalizedSlug);
          }
        }
      }

      if (
        input.billingCountry !== undefined &&
        'updateBillingCountry' in workspace
      ) {
        (
          workspace as unknown as { updateBillingCountry: (v: string) => void }
        ).updateBillingCountry(input.billingCountry);
      }

      if (input.logoUrl !== undefined && 'updateLogoUrl' in workspace) {
        (
          workspace as unknown as { updateLogoUrl: (v: string | null) => void }
        ).updateLogoUrl(input.logoUrl);
      }

      return await this.workspaceRepository.save(workspace);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      this.logger.error(
        `Failed to update workspace ${input.workspaceId}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException('Failed to update workspace');
    }
  }
}
