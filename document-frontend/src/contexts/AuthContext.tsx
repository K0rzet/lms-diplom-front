import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { User, UserRole } from '../types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  updateProfile: (data: Partial<User>) => Promise<void>;
}

interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: UserRole;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Моковые данные пользователей для демонстрации
const mockUsers: (User & { password: string })[] = [
  {
    id: 1,
    email: 'student@focusuma.ru',
    password: 'student123',
    firstName: 'Иван',
    lastName: 'Петров',
    role: 'STUDENT',
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    email: 'teacher@focusuma.ru',
    password: 'teacher123',
    firstName: 'Мария',
    lastName: 'Сидорова',
    role: 'TEACHER',
    createdAt: new Date().toISOString(),
  },
  {
    id: 3,
    email: 'admin@focusuma.ru',
    password: 'admin123',
    firstName: 'Алексей',
    lastName: 'Администратор',
    role: 'ADMIN',
    createdAt: new Date().toISOString(),
  },
];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Проверяем сохраненную сессию
    const savedUser = localStorage.getItem('focusuma_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    // Имитация задержки API
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const foundUser = mockUsers.find(u => u.email === email && u.password === password);
    if (!foundUser) {
      setIsLoading(false);
      throw new Error('Неверный email или пароль');
    }
    
    const { password: _, ...userWithoutPassword } = foundUser;
    setUser(userWithoutPassword);
    localStorage.setItem('focusuma_user', JSON.stringify(userWithoutPassword));
    setIsLoading(false);
  };

  const register = async (data: RegisterData) => {
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    
    if (mockUsers.some(u => u.email === data.email)) {
      setIsLoading(false);
      throw new Error('Пользователь с таким email уже существует');
    }
    
    const newUser: User = {
      id: mockUsers.length + 1,
      email: data.email,
      firstName: data.firstName,
      lastName: data.lastName,
      role: data.role,
      createdAt: new Date().toISOString(),
    };
    
    setUser(newUser);
    localStorage.setItem('focusuma_user', JSON.stringify(newUser));
    setIsLoading(false);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('focusuma_user');
  };

  const updateProfile = async (data: Partial<User>) => {
    if (!user) return;
    await new Promise(resolve => setTimeout(resolve, 500));
    const updatedUser = { ...user, ...data };
    setUser(updatedUser);
    localStorage.setItem('focusuma_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

