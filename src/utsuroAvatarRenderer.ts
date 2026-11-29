import type { utsuroPose } from './utsuroBattleMotion'

const VERTEX = `
attribute vec2 a_uv;
uniform vec2 u_fit;
uniform float u_time, u_lean, u_lift, u_head, u_hand, u_surge, u_recoil, u_cloth;
varying vec2 v_uv;
vec2 rotateAround(vec2 p, vec2 origin, float angle) {
  vec2 d = p - origin;
  return origin + vec2(d.x*cos(angle)-d.y*sin(angle), d.x*sin(angle)+d.y*cos(angle));
}
void main() {
  vec2 uv = a_uv;
  vec2 p = uv;
  // The neck is empty in this first-form portrait. A soft influence around it
  // lets the floating head turn independently without cutting a visible seam.
  float head = (1.-smoothstep(.155,.22,uv.y))*smoothstep(.35,.44,uv.x)*(1.-smoothstep(.60,.68,uv.x));
  p = mix(p, rotateAround(p,vec2(.54,.17),u_head),head);
  p.y += head * sin(u_time*1.4) * .012;
  float arm = smoothstep(.61,.72,uv.x)*smoothstep(.23,.34,uv.y)*(1.-smoothstep(.71,.80,uv.y));
  p = mix(p,rotateAround(p,vec2(.635,.25),u_hand),arm);
  // Continuous mesh deformation keeps the robe, cuffs and long ribbons joined.
  float hem = smoothstep(.54,.90,uv.y);
  float sleeve = smoothstep(.34,.58,uv.y)*(1.-smoothstep(.60,.72,uv.y))*(1.-smoothstep(.28,.42,uv.x));
  p.x += hem * sin(uv.y*14.-u_time*2.1+uv.x*6.)*(.013+u_cloth*.014);
  p.y += hem * sin(uv.x*14.+u_time*1.7)*(.006+u_cloth*.006);
  p.x += sleeve*sin(u_time*1.8+uv.y*8.)*.024;
  p = rotateAround(p,vec2(.53,.51),u_lean);
  p.y -= u_lift;
  p.x += u_recoil*.012;
  vec2 clip = (p-vec2(.5))*vec2(2.,-2.)*u_fit*(1.+u_surge);
  gl_Position = vec4(clip,0.,1.);
  v_uv = uv;
}`
const FRAGMENT = `
precision mediump float;
uniform sampler2D u_art, u_shade;
uniform vec4 u_shadeMap;
uniform float u_glow, u_hurt;
varying vec2 v_uv;
void main() {
  // The mesh extends past the portrait so its drop shadow is never cut off; the art stays inside.
  vec2 inside = step(vec2(0.), v_uv) * step(v_uv, vec2(1.));
  vec4 art = texture2D(u_art,v_uv) * (inside.x * inside.y);
  float chest = max(0.,1.-length((v_uv-vec2(.48,.36))*vec2(9.,5.)));
  art.rgb += vec3(.11,.055,.16)*chest*u_glow*art.a;
  art.rgb += vec3(.11,.08,.13)*u_hurt*art.a;
  // A pre-blurred drop shadow, deformed with the body and composited beneath it.
  float shade = texture2D(u_shade,(v_uv+u_shadeMap.xy)*u_shadeMap.zw).a;
  gl_FragColor = art + vec4(0.,0.,0.,shade*(1.-art.a));
}`

// The CSS drop-shadow the enemy frame used to apply: drop-shadow(0 8px 12px #0008).
const SHADOW = { offset: 8, blur: 12, color: 'rgba(0,0,0,0.5333)' }
// Extra mesh cells around the portrait (columns, rows) that leave room for the shadow.
const COLUMNS = 30, ROWS = 42, MARGIN_COLUMNS = 3, MARGIN_ROWS = 2

// One small GPU mesh, one draw call. The source art is unchanged; all movement
// deforms its continuous surface, rather than moving separate cut-out images.
// Antialiasing is off: the outline comes from the texture's alpha, not from triangle edges.
export default function createUtsuroAvatarRenderer(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' })
  if (!gl) return null
  const shaders: WebGLShader[] = []
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!
    shaders.push(shader); gl.shaderSource(shader, source); gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'Avatar shader failed')
    return shader
  }
  const program = gl.createProgram()!
  let vertices: WebGLBuffer | null = null, indices: WebGLBuffer | null = null, texture: WebGLTexture | null = null, shade: WebGLTexture | null = null
  const dispose = () => {
    if (vertices) gl.deleteBuffer(vertices)
    if (indices) gl.deleteBuffer(indices)
    if (texture) gl.deleteTexture(texture)
    if (shade) gl.deleteTexture(shade)
    shaders.forEach(shader => gl.deleteShader(shader)); gl.deleteProgram(program)
  }
  try {
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX)); gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'Avatar link failed')
    gl.useProgram(program)
    // The portrait's own grid points are unchanged; the margin cells continue the same spacing outward.
    const columns = COLUMNS + MARGIN_COLUMNS * 2, rows = ROWS + MARGIN_ROWS * 2, uv: number[] = [], triangles: number[] = []
    for (let y = 0; y <= rows; y++) for (let x = 0; x <= columns; x++) uv.push((x - MARGIN_COLUMNS) / COLUMNS, (y - MARGIN_ROWS) / ROWS)
    for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
      const a = y * (columns + 1) + x, b = a + columns + 1
      triangles.push(a, b, a + 1, a + 1, b, b + 1)
    }
    vertices = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vertices); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW)
    const attribute = gl.getAttribLocation(program, 'a_uv')
    gl.enableVertexAttribArray(attribute); gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0)
    indices = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW)
    texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture)
    // Mipmaps keep the paper texture and silhouette smooth while the small
    // portrait bends. WebGL 1 needs power-of-two texture dimensions for them.
    const surface = document.createElement('canvas')
    const textureScale = Math.min(1, 1024 / Math.max(image.naturalWidth, image.naturalHeight))
    surface.width = 2 ** Math.ceil(Math.log2(image.naturalWidth * textureScale))
    surface.height = 2 ** Math.ceil(Math.log2(image.naturalHeight * textureScale))
    const paint = surface.getContext('2d')!
    paint.imageSmoothingQuality = 'high'
    paint.drawImage(image, 0, 0, surface.width, surface.height)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, surface)
    gl.generateMipmap(gl.TEXTURE_2D)
    // The texture now owns a copy; a restored context rebuilds its own surface.
    surface.width = surface.height = 0
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const names = ['fit', 'time', 'lean', 'lift', 'head', 'hand', 'surge', 'recoil', 'cloth', 'glow', 'hurt', 'art', 'shade', 'shadeMap'] as const
    const uniforms = Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, `u_${name}`)]))
    const count = triangles.length
    // Bake the drop shadow once into a small alpha texture covering the portrait plus the mesh margin.
    // It is sized for the canvas's CSS height and rebuilt only when that changes noticeably.
    const marginX = MARGIN_COLUMNS / COLUMNS, marginY = MARGIN_ROWS / ROWS
    gl.uniform1i(uniforms.art, 0); gl.uniform1i(uniforms.shade, 1)
    gl.uniform4f(uniforms.shadeMap, marginX, marginY, 1 / (1 + marginX * 2), 1 / (1 + marginY * 2))
    // Until the first bake the shadow unit holds one transparent texel (an empty unit would read as opaque).
    shade = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shade)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.ALPHA, 1, 1, 0, gl.ALPHA, gl.UNSIGNED_BYTE, new Uint8Array(1))
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.activeTexture(gl.TEXTURE0)
    let shadeFor = 0
    /** Size the shadow for the canvas's CSS box; skipped unless the portrait's height changed by over 12%. */
    const bakeShade = (cssWidth: number, cssHeight: number) => {
      if (!(cssWidth > 8 && cssHeight > 8)) return
      const ratio = image.naturalWidth / image.naturalHeight / (cssWidth / cssHeight)
      const artHeight = cssHeight * Math.min(1, 1 / ratio) * .9 // CSS px spanned by the portrait (see u_fit)
      if (shadeFor && Math.abs(artHeight / shadeFor - 1) < .12) return
      shadeFor = artHeight
      const mask = document.createElement('canvas'), height = 320
      const unitY = height / (1 + marginY * 2), unitX = unitY * image.naturalWidth / image.naturalHeight, scale = unitY / artHeight
      mask.width = Math.round(unitX * (1 + marginX * 2)); mask.height = height
      const c = mask.getContext('2d')!, away = mask.width + 64
      // Draw the portrait outside the canvas so only its shadow lands on it.
      c.shadowColor = SHADOW.color; c.shadowBlur = SHADOW.blur * scale; c.shadowOffsetX = away; c.shadowOffsetY = SHADOW.offset * scale
      c.drawImage(image, unitX * marginX - away, unitY * marginY, unitX, unitY)
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shade)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.ALPHA, gl.ALPHA, gl.UNSIGNED_BYTE, mask)
      gl.activeTexture(gl.TEXTURE0)
      mask.width = mask.height = 0
    }
    bakeShade(canvas.clientWidth, canvas.clientHeight)
    return { resize: bakeShade, draw(time: number, pose: ReturnType<typeof utsuroPose>) {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
      const ratio = image.naturalWidth / image.naturalHeight / (canvas.width / canvas.height)
      gl.uniform2f(uniforms.fit, Math.min(1, ratio) * .9, Math.min(1, 1 / ratio) * .9)
      gl.uniform1f(uniforms.time, time); gl.uniform1f(uniforms.hurt, Math.abs(pose.recoil))
      for (const name of ['lean', 'lift', 'head', 'hand', 'surge', 'recoil', 'cloth', 'glow'] as const) gl.uniform1f(uniforms[name], pose[name])
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0)
    }, dispose }
  } catch {
    dispose()
    return null // The original portrait stays visible if WebGL is unavailable.
  }
}
