import type { EditFromAdminRepositoryPort } from "../repositories/editFromAdmin.repository";

interface EditFromAdminInput {
  account_id: string;
  email?: string;
  fullname?: string;
  nip?: string | null;
  role?: string;
  sex?: string;
  phone_no?: string;
  address?: string;
  requesterAccountId?: string;
}

export class EditFromAdminService {
  constructor(private readonly repository: EditFromAdminRepositoryPort) {}

  async execute(input: EditFromAdminInput, requesterRole: string) {
    const account = await this.repository.findById(input.account_id);

    if (!account) {
      throw new Error("Account not found with the provided ID.");
    }

    const role = requesterRole.toLowerCase();
    const targetRole = account.role.toLowerCase();

    if (input.role && role !== "director") {
      throw new Error("Only directors may change the role field.");
    }

    if (role === "admin" && targetRole === "director") {
      throw new Error("Admins cannot edit director accounts.");
    }

    if (input.email) {
      if (role !== "admin") {
        throw new Error("Only admins may change account email addresses.");
      }
      if (
        account.id !== input.requesterAccountId &&
        targetRole !== "lecturer" &&
        targetRole !== "verificator" &&
        targetRole !== "verifier"
      ) {
        throw new Error(
          "Admins may change only their own email or lecturer/verifier emails.",
        );
      }
    }

    return this.repository.update(input.account_id, {
      email: input.email,
      fullname: input.fullname,
      nip: input.nip,
      role: input.role,
      sex: input.sex,
      phoneNo: input.phone_no,
      address: input.address,
    });
  }
}
