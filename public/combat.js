// The two fighters are loaded on demand. Each mesh contains twelve samples
// of its idle clip followed by twelve samples of its running cycle.
import die from './die.js'
import { short, title } from './woodland.js'

// A visual verdict only. Hits can exceed removals or be prevented entirely.
export function battleOutcome(sides) {
  const losses = sides.map(
    ({ lost, returned = 0, damaged = 0 }) =>
      Object.values(lost).reduce((sum, n) => sum + n, 0) - returned + damaged,
  )
  if (losses[0] === losses[1]) return ['Draw', 'Draw']
  return losses[0] < losses[1] ? ['Victory', 'Defeat'] : ['Defeat', 'Victory']
}

function remaining(b, i) {
  const lost = b.sides?.[i].lost
  return b.units[i] - (lost?.warrior || 0) - (lost?.warlord || 0)
}

function casualtyText({ lost, returned, damaged }) {
  const pieces = Object.entries(lost).map(([piece, n]) => {
    const name = piece.startsWith('base_')
      ? title(piece.slice(5)) + ' base'
      : title(piece)
    return name + '\u00a0×' + n
  })
  if (returned) pieces.push(returned + ' returned')
  if (damaged)
    pieces.push(damaged + (damaged === 1 ? ' item' : ' items') + ' damaged')
  return pieces.length
    ? (Object.keys(lost).length ? 'Lost ' : '') + pieces.join(' · ')
    : 'No losses'
}

function resultPanel(b, img, lossSummary) {
  const { sides } = b
  if (!sides) return ''
  const outcome = battleOutcome(sides)
  return `<div class="verdict" role="status" aria-atomic="true">${sides
    .map(
      (side, i) =>
        `<div class="result ${outcome[i].toLowerCase()}">
      <div class="ribbon"><span>${img('head' + side.f)}</span>
        <div>${short[side.f]}<strong>${outcome[i]}</strong></div>
      </div>
      ${remaining(b, i) === 0 && lossSummary ? `<div class="fallen" aria-hidden="true">${lossSummary(side, true)}</div>` : ''}
      <div class="casualties">${casualtyText(side)}</div>
    </div>`,
    )
    .join('')}</div>`
}

const vertex = `#version 300 es
layout(location=0) in vec2 uv;
layout(location=1) in vec3 start;
layout(location=2) in vec3 finish;
uniform vec4 pose; // interpolation, yaw, pitch, roll
uniform vec4 position;
uniform bool shadow;
out vec2 tex;
out vec3 world;
mat2 spin(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
void main(){
  vec3 p=mix(start,finish,pose.x)/8192.;
  p.zx=spin(pose.y)*p.zx;
  p.xy=spin(pose.w)*p.xy;
  if(shadow){
    p.x+=p.y*.32;
    p.z-=p.y*.3;
    p.y=0.;
  }
  p.yz=spin(pose.z)*p.yz;
  world=p*position.w+position.xyz;
  tex=uv/8192.;
  gl_Position=vec4(world.x*.5,world.y,-world.z*.2,1.-world.z*.07);
}`
const fragment = `#version 300 es
precision highp float;
in vec2 tex;
in vec3 world;
uniform sampler2D paint;
uniform bool shadow;
uniform bool dice;
out vec4 color;
void main(){
  vec4 base=texture(paint,tex);
  if(base.a<.35) discard;
  vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
  float light=dot(normal,normalize(vec3(-.35,.78,.53)));
  vec3 tint=dice ? vec3(1.,.82,.54) : vec3(1.,.98,.94);
  vec3 rgb=base.rgb*tint*(.84+.39*light);
  if(dice) rgb*=.72+.35*normal.z;
  color=shadow?vec4(.11,.045,.02,.34):vec4(rgb,1.);
}`

function renderer() {
  const canvas = document.createElement('canvas')
  canvas.width = 1440
  canvas.height = 720
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!gl) throw Error('WebGL 2 unavailable')
  const program = gl.createProgram()
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(kind)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const uniform = (name) => gl.getUniformLocation(program, name)
  const pose = uniform('pose'),
    pos = uniform('position'),
    shadow = uniform('shadow'),
    dice = uniform('dice')
  gl.enable(gl.DEPTH_TEST)
  gl.enable(gl.BLEND)
  gl.blendFuncSeparate(
    gl.SRC_ALPHA,
    gl.ONE_MINUS_SRC_ALPHA,
    gl.ONE,
    gl.ONE_MINUS_SRC_ALPHA,
  )
  const cache = new Map()
  async function mesh(f, image) {
    if (cache.has(f)) return cache.get(f)
    const data =
      f === -1 ? die : (await import('./fighter' + f + '.js')).default
    await image.decode()
    if (cache.has(f)) return cache.get(f)
    // Little-endian words: vertex and index counts, triangles, UVs, then XYZ frames.
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
    const [vertices, count] = new Uint16Array(bytes.buffer, 0, 2)
    function buffer(target, bytes) {
      const buf = gl.createBuffer()
      gl.bindBuffer(target, buf)
      gl.bufferData(target, bytes, gl.STATIC_DRAW)
      return buf
    }
    const indices = buffer(
      gl.ELEMENT_ARRAY_BUFFER,
      bytes.subarray(4, 4 + count * 2),
    )
    const points = buffer(gl.ARRAY_BUFFER, bytes.subarray(4 + count * 2))
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.generateMipmap(gl.TEXTURE_2D)
    const draw = (x, y, z, size, yaw, pitch, roll, frame, shade = false) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, points)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      const first = Math.floor(frame)
      const second =
        f === -1 ? first : first % 12 === 11 ? first - 11 : first + 1
      for (const [i, n, offset] of [
        [0, 2, 0],
        [1, 3, 4 + first * 6],
        [2, 3, 4 + second * 6],
      ]) {
        gl.vertexAttribPointer(i, n, gl.SHORT, false, 0, vertices * offset)
        gl.enableVertexAttribArray(i)
      }
      gl.uniform4f(pose, frame - first, yaw, pitch, roll)
      gl.uniform4f(pos, x, y, z, size)
      gl.uniform1i(shadow, shade)
      gl.uniform1i(dice, f === -1)
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0)
    }
    cache.set(f, draw)
    return draw
  }
  return {
    canvas,
    mesh,
    clear: () => gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT),
  }
}

let stage
const unit = (t) => Math.max(0, Math.min(1, t))
const smooth = (t) => unit(t) ** 2 * (3 - 2 * unit(t))
function animate(stage, models, b, outcome, t) {
  stage.clear()
  const charge = smooth((t - 0.75) / 0.72)
  const recoil = smooth((t - 1.62) / 0.65)
  const clash = charge - recoil
  const settle = smooth((t - 2.04) / 0.56)
  for (const shade of [true, false]) {
    for (const side of [0, 1]) {
      const sign = side ? -1 : 1
      const hurt = (side ? b.a : b.r) > 0
      const survivors = remaining(b, side)
      const won = outcome?.[side] === 'Victory'
      for (let j = 0; j < Math.min(3, b.units[side]); j++) {
        // Show at most three figures, even if a larger force survives.
        const fallen = j >= survivors
        const flight = fallen ? unit((t - 1.54 - 0.05 * j) / 0.78) : 0
        if (flight === 1) continue
        const offset = j === 1 ? 0.42 : j === 2 ? 0.55 : 0
        const x =
          sign *
          (-0.93 -
            offset +
            0.68 * clash -
            (hurt ? 0.18 : 0) * recoil -
            1.7 * flight)
        const ground = j === 1 ? -0.41 : j === 2 ? -0.76 : -0.69
        const z = j === 1 ? -0.87 : j === 2 ? 0.36 : 0
        const hop = fallen
          ? 3.1 * flight * (1 - flight)
          : Math.sin(Math.PI * unit((t - 1.51) / 0.72)) * (hurt ? 0.29 : 0.07) +
            (won ? 0.21 * Math.sin(Math.PI * settle) : 0)
        const size = (j ? 0.8 : 1.06) * (1 + 0.08 * clash - 0.48 * flight)
        const frame =
          t > 0.72 && t < 1.58
            ? 12 + (((t - 0.72) * 30 + j * 4) % 12)
            : (t * 7 + j * 3) % 12
        const yaw =
          sign *
          (0.8 +
            clash * 0.55 +
            0.07 * Math.sin(t * 3 + j) -
            (won ? 0.55 * settle : 0))
        models[side](
          x,
          ground + 0.1 * settle + (shade ? 0 : hop),
          z,
          size,
          yaw,
          0.19,
          sign * (fallen ? 3.5 * flight : hop * 1.7 - 0.08 * clash),
          frame,
          shade,
        )
      }
    }
  }
  if (b.dice && settle < 1)
    b.dice.forEach((value, i) => {
      const spin = (1 - unit(t / 0.98)) ** 2
      const sign = i ? 1 : -1
      const bounce = Math.abs(Math.sin(t * 10)) * spin
      models[2](
        sign * (0.32 + spin * 0.65),
        0.52 + spin * 0.45 + bounce * 0.36,
        1.45,
        0.47 * (1 - settle),
        sign * spin * 13,
        0.03 + spin * 16,
        sign * (0.08 + spin * 9),
        value,
      )
    })
}

export function battlePanel(b, map, img, lossSummary) {
  const sides = [b.f, b.d]
  return `<div class="arena">
    ${img('arena-' + map, 'ground')}
    <div class="actors">${sides.map((f, i) => (b.units[i] ? img('mini-' + f, remaining(b, i) ? '' : 'destroyed') : '<span></span>')).join('')}</div>
    <div hidden>${sides.map((f) => img('fighter' + f, 'skin')).join('')}${img('battle-die', 'skin')}</div>
    ${!b.units[1] && b.target ? img(b.target, 'defenseless' + (Object.keys(b.sides?.[1].lost || {}).length ? ' destroyed' : ''), 'Defenseless target') : ''}
    ${resultPanel(b, img, lossSummary)}
    <div class="dust">${Array.from({ length: 14 }, (_, i) => `<i style="--angle:${i * 137}deg;--size:${60 + (i % 4) * 15}%"></i>`).join('')}</div>
  </div>
  <div class="tally">${sides
    .map((f, i) => {
      const hits = i ? b.r : b.a
      return `<div class="f${f}">${img('head' + f, 'head')} <b>${short[f]}</b><br>
      ${b.dice ? 'Roll ' + b.dice[i] + ' · ' : ''}${hits} hit${hits === 1 ? '' : 's'} dealt${b.sides && lossSummary ? lossSummary(b.sides[i]) : ''}</div>`
    })
    .join('')}</div>`
}
export function runBattle(panel, b, sound, done) {
  const arena = panel.querySelector('.arena')
  const outcome = b.sides && battleOutcome(b.sides)
  let frame,
    timer,
    ended = false,
    impact,
    rollSound
  const finish = () => {
    if (ended) return
    ended = true
    cancelAnimationFrame(frame)
    arena.classList.remove('playing')
    arena.classList.add('resolved')
    clearTimeout(timer)
    if (done) timer = setTimeout(done, 2600)
  }
  async function start() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      panel.querySelector('[data-id=replay]')?.remove()
      return finish()
    }
    stage ??= renderer()
    const images = arena.querySelectorAll('.skin')
    const models = await Promise.all(
      [b.f, b.d, -1].map((f, i) => stage.mesh(f, images[i])),
    )
    if (ended || !arena.isConnected) return
    clearTimeout(timer)
    const { canvas } = stage
    arena.querySelector('.actors').replaceWith(canvas)
    canvas.onwebglcontextlost = () => {
      stage = null
      finish()
    }
    if (b.dice) rollSound = sound('ui-battle-diceroll1')
    const begin = performance.now()
    function tick(now) {
      if (ended || !arena.isConnected) return
      const t = Math.max(0, now - begin) / 1000
      animate(stage, models, b, outcome, t)
      if (t > 1.33 && !impact) {
        impact = sound('ui-battle-ballofviolence') || true
        arena.classList.add('playing')
      }
      if (t >= 2.7) finish()
      else frame = requestAnimationFrame(tick)
    }
    tick(begin)
  }
  // Always leave the numerical result and Continue available, even on slow connections.
  timer = setTimeout(finish, 4000)
  start().catch((error) => {
    console.warn('Static battle result', error)
    finish()
  })
  return () => {
    ended = true
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    rollSound?.pause()
    if (impact?.pause) impact.pause()
    if (stage) stage.canvas.onwebglcontextlost = null
  }
}
