import { useEffect, useRef, type RefObject } from "react";
import type { GameEvent, RoomState } from "@rrld/shared";
import type { BarSceneHandle } from "./animationTypes";
import { deriveAnimationBeats, makeCinematicTasks } from "./animationTypes";

interface AnimationDirectorInput {
  sceneRef: RefObject<BarSceneHandle | null>;
  room: RoomState | null;
  events: GameEvent[];
  selectedCardIds: string[];
}

export function useAnimationDirector({
  sceneRef,
  room,
  events,
  selectedCardIds
}: AnimationDirectorInput) {
  const processedEventIds = useRef(new Set<string>());
  const queueRef = useRef(Promise.resolve());
  const epochRef = useRef(0);

  useEffect(() => {
    epochRef.current += 1;
    processedEventIds.current.clear();
    queueRef.current = Promise.resolve();
    sceneRef.current?.cancelAnimations();
  }, [room?.code, sceneRef]);

  useEffect(() => {
    sceneRef.current?.setSelectedCards(selectedCardIds.length);
  }, [sceneRef, selectedCardIds.length]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) {
      return;
    }

    const seen = processedEventIds.current;
    // A reconnect delivers the whole public journal in one batch. The scene
    // already has the current deal, so don't replay every prior hand.
    if (!seen.size && events.length > 1) {
      for (const event of events) seen.add(event.id);
      return;
    }
    const beats = deriveAnimationBeats(events, seen);
    for (const event of events) seen.add(event.id);
    if (!beats.length) return;
    const tasks = makeCinematicTasks(beats, epochRef.current);
    let queuedCount = tasks.length;
    scene.setQueuedTimelineCount(queuedCount);

    for (const task of tasks) {
      queueRef.current = queueRef.current
        .then(async () => {
          if (task.epoch !== epochRef.current) {
            return;
          }
          await scene.preloadAssets();
          if (task.epoch !== epochRef.current) {
            return;
          }
          await scene.playBeat(task.beat);
        })
        .catch(() => undefined)
        .finally(() => {
          queuedCount = Math.max(0, queuedCount - 1);
          scene.setQueuedTimelineCount(queuedCount);
        });
    }
  }, [events, sceneRef]);

  useEffect(() => {
    if (room?.phase === "lobby") {
      epochRef.current += 1;
      queueRef.current = Promise.resolve();
      sceneRef.current?.cancelAnimations();
      sceneRef.current?.setQueuedTimelineCount(0);
      sceneRef.current?.resetRoundVisuals();
    }
  }, [room?.phase, sceneRef]);
}
