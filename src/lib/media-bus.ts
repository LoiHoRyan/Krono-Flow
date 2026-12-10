export interface MediaPlaybackState {
  active: boolean;
  playing: boolean;
  muted: boolean;
  volume: number;
  title: string;
  canPrevNext: boolean;
  canSeek: boolean;
}

export type MediaCommand =
  | { type: "togglePlay" }
  | { type: "prev" }
  | { type: "next" }
  | { type: "seek"; deltaSeconds: number }
  | { type: "toggleMute" }
  | { type: "volumeDelta"; delta: number }
  | { type: "setVolume"; volume: number }
  | { type: "stopAll" };

export const MEDIA_STATE_EVENT = "kronoflow:media-state";
export const MEDIA_CMD_EVENT = "kronoflow:media-command";

export const DEFAULT_MEDIA_STATE: MediaPlaybackState = {
  active: false,
  playing: false,
  muted: false,
  volume: 0.75,
  title: "",
  canPrevNext: false,
  canSeek: false,
};

export function broadcastMediaState(state: MediaPlaybackState): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<MediaPlaybackState>(MEDIA_STATE_EVENT, { detail: state }));
}

export function dispatchMediaCommand(cmd: MediaCommand): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<MediaCommand>(MEDIA_CMD_EVENT, { detail: cmd }));
}
