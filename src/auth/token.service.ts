import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type ms from 'ms';
import { PrismaService } from '../prisma';
import { User } from '@prisma/client';

export interface JwtPayload {
  sub: string;
  email: string;
  roleId: string;
  isSuperAdmin: boolean;
}

@Injectable()
export class TokenService {
  private readonly logger = new Logger(TokenService.name);
  private readonly jwtSecret: string;
  private readonly jwtExpiresIn: string;
  private readonly jwtRefreshSecret: string;
  private readonly jwtRefreshExpiresIn: string;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.jwtSecret = this.configService.get<string>('jwt.secret')!;
    this.jwtExpiresIn = this.configService.get<string>('jwt.expiresIn')!;
    this.jwtRefreshSecret =
      this.configService.get<string>('jwt.refreshSecret')!;
    this.jwtRefreshExpiresIn = this.configService.get<string>(
      'jwt.refreshExpiresIn',
    )!;
  }

  generateAccessToken(user: User): string {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      roleId: user.roleId,
      isSuperAdmin: user.isSuperAdmin,
    };

    return this.jwtService.sign(payload, {
      secret: this.jwtSecret,
      expiresIn: this.jwtExpiresIn as ms.StringValue | number,
    });
  }

  async generateRefreshToken(
    user: User,
    deviceInfo?: string,
    ipAddress?: string,
  ): Promise<string> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      roleId: user.roleId,
      isSuperAdmin: user.isSuperAdmin,
    };

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.jwtRefreshSecret,
      expiresIn: this.jwtRefreshExpiresIn as ms.StringValue | number,
    });

    // Calculate expiration date
    const expiresAt = this.calculateExpirationDate(this.jwtRefreshExpiresIn);

    // Store refresh token in database
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: refreshToken,
        deviceInfo,
        ipAddress,
        expiresAt,
      },
    });

    return refreshToken;
  }

  async validateRefreshToken(token: string): Promise<User> {
    try {
      // Verify JWT signature
      this.jwtService.verify<JwtPayload>(token, {
        secret: this.jwtRefreshSecret,
      });

      // Check if token exists in database and is not revoked
      const refreshToken = await this.prisma.refreshToken.findUnique({
        where: { token },
        include: { user: true },
      });

      if (!refreshToken) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      if (refreshToken.isRevoked) {
        throw new UnauthorizedException('Refresh token has been revoked');
      }

      if (new Date() > refreshToken.expiresAt) {
        throw new UnauthorizedException('Refresh token has expired');
      }

      if (!refreshToken.user.isActive) {
        throw new UnauthorizedException('User account is inactive');
      }

      return refreshToken.user;
    } catch (error) {
      this.logger.error('Failed to validate refresh token', error);
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async revokeRefreshToken(token: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { token },
      data: {
        isRevoked: true,
        revokedAt: new Date(),
      },
    });
  }

  async revokeAllUserTokens(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: {
        userId,
        isRevoked: false,
      },
      data: {
        isRevoked: true,
        revokedAt: new Date(),
      },
    });
  }

  getAccessTokenExpirySeconds(): number {
    return this.parseExpiryToSeconds(this.jwtExpiresIn);
  }

  private calculateExpirationDate(expiresIn: string): Date {
    const seconds = this.parseExpiryToSeconds(expiresIn);
    return new Date(Date.now() + seconds * 1000);
  }

  private parseExpiryToSeconds(expiry: string): number {
    const match = expiry.match(/^(\d+)([smhd])$/);
    if (!match) return 900; // Default 15 minutes

    const value = parseInt(match[1], 10);
    const unit = match[2];

    switch (unit) {
      case 's':
        return value;
      case 'm':
        return value * 60;
      case 'h':
        return value * 60 * 60;
      case 'd':
        return value * 24 * 60 * 60;
      default:
        return 900;
    }
  }
}
