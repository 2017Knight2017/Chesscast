import { Injectable, Inject, Logger, forwardRef } from "@nestjs/common";
import { Queue } from "bullmq";
import { InjectQueue } from "@nestjs/bullmq";
import { MatchesGateway } from "./matches.gateway";

import { DB } from "../prisma/prisma.module";
import type { Db } from "../prisma/db";

@Injectable()
export class LifecycleService {
  private readonly logger = new Logger(LifecycleService.name);

  constructor(
    @Inject(DB) private db: Db,
    @InjectQueue("timer") private timerQueue: Queue,
    @Inject(forwardRef(() => MatchesGateway))
    private readonly gateway: MatchesGateway,
  ) {}

  async handleWorkerReport(
    id: string,
    evaluations: number[],
    timesRemaining: number[],
    notation: string[],
    outcome: "1/2-1/2" | "1-0" | "0-1",
  ) {
    this.logger.log(`handleWorkerReport called for ${id}`);

    await this.db.orm.public.Analysis.where({ id }).updateFirst({
      evaluations,
      timesRemaining,
      notation,
      outcome,
    });
    await this.db.orm.public.Match.where({ id }).updateFirst({
      status: "waiting",
    });

    this.gateway.server
      .to(`is_processing:${id}`)
      .emit("no_more_processing", { matchId: id });
  }

  async startBroadcast(id: string) {
    this.logger.log(`startBroadcast called for ${id}`);

    const game = await this.db.orm.public.Match.first({ id });
    const analysis = await this.db.orm.public.Analysis.first({ id });

    let firstDelay = 0;
    if (analysis && analysis.timesRemaining.length > 0 && game) {
      const timeBefore = game.whitePlayerTime;
      const timeAfter = analysis.timesRemaining[0] as number;
      const increment = analysis.increment * 1000;

      firstDelay = Math.max(0, timeBefore + increment - timeAfter);
    }

    await this.db.orm.public.Match.where({ id }).updateFirst({
      status: "in_progress",
      moveIndex: 0,
      newestMoveAt: new Date(),
    });

    await this.timerQueue.remove(`timer_${id}`);

    await this.timerQueue.add(
      "nextStep",
      { matchId: id, moveIndex: 0 },
      { delay: firstDelay, removeOnComplete: true, removeOnFail: true },
    );

    return { status: "in_progress", matchId: id };
  }

  async finishGame(id: string) {
    this.logger.log(`finishGame called for ${id}`);
    await this.db.orm.public.Match.where({ id }).updateFirst({
      status: "finished",
    });
  }
}
