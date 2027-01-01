// The desktop background: flakes, and a drift along the foot of the window that
// grows where its flakes land. Plain CSS, drawn again after a click melts some,
// so every animation is placed by the clock and carries on where it was.

export type Column = { base: number; since: number }
export type Splash = { x: number; y: number; at: number }

// Seconds a splash lasts.
const SPLASH = 1.4

const COUNT = 41
const WIDE = 160 / (COUNT - 1)
const FOOT = 91
// One landed flake raises its column this much, in viewBox units (90 = window).
const STEP = 0.45
const MELT = 13

const scatter = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1

// Two slow waves, so neighbors stay close and the drift rolls.
const tallest = (i: number) => 7 + 2.5 * Math.sin(i * 0.37) + 1.5 * Math.sin(i * 0.93 + 2)
const fallTime = (i: number) => 34 + scatter(i + 7) * 20

export const fresh = (now: number): Column[] => Array.from({ length: COUNT }, () => ({ base: 0, since: now }))

const heightAt = (column: Column, i: number, now: number) => {
  const landed = Math.floor((now - column.since) / 1000 / fallTime(i))

  return Math.min(tallest(i), column.base + Math.max(0, landed) * STEP)
}

// A click at x, y (each 0 to 1 of the window) takes away the snow from just
// below it upwards.
export const melt = (columns: Column[], x: number, y: number, now: number): Column[] =>
  columns.map((column, i) => {
    const distance = Math.abs(i * WIDE - x * 160)
    if (distance >= MELT) {
      return column
    }

    const reach = Math.sqrt(1 - (distance / MELT) ** 2)
    const floor = Math.max(0, FOOT - 1 - y * 90 - 5 * reach)

    return heightAt(column, i, now) > floor ? { base: floor, since: now } : column
  })

const drift = (column: Column, i: number, now: number) => {
  const x = (i * WIDE).toFixed(1)
  const top = tallest(i)
  const steps = Math.max(1, Math.ceil((top - column.base) / STEP))
  const fall = fallTime(i)
  const timing = `${(steps * fall).toFixed(1)}s`
  const delay = `-${Math.max(0, (now - column.since) / 1000).toFixed(3)}s`
  // The mound sits low by what it has yet to gain.
  const sunk = (top - column.base).toFixed(2)
  // A column melted to nothing is sunk past the foot, out of sight.
  return {
    style: `@keyframes g${i}{from{transform:translateY(${sunk}px)}to{transform:translateY(0px)}}`,
    flake: `<circle cx="${x}" cy="-3" r="0.16" style="animation:a ${fall.toFixed(1)}s linear ${delay} infinite"/>`,
    mound:
      `<ellipse cx="${x}" cy="${FOOT}" rx="${(WIDE * 1.3).toFixed(1)}" ry="${top.toFixed(2)}" ` +
      `style="animation:g${i} ${timing} steps(${steps},end) ${delay} both"/>`,
  }
}

const loose = (i: number, now: number) => {
  const x = scatter(i + 1) * 160
  const fall = 45 + ((i * 7) % 30)
  const sway = 7 + (i % 5)
  const phase = (now / 1000 + scatter(i + 101) * fall) % fall

  return (
    `<g transform="translate(${x.toFixed(1)} 0)"><g style="animation:s ${sway}s ease-in-out -${((now / 1000) % (sway * 2)).toFixed(3)}s infinite alternate">` +
    `<circle cy="-3" r="${(0.1 + (i % 3) * 0.05).toFixed(2)}" style="animation:a ${fall}s linear -${phase.toFixed(3)}s infinite"/></g></g>`
  )
}

// Droplets thrown up from where a click melted the drift: each drifts outward
// while it rises and falls, then fades.
const splash = (from: Splash | null, now: number) => {
  const age = from ? (now - from.at) / 1000 : SPLASH
  if (!from || age >= SPLASH) {
    return ''
  }

  const x = from.x * 160
  const y = from.y * 90
  const timing = `${SPLASH}s linear -${Math.max(0, age).toFixed(2)}s both`
  const drops = Array.from({ length: 14 }, (_, i) => {
    const across = ((i - 6.5) * 1.6 + scatter(i + 3) * 2).toFixed(1)
    const up = (4 + scatter(i + 11) * 7).toFixed(1)

    return (
      `<g style="--x:${across}px;animation:sx ${timing}"><g style="--u:${up}px;animation:sy ${timing}">` +
      `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.18 + scatter(i + 5) * 0.18).toFixed(2)}"/></g></g>`
    )
  })

  return (
    '<style>@keyframes sx{from{transform:translateX(0px);opacity:1}70%{opacity:1}to{transform:translateX(var(--x));opacity:0}}' +
    '@keyframes sy{0%{transform:translateY(0px);animation-timing-function:ease-out}' +
    '45%{transform:translateY(calc(-1 * var(--u)));animation-timing-function:ease-in}100%{transform:translateY(5px)}}</style>' +
    `<g fill="#ffffff">${drops.join('')}</g>`
  )
}

// The app's cards in the chat column take no styling from a plugin, so the page
// color goes behind the whole column: flakes pass out of sight there. The
// column is a fixed width, so its share of the window is picked by media query.
const COLUMN_PX = 784
const FADE_PX = 48
// The background spans the whole window, but the column is centred in what the
// sidebar leaves: half the sidebar's width right of the window's middle. A
// plugin cannot see the sidebar, so the person says whether it is open.
const SIDEBAR_PX = { open: 280, closed: 44 }
const veil = (isSidebarOpen: boolean) => {
  const rightPx = (isSidebarOpen ? SIDEBAR_PX.open : SIDEBAR_PX.closed) / 2
  const total = COLUMN_PX + 2 * FADE_PX
  const widths = Array.from({ length: 77 }, (_, i) => 960 + i * 40)
  const place = (width: number) => {
    // The window is up to one step wider than the rule's, so measure by its middle.
    const real = width + 20

    return `.v{transform:translateX(${((rightPx * 160) / real).toFixed(3)}px) scaleX(${(total / real).toFixed(4)})}`
  }
  const edge = (FADE_PX / total).toFixed(3)

  return (
    '<style>.v{transform-box:view-box;transform-origin:80px 0px;transform:scaleX(.94)}' +
    widths.map(width => `@media (min-width:${width}px){${place(width)}}`).join('') +
    'stop{stop-color:#191919}@media (prefers-color-scheme:light){stop{stop-color:#ffffff}}</style>' +
    '<linearGradient id="v"><stop offset="0" stop-opacity="0"/>' +
    `<stop offset="${edge}" stop-opacity=".95"/><stop offset="${(1 - Number(edge)).toFixed(3)}" stop-opacity=".95"/>` +
    '<stop offset="1" stop-opacity="0"/></linearGradient>' +
    '<rect class="v" width="160" height="90" fill="url(#v)"/>'
  )
}

export const sky = (columns: Column[], now: number, from: Splash | null = null, isSidebarOpen = true) => {
  const drifts = columns.map((column, i) => drift(column, i, now))

  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" preserveAspectRatio="none">' +
    '<style>@keyframes a{from{transform:translateY(0px)}to{transform:translateY(96px)}}' +
    '@keyframes s{from{transform:translateX(-4px)}to{transform:translateX(4px)}}' +
    drifts.map(d => d.style).join('') +
    '</style>' +
    `<g fill="#ffffff" fill-opacity="0.95">${Array.from({ length: 90 }, (_, i) => loose(i, now)).join('')}` +
    `${drifts.map(d => d.flake).join('')}</g>` +
    veil(isSidebarOpen) +
    `<g fill="#e6eef8">${drifts.map(d => d.mound).join('')}</g>` +
    `${splash(from, now)}</svg>`
  )
}
