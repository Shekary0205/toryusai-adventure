import { useEffect, useRef, useState } from 'react'
import takoImage from './assets/gakuyukai-tako.png'
import { TAKO_NAME } from './pastTakoRules'

// 元の絵を細かい面に載せ、足先だけを変形する。顔・鉢巻きは固定。
const vertexSource = `
attribute vec2 position;
uniform float beat;
varying vec2 uv;
vec2 curl(vec2 tip, vec2 radius, float phase, vec2 amplitude) {
  vec2 d = (position - tip) / radius;
  float weight = exp(-dot(d, d) * 1.8);
  float wave = beat * 3.14159265 + phase + d.y * 1.9;
  return weight * amplitude * vec2(sin(wave), cos(wave + .65));
}
void main() {
  uv = position;
  vec2 delta = curl(vec2(.135,.35), vec2(.14,.28), .0, vec2(.034,.024))
    + curl(vec2(.875,.40), vec2(.13,.27), 2.3, vec2(.033,.024))
    + curl(vec2(.125,.73), vec2(.15,.18), 1.4, vec2(.025,.030))
    + curl(vec2(.890,.77), vec2(.14,.18), 3.8, vec2(.025,.028))
    + curl(vec2(.290,.72), vec2(.12,.22), 4.5, vec2(.028,.023))
    + curl(vec2(.740,.72), vec2(.12,.23), .9, vec2(.029,.025))
    + curl(vec2(.420,.83), vec2(.12,.20), 2.7, vec2(.028,.024))
    + curl(vec2(.605,.82), vec2(.10,.18), 5.2, vec2(.024,.028));
  float face = smoothstep(.94, 1.15, length((position - vec2(.50,.35)) / vec2(.29,.265)));
  vec2 p = position + delta * face;
  gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
}`
const fragmentSource = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D artwork;
uniform float gray;
varying vec2 uv;
// CSS grayscale(gray) in the shader, so the past battle needs no filter pass over the live canvas.
// The matrix is linear, so it applies to premultiplied color as is.
void main() {
  vec4 color = texture2D(artwork, uv);
  gl_FragColor = vec4(mix(color.rgb, vec3(dot(color.rgb, vec3(.2126, .7152, .0722))), gray), color.a);
}
`

export default function TakoTentacles({ getBeat, paused }: { getBeat: () => number; paused: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const clock = useRef({ getBeat, paused })
  clock.current = { getBeat, paused }
  const [ready, setReady] = useState(false)
  const [generation, setGeneration] = useState(0)
  const wake = useRef<() => void>(() => {})
  useEffect(() => { wake.current() }, [paused])

  useEffect(() => {
    const target = canvas.current
    if (!target) return
    // The art has a transparent margin, so the mesh edge never shows: multisampling would change nothing.
    const gl = target.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true })
    if (!gl) return // WebGLを使えない端末では元のPNGを表示する。
    let frame = 0
    let disposed = false
    let contextLost = false
    let stillBeat = 0
    let lastDraw = -Infinity
    const shaders: WebGLShader[] = []
    const buffers: WebGLBuffer[] = []
    const program = gl.createProgram()
    const texture = gl.createTexture()
    if (!program || !texture) return
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mobile = window.matchMedia('(max-width: 640px), (pointer: coarse)').matches
    const resume = () => wake.current()
    preference.addEventListener('change', resume)
    document.addEventListener('visibilitychange', resume)
    let observer: ResizeObserver | undefined
    const lost = (event: Event) => { event.preventDefault(); contextLost = true; cancelAnimationFrame(frame); setReady(false) }
    const restored = () => setGeneration(value => value + 1)
    target.addEventListener('webglcontextlost', lost)
    target.addEventListener('webglcontextrestored', restored)
    const cleanup = () => {
      disposed = true
      cancelAnimationFrame(frame)
      wake.current = () => {}
      observer?.disconnect()
      preference.removeEventListener('change', resume)
      document.removeEventListener('visibilitychange', resume)
      target.removeEventListener('webglcontextlost', lost)
      target.removeEventListener('webglcontextrestored', restored)
      // アンマウント後（DOMから外れた後）だけ、GCを待たずにコンテキストと描画バッファを手放す。
      const unmounted = !target.isConnected
      if (contextLost) { if (unmounted) target.width = target.height = 0; return } // 消失前のリソースは復元後のコンテキストでは無効。
      buffers.forEach(buffer => gl.deleteBuffer(buffer))
      shaders.forEach(shader => gl.deleteShader(shader))
      gl.deleteTexture(texture)
      gl.deleteProgram(program)
      if (unmounted) { gl.getExtension('WEBGL_lose_context')?.loseContext(); target.width = target.height = 0 }
    }
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
      const shader = gl.createShader(type)
      if (!shader) { cleanup(); return }
      shaders.push(shader)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { cleanup(); return }
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { cleanup(); return }
    gl.useProgram(program)
    // How much color the surrounding scene keeps (takoMotion.css sets --tako-gray in the past battle).
    gl.uniform1f(gl.getUniformLocation(program, 'gray'), Math.min(1, Math.max(0, parseFloat(getComputedStyle(target).getPropertyValue('--tako-gray')) || 0)))
    const vertices: number[] = []
    const indices: number[] = []
    const divisions = 40
    for (let y = 0; y <= divisions; y++) for (let x = 0; x <= divisions; x++) vertices.push(x / divisions, y / divisions)
    for (let y = 0; y < divisions; y++) for (let x = 0; x < divisions; x++) {
      const i = y * (divisions + 1) + x
      indices.push(i, i + 1, i + divisions + 1, i + 1, i + divisions + 2, i + divisions + 1)
    }
    const vertexBuffer = gl.createBuffer()
    const indexBuffer = gl.createBuffer()
    if (!vertexBuffer || !indexBuffer) { cleanup(); return }
    buffers.push(vertexBuffer, indexBuffer)
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW)
    const position = gl.getAttribLocation(program, 'position')
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    const viewportLimits = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array
    const maxCanvasSize = Math.min(mobile ? 1024 : 2048, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), viewportLimits[0], viewportLimits[1])
    let size = 256
    const measure = () => {
      // 主役の絵なので、低電力時も2倍までの解像度を保つ（1枚のメッシュで、端末では30fpsに間引き済み）。
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      size = Math.min(maxCanvasSize, Math.max(256, Math.round(target.clientWidth * pixelRatio)))
      wake.current()
    }
    observer = new ResizeObserver(measure)
    observer.observe(target)
    const beat = gl.getUniformLocation(program, 'beat')
    const indexCount = indices.length
    const art = new Image()
    const upload = () => {
      if (disposed || contextLost) return
      // WebGL 1 のミップマップには2の累乗サイズが必要。縮小時も輪郭全体を
      // 平均して描き、LINEARだけで細い縁が欠けたりちらついたりするのを防ぐ。
      const filteredArt = document.createElement('canvas')
      const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number
      // Phones draw the rig at most 1024px wide, so a larger texture would only cost GPU memory.
      const textureSize = Math.min(maxTextureSize, mobile ? 1024 : Infinity, 2 ** Math.ceil(Math.log2(Math.max(art.naturalWidth, art.naturalHeight))))
      filteredArt.width = filteredArt.height = textureSize
      const context = filteredArt.getContext('2d')
      if (context) {
        context.imageSmoothingEnabled = true
        context.imageSmoothingQuality = 'high'
        context.drawImage(art, 0, 0, textureSize, textureSize)
      }
      gl.bindTexture(gl.TEXTURE_2D, texture)
      // 透明画素の色が補間で縁へにじまないよう、合成まで乗算済みアルファで統一。
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, context ? filteredArt : art)
      if (context) {
        gl.generateMipmap(gl.TEXTURE_2D)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      }
      filteredArt.width = filteredArt.height = 0
      const draw = (now: number) => {
        if (disposed || contextLost) return
        const frozen = clock.current.paused || preference.matches || document.hidden
        // スマホの足先だけ30fpsに抑える。ゲージと判定時計の周期は変えない。
        if (!frozen && now - lastDraw < (mobile ? 1000 / 30 - 1 : 0)) {
          frame = requestAnimationFrame(draw)
          return
        }
        lastDraw = now
        if (!frozen) stillBeat = clock.current.getBeat()
        if (target.width !== size) { target.width = size; target.height = size; gl.viewport(0, 0, size, size) }
        gl.uniform1f(beat, preference.matches ? 0 : stillBeat)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0)
        if (!frozen) frame = requestAnimationFrame(draw)
      }
      wake.current = () => { cancelAnimationFrame(frame); lastDraw = -Infinity; frame = requestAnimationFrame(draw) }
      measure()
      setReady(true)
    }
    art.onload = upload
    art.src = takoImage
    return cleanup
  }, [generation])

  return <span className="tako-art" data-tako-color data-tako-muted={ready} data-rig-ready={ready}>
    <img src={takoImage} alt={TAKO_NAME} draggable={false} />
    <canvas key="premultiplied-alpha" ref={canvas} aria-hidden="true" />
  </span>
}
