// The desktop background: flakes, and a drift along the foot of the window that
// grows where its flakes land. Plain CSS, drawn again after a click melts some,
// so every animation is placed by the clock and carries on where it was.

export type Column = { base: number; since: number }

const COUNT = 41
const WIDE = 160 / (COUNT - 1)
const FOOT = 91
// One landed flake raises its column this much, in viewBox units (90 = window).
const STEP = 1.1
const MELT = 13

const scatter = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1

// Two slow waves, so neighbors stay close and the drift rolls.
const tallest = (i: number) => 7 + 2.5 * Math.sin(i * 0.37) + 1.5 * Math.sin(i * 0.93 + 2)
const fallTime = (i: number) => 40 + scatter(i + 7) * 25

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
  const delay = `-${Math.max(0, (now - column.since) / 1000).toFixed(1)}s`
  const frames: string[] = []

  for (let k = 0; k < steps; k++) {
    const landing = FOOT - Math.min(top, column.base + k * STEP) + 3
    frames.push(
      `${((k / steps) * 100).toFixed(2)}%{transform:translateY(0px)}` +
        `${(((k + 1) / steps) * 100 - 0.01).toFixed(2)}%{transform:translateY(${landing.toFixed(1)}px)}`,
    )
  }

  // The mound sits low by what it has yet to gain.
  const sunk = (top - column.base).toFixed(2)
  // A column melted to nothing is sunk past the foot, out of sight.
  return {
    style: `@keyframes f${i}{${frames.join('')}}@keyframes g${i}{from{transform:translateY(${sunk}px)}to{transform:translateY(0px)}}`,
    flake: `<circle cx="${x}" cy="-3" r="0.35" style="animation:f${i} ${timing} linear ${delay} infinite"/>`,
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
    `<g transform="translate(${x.toFixed(1)} 0)"><g style="animation:s ${sway}s ease-in-out -${((now / 1000) % (sway * 2)).toFixed(1)}s infinite alternate">` +
    `<circle cy="-3" r="${(0.25 + (i % 3) * 0.12).toFixed(2)}" style="animation:a ${fall}s linear -${phase.toFixed(1)}s infinite"/></g></g>`
  )
}

export const sky = (columns: Column[], now: number) => {
  const drifts = columns.map((column, i) => drift(column, i, now))

  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" preserveAspectRatio="none">' +
    '<style>@keyframes a{from{transform:translateY(0px)}to{transform:translateY(96px)}}' +
    '@keyframes s{from{transform:translateX(-4px)}to{transform:translateX(4px)}}' +
    drifts.map(d => d.style).join('') +
    '</style>' +
    `<g fill="#b9d0ea" fill-opacity="0.8">${Array.from({ length: 60 }, (_, i) => loose(i, now)).join('')}` +
    `${drifts.map(d => d.flake).join('')}</g>` +
    `<g fill="#e6eef8">${drifts.map(d => d.mound).join('')}</g></svg>`
  )
}
