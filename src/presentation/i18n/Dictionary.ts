/*
 * Dictionary
 * Every text the interface shows. V1 has only the English dictionary (en.ts); the French one
 * planned after V1 will be another object of this type, without touching the components.
 * Logs never go through it: they stay in English.
 */

import type { MetadataProviderId } from '../../domain/types/GameMetadata';
import type { GameMode } from '../../domain/value-objects/GameMode';
import type { PlayStatus } from '../../domain/value-objects/PlayStatus';
import type { ReleaseState } from '../../domain/value-objects/ReleaseState';

/**
 * A message shown to the user when something fails: what happened, and what to do
 * @interface
 */
interface ErrorText {
  message: string;
  action: string;
}

/**
 * The texts of the interface
 * @interface
 */
interface Dictionary {
  app: {
    name: string;
    loading: string;
    /** The page runs in a plain browser, without the Tauri plugins */
    outsideDesktop: ErrorText;
    /** The database or a plugin could not be opened */
    startupFailed: ErrorText;
  };
  nav: {
    label: string;
    lists: string;
    ranking: string;
    settings: string;
  };
  pages: {
    lists: { title: string; intro: string };
    ranking: { title: string; intro: string };
    settings: { title: string; intro: string };
  };
  common: {
    close: string;
    dismiss: string;
    details: string;
    noSelection: string;
    selected: (count: number) => string;
    notifications: string;
  };
  errors: {
    provider: Record<'not_configured' | 'invalid_credentials' | 'network_error' | 'unexpected_response', (provider: string) => ErrorText>;
    validation: ErrorText;
    notFound: ErrorText;
    unexpected: ErrorText;
  };
  providers: Record<MetadataProviderId, string>;
  playStatus: Record<PlayStatus, string>;
  releaseState: Record<ReleaseState, string>;
  gameMode: Record<GameMode, string>;
}

export type { Dictionary, ErrorText };
