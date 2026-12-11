import { prisma } from "../../../utils/prisma";
import type { GetDeletedAccountsInput } from "../schemas/getDeletedAccounts.schema";

export abstract class GetDeletedAccountsRepository {
  static findAll(input: GetDeletedAccountsInput) {
    return prisma.account
      .findMany({
        where: {
          deletedAt: { not: null },
          ...(input.email ? { email: { contains: input.email } } : {}),
          ...(input.name ? { fullname: { contains: input.name } } : {}),
          ...(input.nip ? { nip: { contains: input.nip } } : {}),
        },
        orderBy: [{ deletedAt: "desc" }, { id: "asc" }],
        skip: (input.page - 1) * input.limit,
        take: input.limit,
        select: {
          id: true,
          sub: true,
          nip: true,
          fullname: true,
          email: true,
          profilePicture: true,
          role: true,
          sex: true,
          phoneNo: true,
          address: true,
          isVerified: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
        },
      })
      .then((accounts) =>
        accounts.map((account) => ({
          id: account.id,
          sub: account.sub,
          nip: account.nip?.trimEnd() ?? null,
          fullname: account.fullname,
          email: account.email,
          profile_picture: account.profilePicture,
          role: account.role,
          sex: account.sex,
          phone_no: account.phoneNo,
          address: account.address,
          is_verified: account.isVerified,
          created_at: account.createdAt,
          updated_at: account.updatedAt,
          deleted_at: account.deletedAt,
        })),
      );
  }
}
