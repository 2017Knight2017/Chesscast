import {
  Injectable,
  Inject,
  Logger,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { DB } from "../prisma/prisma.module";
import type { Db } from "../prisma/db";
import { Match } from "./matches.types";
import { toMatchSummary } from "./match.mapper";

@Injectable()
export class FollowService {
  private readonly logger = new Logger(FollowService.name);

  constructor(@Inject(DB) private db: Db) {}

  async followMatch(userId: number, matchId: string) {
    this.logger.log(`followMatch called: userId=${userId}, matchId=${matchId}`);

    const match = await this.db.orm.public.Match.first({ id: matchId });

    if (!match) {
      throw new NotFoundException(`Match with id ${matchId} not found`);
    }

    const existing = await this.db.orm.public.FollowedBroadcast.where({
      userId,
      matchId,
    }).first();

    if (existing) {
      throw new ConflictException("User already following this match");
    }

    const result = await this.db.orm.public.FollowedBroadcast.create({
      userId,
      matchId,
    });

    this.logger.log(`User ${userId} now follows match ${matchId}`);
    return result;
  }

  async unfollowMatch(userId: number, matchId: string) {
    this.logger.log(
      `unfollowMatch called: userId=${userId}, matchId=${matchId}`,
    );

    const deleted = await this.db.orm.public.FollowedBroadcast.where({
      userId,
      matchId,
    }).deleteAndCount();

    if (deleted === 0) {
      throw new NotFoundException("Follow relationship not found");
    }

    this.logger.log(`User ${userId} unfollowed match ${matchId}`);
    return { success: true };
  }

  async isFollowing(userId: number, matchId: string): Promise<boolean> {
    const existing = await this.db.orm.public.FollowedBroadcast.where({
      userId,
      matchId,
    }).first();

    return !!existing;
  }

  async getFollowed(userId: number): Promise<Match[]> {
    const follows = await this.db.orm.public.FollowedBroadcast.where({ userId })
      .select("matchId")
      .all();

    if (follows.length === 0) {
      return [];
    }

    const matchIds = follows.map((row) => row.matchId);
    const matches = await this.db.orm.public.Match.where((m) =>
      m.id.in(matchIds),
    )
      .include("analysis", (a) => a.select("timeControl"))
      .all();

    return matches.map((match) => toMatchSummary(match, 0));
  }
}
