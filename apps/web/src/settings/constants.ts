import { THEME_IDS, type ThemeId } from '../theme/themes.ts'

/**
 * The key under which settings are stored in the browser.
 */
export const SETTINGS_STORAGE_KEY = 'unto-the-depths:settings'

/**
 * What a person can choose for the theme: `auto`, which follows the system's contrast setting, or
 * one of the themes by name.
 */
export const THEME_PREFERENCES = ['auto', ...THEME_IDS] as const

/**
 * A choice in the theme setting.
 */
export type ThemePreference = (typeof THEME_PREFERENCES)[number]

/**
 * The theme that `auto` selects normally.
 */
export const AUTO_THEME_ID: ThemeId = 'gothic'

/**
 * The theme that `auto` selects when the system asks for more contrast.
 */
export const AUTO_CONTRAST_THEME_ID: ThemeId = 'high-contrast'
