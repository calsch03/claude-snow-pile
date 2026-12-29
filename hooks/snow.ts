import { abs, buffer, clamp, composer, dt, first, exp, floor, fract, length, max, min, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec2, vec4, type Buffer } from 'claude-code/shader'

// Pile height per column, in points over MAX. Melts where the pointer is.
const MAX = 90
const RADIUS = 60

// Snow rests on the prompt box where there is one, else on the window's foot.
function groundAt(x: number) {
  return x > composer.x && x < composer.z ? composer.w * size.y : 0
}

const pile: Buffer = buffer({ size: [256, 1], float: 32 }, p => {
  let h = first ? 8 : pile.sample(p.uv).r * MAX
  const x = p.uv.x * size.x
  const lump = 0.6 + 0.4 * sin(x * 0.045) * sin(x * 0.013 + 2) + 0.3 * sin(x * 0.11 + time * 0.2)
  h = h + dt * 0.12 * max(lump, 0.1)
  const ground = groundAt(p.uv.x)
  for (const q of pointers) {
    const dist = abs(x - q.at.x)
    if (q.gone === 0 && dist < RADIUS) {
      const reach = sqrt(max(1 - (dist / RADIUS) * (dist / RADIUS), 0))
      const floorY = max(q.at.y - reach * RADIUS - ground, 0)
      if (h > floorY) {
        h = max(floorY, h - dt * 90 * reach)
      }
    }
  }
  return vec4(clamp(h / MAX, 0, 1), 0, 0, 1)
})


const sky = picture(p => {
  const at = vec2(p.uv.x * size.x, p.uv.y * size.y)
  const h = pile.sample(vec2(p.uv.x, 0.5)).r * MAX
  const ground = groundAt(p.uv.x)
  const top = ground + h
  let alpha = (1 - smoothstep(top - 1.5, top + 1.5, at.y)) * smoothstep(ground - 1, ground, at.y) * 0.85 * smoothstep(0, 1, h)
  // No flakes under the snow or behind the prompt box.
  const open = smoothstep(top - 2, top + 2, at.y)

  // Three layers of falling flakes, one flake to a grid square.
  for (let layer = 0; layer < 3; layer++) {
    const cell = 46 + layer * 22
    const speed = 9 + layer * 5
    const moved = vec2(at.x + sin(time * 0.35 + at.y * 0.012 + layer * 2) * 28 + sin(time * 0.17 + at.y * 0.005 + layer) * 18, at.y + time * speed)
    const id = vec2(floor(moved.x / cell), floor(moved.y / cell))
    const rx = fract(sin(id.x * 12.99 + id.y * 78.23 + layer * 5) * 437.5)
    const ry = fract(sin(id.x * 39.35 + id.y * 11.14 + layer * 9) * 375.3)
    const local = vec2(moved.x - id.x * cell, moved.y - id.y * cell)
    const d = length(vec2(local.x - (0.15 + 0.7 * rx) * cell, local.y - (0.15 + 0.7 * ry) * cell))
    const radius = 1.2 + layer * 0.7
    let flake = (1 - smoothstep(radius - 0.8, radius + 0.8, d)) * (0.35 + layer * 0.15)
    for (const q of pointers) {
      if (q.gone === 0) {
        flake = flake * smoothstep(RADIUS * 0.5, RADIUS, length(vec2(at.x - q.at.x, at.y - q.at.y)))
      }
    }
    alpha = max(alpha, flake * open)
  }

  const color = mix(vec2(0.62, 0.74), vec2(0.72, 0.82), min(max(at.y - ground, 0) / MAX, 1))
  return vec4(vec4(color.x, color.y, 0.9, 1).rgb * alpha, alpha)
})

export default shader({ fps: 30, passes: [pile, sky] })
