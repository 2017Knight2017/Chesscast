"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/use_auth";
import { followStatusAction, toggleFollowAction } from "@/actions/auth_actions";

export const useFollowMatch = (matchId: string) => {
  const [isFollowing, setIsFollowing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { isAuthenticated } = useAuth();

  const checkFollowStatus = useCallback(async () => {
    if (!isAuthenticated) {
      setIsFollowing(false);
      setIsLoading(false);
      return;
    }

    try {
      setIsFollowing(await followStatusAction(matchId));
    } catch (err: unknown) {
      console.error("Error checking follow status:", err);
    } finally {
      setIsLoading(false);
    }
  }, [matchId, isAuthenticated]);

  useEffect(() => {
    setIsLoading(true);
    checkFollowStatus();
  }, [checkFollowStatus]);

  const toggleFollow = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }

    setIsLoading(true);

    try {
      await toggleFollowAction(matchId, isFollowing);
      setIsFollowing(!isFollowing);
    } catch (err: unknown) {
      console.error("Error toggling follow:", err);
    } finally {
      setIsLoading(false);
    }
  }, [isFollowing, matchId, isAuthenticated]);

  return {
    isFollowing,
    isLoading,
    toggleFollow,
    refetch: checkFollowStatus,
  };
};
