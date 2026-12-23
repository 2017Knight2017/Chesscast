import type { Match } from "./matches.types";

/** The columns every match list needs, plus the time control from the analysis row. */
interface MatchRow {
  id: string;
  author: string;
  title: string;
  status: Match["status"];
  whitePlayer: string;
  blackPlayer: string;
  whitePlayerTime: number;
  blackPlayerTime: number;
  fen: string;
  newestMoveAt: Date | null;
  analysis: { timeControl: number } | null;
}

/** Shape of one match in a list response. */
export function toMatchSummary(match: MatchRow, viewerCount: number): Match {
  return {
    id: match.id,
    title: match.title,
    author: match.author,
    timeControl: match.analysis?.timeControl ?? 0,
    status: match.status,
    whitePlayer: match.whitePlayer,
    whitePlayerTime: match.whitePlayerTime,
    blackPlayer: match.blackPlayer,
    blackPlayerTime: match.blackPlayerTime,
    fen: match.fen || "",
    viewerCount,
    newestMoveAt: match.newestMoveAt?.getTime(),
  };
}
