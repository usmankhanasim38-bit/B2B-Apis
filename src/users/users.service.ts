import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma';
import { AuditService } from '../audit/audit.service';
import { PasswordService } from '../auth/password.service';
import { CreateUserDto, UpdateUserDto, UserQueryDto } from './dto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
    private readonly auditService: AuditService,
  ) {}

  async create(createUserDto: CreateUserDto, createdById?: string) {
    const {
      email,
      password: userPassword,
      employeeId,
      roleId,
      ...rest
    } = createUserDto;

    // Check if email already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    // Check if employeeId already exists
    if (employeeId) {
      const existingEmployee = await this.prisma.user.findUnique({
        where: { employeeId },
      });

      if (existingEmployee) {
        throw new ConflictException('Employee ID already exists');
      }
    }

    // Verify role exists
    const role = await this.prisma.role.findUnique({
      where: { id: roleId },
    });

    if (!role) {
      throw new BadRequestException('Role not found');
    }

    // Hash password
    const hashedPassword = await this.passwordService.hash(userPassword);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        employeeId,
        roleId,
        createdById,
        ...rest,
      },
      include: {
        role: true,
      },
    });

    // Log user creation
    await this.auditService.log({
      userId: createdById,
      action: 'user.create',
      resource: 'User',
      resourceId: user.id,
      metadata: { email: user.email, roleId: user.roleId },
    });

    this.logger.log(`User created: ${user.email}`);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async findAll(query: UserQueryDto) {
    const { page = 1, limit = 10, search, roleId, roleSlug, isActive } = query;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { employeeId: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (roleId) where.roleId = roleId;
    if (roleSlug) {
      where.role = {
        slug: roleSlug,
      };
    }
    if (isActive !== undefined) where.isActive = isActive;

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          role: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    // Remove passwords from response
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const sanitizedData = data.map(({ password, ...user }) => user);

    return {
      data: sanitizedData,
      total,
      page,
      limit,
    };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        role: {
          include: {
            permissions: {
              include: {
                permission: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async update(id: string, updateUserDto: UpdateUserDto, updatedById?: string) {
    const { email, employeeId, roleId, ...rest } = updateUserDto;

    // Check if user exists
    const existingUser = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    // Check if email is being changed and if new email already exists
    if (email && email !== existingUser.email) {
      const emailExists = await this.prisma.user.findUnique({
        where: { email },
      });

      if (emailExists) {
        throw new ConflictException('Email already exists');
      }
    }

    // Check if employeeId is being changed and if new employeeId already exists
    if (employeeId && employeeId !== existingUser.employeeId) {
      const employeeExists = await this.prisma.user.findUnique({
        where: { employeeId },
      });

      if (employeeExists) {
        throw new ConflictException('Employee ID already exists');
      }
    }

    // Verify role exists if being changed
    if (roleId && roleId !== existingUser.roleId) {
      const role = await this.prisma.role.findUnique({
        where: { id: roleId },
      });

      if (!role) {
        throw new BadRequestException('Role not found');
      }
    }

    // Update user
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        email,
        employeeId,
        roleId,
        updatedById,
        ...rest,
      },
      include: {
        role: true,
      },
    });

    // Log user update
    await this.auditService.log({
      userId: updatedById,
      action: 'user.update',
      resource: 'User',
      resourceId: user.id,
      metadata: { changes: updateUserDto },
    });

    this.logger.log(`User updated: ${user.email}`);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async remove(id: string, deletedById?: string) {
    // Check if user exists
    const existingUser = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    // Soft delete - deactivate user
    await this.prisma.user.update({
      where: { id },
      data: {
        isActive: false,
        updatedById: deletedById,
      },
    });

    // Log user deletion
    await this.auditService.log({
      userId: deletedById,
      action: 'user.delete',
      resource: 'User',
      resourceId: id,
      metadata: { email: existingUser.email },
    });

    this.logger.log(`User deactivated: ${existingUser.email}`);
  }

  async activate(id: string, activatedById?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    await this.prisma.user.update({
      where: { id },
      data: {
        isActive: true,
        updatedById: activatedById,
      },
    });

    await this.auditService.log({
      userId: activatedById,
      action: 'user.activate',
      resource: 'User',
      resourceId: id,
    });

    this.logger.log(`User activated: ${user.email}`);
  }

  async resetPassword(id: string, resetById?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    // Generate temporary password
    const tempPassword = this.generateTemporaryPassword();
    const hashedPassword = await this.passwordService.hash(tempPassword);

    await this.prisma.user.update({
      where: { id },
      data: {
        password: hashedPassword,
        mustChangePassword: true,
        updatedById: resetById,
      },
    });

    await this.auditService.log({
      userId: resetById,
      action: 'user.reset_password',
      resource: 'User',
      resourceId: id,
    });

    this.logger.log(`Password reset for user: ${user.email}`);

    return { temporaryPassword: tempPassword };
  }

  private generateTemporaryPassword(): string {
    const length = 12;
    const charset =
      'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@$!%*?&';
    let password = '';

    // Ensure at least one of each required character type
    password += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)];
    password += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)];
    password += '0123456789'[Math.floor(Math.random() * 10)];
    password += '@$!%*?&'[Math.floor(Math.random() * 7)];

    // Fill the rest randomly
    for (let i = password.length; i < length; i++) {
      password += charset[Math.floor(Math.random() * charset.length)];
    }

    // Shuffle the password
    return password
      .split('')
      .sort(() => Math.random() - 0.5)
      .join('');
  }
}
