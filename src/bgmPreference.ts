const BGM_PREFERENCE_KEY = 'ryuryu-bgm-enabled-v1'

// Keep the user's choice separate from temporary scene fades and mute states.
export function readBgmPreference(): boolean | null {
  try {
    const value = localStorage.getItem(BGM_PREFERENCE_KEY)
    return value === 'on' ? true : value === 'off' ? false : null
  } catch { return null }
}

export function saveBgmPreference(enabled: boolean) {
  try { localStorage.setItem(BGM_PREFERENCE_KEY, enabled ? 'on' : 'off') }
  catch { /* Audio controls still work when browser storage is unavailable. */ }
}
