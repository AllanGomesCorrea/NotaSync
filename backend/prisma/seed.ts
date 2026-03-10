import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const existingAdmin = await prisma.user.findUnique({
    where: { email: "superadmin@notasync.com" },
  });

  if (existingAdmin) {
    console.log("Super Admin já existe — seed ignorado.");
    return;
  }

  const passwordHash = await bcrypt.hash("superadmin", 12);

  const admin = await prisma.user.create({
    data: {
      name: "Super Admin",
      email: "superadmin@notasync.com",
      password_hash: passwordHash,
      role: "SUPER_ADMIN",
    },
  });

  console.log(`Super Admin criado: ${admin.email} (id: ${admin.id})`);
}

main()
  .catch((e) => {
    console.error("Erro no seed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
