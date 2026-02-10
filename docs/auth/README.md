# Tanseeq Authentication & Authorization System

Complete documentation for the Tanseeq PCT (Productivity & Cost Tracking) authentication and authorization system.

## Table of Contents

1. [Architecture Overview](./01-architecture.md)
   - System design and design decisions
   - Module structure
   - Technology stack

2. [Database Schema](./02-database-schema.md)
   - Entity relationships
   - Model definitions
   - Indexes and constraints

3. [Authentication Flow](./03-authentication.md)
   - JWT implementation
   - Login process
   - Token refresh mechanism
   - Logout and session management
   - Password management

4. [Authorization System](./04-authorization.md)
   - CASL implementation
   - Role-based access control
   - Permission system
   - Dynamic ability creation

5. [API Endpoints](./05-api-endpoints.md)
   - Authentication endpoints
   - User management endpoints
   - Role management endpoints
   - Permission endpoints
   - Audit log endpoints

6. [Setup Guide](./06-setup-guide.md)
   - Installation steps
   - Environment configuration
   - Database setup
   - Running the application

7. [Testing Guide](./07-testing.md)
   - Testing authentication flow
   - Testing authorization
   - Testing with different roles
   - API testing with Postman/Swagger

8. [Security Considerations](./08-security.md)
   - Password security
   - Token security
   - API security
   - Best practices

9. [Seed Data](./09-seed-data.md)
   - Initial super admin
   - Mock employees
   - Roles and permissions
   - Seeding process

10. [Frontend Integration](./10-frontend-integration.md)
    - Admin panel integration
    - Mobile app integration
    - Token storage
    - API communication

## Quick Start

For a quick start, follow these steps:

1. Install dependencies:
   ```bash
   npm install
   ```

2. Set up environment variables (see [Setup Guide](./06-setup-guide.md))

3. Run database migrations:
   ```bash
   npm run prisma:migrate:dev
   ```

4. Seed the database:
   ```bash
   npm run prisma:seed
   ```

5. Start the application:
   ```bash
   npm run start:dev
   ```

6. Test login with super admin:
   - Email: `admin@tanseeq.com`
   - Password: `Tanseeq@2024`

## System Overview

The Tanseeq authentication system provides:

- **JWT-based authentication** with access tokens (15 min) and refresh tokens (7 days)
- **CASL-based authorization** for flexible, fine-grained permission control
- **Role-based access control** with 7 predefined roles and ability to create custom roles
- **Dynamic permission assignment** where super admin can assign/remove permissions to roles
- **Audit logging** for all authentication and authorization events
- **Session management** to track active user sessions
- **Password security** with bcrypt hashing and strength validation
- **Token rotation** for enhanced security
- **Two frontend support** - Admin panel (web) and mobile app (foremen, surveyors)

## Key Features

✅ No public signup - only super admin creates accounts
✅ Flexible role and permission management
✅ JWT authentication with token refresh
✅ CASL for fine-grained authorization
✅ Comprehensive audit logging
✅ Session tracking with device info
✅ Password strength validation
✅ Soft delete (deactivation) instead of hard delete
✅ 20 mock employees with Omani names for testing
✅ Swagger/OpenAPI documentation
✅ Future-ready for HRworks integration

## Architecture Highlights

- **Modular design** following NestJS best practices
- **Global JWT guard** with `@Public()` decorator for public routes
- **Permission guard** using CASL for fine-grained access control
- **Audit interceptor** for automatic logging of critical actions
- **Token service** with refresh token rotation
- **Password service** with bcrypt hashing (12 salt rounds)
- **User service** with soft delete and activation/deactivation

## Support

For issues or questions, please refer to the detailed documentation in each section or contact the development team.
