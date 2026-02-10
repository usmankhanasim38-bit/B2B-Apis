import { Injectable } from '@nestjs/common';
import { AbilityBuilder, AbilityClass, PureAbility } from '@casl/ability';
import { User, Role, RolePermission, Permission } from '@prisma/client';
import { AppAbility } from './types/ability.types';
import { Actions, Subjects } from './types/subjects.types';

export type UserWithPermissions = User & {
  role: Role & {
    permissions: (RolePermission & {
      permission: Permission;
    })[];
  };
};

@Injectable()
export class CaslAbilityFactory {
  createForUser(user: UserWithPermissions): AppAbility {
    const { can, build } = new AbilityBuilder<AppAbility>(
      PureAbility as AbilityClass<AppAbility>,
    );

    // Super admin has all permissions
    if (user.isSuperAdmin) {
      can('manage', 'all');
      return build();
    }

    // Build permissions from role
    user.role.permissions.forEach((rp) => {
      const { resource, action } = rp.permission;

      if (!rp.permission.isActive) {
        return; // Skip inactive permissions
      }

      if (rp.conditions) {
        // Conditional permissions (e.g., can update only own DSDs)
        can(
          action as Actions,
          resource as Subjects,
          rp.conditions as Record<string, unknown>,
        );
      } else {
        // Unconditional permissions
        can(action as Actions, resource as Subjects);
      }
    });

    return build();
  }
}
