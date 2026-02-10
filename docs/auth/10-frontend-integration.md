# Frontend Integration Guide

## Overview

This guide provides comprehensive instructions for integrating the Tanseeq authentication system with frontend applications (admin panel web app and mobile app).

## Two Frontend Applications

### 1. Admin Panel (Web)

**Target Users**: Super Admin, Executives, Project Managers, Quantity Surveyors

**Key Features**:
- User management
- Role and permission management
- Project management
- Comprehensive reporting
- System administration

**Technology Stack** (Recommended):
- React or Next.js
- TypeScript
- Axios or Fetch API
- React Query or SWR for data fetching
- React Router for navigation

---

### 2. Mobile App (Foremen, Surveyors)

**Target Users**: Foremen, Timekeepers, Site Engineers

**Key Features**:
- Daily Site Diary (DSD) creation
- Resource assignment
- Time tracking
- Mobile-optimized UI

**Technology Stack** (Recommended):
- React Native or Flutter
- TypeScript
- Axios for HTTP requests
- React Navigation
- Secure storage for tokens

---

## Authentication Flow Implementation

### 1. Login

#### API Request

```typescript
// api/auth.ts
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: {
      id: string;
      name: string;
      slug: string;
    };
    isSuperAdmin: boolean;
    lastLoginAt: string;
  };
}

export const login = async (credentials: LoginRequest): Promise<LoginResponse> => {
  const response = await axios.post(`${API_BASE_URL}/auth/login`, credentials);
  return response.data;
};
```

---

#### React Hook

```typescript
// hooks/useAuth.ts
import { useState } from 'react';
import { login as apiLogin } from '../api/auth';
import { setTokens, getAccessToken } from '../utils/token';

export const useAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await apiLogin({ email, password });

      // Store tokens
      setTokens(response.accessToken, response.refreshToken);

      // Store user data
      localStorage.setItem('user', JSON.stringify(response.user));

      return response.user;
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Login failed';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  };

  const isAuthenticated = () => {
    return !!getAccessToken();
  };

  return { login, logout, isAuthenticated, isLoading, error };
};
```

---

#### Login Component

```tsx
// components/LoginForm.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const LoginForm: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, isLoading, error } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      // Error is handled by useAuth hook
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={isLoading}
        />
      </div>

      <div>
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          disabled={isLoading}
        />
      </div>

      {error && <div className="error">{error}</div>}

      <button type="submit" disabled={isLoading}>
        {isLoading ? 'Logging in...' : 'Login'}
      </button>
    </form>
  );
};
```

---

### 2. Token Storage

#### Web (localStorage or sessionStorage)

```typescript
// utils/token.ts

// Store tokens
export const setTokens = (accessToken: string, refreshToken: string) => {
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
};

// Get access token
export const getAccessToken = (): string | null => {
  return localStorage.getItem('accessToken');
};

// Get refresh token
export const getRefreshToken = (): string | null => {
  return localStorage.getItem('refreshToken');
};

// Remove tokens
export const removeTokens = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
};
```

**Security Considerations**:
- ✅ Use `httpOnly` cookies for tokens (most secure, requires backend changes)
- ✅ Use `sessionStorage` for sensitive applications (cleared on tab close)
- ⚠️ `localStorage` persists across sessions (convenient but less secure)
- ❌ Never store tokens in plain JavaScript variables only

---

#### Mobile (Secure Storage)

```typescript
// React Native with react-native-keychain
import * as Keychain from 'react-native-keychain';

export const setTokens = async (accessToken: string, refreshToken: string) => {
  await Keychain.setGenericPassword('tokens', JSON.stringify({
    accessToken,
    refreshToken,
  }));
};

export const getTokens = async () => {
  const credentials = await Keychain.getGenericPassword();
  if (credentials) {
    return JSON.parse(credentials.password);
  }
  return null;
};

export const removeTokens = async () => {
  await Keychain.resetGenericPassword();
};
```

---

### 3. Axios Interceptors

#### Request Interceptor (Add Token)

```typescript
// utils/axios.ts
import axios from 'axios';
import { getAccessToken, getRefreshToken, setTokens, removeTokens } from './token';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

// Create axios instance
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - add token to requests
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);
```

---

#### Response Interceptor (Token Refresh)

```typescript
// Response interceptor - handle token refresh
let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });

  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If error is 401 and we haven't tried to refresh yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // If already refreshing, queue this request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = getRefreshToken();

      if (!refreshToken) {
        // No refresh token, redirect to login
        removeTokens();
        window.location.href = '/login';
        return Promise.reject(error);
      }

      try {
        // Refresh tokens
        const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refreshToken,
        });

        const { accessToken, refreshToken: newRefreshToken } = response.data;

        // Store new tokens
        setTokens(accessToken, newRefreshToken);

        // Update authorization header
        api.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;

        // Process queued requests
        processQueue(null, accessToken);

        // Retry original request
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed, redirect to login
        processQueue(refreshError, null);
        removeTokens();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
```

---

### 4. Protected Routes

```tsx
// components/ProtectedRoute.tsx
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { getAccessToken } from '../utils/token';

export const ProtectedRoute: React.FC = () => {
  const token = getAccessToken();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

// App.tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { UsersPage } from './pages/UsersPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/users" element={<UsersPage />} />
          {/* ... more protected routes */}
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
```

---

### 5. Permission-Based UI

#### Permission Checker Utility

```typescript
// utils/permissions.ts
export interface User {
  id: string;
  email: string;
  role: {
    id: string;
    name: string;
    slug: string;
    permissions: Array<{
      permission: {
        resource: string;
        action: string;
      };
    }>;
  };
  isSuperAdmin: boolean;
}

export const hasPermission = (
  user: User | null,
  resource: string,
  action: string
): boolean => {
  if (!user) return false;

  // Super admin has all permissions
  if (user.isSuperAdmin) return true;

  // Check if user has specific permission
  return user.role.permissions.some(
    (rp) =>
      rp.permission.resource === resource &&
      rp.permission.action === action
  );
};

export const hasAnyPermission = (
  user: User | null,
  permissions: Array<{ resource: string; action: string }>
): boolean => {
  return permissions.some((perm) =>
    hasPermission(user, perm.resource, perm.action)
  );
};

export const hasAllPermissions = (
  user: User | null,
  permissions: Array<{ resource: string; action: string }>
): boolean => {
  return permissions.every((perm) =>
    hasPermission(user, perm.resource, perm.action)
  );
};
```

---

#### Permission-Based Component

```tsx
// components/PermissionGate.tsx
import React from 'react';
import { hasPermission } from '../utils/permissions';
import { useUser } from '../hooks/useUser';

interface PermissionGateProps {
  resource: string;
  action: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const PermissionGate: React.FC<PermissionGateProps> = ({
  resource,
  action,
  children,
  fallback = null,
}) => {
  const user = useUser();

  if (hasPermission(user, resource, action)) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
};

// Usage
<PermissionGate resource="users" action="create">
  <button onClick={handleCreateUser}>Create User</button>
</PermissionGate>

// With fallback
<PermissionGate
  resource="users"
  action="create"
  fallback={<p>You don't have permission to create users</p>}
>
  <button onClick={handleCreateUser}>Create User</button>
</PermissionGate>
```

---

#### Conditional Rendering

```tsx
// Example: User List with Actions
import { hasPermission } from '../utils/permissions';
import { useUser } from '../hooks/useUser';

export const UserList: React.FC = () => {
  const user = useUser();
  const canCreateUsers = hasPermission(user, 'users', 'create');
  const canUpdateUsers = hasPermission(user, 'users', 'update');
  const canDeleteUsers = hasPermission(user, 'users', 'delete');

  return (
    <div>
      <h1>Users</h1>

      {canCreateUsers && (
        <button onClick={handleCreate}>Create User</button>
      )}

      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            {(canUpdateUsers || canDeleteUsers) && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td>{user.firstName} {user.lastName}</td>
              <td>{user.email}</td>
              <td>{user.role.name}</td>
              {(canUpdateUsers || canDeleteUsers) && (
                <td>
                  {canUpdateUsers && (
                    <button onClick={() => handleEdit(user.id)}>Edit</button>
                  )}
                  {canDeleteUsers && (
                    <button onClick={() => handleDelete(user.id)}>Delete</button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
```

---

### 6. API Client Examples

#### Fetch Current User

```typescript
// api/users.ts
import { api } from '../utils/axios';

export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

// Hook
import { useQuery } from 'react-query';

export const useCurrentUser = () => {
  return useQuery('currentUser', getCurrentUser, {
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 1,
  });
};

// Usage
const { data: user, isLoading, error } = useCurrentUser();
```

---

#### List Users

```typescript
// api/users.ts
export interface UserQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  roleId?: string;
  isActive?: boolean;
}

export const getUsers = async (params: UserQueryParams) => {
  const response = await api.get('/users', { params });
  return response.data;
};

// Hook
export const useUsers = (params: UserQueryParams) => {
  return useQuery(['users', params], () => getUsers(params), {
    keepPreviousData: true,
  });
};

// Usage
const [page, setPage] = useState(1);
const [search, setSearch] = useState('');

const { data, isLoading } = useUsers({
  page,
  limit: 10,
  search,
});
```

---

#### Create User

```typescript
// api/users.ts
export interface CreateUserDto {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  employeeId?: string;
  roleId: string;
  password: string;
}

export const createUser = async (data: CreateUserDto) => {
  const response = await api.post('/users', data);
  return response.data;
};

// Hook
import { useMutation, useQueryClient } from 'react-query';

export const useCreateUser = () => {
  const queryClient = useQueryClient();

  return useMutation(createUser, {
    onSuccess: () => {
      // Invalidate users query to refetch
      queryClient.invalidateQueries('users');
    },
  });
};

// Usage
const createUserMutation = useCreateUser();

const handleSubmit = async (data: CreateUserDto) => {
  try {
    await createUserMutation.mutateAsync(data);
    alert('User created successfully');
  } catch (error: any) {
    alert(error.response?.data?.message || 'Failed to create user');
  }
};
```

---

### 7. Error Handling

#### Global Error Handler

```typescript
// utils/errorHandler.ts
import { AxiosError } from 'axios';

export const handleApiError = (error: unknown): string => {
  if (error instanceof AxiosError) {
    // Network error
    if (!error.response) {
      return 'Network error. Please check your connection.';
    }

    // API error response
    const message = error.response.data?.message;

    // Handle array of messages (validation errors)
    if (Array.isArray(message)) {
      return message.join(', ');
    }

    // Handle string message
    if (typeof message === 'string') {
      return message;
    }

    // Fallback based on status code
    switch (error.response.status) {
      case 400:
        return 'Invalid request. Please check your input.';
      case 401:
        return 'Unauthorized. Please login again.';
      case 403:
        return 'You don\'t have permission to perform this action.';
      case 404:
        return 'Resource not found.';
      case 429:
        return 'Too many requests. Please try again later.';
      case 500:
        return 'Server error. Please try again later.';
      default:
        return 'An error occurred. Please try again.';
    }
  }

  return 'An unexpected error occurred.';
};
```

---

#### Error Toast/Notification

```tsx
// components/ErrorToast.tsx
import { useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { handleApiError } from '../utils/errorHandler';

export const useApiErrorToast = (error: unknown) => {
  useEffect(() => {
    if (error) {
      const message = handleApiError(error);
      toast.error(message);
    }
  }, [error]);
};

// Usage in component
const { error } = useUsers({ page: 1 });
useApiErrorToast(error);
```

---

### 8. Logout Implementation

```typescript
// api/auth.ts
export const logout = async (refreshToken: string) => {
  await api.post('/auth/logout', { refreshToken });
};

// Hook
export const useLogout = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const logoutMutation = useMutation(logout, {
    onSuccess: () => {
      // Clear tokens
      removeTokens();

      // Clear all cached data
      queryClient.clear();

      // Redirect to login
      navigate('/login');
    },
  });

  const handleLogout = async () => {
    const refreshToken = getRefreshToken();

    if (refreshToken) {
      try {
        await logoutMutation.mutateAsync(refreshToken);
      } catch (error) {
        // Even if API call fails, clear local tokens
        removeTokens();
        queryClient.clear();
        navigate('/login');
      }
    } else {
      // No refresh token, just clear and redirect
      removeTokens();
      queryClient.clear();
      navigate('/login');
    }
  };

  return { handleLogout, isLoading: logoutMutation.isLoading };
};

// Usage
const { handleLogout, isLoading } = useLogout();

<button onClick={handleLogout} disabled={isLoading}>
  {isLoading ? 'Logging out...' : 'Logout'}
</button>
```

---

### 9. Change Password

```typescript
// api/auth.ts
export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

export const changePassword = async (data: ChangePasswordDto) => {
  const response = await api.post('/auth/change-password', data);
  return response.data;
};

// Component
export const ChangePasswordForm: React.FC = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const changePasswordMutation = useMutation(changePassword, {
    onSuccess: () => {
      alert('Password changed successfully. Please login again.');
      // Logout and redirect to login
      removeTokens();
      window.location.href = '/login';
    },
    onError: (error: any) => {
      setError(handleApiError(error));
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    await changePasswordMutation.mutateAsync({
      currentPassword,
      newPassword,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="password"
        placeholder="Current Password"
        value={currentPassword}
        onChange={(e) => setCurrentPassword(e.target.value)}
        required
      />
      <input
        type="password"
        placeholder="New Password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        required
      />
      <input
        type="password"
        placeholder="Confirm New Password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        required
      />

      {error && <div className="error">{error}</div>}

      <button type="submit" disabled={changePasswordMutation.isLoading}>
        {changePasswordMutation.isLoading ? 'Changing...' : 'Change Password'}
      </button>
    </form>
  );
};
```

---

### 10. Force Password Change

```tsx
// components/ForcePasswordChange.tsx
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCurrentUser } from '../hooks/useCurrentUser';

export const ForcePasswordChange: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();

  useEffect(() => {
    if (user && user.mustChangePassword) {
      navigate('/change-password', { replace: true });
    }
  }, [user, navigate]);

  return <>{children}</>;
};

// Wrap app with ForcePasswordChange
<ForcePasswordChange>
  <App />
</ForcePasswordChange>
```

---

## Mobile-Specific Considerations

### 1. React Native Axios Setup

```typescript
// Similar to web, but with react-native-keychain for token storage
import axios from 'axios';
import * as Keychain from 'react-native-keychain';

const API_BASE_URL = 'https://api.tanseeq.com';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

// Request interceptor
api.interceptors.request.use(async (config) => {
  const credentials = await Keychain.getGenericPassword();
  if (credentials) {
    const { accessToken } = JSON.parse(credentials.password);
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// Response interceptor (similar to web)
```

---

### 2. Biometric Authentication (Optional)

```typescript
// React Native with react-native-biometrics
import ReactNativeBiometrics from 'react-native-biometrics';

const rnBiometrics = new ReactNativeBiometrics();

export const authenticateWithBiometrics = async (): Promise<boolean> => {
  try {
    const { available, biometryType } = await rnBiometrics.isSensorAvailable();

    if (available) {
      const { success } = await rnBiometrics.simplePrompt({
        promptMessage: 'Authenticate to login',
      });

      return success;
    }

    return false;
  } catch (error) {
    console.error('Biometric authentication failed:', error);
    return false;
  }
};

// Usage
const handleBiometricLogin = async () => {
  const authenticated = await authenticateWithBiometrics();

  if (authenticated) {
    // Retrieve stored credentials and login
    const credentials = await Keychain.getGenericPassword();
    if (credentials) {
      const { email, password } = JSON.parse(credentials.password);
      await login(email, password);
    }
  }
};
```

---

## Best Practices

### Security

- ✅ Always use HTTPS in production
- ✅ Store tokens securely (httpOnly cookies or secure storage)
- ✅ Implement automatic token refresh
- ✅ Clear tokens on logout
- ✅ Handle 401 errors globally (redirect to login)
- ✅ Validate user input on frontend before sending to API
- ❌ Never log tokens or sensitive data
- ❌ Never expose tokens in URL parameters
- ❌ Don't store tokens in plain JavaScript variables only

### Performance

- ✅ Cache API responses with React Query or SWR
- ✅ Implement pagination for large lists
- ✅ Debounce search inputs
- ✅ Use optimistic updates for better UX
- ✅ Lazy load routes and components
- ❌ Don't fetch data on every render
- ❌ Don't make unnecessary API calls

### User Experience

- ✅ Show loading states
- ✅ Display clear error messages
- ✅ Implement offline support (mobile)
- ✅ Auto-save form data
- ✅ Confirm destructive actions
- ✅ Show success feedback
- ❌ Don't block UI during loading
- ❌ Don't show technical error messages to users

### Code Organization

- ✅ Separate API logic from components
- ✅ Use custom hooks for reusable logic
- ✅ Type everything with TypeScript
- ✅ Create reusable components (PermissionGate, ProtectedRoute)
- ✅ Centralize axios configuration
- ❌ Don't duplicate API calls across components
- ❌ Don't hardcode API endpoints

---

## Testing

### Unit Tests (Jest + React Testing Library)

```typescript
// __tests__/hooks/useAuth.test.ts
import { renderHook, act } from '@testing-library/react-hooks';
import { useAuth } from '../../hooks/useAuth';
import * as api from '../../api/auth';

jest.mock('../../api/auth');

describe('useAuth', () => {
  it('should login successfully', async () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      role: { id: '1', name: 'Admin', slug: 'admin' },
      isSuperAdmin: false,
    };

    (api.login as jest.Mock).mockResolvedValue({
      accessToken: 'token',
      refreshToken: 'refresh',
      user: mockUser,
    });

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      const user = await result.current.login('test@example.com', 'password');
      expect(user).toEqual(mockUser);
    });

    expect(result.current.isAuthenticated()).toBe(true);
  });

  it('should handle login failure', async () => {
    (api.login as jest.Mock).mockRejectedValue(new Error('Invalid credentials'));

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      try {
        await result.current.login('test@example.com', 'wrong');
      } catch (error) {
        expect(error).toBeDefined();
      }
    });

    expect(result.current.isAuthenticated()).toBe(false);
  });
});
```

---

### Integration Tests

```typescript
// __tests__/integration/auth.test.ts
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginForm } from '../../components/LoginForm';
import { server } from '../../mocks/server';
import { rest } from 'msw';

describe('Login Flow', () => {
  it('should login and redirect to dashboard', async () => {
    render(<LoginForm />);

    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/password/i);
    const submitButton = screen.getByRole('button', { name: /login/i });

    await userEvent.type(emailInput, 'admin@tanseeq.com');
    await userEvent.type(passwordInput, 'Tanseeq@2024');
    await userEvent.click(submitButton);

    await waitFor(() => {
      expect(window.location.pathname).toBe('/dashboard');
    });
  });

  it('should show error on invalid credentials', async () => {
    server.use(
      rest.post('/auth/login', (req, res, ctx) => {
        return res(
          ctx.status(401),
          ctx.json({ message: 'Invalid credentials' })
        );
      })
    );

    render(<LoginForm />);

    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/password/i);
    const submitButton = screen.getByRole('button', { name: /login/i });

    await userEvent.type(emailInput, 'admin@tanseeq.com');
    await userEvent.type(passwordInput, 'wrong');
    await userEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/invalid credentials/i)).toBeInTheDocument();
    });
  });
});
```

---

## Troubleshooting

### Issue: Token not included in requests

**Solution**: Check axios interceptor is set up correctly and token is stored.

### Issue: Infinite redirect loop

**Solution**: Ensure protected routes check token existence, not validity.

### Issue: 401 errors after token expires

**Solution**: Implement token refresh in axios response interceptor.

### Issue: Permission checks not working

**Solution**: Ensure user permissions are loaded from `/auth/me` endpoint.

---

## Complete Example Repository

For a complete working example, see:
- **Admin Panel**: (To be created)
- **Mobile App**: (To be created)

---

## Next Steps

- Implement authentication in your frontend
- Add permission-based UI elements
- Set up error handling and monitoring
- Implement offline support (mobile)
- Add biometric authentication (mobile)
- Set up automated testing
- Review [Security Considerations](./08-security.md) for production deployment

---

## Support

For integration issues:
1. Check browser/network console for errors
2. Verify API endpoints are correct
3. Test with Postman/Swagger first
4. Check token format and expiration
5. Review CORS configuration
6. Contact backend development team
