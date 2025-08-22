export interface LoginRequest {
  email: string;
  password: string;
}

export interface SignupRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  organization?: string;
}

export interface AuthResponse {
  access_token: string;
  user: {
    image: string;
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  };
}

export interface User {
  image: any;
  studentId: string;
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  organization?: string;
}