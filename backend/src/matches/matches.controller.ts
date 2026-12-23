import {
  Controller,
  Post,
  Get,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  Body,
  Inject,
  UseGuards,
  Request,
  Logger,
  Delete,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { MatchesService } from "./matches.service";
import { FollowService } from "./follow.service";
import { Match } from "./matches.types";
import { JwtAuthGuard } from "src/auth/jwt-auth.guard";
import { NodePgDatabase } from "drizzle-orm/node-postgres";
import { DrizzleAsyncProvider } from "src/drizzle/drizzle.provider";
import * as sc from "../schema";
import { LifecycleService } from "./lifecycle.service";
import { CreateMatchDto, WorkerReportDto } from "./matches.dto";
import { WorkerSecretGuard } from "src/auth/worker-secret.guard";
import { eq } from "drizzle-orm";

interface userRequest extends Request {
  user: {
    id: number;
    username: string;
  };
}

@Controller("matches")
export class MatchesController {
  constructor(
    private readonly matchesService: MatchesService,
    private readonly lifecycleService: LifecycleService,
    private readonly followService: FollowService,
    @Inject(DrizzleAsyncProvider) private db: NodePgDatabase<typeof sc>,
  ) {
    this.logger.log("constructor called");
  }

  private readonly logger = new Logger(MatchesController.name);

  @Post("create")
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async createBroadcast(
    @Request() req: userRequest,
    @Body() body: CreateMatchDto,
  ) {
    this.logger.log(`createBroadcast called by user ${req.user.id}`);
    if (body.nextControlMoveAfter) {
      return this.matchesService.createBroadcast(
        req.user.id,
        req.user.username,
        body.title,
        new Date(body.scheduledAt),
        body.pgn,
        body.whitePlayer,
        body.blackPlayer,
        body.archetypes,
        body.timeControl,
        body.timeIncrement,
        body.controlMove!,
        body.bonusTimeMin,
        body.nextControlMoveAfter,
        body.newTimeIncrement,
      );
    } else if (body.controlMove && body.bonusTimeMin && body.newTimeIncrement) {
      return this.matchesService.createBroadcast(
        req.user.id,
        req.user.username,
        body.title,
        new Date(body.scheduledAt),
        body.pgn,
        body.whitePlayer,
        body.blackPlayer,
        body.archetypes,
        body.timeControl,
        body.timeIncrement,
        body.controlMove,
        body.bonusTimeMin,
        0,
        body.newTimeIncrement,
      );
    } else {
      return this.matchesService.createBroadcast(
        req.user.id,
        req.user.username,
        body.title,
        new Date(body.scheduledAt),
        body.pgn,
        body.whitePlayer,
        body.blackPlayer,
        body.archetypes,
        body.timeControl,
        body.timeIncrement,
      );
    }
  }

  @Post(":id/report")
  @UseGuards(WorkerSecretGuard)
  async handleWorkerReport(
    @Param("id") id: string,
    @Body() data: WorkerReportDto,
  ) {
    this.logger.log("handleWorkerReport called");
    return await this.lifecycleService.handleWorkerReport(
      id,
      data["evaluations"],
      data["timeRemaining"],
      data["notation"],
      data["outcome"],
    );
  }

  @Post(":id/start")
  @UseGuards(JwtAuthGuard)
  async startBroadcast(@Param("id") id: string, @Request() req: userRequest) {
    this.logger.log("startBroadcast called");
    const match = await this.db.query.matches.findFirst({
      where: eq(sc.matches.id, id),
    });
    if (!match) throw new NotFoundException("Match not found");
    if (match.author !== req.user.username)
      throw new ForbiddenException("Only the author can start a broadcast");
    return await this.lifecycleService.startBroadcast(id);
  }

  @Get(":id/state")
  async checkGameState(@Param("id") id: string) {
    this.logger.log("checkGameState called");
    return await this.matchesService.checkGameState(id);
  }

  @Get(":username/all")
  async getUserAllMatches(
    @Param("username") username: string,
    @Query("category") category: "live" | "planned" | "finished",
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    this.logger.log("getUserAllMatches called");

    if (!category || !["live", "planned", "finished"].includes(category)) {
      throw new BadRequestException(
        "Invalid category. Must be one of: live, planned, finished",
      );
    }

    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 25;

    const result = await this.matchesService.getUserMatchesAll({
      username,
      category,
      page: pageNum,
      limit: limitNum,
    });

    return result;
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteMatch(@Request() req: userRequest, @Param("id") id: string) {
    this.logger.log(`deleteMatch called: userId=${req.user.id}, matchId=${id}`);
    await this.matchesService.deleteMatch(id, req.user.username);
  }

  @Post(":id/follow")
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async followMatch(@Request() req: userRequest, @Param("id") id: string) {
    this.logger.log(`followMatch called: userId=${req.user.id}, matchId=${id}`);
    return this.followService.followMatch(req.user.id, id);
  }

  @Delete(":id/follow")
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async unfollowMatch(@Request() req: userRequest, @Param("id") id: string) {
    this.logger.log(
      `unfollowMatch called: userId=${req.user.id}, matchId=${id}`,
    );
    return this.followService.unfollowMatch(req.user.id, id);
  }

  @Get(":id/follow/status")
  @UseGuards(JwtAuthGuard)
  async getFollowStatus(@Request() req: userRequest, @Param("id") id: string) {
    const isFollowing = await this.followService.isFollowing(req.user.id, id);
    return { isFollowing };
  }

  @Get(":userId/followed")
  async getFollowed(@Param("userId") userId: number) {
    this.logger.log("getFollowed called");
    const result = await this.followService.getFollowed(userId);
    return result;
  }

  @Get("planned")
  async getPlanned(
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    this.logger.log("getPlanned called");
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 25;

    const result = await this.matchesService.getMatches({
      status: "waiting",
      page: pageNum,
      limit: limitNum,
    });

    return result;
  }

  @Get("live")
  async getLiveMatches(
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    this.logger.log("getLiveMatches called");
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 25;

    const result = await this.matchesService.getMatches({
      status: "in_progress",
      page: pageNum,
      limit: limitNum,
    });

    return result;
  }
}
