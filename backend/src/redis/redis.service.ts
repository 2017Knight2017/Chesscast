import { Injectable, Logger } from "@nestjs/common";
import Redis from "ioredis";

@Injectable()
export class RedisService {
  constructor() {
    this.logger.log("constructor called");
    this.redis = new Redis({
      host: process.env.REDIS_HOST || "localhost",
      port: 6379,
    });
  }

  private readonly redis: Redis;
  private readonly logger = new Logger(RedisService.name);

  async addViewer(matchId: string, username: string) {
    this.logger.log("addViewer called");
    const key = `match:${matchId}:viewers_list`;
    await this.redis.sadd(key, username);
  }

  async addGuestViewer(matchId: string, guestId: string) {
    this.logger.log("addGuestViewer called");
    const key = `match:${matchId}:guest_viewers_list`;
    await this.redis.sadd(key, guestId);
  }

  async removeGuestViewer(matchId: string, guestId: string) {
    this.logger.log("removeGuestViewer called");
    const key = `match:${matchId}:guest_viewers_list`;
    await this.redis.srem(key, guestId);
  }

  async removeViewer(matchId: string, username: string) {
    this.logger.log("removeViewer called");
    const key = `match:${matchId}:viewers_list`;
    await this.redis.srem(key, username);
  }

  async getViewerData(matchId: string) {
    this.logger.log("getViewerData called");
    const authorizedKey = `match:${matchId}:viewers_list`;
    const guestKey = `match:${matchId}:guest_viewers_list`;
    const statusKey = `match:${matchId}:user_statuses`;

    const [count, usernames, guestCount, statuses] = await Promise.all([
      this.redis.scard(authorizedKey),
      this.redis.smembers(authorizedKey),
      this.redis.scard(guestKey),
      this.redis.hgetall(statusKey),
    ]);

    const formattedUsernames = usernames.map((username) => {
      const statusStr = statuses[username];
      const status = statusStr ? JSON.parse(statusStr) : { isAnalyzing: false };
      return { username, ...status };
    });

    return { count, usernames: formattedUsernames, guestCount };
  }

  async setUserStatus(matchId: string, username: string, status: object) {
    this.logger.log("setUserStatus called");
    const statusKey = `match:${matchId}:user_statuses`;
    await this.redis.hset(statusKey, username, JSON.stringify(status));
  }

  async removeUserStatus(matchId: string, username: string) {
    this.logger.log("removeUserStatus called");
    const statusKey = `match:${matchId}:user_statuses`;
    await this.redis.hdel(statusKey, username);
  }

  async setUserAnalysis(
    matchId: string,
    userId: number,
    data: object,
    ttlSeconds: number = 7200,
  ) {
    this.logger.log("setUserAnalysis called");
    const key = `analysis_cache:match:${matchId}:user:${userId}`;
    await this.redis.setex(key, ttlSeconds, JSON.stringify(data));
  }

  async getUserAnalysis(
    matchId: string,
    userId: number,
  ): Promise<object | null> {
    this.logger.log("getUserAnalysis called");
    const key = `analysis_cache:match:${matchId}:user:${userId}`;
    const data = await this.redis.get(key);
    return data ? JSON.parse(data) : null;
  }

  async deleteUserAnalysis(matchId: string, userId: number) {
    this.logger.log("deleteUserAnalysis called");
    const key = `analysis_cache:match:${matchId}:user:${userId}`;
    await this.redis.del(key);
  }

  async clearMatchData(matchId: string) {
    this.logger.log("clearMatchData called");
    const keys = [
      `match:${matchId}:viewers_list`,
      `match:${matchId}:guest_viewers_list`,
      `match:${matchId}:user_statuses`,
      `analysis_cache:match:${matchId}:user:*`,
    ];

    await this.redis.del(keys.filter((k) => !k.endsWith("*")));

    const pattern = `analysis_cache:match:${matchId}:user:*`;
    let cursor = 0;
    do {
      const [nextCursor, foundKeys] = await this.redis.scan(
        cursor,
        "MATCH",
        pattern,
        "COUNT",
        100,
      );
      cursor = Number(nextCursor);
      if (foundKeys.length > 0) {
        await this.redis.del(...foundKeys);
      }
    } while (cursor !== 0);
  }
}
