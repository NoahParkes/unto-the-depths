import { THEME_IDS } from '../theme/themes.ts'
import { AUTO_CONTRAST_THEME_ID, AUTO_THEME_ID, SETTINGS_STORAGE_KEY } from './constants.ts'

/**
 * Builds the small script that runs in the page head, before anything is drawn, to set the theme
 * from the stored settings. Without it the page would flash the wrong colours while the app loads.
 * It repeats the rule of the settings code: a stored theme name is used when it is a real theme, and
 * in every other case, including empty, unreadable or blocked storage, the system's contrast setting
 * decides. Each step that can fail has its own try block, so one failure never skips the rest. A test
 * checks that this script and the settings code always agree.
 *
 * @returns JavaScript source text.
 */
export function buildBootScript(): string {
  const key = JSON.stringify(SETTINGS_STORAGE_KEY)
  const ids = JSON.stringify(THEME_IDS)
  const contrast = JSON.stringify(AUTO_CONTRAST_THEME_ID)
  const normal = JSON.stringify(AUTO_THEME_ID)
  return (
    '(function(){var s;' +
    `try{s=JSON.parse(localStorage.getItem(${key})||"{}")}catch(e){}` +
    'var t=s&&s.theme;' +
    `if(${ids}.indexOf(t)<0){try{t=matchMedia("(prefers-contrast: more)").matches?${contrast}:${normal}}catch(e){t=${normal}}}` +
    'document.documentElement.setAttribute("data-theme",t)' +
    '})();'
  )
}
