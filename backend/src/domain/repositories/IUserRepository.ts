import { User, UserPublic } from "../entities";

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash?: string | null;
  googleId?: string | null;
  role?: string;
}

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByGoogleId(googleId: string): Promise<User | null>;
  create(data: CreateUserData): Promise<UserPublic>;
  update(id: string, data: Partial<Pick<User, "name" | "email" | "passwordHash" | "googleId">>): Promise<UserPublic>;
  findAll(page: number, limit: number): Promise<{ users: UserPublic[]; total: number }>;
  count(): Promise<number>;
  toggleActive(id: string, isActive: boolean): Promise<UserPublic>;
  delete(id: string): Promise<void>;
}
