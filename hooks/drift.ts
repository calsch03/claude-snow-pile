// The desktop drift: an SVG strip above the prompt. It is plain CSS, since the
// app plays no scripts: each column grows one step every time its own flake
// lands, and hovering cuts the snow down to below the pointer.

const COLUMNS = 48
const WIDE = 15
const TALL = 64
const STEP = 4
const ZONE = 8

// A fixed scatter, so a redraw draws the same drift.
const scatter = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1

const column = (i: number, steps: number) => {
  const x = i * WIDE
  const middle = x + WIDE / 2
  const fall = 18 + scatter(i + 7) * 14
  const delay = (scatter(i + 31) * fall).toFixed(1)
  const height = steps * STEP
  const frames: string[] = []

  for (let k = 0; k < steps; k++) {
    const from = ((k / steps) * 100).toFixed(2)
    const to = (((k + 1) / steps) * 100 - 0.01).toFixed(2)
    frames.push(`${from}%{transform:translateY(0px)}${to}%{transform:translateY(${TALL - k * STEP + 3}px)}`)
  }

  const zones = Array.from(
    { length: TALL / ZONE - 2 },
    (_, k) => `<rect class="z z${k}" x="${x}" y="${TALL - (k + 1) * ZONE}" width="${WIDE}" height="${ZONE}"/>`,
  ).join('')
  const top = height - STEP

  return {
    style: `@keyframes f${i}{${frames.join('')}}@keyframes g${i}{from{transform:translateY(${height}px)}to{transform:translateY(0px)}}`,
    body:
      `<g class="c" style="--h:${height}px">${zones}` +
      `<g class="p" style="animation:w ${(5 + scatter(i + 3) * 4).toFixed(1)}s ease-in-out infinite alternate">` +
      `<circle cx="${middle}" cy="-3" r="1.6" style="animation:f${i} ${(fall * steps).toFixed(1)}s linear ${delay}s infinite backwards"/></g>` +
      `<g class="p m"><rect x="${x}" y="${TALL - height}" width="${WIDE + 0.5}" height="${height + 2}" rx="4" ` +
      `style="animation:g${i} ${(fall * steps).toFixed(1)}s steps(${steps},end) ${delay}s both"/></g></g>`,
    top,
  }
}

const build = () => {
  // Neighbors differ by one step at most, which keeps the hills rounded.
  let steps = 5
  const columns = Array.from({ length: COLUMNS }, (_, i) => {
    steps = Math.max(3, Math.min(9, steps + Math.floor(scatter(i + 1) * 3) - 1))

    return column(i, steps)
  })

  // Under the pointer a column keeps only what is below it; its neighbors keep
  // one zone more, so the hole is a bowl.
  const melt = Array.from({ length: TALL / ZONE - 2 }, (_, k) => {
    const here = `translateY(max(0px, calc(var(--h) - ${k * ZONE}px)))`
    const beside = `translateY(max(0px, calc(var(--h) - ${(k + 1) * ZONE}px)))`
    const further = `translateY(max(0px, calc(var(--h) - ${(k + 2) * ZONE}px)))`

    return (
      `.c>.z${k}:hover~.m{transform:${here};transition:transform .12s}` +
      `.c>.z${k}:hover~.p circle{opacity:0}` +
      `.c:has(>.z${k}:hover)+.c>.m,.c:has(+.c>.z${k}:hover)>.m{transform:${beside};transition:transform .12s}` +
      `.c:has(>.z${k}:hover)+.c+.c>.m,.c:has(+.c+.c>.z${k}:hover)>.m{transform:${further};transition:transform .12s}`
    )
  }).join('')

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${COLUMNS * WIDE}" height="${TALL}" viewBox="0 0 ${COLUMNS * WIDE} ${TALL}">` +
    '<style>.z{fill:transparent;pointer-events:all}.p{pointer-events:none}' +
    // Melted snow comes back slowly, well after the pointer has gone.
    '.m{transition:transform 90s linear 20s}' +
    '@keyframes w{from{transform:translateX(-5px)}to{transform:translateX(5px)}}' +
    melt +
    columns.map(c => c.style).join('') +
    `</style><g fill="#b9d0ea">${columns.map(c => c.body).join('')}</g></svg>`
  )
}

export const DRIFT = build()
