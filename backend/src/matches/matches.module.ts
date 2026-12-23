import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { MatchesController } from "./matches.controller";
import { MatchesService } from "./matches.service";
import { FollowService } from "./follow.service";
import { MatchesProcessor } from "./matches.processor";
import { MatchesGateway } from "./matches.gateway";
import { DrizzleModule } from "src/drizzle/drizzle.module";
import { PlayersModule } from "src/players/players.module";
import { RedisModule } from "src/redis/redis.module";
import { LifecycleService } from "./lifecycle.service";
import { EngineService } from "./engine.service";
import { ArchetypeService } from "./archetype.service";

@Module({
  imports: [
    DrizzleModule,
    PlayersModule,
    RedisModule,
    BullModule.registerQueue(
      {
        name: "analysis",
        defaultJobOptions: {
          removeOnComplete: true,
          removeOnFail: false,
        },
      },
      {
        name: "timer",
        defaultJobOptions: {
          removeOnComplete: true,
          removeOnFail: false,
        },
      },
    ),
  ],
  controllers: [MatchesController],
  providers: [
    MatchesService,
    FollowService,
    MatchesProcessor,
    MatchesGateway,
    LifecycleService,
    EngineService,
    ArchetypeService,
  ],
  exports: [MatchesService, FollowService],
})
export class MatchesModule {}
