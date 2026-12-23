import { Processor, WorkerHost, InjectQueue } from "@nestjs/bullmq";
import { Job, Queue } from "bullmq";
import { Inject, Logger, forwardRef } from "@nestjs/common";
import { MatchesGateway } from "./matches.gateway";
import { DB } from "../prisma/prisma.module";
import type { Db } from "../prisma/db";
import { LifecycleService } from "./lifecycle.service";
import { EngineService } from "./engine.service";

@Processor("timer")
export class MatchesProcessor extends WorkerHost {
  constructor(
    private readonly lifecycleService: LifecycleService,
    private readonly engineService: EngineService,
    @Inject(forwardRef(() => MatchesGateway))
    private readonly gateway: MatchesGateway,
    @Inject(DB) private db: Db,
    @InjectQueue("timer") private timerQueue: Queue,
  ) {
    super();
    this.logger.log("constructor called");
  }

  private readonly logger = new Logger(MatchesProcessor.name);

  async process(
    job: Job<{ matchId: string; moveIndex: number }>,
  ): Promise<void> {
    this.logger.log("process called");
    const { matchId, moveIndex } = job.data;

    const analysis = await this.db.orm.public.Analysis.first({ id: matchId });
    if (!analysis) {
      this.logger.warn(
        `Analysis ${matchId} no longer exists, dropping the job`,
      );
      return;
    }

    const currentMoveNotation = analysis.notation[moveIndex] as string;

    const { updatedMatch, nextDelay } = await this.engineService.processMove(
      matchId,
      currentMoveNotation,
    );

    this.gateway.server.to(matchId).emit("new_move", {
      matchId,
      move: currentMoveNotation,
      evaluation: analysis.evaluations[moveIndex],
      fen: updatedMatch.fen,
      whiteTimeMs: updatedMatch.whitePlayerTime,
      blackTimeMs: updatedMatch.blackPlayerTime,
      newestMoveAt: updatedMatch.newestMoveAt?.getTime(),
    });

    const nextIndex = moveIndex + 1;
    if (nextIndex < analysis.notation.length) {
      await this.timerQueue.add(
        "nextStep",
        { matchId, moveIndex: nextIndex },
        {
          delay: nextDelay,
          jobId: `timer_${matchId}_${nextIndex}`,
          removeOnComplete: true,
        },
      );
    } else {
      this.gateway.server
        .to(matchId)
        .emit("match_finished", { matchId, outcome: analysis.outcome });
      await this.lifecycleService.finishGame(matchId);
    }
  }
}
