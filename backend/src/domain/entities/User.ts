import { UserRole } from "../enums";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string | null;
  googleId: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type UserPublic = Omit<User, "passwordHash">;
