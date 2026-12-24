import "reflect-metadata";
import { describe, expect, it } from "bun:test";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { CreateMatchDto } from "./matches.dto";

const valid = {
  pgn: "1. e4 e5 2. Nf3 Nc6",
  archetypes: ["attacker", "pragmatic"],
  whitePlayer: "A",
  blackPlayer: "B",
  title: "Test",
  scheduledAt: "2026-01-01T10:00:00.000Z",
  timeControl: 600,
  timeIncrement: 0,
};

const check = (o: object) => validate(plainToInstance(CreateMatchDto, o));

describe("CreateMatchDto", () => {
  it("accepts a normal request", async () => {
    expect(await check(valid)).toHaveLength(0);
  });

  it("rejects a huge PGN", async () => {
    expect(await check({ ...valid, pgn: "x".repeat(20_001) })).not.toHaveLength(
      0,
    );
  });

  it("rejects a wrong number of archetypes and a negative time", async () => {
    expect(await check({ ...valid, archetypes: ["a"] })).not.toHaveLength(0);
    expect(await check({ ...valid, timeControl: -5 })).not.toHaveLength(0);
  });

  it("accepts zero for optional control fields (0 used to fall through)", async () => {
    expect(await check({ ...valid, nextControlMoveAfter: 0 })).toHaveLength(0);
  });
});
