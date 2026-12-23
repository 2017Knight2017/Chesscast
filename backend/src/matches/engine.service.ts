import { Injectable, Inject, Logger } from "@nestjs/common";
import { Chess } from "chess.js";

import { DB } from "../prisma/prisma.module";
import type { Db } from "../prisma/db";

@Injectable()
export class EngineService {
  private readonly logger = new Logger(EngineService.name);

  constructor(@Inject(DB) private db: Db) {}

  async processMove(id: string, move: string) {
    this.logger.log(`processMove called for match ${id}`);

    const game = await this.db.orm.public.Match.first({ id });
    const analysis = await this.db.orm.public.Analysis.first({ id });

    if (!game || !analysis) throw new Error("Match or Analysis not found");

    const chess = new Chess(game.fen);
    chess.move(move);

    const isGameOver = chess.isGameOver();
    const isWhiteMove = game.moveIndex % 2 === 0;

    const timeAfterMove =
      analysis.timesRemaining[game.moveIndex] ??
      (isWhiteMove ? game.whitePlayerTime : game.blackPlayerTime);

    let lastControlMoveVar = game.lastControlMove;
    if (analysis.controlMove !== 0) {
      const moveNumber = Math.floor(game.moveIndex / 2) + 1;
      const nextControl =
        game.lastControlMove === 0
          ? analysis.controlMove
          : game.lastControlMove + analysis.newControlMoveEvery;

      if (!isWhiteMove && moveNumber === nextControl) {
        lastControlMoveVar = nextControl;
      }
    }

    const updatedMatch = await this.db.orm.public.Match.where({
      id,
    }).updateFirst({
      fen: chess.fen(),
      moveIndex: game.moveIndex + 1,
      lastControlMove: lastControlMoveVar,
      whitePlayerTime: isWhiteMove ? timeAfterMove : game.whitePlayerTime,
      blackPlayerTime: !isWhiteMove ? timeAfterMove : game.blackPlayerTime,
      newestMoveAt: new Date(),
    });

    if (!updatedMatch)
      throw new Error(`Match ${id} disappeared while processing a move`);

    let nextDelay = 0;
    const nextIndex = game.moveIndex + 1;

    if (!isGameOver && nextIndex < analysis.timesRemaining.length) {
      const isNextWhite = nextIndex % 2 === 0;

      const nextTimeBefore = isNextWhite
        ? updatedMatch.whitePlayerTime
        : updatedMatch.blackPlayerTime;
      const nextTimeAfter =
        analysis.timesRemaining[nextIndex] ?? nextTimeBefore;

      const nextIncrementMs =
        1000 *
        (analysis.controlMove == 0 || nextIndex / 2 < analysis.controlMove
          ? analysis.increment
          : analysis.newIncrement);

      let nextBonusTimeMs = 0;
      if (analysis.controlMove !== 0) {
        const nextMoveNumber = Math.floor(nextIndex / 2) + 1;
        const nextControl =
          updatedMatch.lastControlMove === 0
            ? analysis.controlMove
            : updatedMatch.lastControlMove + analysis.newControlMoveEvery;

        if (nextMoveNumber === nextControl) {
          nextBonusTimeMs = analysis.bonusTimeMin * 60000;
        }
      }

      nextDelay = Math.max(
        0,
        nextTimeBefore + nextIncrementMs + nextBonusTimeMs - nextTimeAfter,
      );
    }

    return {
      updatedMatch,
      nextDelay,
    };
  }
}
