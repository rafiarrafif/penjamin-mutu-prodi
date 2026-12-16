import type { CreateAccountRepositoryPort } from "../repositories/createAccount.repository";
import { sendEmailSafely } from "../../../utils/email";

interface CreateAccountInput {
  fullname: string;
  nip?: string;
  email: string;
  role: "director" | "admin" | "verificator" | "lecturer";
  sex: "male" | "female";
  phone_no?: string;
  address?: string;
}

export class CreateAccountService {
  constructor(private readonly repository: CreateAccountRepositoryPort) {}

  async execute(input: CreateAccountInput, creatorRole: string) {
    const account = await this.repository.create({
      fullname: input.fullname,
      nip: input.nip,
      email: input.email,
      role: input.role,
      sex: input.sex,
      phoneNo: input.phone_no,
      address: input.address,
      isVerified: creatorRole.toLowerCase() === "director",
    });

    if (account.isVerified && account.deletedAt === null) {
      await sendEmailSafely({
        to: account.email,
        subject: "Your RSIProject account is active",
        text: `Hello ${account.fullname},\n\nYour RSIProject account has been created and is active. You can now sign in.`,
      });
    }

    return account;
  }
}
