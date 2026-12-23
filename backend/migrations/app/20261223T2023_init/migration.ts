#!/usr/bin/env -S node
import type { Contract as End } from "../../snapshots/20cab8ccee226311fff1a3def64500979401099eeaab3612e96c660a303ad8a2/contract";
import endContract from "../../snapshots/20cab8ccee226311fff1a3def64500979401099eeaab3612e96c660a303ad8a2/contract.json" with { type: "json" };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from "@prisma/orm-postgres/migration";

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: "public" }),
      this.createNativeEnumType({
        schema: "public",
        typeName: "outcome",
        members: ["1/2-1/2", "1-0", "0-1"],
      }),
      this.createNativeEnumType({
        schema: "public",
        typeName: "status",
        members: ["processing", "waiting", "in_progress", "finished"],
      }),
      this.createTable({
        schema: "public",
        table: "analysis",
        columns: [
          col("bonus_time_min", "int4", {
            notNull: true,
            default: lit(30),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("control_move", "int4", {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("created_at", "timestamp(6)", {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: {
              codecId: "pg/timestamp-date@1",
              typeParams: { precision: 6 },
            },
          }),
          col("evaluations", "int4[]", {
            notNull: true,
            default: lit([]),
            codecRef: { codecId: "pg/int4@1", many: true },
          }),
          col("id", "uuid", {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: "pg/uuid@1" },
          }),
          col("increment", "int4", {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("new_control_move_every", "int4", {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("new_increment", "int4", {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("notation", "text[]", {
            notNull: true,
            default: lit([]),
            codecRef: { codecId: "pg/text@1", many: true },
          }),
          col("outcome", '"outcome"', {
            notNull: true,
            default: lit("1/2-1/2"),
            codecRef: {
              codecId: "pg/enum@1",
              typeParams: { typeName: "outcome" },
            },
          }),
          col("pgn", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("time_control", "int4", {
            notNull: true,
            default: lit(600),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("times_remaining", "int4[]", {
            notNull: true,
            default: lit([]),
            codecRef: { codecId: "pg/int4@1", many: true },
          }),
        ],
        constraints: [primaryKey(["id"], { name: "analysis_pkey" })],
      }),
      this.createTable({
        schema: "public",
        table: "followed_broadcasts",
        columns: [
          col("match_id", "uuid", {
            notNull: true,
            codecRef: { codecId: "pg/uuid@1" },
          }),
          col("user_id", "int4", {
            notNull: true,
            codecRef: { codecId: "pg/int4@1" },
          }),
        ],
        constraints: [
          primaryKey(["user_id", "match_id"], {
            name: "followed_broadcasts_user_id_match_id_pk",
          }),
        ],
      }),
      this.createTable({
        schema: "public",
        table: "matches",
        columns: [
          col("author", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("black_player", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("black_player_time", "int4", {
            notNull: true,
            default: lit(600000),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("created_at", "timestamp(6)", {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: {
              codecId: "pg/timestamp-date@1",
              typeParams: { precision: 6 },
            },
          }),
          col("fen", "text", {
            notNull: true,
            default: lit(
              "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
            ),
            codecRef: { codecId: "pg/text@1" },
          }),
          col("id", "uuid", {
            notNull: true,
            codecRef: { codecId: "pg/uuid@1" },
          }),
          col("last_control_move", "int4", {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("move_index", "int4", {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("newest_move_at", "timestamp(6)", {
            codecRef: {
              codecId: "pg/timestamp-date@1",
              typeParams: { precision: 6 },
            },
          }),
          col("scheduled_time", "timestamp(6)", {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: {
              codecId: "pg/timestamp-date@1",
              typeParams: { precision: 6 },
            },
          }),
          col("status", '"status"', {
            notNull: true,
            default: lit("processing"),
            codecRef: {
              codecId: "pg/enum@1",
              typeParams: { typeName: "status" },
            },
          }),
          col("title", "text", {
            notNull: true,
            default: lit("Без названия"),
            codecRef: { codecId: "pg/text@1" },
          }),
          col("white_player", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("white_player_time", "int4", {
            notNull: true,
            default: lit(600000),
            codecRef: { codecId: "pg/int4@1" },
          }),
        ],
        constraints: [primaryKey(["id"], { name: "matches_pkey" })],
      }),
      this.createTable({
        schema: "public",
        table: "planned_broadcasts",
        columns: [
          col("match_id", "uuid", {
            notNull: true,
            codecRef: { codecId: "pg/uuid@1" },
          }),
          col("user_id", "int4", {
            notNull: true,
            codecRef: { codecId: "pg/int4@1" },
          }),
        ],
        constraints: [
          primaryKey(["user_id", "match_id"], {
            name: "planned_broadcasts_user_id_match_id_pk",
          }),
        ],
      }),
      this.createTable({
        schema: "public",
        table: "players",
        columns: [
          col("archetype", "text", { codecRef: { codecId: "pg/text@1" } }),
          col("id", "SERIAL", {
            notNull: true,
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("name", "character varying(255)", {
            notNull: true,
            codecRef: { codecId: "sql/varchar@1", typeParams: { length: 255 } },
          }),
        ],
        constraints: [primaryKey(["id"], { name: "players_pkey" })],
      }),
      this.createTable({
        schema: "public",
        table: "user_analysis",
        columns: [
          col("data", "jsonb", {
            notNull: true,
            codecRef: { codecId: "pg/jsonb@1" },
          }),
          col("id", "SERIAL", {
            notNull: true,
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("last_updated", "timestamp(6)", {
            default: fn(sql`now()`),
            codecRef: {
              codecId: "pg/timestamp-date@1",
              typeParams: { precision: 6 },
            },
          }),
          col("match_id", "uuid", {
            notNull: true,
            codecRef: { codecId: "pg/uuid@1" },
          }),
          col("user_id", "int4", {
            notNull: true,
            codecRef: { codecId: "pg/int4@1" },
          }),
        ],
        constraints: [primaryKey(["id"], { name: "user_analysis_pkey" })],
      }),
      this.createTable({
        schema: "public",
        table: "users",
        columns: [
          col("created_at", "timestamp(6)", {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: {
              codecId: "pg/timestamp-date@1",
              typeParams: { precision: 6 },
            },
          }),
          col("email", "character varying(32)", {
            notNull: true,
            codecRef: { codecId: "sql/varchar@1", typeParams: { length: 32 } },
          }),
          col("id", "SERIAL", {
            notNull: true,
            codecRef: { codecId: "pg/int4@1" },
          }),
          col("password", "text", {
            notNull: true,
            codecRef: { codecId: "pg/text@1" },
          }),
          col("username", "character varying(32)", {
            notNull: true,
            codecRef: { codecId: "sql/varchar@1", typeParams: { length: 32 } },
          }),
        ],
        constraints: [primaryKey(["id"], { name: "users_pkey" })],
      }),
      this.addUnique({
        schema: "public",
        table: "players",
        constraint: "players_name_unique",
        columns: ["name"],
      }),
      this.addUnique({
        schema: "public",
        table: "user_analysis",
        constraint: "unique_user_match_analysis",
        columns: ["match_id", "user_id"],
      }),
      this.addUnique({
        schema: "public",
        table: "users",
        constraint: "users_email_unique",
        columns: ["email"],
      }),
      this.addUnique({
        schema: "public",
        table: "users",
        constraint: "users_username_unique",
        columns: ["username"],
      }),
      this.createIndex({
        schema: "public",
        table: "matches",
        index: "scheduled_at_idx",
        columns: ["scheduled_time"],
      }),
      this.createIndex({
        schema: "public",
        table: "matches",
        index: "status_idx",
        columns: ["status"],
      }),
      this.createIndex({
        schema: "public",
        table: "players",
        index: "name_idx",
        columns: ["name"],
      }),
      this.addForeignKey({
        schema: "public",
        table: "followed_broadcasts",
        foreignKey: {
          name: "followed_broadcasts_match_id_matches_id_fk",
          columns: ["match_id"],
          references: { schema: "public", table: "matches", columns: ["id"] },
          onDelete: "cascade",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "followed_broadcasts",
        foreignKey: {
          name: "followed_broadcasts_user_id_users_id_fk",
          columns: ["user_id"],
          references: { schema: "public", table: "users", columns: ["id"] },
          onDelete: "cascade",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "matches",
        foreignKey: {
          name: "matches_author_users_username_fk",
          columns: ["author"],
          references: {
            schema: "public",
            table: "users",
            columns: ["username"],
          },
          onDelete: "cascade",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "matches",
        foreignKey: {
          name: "matches_black_player_players_name_fk",
          columns: ["black_player"],
          references: { schema: "public", table: "players", columns: ["name"] },
          onDelete: "cascade",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "matches",
        foreignKey: {
          name: "matches_id_analysis_id_fk",
          columns: ["id"],
          references: { schema: "public", table: "analysis", columns: ["id"] },
          onDelete: "cascade",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "matches",
        foreignKey: {
          name: "matches_white_player_players_name_fk",
          columns: ["white_player"],
          references: { schema: "public", table: "players", columns: ["name"] },
          onDelete: "cascade",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "planned_broadcasts",
        foreignKey: {
          name: "planned_broadcasts_match_id_matches_id_fk",
          columns: ["match_id"],
          references: { schema: "public", table: "matches", columns: ["id"] },
          onDelete: "cascade",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "planned_broadcasts",
        foreignKey: {
          name: "planned_broadcasts_user_id_users_id_fk",
          columns: ["user_id"],
          references: { schema: "public", table: "users", columns: ["id"] },
          onDelete: "cascade",
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "user_analysis",
        foreignKey: {
          name: "user_analysis_match_id_matches_id_fk",
          columns: ["match_id"],
          references: { schema: "public", table: "matches", columns: ["id"] },
        },
      }),
      this.addForeignKey({
        schema: "public",
        table: "user_analysis",
        foreignKey: {
          name: "user_analysis_user_id_users_id_fk",
          columns: ["user_id"],
          references: { schema: "public", table: "users", columns: ["id"] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
