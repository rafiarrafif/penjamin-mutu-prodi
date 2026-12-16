import type { prisma } from "../../../utils/prisma";

export interface CreateAccountRecord {
  fullname: string;
  nip?: string;
  email: string;
  role: "director" | "admin" | "verificator" | "lecturer";
  sex: "male" | "female";
  phoneNo?: string;
  address?: string;
  isVerified: boolean;
}

export interface CreateAccountRepositoryPort {
  create(input: CreateAccountRecord): Promise<{
    email: string;
    fullname: string;
    isVerified: boolean;
    deletedAt: Date | null;
  }>;
}

export class CreateAccountRepository implements CreateAccountRepositoryPort {
  constructor(private readonly db: typeof prisma) {}

  create({
    fullname,
    nip,
    email,
    role,
    sex,
    phoneNo,
    address,
    isVerified,
  }: CreateAccountRecord) {
    const now = new Date();

    return this.db.account.create({
      data: {
        id: crypto.randomUUID(),
        sub: "n/a",
        fullname,
        nip: nip ?? null,
        email,
        profilePicture: null,
        role,
        sex,
        phoneNo: phoneNo ?? null,
        address: address ?? null,
        isVerified,
        createdAt: now,
        updatedAt: now,
      },
    });
  }
}
