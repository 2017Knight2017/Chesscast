import { Injectable, Inject, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { DB } from "../prisma/prisma.module";
import type { Db } from "../prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { LifecycleService } from "./lifecycle.service";

@Injectable()
export class MatchCronService {
  private readonly logger = new Logger(MatchCronService.name);

  constructor(
    @Inject(DB) private db: Db,
    private matchLifecycleService: LifecycleService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async autoCheckAndStartBroadcasts() {
    this.logger.log("autoCheckAndStartBroadcasts called");
    const now = new Date();

    const started = await this.db.orm.public.Match.where((m) =>
      and(m.status.eq("waiting"), m.scheduledAt.lte(now)),
    )
      .select("id")
      .updateAll({
        status: "in_progress",
        moveIndex: 0,
        newestMoveAt: new Date(),
      });

    for (const match of started) {
      try {
        await this.matchLifecycleService.startBroadcast(match.id);
      } catch (err) {
        this.logger.error(`Launching error for ${match.id}:`, err);
      }
    }
  }
}
