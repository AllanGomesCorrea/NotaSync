import { User, UserPublic } from "../../../domain/entities";
import { IUserRepository, CreateUserData } from "../../../domain/repositories";
import { prisma } from "../prisma/client";

function toUserPublic(user: {
  id: string;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}): UserPublic {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as UserPublic["role"],
    isActive: user.is_active,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}

function toUser(row: {
  id: string;
  name: string;
  email: string;
  password_hash: string | null;
  google_id: string | null;
  role: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    googleId: row.google_id,
    role: row.role as User["role"],
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class PrismaUserRepository implements IUserRepository {
  async findById(id: string): Promise<User | null> {
    const row = await prisma.user.findUnique({ where: { id } });
    return row ? toUser(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await prisma.user.findUnique({ where: { email } });
    return row ? toUser(row) : null;
  }

  async findByGoogleId(googleId: string): Promise<User | null> {
    const row = await prisma.user.findUnique({ where: { google_id: googleId } });
    return row ? toUser(row) : null;
  }

  async create(data: CreateUserData): Promise<UserPublic> {
    const row = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password_hash: data.passwordHash ?? null,
        google_id: data.googleId ?? null,
        role: (data.role as "SUPER_ADMIN" | "USER") ?? "USER",
      },
    });
    return toUserPublic(row);
  }

  async update(
    id: string,
    data: Partial<Pick<User, "name" | "email" | "passwordHash" | "googleId">>,
  ): Promise<UserPublic> {
    const updateData: Record<string, unknown> = {};
    if (data.name) updateData.name = data.name;
    if (data.email) updateData.email = data.email;
    if (data.passwordHash) updateData.password_hash = data.passwordHash;
    if (data.googleId !== undefined) updateData.google_id = data.googleId;

    const row = await prisma.user.update({ where: { id }, data: updateData });
    return toUserPublic(row);
  }

  async findAll(page: number, limit: number): Promise<{ users: UserPublic[]; total: number }> {
    const [rows, total] = await Promise.all([
      prisma.user.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { created_at: "desc" },
        select: { id: true, name: true, email: true, role: true, is_active: true, created_at: true, updated_at: true },
      }),
      prisma.user.count(),
    ]);
    return {
      users: rows.map(toUserPublic),
      total,
    };
  }

  async count(): Promise<number> {
    return prisma.user.count();
  }

  async toggleActive(id: string, isActive: boolean): Promise<UserPublic> {
    const row = await prisma.user.update({
      where: { id },
      data: { is_active: isActive },
    });
    return toUserPublic(row);
  }

  async delete(id: string): Promise<void> {
    await prisma.$transaction([
      prisma.noteOperation.deleteMany({
        where: { brokerage_note: { user_id: id } },
      }),
      prisma.brokerageNote.deleteMany({ where: { user_id: id } }),
      prisma.importJob.deleteMany({ where: { user_id: id } }),
      prisma.user.delete({ where: { id } }),
    ]);
  }
}
