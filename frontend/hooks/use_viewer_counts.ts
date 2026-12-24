"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSocket } from "@/context/socket_context";

export interface ViewerStatus {
  username: string;
  isAnalyzing: boolean;
  currentFen?: string;
}

export const useViewerCounts = (matchIds: string[]) => {
  const [cumulativeCounts, setCumulativeCounts] = useState<
    Record<string, number>
  >({});
  const [usernames, setUsernames] = useState<Record<string, ViewerStatus[]>>(
    {},
  );
  const [guestCount, setGuestCount] = useState<Record<string, number>>({});
  const matchIdsKey = useMemo(() => JSON.stringify(matchIds), [matchIds]);
  const matchIdsRef = useRef<string[]>([]);
  const socket = useSocket();

  useEffect(() => {
    const parsedIds: string[] = JSON.parse(matchIdsKey);
    matchIdsRef.current = parsedIds;

    if (parsedIds.length === 0) return;

    const currentSocket = socket;

    const handleConnect = () => {
      currentSocket.emit("subscribeToCounts", {
        matchIds: matchIdsRef.current,
      });
    };

    const handleUpdate = ({
      matchId,
      count,
      guestCount,
      usernames,
    }: {
      matchId: string;
      count: number;
      guestCount: number;
      usernames: ViewerStatus[];
    }) => {
      console.log("[use_viewer_counts.ts:handleUpdate]", {
        matchId,
        count,
        guestCount,
        usernames,
      });
      setCumulativeCounts((prev) => ({
        ...prev,
        [matchId]: count + guestCount,
      }));
      setGuestCount((prev) => ({ ...prev, [matchId]: guestCount }));
      setUsernames((prev) => ({ ...prev, [matchId]: usernames }));
    };

    if (currentSocket.connected) {
      handleConnect();
    }
    currentSocket.on("connect", handleConnect);
    currentSocket.on("viewer_count_update", handleUpdate);

    return () => {
      currentSocket.emit("unsubscribeFromCounts", { matchIds: parsedIds });
      currentSocket.off("connect", handleConnect);
      currentSocket.off("viewer_count_update", handleUpdate);
    };
  }, [socket, matchIdsKey]);

  return {
    cumulativeCounts: cumulativeCounts,
    usernames: usernames,
    guestCount: guestCount,
  };
};
