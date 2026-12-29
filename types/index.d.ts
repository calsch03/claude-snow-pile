export type IsOn = boolean

declare module 'claude-code' {
  interface PluginState {
    'snow-pile': { isOn: boolean; isSidebarOpen: boolean; drift: { base: number; since: number }[]; splash: { x: number; y: number; at: number } | null }
  }
}
