/*
 * Game parameters
 * Turns the validated descriptive fields of a DTO into createGame() parameters: plain numbers
 * become value objects through their factories, which apply the rules of domain-model.md.
 */

import type { CreateGameParams } from '../../domain/entities/Game';
import { createMetascore } from '../../domain/value-objects/Metascore';
import { createMinutes } from '../../domain/value-objects/Minutes';
import { createPersonalRating } from '../../domain/value-objects/PersonalRating';
import type { GameChanges } from '../dto/game.dto';

/**
 * Converts descriptive fields; a field missing from the input stays missing from the output
 * @param fields Validated descriptive fields, all optional
 * @throws {ValidationError} If a Metascore, duration or rating breaks its rule
 */
function toGameParams(fields: GameChanges): Partial<CreateGameParams> {
  const { metascore, hltbMain, hltbMainExtra, hltbCompletionist, rating, timePlayed, ...rest } = fields;
  return {
    ...rest,
    ...(metascore !== undefined && { metascore: createMetascore(metascore) }),
    ...(hltbMain !== undefined && { hltbMain: createMinutes(hltbMain) }),
    ...(hltbMainExtra !== undefined && { hltbMainExtra: createMinutes(hltbMainExtra) }),
    ...(hltbCompletionist !== undefined && { hltbCompletionist: createMinutes(hltbCompletionist) }),
    ...(rating !== undefined && { rating: createPersonalRating(rating) }),
    ...(timePlayed !== undefined && { timePlayed: createMinutes(timePlayed) }),
  };
}

export { toGameParams };
