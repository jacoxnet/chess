/// <reference lib="webworker" />

import { MctsEngine } from './mcts';
import type { WorkerRequest, WorkerResponse } from './types';

const engine = new MctsEngine();
let activeRequestId = 0;

function post(message: WorkerResponse): void {
  self.postMessage(message);
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const data = event.data;

  if (data.type === 'reset') {
    activeRequestId += 1;
    engine.reset();
    return;
  }

  if (data.type === 'cancel') {
    if (data.requestId === activeRequestId) {
      activeRequestId += 1;
    }
    return;
  }

  if (data.type === 'search') {
    const { requestId, fen, preset } = data;
    activeRequestId = requestId;

    try {
      const stats = engine.search(fen, {
        preset,
        shouldCancel: () => activeRequestId !== requestId,
        onProgress: (progressStats) => {
          if (activeRequestId === requestId) {
            post({ type: 'progress', requestId, stats: progressStats });
          }
        },
      });

      if (activeRequestId === requestId) {
        post({ type: 'done', requestId, stats });
      }
    } catch (err) {
      if (activeRequestId === requestId) {
        post({
          type: 'error',
          requestId,
          message: err instanceof Error ? err.message : 'MCTS search failed',
        });
      }
    }
  }
};
