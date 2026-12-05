import { readStoredFile } from "../../../helper/storage";
import {
  buildScoringJobKey,
  registerScoringJob,
  unregisterScoringJob,
} from "../../../helper/scoringJobRegistry";
import type {
  ScoringWorkerInput,
  ScoringWorkerOutput,
} from "../../../helper/scoringWorker";
import { GetRequirementColumnsService } from "../../documents/services/getRequirementColumns.service";
import { GetSubmissionForScoringService } from "../../submissions/services/getSubmissionForScoring.service";
import { AppendActionLogRepository } from "../../logs/repositories/appendActionLog.repository";
import { AppendActionLogService } from "../../logs/services/appendActionLog.service";
import { prisma } from "../../../utils/prisma";
import { RunScoringJobRepository } from "../repositories/runScoringJob.repository";

const actionLogger = new AppendActionLogService(
  new AppendActionLogRepository(prisma),
);

export abstract class RunScoringJobService {
  static start(input: {
    account_id: string;
    session_id: string | null;
    scoring_method_id: string;
    submission_id: string;
  }): void {
    void RunScoringJobService.run(input).catch(async (error) => {
      await RunScoringJobRepository.markFailed(
        input.submission_id,
        input.scoring_method_id,
      );
      const message = error instanceof Error ? error.message : String(error);
      await actionLogger.execute({
        accountIdRelated: input.account_id,
        sessionIdRelated: input.session_id ?? "",
        tableIdRelated: `${input.submission_id}:${input.scoring_method_id}`,
        tableName: "scoring_result",
        action: "update",
        description: `Scoring failed: ${message.slice(0, 300)}`,
      });
    });
  }

  static async run(input: {
    account_id: string;
    session_id: string | null;
    scoring_method_id: string;
    submission_id: string;
  }): Promise<void> {
    const key = buildScoringJobKey(
      input.submission_id,
      input.scoring_method_id,
    );
    const method = await RunScoringJobRepository.findActiveMethodById(
      input.scoring_method_id,
    );
    if (!method) throw new Error("Scoring method no longer exists");
    const columns = await GetRequirementColumnsService.execute({
      data_requirement_id: method.dataRequirementObjectiveId,
    });
    if (!columns.length) throw new Error("Requirement has no template columns");
    const submission = await GetSubmissionForScoringService.execute({
      submission_id: input.submission_id,
    });
    if (!submission || !submission.entry)
      throw new Error("Submission entry not found");
    const blob = readStoredFile(submission.entry.storage_path);
    if (!blob) throw new Error("Stored file not found");
    const csvText = await blob.text();

    const worker = new Worker(
      new URL("../../../helper/scoringWorker.ts", import.meta.url),
    );
    let settle: ((value: ScoringWorkerOutput) => void) | null = null;
    const promise = new Promise<ScoringWorkerOutput>((resolve) => {
      settle = resolve;
    });
    const timeoutMs = Number(process.env.SCORING_JOB_TIMEOUT_MS) || 120000;

    const timeout = setTimeout(() => {
      void worker.terminate();
      settle?.({ ok: false, message: "Scoring job timed out" });
    }, timeoutMs);

    registerScoringJob(key, {
      terminate: () => {
        void worker.terminate();
        settle?.({ ok: false, message: "Scoring job was aborted" });
      },
    });

    worker.onmessage = (event: MessageEvent<ScoringWorkerOutput>) =>
      settle?.(event.data);
    worker.onerror = () =>
      settle?.({ ok: false, message: "Scoring worker crashed" });
    worker.postMessage({
      formula: method.formula,
      columns,
      csvText,
    } satisfies ScoringWorkerInput);

    let output: ScoringWorkerOutput;
    try {
      output = await promise;
    } finally {
      clearTimeout(timeout);
      unregisterScoringJob(key);
      await worker.terminate();
    }

    if (output.ok) {
      const result = String(Number(output.result.toPrecision(14)));
      const count = await RunScoringJobRepository.markFinished(
        input.submission_id,
        input.scoring_method_id,
        result,
      );
      if (count.count === 1)
        await actionLogger.execute({
          accountIdRelated: input.account_id,
          sessionIdRelated: input.session_id ?? "",
          tableIdRelated: `${input.submission_id}:${input.scoring_method_id}`,
          tableName: "scoring_result",
          action: "update",
          description: `Scoring finished with result ${result}`,
        });
    } else {
      const count = await RunScoringJobRepository.markFailed(
        input.submission_id,
        input.scoring_method_id,
      );
      if (count.count === 1)
        await actionLogger.execute({
          accountIdRelated: input.account_id,
          sessionIdRelated: input.session_id ?? "",
          tableIdRelated: `${input.submission_id}:${input.scoring_method_id}`,
          tableName: "scoring_result",
          action: "update",
          description: `Scoring failed: ${output.message.slice(0, 300)}`,
        });
    }
  }
}
