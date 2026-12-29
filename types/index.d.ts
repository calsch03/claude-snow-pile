export type IsOn = boolean

declare module 'claude-code' {
  interface PluginState {
    'snow-pile': { isOn: boolean; drips: { seq: number; columns: number[] } }
  }
}
