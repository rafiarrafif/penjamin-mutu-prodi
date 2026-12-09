import { prisma } from "../../../utils/prisma";

export abstract class FindAccountsRepository {
  static find(input: { search: string; page: number; limit: number }) {
    return prisma.account.findMany({
      where: {
        deletedAt: null,
        ...(input.search
          ? {
              OR: [
                { email: { contains: input.search } },
                { fullname: { contains: input.search } },
                { nip: { contains: input.search } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        fullname: true,
        nip: true,
        email: true,
        profilePicture: true,
        role: true,
      },
      orderBy: [{ fullname: "asc" }, { id: "asc" }],
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    });
  }
}
