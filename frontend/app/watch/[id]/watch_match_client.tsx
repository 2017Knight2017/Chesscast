"use client";

import { useState, useEffect, useRef } from "react";
import { ChessBoard } from "@/app/watch/[id]/chess_board";
import {
  UserAnalysisBoard,
  UserAnalysisBoardRef,
} from "@/app/watch/[id]/user_analysis_board";
import { MoveList } from "@/app/watch/[id]/move_list";
import { SpectatorList } from "@/app/watch/[id]/spectator_list";
import { Match } from "@/types/types";
import { useBroadcast } from "@/hooks/use_broadcast";
import { useViewerCounts } from "@/hooks/use_viewer_counts";
import { useAnalysisState } from "@/context/analysis_context";
import { useAnalysisSync } from "@/hooks/use_analysis_sync";
import { MobileBottomPanel } from "@/app/watch/[id]/mobile_bottom_panel";
import { ParaboardList } from "./paraboard_list";
import { useAuth } from "@/hooks/use_auth";
import { MoveSoundPlayer } from "./move_sound_player";

export default function WatchMatchClient({
  match,
  isParaboardTabActive,
}: {
  match: Match;
  isParaboardTabActive: boolean;
}) {
  console.log("[watch/[id]/watch_match_client.tsx:WatchMatchClient]", {
    matchId: match.id,
  });
  const { currentMoveData, isEnded, outcome } = useBroadcast(match.id, match);
  const { usernames, guestCount } = useViewerCounts([match.id]);
  const { isAnalysisMode, setMatchId, checkExistingAnalysis, analysisTree } =
    useAnalysisState();

  const [hasExistingAnalysis, setHasExistingAnalysis] = useState(false);
  const [isAuthPopupShown, setIsAuthPopupShown] = useState(false);

  const { user } = useAuth();

  const {
    handleInteractionOnMainBoard,
    handleMainBoardClick,
    handleInspectUser,
  } = useAnalysisSync({
    match,
    userId: user?.id ?? null,
    hasExistingAnalysis,
    currentMoveData,
  });

  const [isManualStarted, setIsManualStarted] = useState<boolean>(false);
  const isBroadcastActive =
    (match.status === "in_progress" || isManualStarted) && !isEnded;
  const finalIsEnded = match.status === "finished" || isEnded;
  const isAuthor = user?.username === match.author;

  const userAnalysisBoardRef = useRef<UserAnalysisBoardRef>(null);

  const [isSpectatorTab, setIsSpectatorTab] =
    useState<boolean>(!isParaboardTabActive);
  const [isOverlayVisible, setIsOverlayVisible] = useState(true);

  useEffect(() => {
    if (match.id && user?.id) {
      setMatchId(match.id);
      checkExistingAnalysis(match.id, user.id).then(setHasExistingAnalysis);
    }
  }, [match.id, user?.id, checkExistingAnalysis, setMatchId]);

  if (!currentMoveData) {
    return <div>Loading match data...</div>;
  }

  return (
    <main className="h-screen w-screen bg-size-[100%_100%] overflow-x-hidden overflow-y-auto lg:overflow-hidden bg-stone-950">
      <MoveSoundPlayer
        history={currentMoveData?.history || []}
        analysisTree={analysisTree}
      />

      {/* Desktop Layout */}
      <div className="hidden lg:grid size-full items-center px-6 gap-8 relative z-10 grid-cols-[376px_1fr_300px]">
        <aside className="h-[75vh] flex flex-col">
          <div
            className={`bg-orange-50/10 backdrop-blur-sm p-4 h-full border border-amber-900/20 shadow-lg ${isAnalysisMode ? "max-h-84" : ""}`}
          >
            {isSpectatorTab && (
              <SpectatorList
                id={match.id}
                onInspectUser={handleInspectUser}
                usernames={usernames}
                guestCount={guestCount}
                currentMoveData={currentMoveData}
                setIsSpectatorTab={setIsSpectatorTab}
                isMobile={false}
              />
            )}
            {!isSpectatorTab && (
              <ParaboardList
                matchId={match.id}
                setIsSpectatorTab={setIsSpectatorTab}
                userId={user?.id ?? null}
              />
            )}
          </div>

          {isAnalysisMode && (
            <div className="w-full p-6 shrink-0 flex items-center justify-center max-w-[40vh] aspect-square">
              <ChessBoard
                onSelect={async () => {
                  const exists = await handleMainBoardClick();
                  setHasExistingAnalysis(exists);
                }}
                setIsManualStarted={setIsManualStarted}
                setIsOverlayVisible={setIsOverlayVisible}
                isOverlayVisible={isOverlayVisible}
                isManualStarted={isManualStarted}
                match={match}
                currentMoveData={currentMoveData}
                isBroadcastActive={isBroadcastActive}
                finalIsEnded={finalIsEnded}
                outcome={outcome}
                isAuthor={isAuthor}
              />
            </div>
          )}
        </aside>

        <section className="flex justify-center items-center flex-col gap-4">
          {!isAnalysisMode && (
            <>
              <div className="w-full shadow-2xl flex items-center justify-center max-w-[70vh] aspect-square">
                <ChessBoard
                  onMove={() =>
                    user?.id
                      ? handleInteractionOnMainBoard("move")
                      : setIsAuthPopupShown(true)
                  }
                  onSelect={() =>
                    user?.id
                      ? handleInteractionOnMainBoard("select")
                      : setIsAuthPopupShown(true)
                  }
                  isAuthPopupShown={isAuthPopupShown}
                  setIsAuthPopupShown={setIsAuthPopupShown}
                  setIsManualStarted={setIsManualStarted}
                  setIsOverlayVisible={setIsOverlayVisible}
                  isOverlayVisible={isOverlayVisible}
                  isManualStarted={isManualStarted}
                  match={match}
                  currentMoveData={currentMoveData}
                  isBroadcastActive={isBroadcastActive}
                  finalIsEnded={finalIsEnded}
                  outcome={outcome}
                  isAuthor={isAuthor}
                />
              </div>
            </>
          )}

          {isAnalysisMode && (
            <div className="w-full max-w-[70vh] aspect-square shadow-2xl flex items-center justify-center">
              <UserAnalysisBoard
                ref={userAnalysisBoardRef}
                matchId={match.id}
                userId={user?.id ?? null}
                matchHistory={currentMoveData.history}
                currentFen={currentMoveData.fen}
                evals={currentMoveData.evaluations}
              />
            </div>
          )}
        </section>

        <aside className="h-[75vh] flex flex-col">
          <div className="bg-orange-50/10 backdrop-blur-sm p-4 h-full border border-amber-900/20 shadow-lg">
            <MoveList
              currentMoveData={currentMoveData}
              finalIsEnded={finalIsEnded}
            />
          </div>
        </aside>
      </div>

      {/* Mobile Layout */}
      <div className="lg:hidden flex flex-col min-h-screen pt-[10%] relative z-10">
        <section className="flex flex-col items-center px-4 py-8 gap-12">
          {!isAnalysisMode ? (
            <div className="w-full max-w-125 my-6 aspect-square shadow-2xl relative">
              <ChessBoard
                onMove={() =>
                  user?.id
                    ? handleInteractionOnMainBoard("move")
                    : setIsAuthPopupShown(true)
                }
                onSelect={() =>
                  user?.id
                    ? handleInteractionOnMainBoard("select")
                    : setIsAuthPopupShown(true)
                }
                isAuthPopupShown={isAuthPopupShown}
                setIsAuthPopupShown={setIsAuthPopupShown}
                setIsManualStarted={setIsManualStarted}
                setIsOverlayVisible={setIsOverlayVisible}
                isOverlayVisible={isOverlayVisible}
                isManualStarted={isManualStarted}
                match={match}
                currentMoveData={currentMoveData}
                isBroadcastActive={isBroadcastActive}
                finalIsEnded={finalIsEnded}
                outcome={outcome}
                isAuthor={isAuthor}
              />
            </div>
          ) : (
            <div className="w-full max-w-125 aspect-square shadow-2xl relative">
              <UserAnalysisBoard
                ref={userAnalysisBoardRef}
                matchId={match.id}
                userId={user?.id ?? null}
                matchHistory={currentMoveData.history}
                currentFen={currentMoveData.fen}
                evals={currentMoveData.evaluations}
              />
            </div>
          )}
        </section>

        <div className="mt-auto">
          <MobileBottomPanel
            matchId={match.id}
            userId={user?.id ?? null}
            onInspectUser={handleInspectUser}
            currentMoveData={currentMoveData}
            usernames={usernames}
            guestCount={guestCount}
            finalIsEnded={finalIsEnded}
            chessBoardProps={{
              onSelect: async () => {
                const exists = await handleMainBoardClick();
                setHasExistingAnalysis(exists);
              },
              setIsManualStarted: setIsManualStarted,
              setIsOverlayVisible: setIsOverlayVisible,
              isOverlayVisible: isOverlayVisible,
              isManualStarted: isManualStarted,
              match: match,
              currentMoveData: currentMoveData,
              isBroadcastActive: isBroadcastActive,
              finalIsEnded: finalIsEnded,
              outcome: outcome,
              hideTimers: true,
              isAuthor: isAuthor,
            }}
          />
        </div>
      </div>
    </main>
  );
}
