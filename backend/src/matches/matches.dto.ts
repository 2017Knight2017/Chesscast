import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

/** Hard limits so one request cannot feed Stockfish an unbounded job. */
export class CreateMatchDto {
  @IsString()
  @MinLength(1)
  @MaxLength(20_000, { message: "PGN is too long (max 20000 characters)" })
  pgn!: string;

  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(2)
  @IsString({ each: true })
  @MaxLength(64, { each: true })
  archetypes!: [string, string];

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  whitePlayer!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  blackPlayer!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  title!: string;

  @IsDateString()
  scheduledAt!: string;

  @IsInt()
  @Min(10)
  @Max(36_000)
  timeControl!: number;

  @IsInt()
  @Min(0)
  @Max(600)
  timeIncrement!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  controlMove?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(120)
  bonusTimeMin?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(200)
  nextControlMoveAfter?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(600)
  newTimeIncrement?: number;
}

export class WorkerReportDto {
  @IsArray()
  @ArrayMaxSize(1000)
  @IsInt({ each: true })
  evaluations!: number[];

  @IsArray()
  @ArrayMaxSize(1000)
  @IsInt({ each: true })
  timeRemaining!: number[];

  @IsArray()
  @ArrayMaxSize(1000)
  @IsString({ each: true })
  @MaxLength(16, { each: true })
  notation!: string[];

  @IsString()
  @MaxLength(7)
  outcome!: "1/2-1/2" | "1-0" | "0-1";
}
