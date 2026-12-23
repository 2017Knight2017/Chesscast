import { Inject, Injectable, Logger } from "@nestjs/common";
import { DB } from "../prisma/prisma.module";
import type { Db } from "../prisma/db";

@Injectable()
export class PlayersService {
  constructor(@Inject(DB) private db: Db) {
    this.logger.log("constructor called");
  }

  private readonly logger = new Logger(PlayersService.name);

  async findByName(name: string) {
    this.logger.log("findByName called");
    return await this.db.orm.public.Player.where((p) =>
      p.name.ilike(`%${name}%`),
    )
      .limit(10)
      .all();
  }

  async updateArchetype(name: string, archetype: string) {
    this.logger.log("updateArchetype called");
    await this.db.orm.public.Player.where({ name }).updateAll({ archetype });

    this.logger.log(`Successfully cached archetype for ${name}: ${archetype}`);
  }

  async getArchetypeFromDB(name: string) {
    this.logger.log("getArchetypeFromDB called");
    const player = await this.db.orm.public.Player.where({ name }).first();
    return player?.archetype ?? undefined;
  }
}
