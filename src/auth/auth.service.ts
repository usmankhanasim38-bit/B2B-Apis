import {
  Injectable,
  Logger,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { User } from '@prisma/client';
import { PrismaService } from '../prisma';
import { AuditService } from '../audit/audit.service';
import { PasswordService } from './password.service';
import { TokenService } from './token.service';
import {
  LoginDto,
  RefreshTokenDto,
  ChangePasswordDto,
  AuthResponseDto,
} from './dto';
import { UserWithPermissions } from '../casl/casl-ability.factory';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Transform user data to include formatted permissions as 'resource::action' strings
   */
  private formatUserResponse(user: UserWithPermissions) {
    // Extract only the permission strings (not descriptions, categories, etc.)
    const permissions = user.role.permissions
      .filter((rp) => rp.permission.isActive)
      .map((rp) => `${rp.permission.resource}::${rp.permission.action}`);

    // Return user with formatted permissions and minimal role data
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _password, role, ...userWithoutPassword } = user;

    return {
      ...userWithoutPassword,
      permissions, // Array of 'resource::action' strings
      role: {
        id: role.id,
        name: role.name,
        slug: role.slug,
      },
    };
  }

  async login(
    loginDto: LoginDto,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<AuthResponseDto> {
    const { email, password, deviceInfo } = loginDto;

    // Find user by email
    const user = await this.prisma.user.findUnique({
      where: { email },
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
      this.logger.warn(`Login attempt failed: user not found - ${email}`);
      throw new UnauthorizedException('Invalid credentials');
    }

    // Verify password
    const isPasswordValid = await this.passwordService.compare(
      password,
      user.password,
    );

    if (!isPasswordValid) {
      this.logger.warn(`Login attempt failed: invalid password - ${email}`);
      await this.auditService.log({
        userId: user.id,
        action: 'login.failed',
        metadata: { reason: 'invalid_password' },
        ipAddress,
        userAgent,
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if user is active
    if (!user.isActive) {
      this.logger.warn(`Login attempt failed: inactive user - ${email}`);
      throw new UnauthorizedException('User account is inactive');
    }

    // Generate tokens
    const accessToken = this.tokenService.generateAccessToken(user);
    const refreshToken = await this.tokenService.generateRefreshToken(
      user,
      deviceInfo,
      ipAddress,
    );

    // Update last login time
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Create session
    await this.prisma.userSession.create({
      data: {
        userId: user.id,
        deviceInfo,
        ipAddress,
        userAgent,
      },
    });

    // Log successful login
    await this.auditService.log({
      userId: user.id,
      action: 'login.success',
      metadata: { deviceInfo },
      ipAddress,
      userAgent,
    });

    this.logger.log(`User logged in successfully: ${email}`);

    // Format user response with permissions as 'resource::action' strings
    const formattedUser = this.formatUserResponse(user);

    return {
      accessToken,
      refreshToken,
      expiresIn: this.tokenService.getAccessTokenExpirySeconds(),
      user: formattedUser,
    };
  }

  async refresh(
    refreshTokenDto: RefreshTokenDto,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<AuthResponseDto> {
    const { refreshToken } = refreshTokenDto;

    // Validate refresh token
    const tokenUser =
      await this.tokenService.validateRefreshToken(refreshToken);

    // Fetch full user with role and permissions
    const user = await this.prisma.user.findUnique({
      where: { id: tokenUser.id },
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
      throw new UnauthorizedException('User not found');
    }

    // Revoke old refresh token (token rotation)
    await this.tokenService.revokeRefreshToken(refreshToken);

    // Generate new tokens
    const newAccessToken = this.tokenService.generateAccessToken(user);
    const newRefreshToken = await this.tokenService.generateRefreshToken(
      user,
      undefined,
      ipAddress,
    );

    // Log token refresh
    await this.auditService.log({
      userId: user.id,
      action: 'token.refresh',
      ipAddress,
      userAgent,
    });

    this.logger.log(`Tokens refreshed for user: ${user.email}`);

    // Format user response with permissions as 'resource::action' strings
    const formattedUser = this.formatUserResponse(user);

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      expiresIn: this.tokenService.getAccessTokenExpirySeconds(),
      user: formattedUser,
    };
  }

  async logout(
    refreshToken: string,
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    // Revoke the refresh token
    await this.tokenService.revokeRefreshToken(refreshToken);

    // End active sessions
    await this.prisma.userSession.updateMany({
      where: {
        userId,
        isActive: true,
      },
      data: {
        isActive: false,
        endedAt: new Date(),
      },
    });

    // Log logout
    await this.auditService.log({
      userId,
      action: 'logout',
      ipAddress,
      userAgent,
    });

    this.logger.log(`User logged out: ${userId}`);
  }

  async changePassword(
    userId: string,
    changePasswordDto: ChangePasswordDto,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    const { currentPassword, newPassword } = changePasswordDto;

    // Validate new password strength
    if (!this.passwordService.validatePasswordStrength(newPassword)) {
      throw new BadRequestException(
        'Password must be at least 8 characters with uppercase, lowercase, number and special character',
      );
    }

    // Get user
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Verify current password
    const isCurrentPasswordValid = await this.passwordService.compare(
      currentPassword,
      user.password,
    );

    if (!isCurrentPasswordValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    // Hash new password
    const hashedPassword = await this.passwordService.hash(newPassword);

    // Update password
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        password: hashedPassword,
        mustChangePassword: false,
      },
    });

    // Revoke all refresh tokens (force re-login)
    await this.tokenService.revokeAllUserTokens(userId);

    // Log password change
    await this.auditService.log({
      userId,
      action: 'password.change',
      ipAddress,
      userAgent,
    });

    this.logger.log(`Password changed for user: ${user.email}`);
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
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
      throw new NotFoundException('User not found');
    }

    // Format user response with permissions as 'resource::action' strings
    return this.formatUserResponse(user);
  }

  async validateUser(
    email: string,
    password: string,
  ): Promise<Omit<User, 'password'> | null> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return null;
    }

    const isPasswordValid = await this.passwordService.compare(
      password,
      user.password,
    );

    if (!isPasswordValid) {
      return null;
    }

    if (!user.isActive) {
      return null;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _userPassword, ...result } = user;
    return result;
  }
}
