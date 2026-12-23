import { Injectable, Inject, Logger } from "@nestjs/common";
import { DB } from "../prisma/prisma.module";
import type { Db } from "../prisma/db";
import { RedisService } from "src/redis/redis.service";

/** The JSON column is typed as a generic JSON value; the tree is stored as is. */
type MoveTreeJson = Parameters<
  Db["orm"]["public"]["UserAnalysis"]["create"]
>[0] extends infer P
  ? P extends { data: infer D }
    ? D
    : never
  : never;

export interface MoveTreeNode {
  m: string;
  s?: MoveTreeNode[];
}

@Injectable()
export class UserAnalysisService {
  constructor(
    @Inject(DB) private db: Db,
    @Inject(RedisService) private redisService: RedisService,
  ) {
    this.logger.log("constructor called");
  }

  private readonly logger = new Logger(UserAnalysisService.name);

  async getUserAnalysis(
    matchId: string,
    userId: number,
  ): Promise<MoveTreeNode[] | null> {
    this.logger.log("getUserAnalysis called");
    const redisData = await this.redisService.getUserAnalysis(matchId, userId);
    this.logger.log(redisData);
    if (redisData) {
      return redisData as MoveTreeNode[];
    }

    const dbRecord = await this.db.orm.public.UserAnalysis.where({
      matchId,
      userId,
    }).first();

    if (!dbRecord) {
      return null;
    }
    this.logger.log(dbRecord.data);

    return dbRecord.data as unknown as MoveTreeNode[];
  }

  async saveUserAnalysis(
    matchId: string,
    userId: number,
    data: MoveTreeNode[],
  ): Promise<void> {
    this.logger.log("saveUserAnalysis called");
    const existingRecord = await this.db.orm.public.UserAnalysis.where({
      matchId,
      userId,
    }).first();

    if (existingRecord) {
      this.logger.log("There is already a record! Updating...");
      await this.db.orm.public.UserAnalysis.where({
        id: existingRecord.id,
      }).updateFirst({
        data: data as unknown as MoveTreeJson,
        lastUpdated: new Date(),
      });
    } else {
      this.logger.log("There is no existing record! Saving...");
      await this.db.orm.public.UserAnalysis.create({
        matchId: matchId,
        userId: userId,
        data: data as unknown as MoveTreeJson,
      });
    }

    await this.redisService.deleteUserAnalysis(matchId, userId);
  }

  async saveAnalysisFromRedis(matchId: string, userId: number): Promise<void> {
    this.logger.log("saveAnalysisFromRedis called");
    const redisData = await this.redisService.getUserAnalysis(matchId, userId);
    if (redisData) {
      await this.saveUserAnalysis(matchId, userId, redisData as MoveTreeNode[]);
    }
  }

  async discardUserAnalysis(matchId: string, userId: number): Promise<void> {
    this.logger.log("discardUserAnalysis called");
    try {
      await this.db.orm.public.UserAnalysis.where({
        matchId,
        userId,
      }).deleteAll();
      await this.redisService.deleteUserAnalysis(matchId, userId);
    } catch (error) {
      this.logger.error(
        `Failed to discard analysis for user ${userId}: ${error}`,
      );
      throw error;
    }
  }

  async isAnalyzing(matchId: string, userId: number): Promise<boolean> {
    this.logger.log("isAnalyzing called");
    const redisData = await this.redisService.getUserAnalysis(matchId, userId);
    if (redisData) return true;

    const dbRecord = await this.db.orm.public.UserAnalysis.where({
      matchId,
      userId,
    }).first();

    return !!dbRecord;
  }

  async findByUsername(username: string) {
    this.logger.log("findByUsername called");
    const user = await this.db.orm.public.User.where({ username })
      .select("id", "username")
      .first();

    if (!user) return null;
    return { userId: user.id, username: user.username };
  }
}
