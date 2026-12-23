import {
  Injectable,
  Inject,
  Logger,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { and } from "@prisma/orm-postgres/orm-client";
import { Queue } from "bullmq";
import { InjectQueue } from "@nestjs/bullmq";
import { DB } from "../prisma/prisma.module";
import type { Db } from "../prisma/db";
import { RedisService } from "src/redis/redis.service";
import { ArchetypeService } from "./archetype.service";
import { Match, MAX_ACTIVE_MATCHES_PER_USER } from "./matches.types";
import { toMatchSummary } from "./match.mapper";

@Injectable()
export class MatchesService {
  private readonly logger = new Logger(MatchesService.name);

  constructor(
    @Inject(DB) private db: Db,
    @InjectQueue("analysis") private analysisQueue: Queue,
    @Inject(RedisService) private redisService: RedisService,
    private archetypeService: ArchetypeService,
  ) {}

  async createBroadcast(
    authorId: number,
    author: string,
    title: string,
    scheduledAt: Date,
    pgn: string,
    whitePlayer: string,
    blackPlayer: string,
    archetypes: [string, string],
    timeControl: number,
    timeIncrement: number,
    controlMove: number = 0,
    bonusTimeMin: number = 0,
    nextControlMoveAfter: number = 0,
    newTimeIncrement: number = 0,
  ) {
    this.logger.log(
      "createBroadcast called",
      JSON.stringify({
        authorId,
        author,
        title,
        scheduledAt,
        pgn,
        whitePlayer,
        blackPlayer,
        archetypes,
        timeControl,
        timeIncrement,
        controlMove,
        bonusTimeMin,
        nextControlMoveAfter,
        newTimeIncrement,
      }),
    );

    const validatedArchetypes = await this.archetypeService.validate(
      whitePlayer,
      blackPlayer,
      archetypes,
    );

    const activeCount = await this.getActiveMatchesCount(author);
    if (activeCount >= MAX_ACTIVE_MATCHES_PER_USER) {
      throw new BadRequestException(
        `Limit: ${MAX_ACTIVE_MATCHES_PER_USER} active matches maximum at a time. Wait for them to finish or delete them manually.`,
      );
    }

    // One transaction: a half-created broadcast must not stay in the database.
    const analysis = await this.db.transaction(async (tx) => {
      const created = await tx.orm.public.Analysis.create({
        pgn,
        timeControl,
        controlMove,
        increment: timeIncrement,
        bonusTimeMin,
        newControlMoveEvery: nextControlMoveAfter,
        newIncrement: newTimeIncrement,
      });

      await tx.orm.public.Match.create({
        id: created.id,
        author,
        title,
        whitePlayer,
        blackPlayer,
        whitePlayerTime: timeControl * 1000,
        blackPlayerTime: timeControl * 1000,
        status: "processing",
        moveIndex: 0,
        scheduledAt,
      });

      await tx.orm.public.PlannedBroadcast.create({
        userId: authorId,
        matchId: created.id,
      });

      return created;
    });

    await this.analysisQueue.add(
      "analyze",
      {
        id: analysis.id,
        pgn,
        time_control: timeControl,
        control_move: controlMove,
        time_increment: timeIncrement,
        bonus_time_min: bonusTimeMin,
        next_control_move_after: nextControlMoveAfter,
        new_time_increment: newTimeIncrement,
        archetypes: validatedArchetypes,
      },
      { attempts: 3, backoff: 5000 },
    );

    return analysis;
  }

  async checkGameState(id: string): Promise<Match | null> {
    this.logger.log("checkGameState called");

    const match = await this.db.orm.public.Match.first({ id });
    const analysis = await this.db.orm.public.Analysis.first({ id });

    if (!match || !analysis) return null;

    // Integer and text arrays come back with nullable elements; the worker never writes nulls.
    const evaluations = analysis.evaluations as number[];
    const notation = analysis.notation as string[];
    const timesRemaining = analysis.timesRemaining as number[];

    const viewerData = await this.redisService.getViewerData(id);
    const viewers = viewerData.count + viewerData.guestCount || 0;

    this.logger.log(timesRemaining);

    return {
      id: match.id,
      title: match.title,
      author: match.author,
      timeControl: analysis.timeControl,
      status: match.status,
      evaluations: evaluations.slice(0, match.moveIndex),
      whitePlayer: match.whitePlayer,
      blackPlayer: match.blackPlayer,
      whitePlayerTime: match.whitePlayerTime,
      blackPlayerTime: match.blackPlayerTime,
      fen: match.fen || "",
      viewerCount: viewers,
      history: notation.slice(0, match.moveIndex),
      outcome: analysis.outcome || undefined,
      newestMoveAt: match.newestMoveAt?.getTime(),
      timesRemaining: timesRemaining.slice(0, match.moveIndex),
    };
  }

  async getUserMatchesAll({
    username,
    category,
    page = 1,
    limit = 25,
  }: {
    username: string;
    category: "live" | "planned" | "finished";
    page?: number;
    limit?: number;
  }): Promise<{
    matches: Match[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    this.logger.log("getUserMatchesAll called");

    const user = await this.db.orm.public.User.where({ username })
      .select("id")
      .first();

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const categoryStatusMap = {
      live: ["in_progress"],
      planned: ["waiting", "processing"],
      finished: ["finished"],
    };

    const statusFilter = categoryStatusMap[category];

    const ownedMatches = await this.db.orm.public.Match.where((m) =>
      m.plannedBroadcasts.some({ userId: user.id }),
    )
      .include("analysis", (a) => a.select("timeControl"))
      .all();

    const followedMatches = await this.db.orm.public.Match.where((m) =>
      m.followedBroadcasts.some({ userId: user.id }),
    )
      .include("analysis", (a) => a.select("timeControl"))
      .all();

    const followedSet = new Set(followedMatches.map((m) => m.id));

    const allMatches = Array.from(
      new Map(
        [...followedMatches, ...ownedMatches].map((m) => [m.id, m]),
      ).values(),
    );

    const filteredMatches = allMatches
      .map((m) => ({ ...m, isFollowed: followedSet.has(m.id) }))
      .filter((m) => statusFilter.includes(m.status));

    const total = filteredMatches.length;

    const paginatedMatches = filteredMatches
      .sort((a, b) => {
        if (a.isFollowed && !b.isFollowed) return -1;
        if (!a.isFollowed && b.isFollowed) return 1;
        const aTime = a.newestMoveAt?.getTime() || 0;
        const bTime = b.newestMoveAt?.getTime() || 0;
        return bTime - aTime;
      })
      .slice((page - 1) * limit, page * limit);

    const viewerCounts = await Promise.all(
      paginatedMatches.map((match) =>
        this.redisService.getViewerData(match.id),
      ),
    );

    const matches = paginatedMatches.map((match, index) => ({
      ...toMatchSummary(
        match,
        viewerCounts[index].count + viewerCounts[index].guestCount || 0,
      ),
      isFollowed: match.isFollowed,
    }));

    return {
      matches,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getMatches({
    status,
    page = 1,
    limit = 25,
  }: {
    status?: Match["status"];
    page?: number;
    limit?: number;
    paginate?: boolean;
  }): Promise<
    | {
        matches: Match[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      }
    | Match[]
  > {
    this.logger.log("getMatches called");

    const filtered = this.db.orm.public.Match.with(
      (q) => status && q.where({ status }),
    );

    const { total } = await filtered.aggregate((a) => ({ total: a.count() }));

    const raw = await filtered
      .include("analysis", (a) => a.select("timeControl"))
      .orderBy((m) => m.createdAt.desc())
      .limit(limit)
      .offset((page - 1) * limit)
      .all();

    const viewerCounts = await Promise.all(
      raw.map((match) => this.redisService.getViewerData(match.id)),
    );

    const matches = raw.map((match, index) =>
      toMatchSummary(
        match,
        viewerCounts[index].count + viewerCounts[index].guestCount || 0,
      ),
    );

    return {
      matches,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async deleteMatch(matchId: string, username: string): Promise<void> {
    this.logger.log(
      "deleteMatch called",
      JSON.stringify({ matchId, username }),
    );

    const match = await this.db.orm.public.Match.first({ id: matchId });

    if (!match) {
      throw new BadRequestException("Match not found");
    }

    if (match.author !== username) {
      throw new BadRequestException("Only the match author can delete it");
    }

    await this.db.orm.public.Match.where({ id: matchId }).deleteFirst();

    await this.redisService.clearMatchData(matchId);
  }

  private async getActiveMatchesCount(username: string): Promise<number> {
    const { count } = await this.db.orm.public.Match.where((m) =>
      and(m.author.eq(username), m.status.neq("finished")),
    ).aggregate((a) => ({ count: a.count() }));
    return count;
  }
}
