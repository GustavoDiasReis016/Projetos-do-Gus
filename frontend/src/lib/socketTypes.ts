export type Mode = 'text' | 'video';

export type QueueStatusPayload = {
  status: 'idle' | 'searching';
  mode?: Mode;
};

export type MatchPayload = {
  mode: Mode;
  initiator: boolean;
};

export type ChatMessagePayload = {
  id: string;
  text: string;
  ts: number;
};

export type ChatEndedPayload = {
  reason: string;
};

export type CooldownPayload = {
  remainingMs: number;
};

export type UiErrorPayload = {
  message: string;
};

export type BannedPayload = {
  reason: string;
  expiresAtMs: number;
};

export type StatsPayload = {
  onlineCount: number;
};
