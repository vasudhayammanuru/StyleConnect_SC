import type { Specialization, UserProfile, UserRole } from '../types/models';

export interface LoginInput {
  email: string;
  password: string;
  role: UserRole;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  city: string;
  role: UserRole;
  preferredStyles?: Specialization[];
  studioName?: string;
}

export interface AuthValidationError {
  field: string;
  message: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin(input: LoginInput): AuthValidationError | null {
  if (!input.email.trim() || !EMAIL_RE.test(input.email.trim())) {
    return { field: 'email', message: 'Please enter a valid email address.' };
  }
  if (!input.password || input.password.length < 6) {
    return { field: 'password', message: 'Password must be at least 6 characters.' };
  }
  return null;
}

export function validateRegister(input: RegisterInput): AuthValidationError | null {
  if (!input.name.trim() || input.name.trim().length < 2) {
    return { field: 'name', message: 'Please enter your full name.' };
  }
  if (!input.email.trim() || !EMAIL_RE.test(input.email.trim())) {
    return { field: 'email', message: 'Please enter a valid email address.' };
  }
  if (!input.password || input.password.length < 6) {
    return { field: 'password', message: 'Password must be at least 6 characters.' };
  }
  if (!input.city.trim()) {
    return { field: 'city', message: 'Please enter your city.' };
  }
  return null;
}

/**
 * Modular auth boundary — replace body with supabase.auth.signInWithPassword
 * when connecting a live Supabase project.
 */
export function buildUserFromLogin(input: LoginInput): UserProfile {
  const emailName = input.email.split('@')[0].replace(/[._-]+/g, ' ');
  const formattedName = emailName
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

  if (input.role === 'designer') {
    return {
      id: 'user-designer-demo',
      name: formattedName || 'Ananya Rao',
      email: input.email.trim(),
      role: 'designer',
      city: 'Hyderabad',
      bio: 'Curating timeless bridal and festive couture.',
      joinedAt: '2026',
      designerId: 'des-ananya',
    };
  }

  return {
    id: 'cust-demo',
    name: formattedName || 'Priya Sharma',
    email: input.email.trim(),
    role: 'customer',
    city: 'Bengaluru',
    bio: 'Looking for refined ethnic and evening ensembles.',
    joinedAt: '2026',
    preferredStyles: ['Ethnic Wear', 'Western Wear'],
  };
}

export function buildUserFromRegister(input: RegisterInput): UserProfile {
  const id = `${input.role === 'designer' ? 'user-des' : 'cust'}-${Date.now()}`;
  return {
    id,
    name: input.name.trim(),
    email: input.email.trim(),
    role: input.role,
    city: input.city.trim(),
    bio:
      input.role === 'designer'
        ? `Independent designer at ${input.studioName?.trim() || `${input.name.trim()} Studio`}.`
        : 'Exploring personalized styling on StyleConnect.',
    joinedAt: '2026',
    preferredStyles: input.preferredStyles?.length ? input.preferredStyles : ['Ethnic Wear'],
    designerId: input.role === 'designer' ? 'des-ananya' : undefined,
  };
}
