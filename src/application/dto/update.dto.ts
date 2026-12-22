/*
 * Update DTO
 * The update preferences as the settings page sends them (plan 13).
 */

import { z } from 'zod';

const updatePreferencesSchema = z.strictObject({ checkAtStartup: z.boolean() });

export { updatePreferencesSchema };
