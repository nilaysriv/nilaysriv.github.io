import { THEME_GROUPS } from './themes'

export function ThemeOptions() {
  return Object.entries(THEME_GROUPS).map(([family, names]) => (
    <optgroup key={family} label={family}>
      {names.map((name) => <option key={name} value={name}>{name}</option>)}
    </optgroup>
  ))
}
