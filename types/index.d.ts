export type IsOn = boolean

declare module 'claude-code' {
  interface PluginState {
    'snow-pile': { isOn: boolean; drift: { base: number; since: number }[] }
  }
}
