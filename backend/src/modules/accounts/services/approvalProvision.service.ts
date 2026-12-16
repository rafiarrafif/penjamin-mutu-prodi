import type { ApprovalProvisionRepositoryPort } from "../repositories/approvalProvision.repository";
import { sendEmailSafely } from "../../../utils/email";

interface ApprovalProvisionInput {
  email: string;
}

export class ApprovalProvisionService {
  constructor(private readonly repository: ApprovalProvisionRepositoryPort) {}

  async execute(input: ApprovalProvisionInput) {
    const account = await this.repository.findByEmail(input.email);

    if (!account) {
      throw new Error("Account not found with the provided email.");
    }

    if (account.isVerified) {
      return {
        alreadyVerified: true,
        account,
      };
    }

    const provisionedAccount = await this.repository.verify(account.id);
    if (
      provisionedAccount.isVerified &&
      provisionedAccount.deletedAt === null
    ) {
      await sendEmailSafely({
        to: provisionedAccount.email,
        subject: "Your RSIProject account is active",
        text: `Hello ${provisionedAccount.fullname},\n\nYour RSIProject account has been activated. You can now sign in.`,
      });
    }

    return {
      alreadyVerified: false,
      account: provisionedAccount,
    };
  }
}
