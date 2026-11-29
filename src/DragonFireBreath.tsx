import { useEffect, useRef, type RefObject } from 'react'
import { DRAGON_FIRE_MS } from './dragonBattleRules'
import { perfDpr } from './perf'
import './dragonFire.css'

type Props = { screenRef: RefObject<HTMLDivElement | null>; enemyRef: RefObject<HTMLDivElement | null>; barRef: RefObject<HTMLDivElement | null> }
const clamp = (n: number) => Math.max(0, Math.min(1, n))

// Radial glows drawn once at a ladder of sizes. Canvas gradients interpolate unpremultiplied, so drawing a sprite
// with globalAlpha = s equals a gradient whose stop alphas are scaled by s.
function glowSprites(stops: readonly (readonly [number, string])[]) {
  return [8, 16, 32, 64, 128, 256].map(size => {
    const sprite = document.createElement('canvas'); sprite.width = sprite.height = size
    const g = sprite.getContext('2d')!, r = size / 2, gradient = g.createRadialGradient(r, r, 0, r, r, r)
    stops.forEach(([at, color]) => gradient.addColorStop(at, color))
    g.fillStyle = gradient; g.fillRect(0, 0, size, size)
    return sprite
  })
}

// CSS `ease`, for following dragon-fire-exhale (dragonFire.css) without reading the image's style every frame.
const bezier = (p1: number, p2: number, t: number) => 3 * (1 - t) * (1 - t) * t * p1 + 3 * (1 - t) * t * t * p2 + t * t * t
function ease(x: number) {
  let t = x
  for (let i = 0; i < 8; i++) {
    const error = bezier(.25, .25, t) - x
    if (Math.abs(error) < 1e-5) break
    t = clamp(t - error / (3 * (1 - t) * (1 - t) * .25 + 3 * t * t * .75))
  }
  return bezier(.1, 1, t)
}
// [offset, translate x, translate y, rotate deg] of dragon-fire-exhale's transform keyframes.
const EXHALE = [[0, 0, 0, 0], [.18, 6, -6, 5], [.26, -8, 4, -5], [.65, -8, 4, -5], [.8, -2, 1, 0], [1, 0, 0, 0]] as const
function exhale(progress: number) {
  let k = 0
  while (k < EXHALE.length - 2 && progress > EXHALE[k + 1][0]) k++
  const [o0, x0, y0, r0] = EXHALE[k], [o1, x1, y1, r1] = EXHALE[k + 1], e = ease(clamp((progress - o0) / (o1 - o0)))
  return { x: x0 + (x1 - x0) * e, y: y0 + (y1 - y0) * e, angle: (r0 + (r1 - r0) * e) * Math.PI / 180 }
}

// Canvas lives above both the stage and commands. Coordinates follow the actual
// mouth and bar, including mobile layout and any scrolling during the attack.
export default function DragonFireBreath({ screenRef, enemyRef, barRef }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const surface = canvas.current, root = screenRef.current
    if (!surface || !root) return
    const ctx = surface.getContext('2d')
    if (!ctx) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    let raf = 0, width = 0, height = 0
    // Layout is read only on start, resize and scroll. The exhale's own motion is applied per frame from its keyframes.
    let geometry = { left: 0, top: 0, ox: 0, oy: 0, px: 0, py: 0, bx: 0, by: 0, bw: 0 }
    let exhaleAnimation: Animation | undefined
    const measure = () => {
      const screen = root.getBoundingClientRect(), enemy = enemyRef.current?.getBoundingClientRect(), bar = barRef.current?.getBoundingClientRect()
      if (!enemy || !bar) return
      width = screen.width; height = screen.height
      const dpr = perfDpr(1.5)
      if (surface.width !== Math.round(width * dpr) || surface.height !== Math.round(height * dpr)) {
        surface.width = Math.round(width * dpr); surface.height = Math.round(height * dpr)
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
      const portrait = enemyRef.current?.querySelector('img')
      if (!portrait || !portrait.naturalWidth) return
      exhaleAnimation ??= portrait.getAnimations().find(animation => (animation as CSSAnimation).animationName === 'dragon-fire-exhale')
      const box = portrait.getBoundingClientRect(), style = getComputedStyle(portrait)
      const pl = parseFloat(style.paddingLeft), pt = parseFloat(style.paddingTop)
      const cw = portrait.clientWidth - pl - parseFloat(style.paddingRight)
      const ch = portrait.clientHeight - pt - parseFloat(style.paddingBottom)
      const fit = Math.min(cw / portrait.naturalWidth, ch / portrait.naturalHeight)
      // Lip tip in the original 1086 × 1448 artwork, not the eye or the anchor box.
      const dx = pl + (cw - portrait.naturalWidth * fit) / 2 + portrait.naturalWidth * fit * .337 - portrait.offsetWidth / 2
      const dy = pt + (ch - portrait.naturalHeight * fit) / 2 + portrait.naturalHeight * fit * .191 - portrait.offsetHeight / 2
      // Undo whatever transform the image has right now to find its resting box.
      const m = new DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform)
      const [ox, oy] = style.transformOrigin.split(' ').map(parseFloat)
      const hx = portrait.offsetWidth / 2 - ox, hy = portrait.offsetHeight / 2 - oy
      const left = box.left + box.width / 2 - screen.left - ox - (m.a * hx + m.c * hy) - m.e
      const top = box.top + box.height / 2 - screen.top - oy - (m.b * hx + m.d * hy) - m.f
      geometry = {
        left, top, ox, oy, px: portrait.offsetWidth / 2 + dx - ox, py: portrait.offsetHeight / 2 + dy - oy,
        bx: bar.left - screen.left + bar.width / 2, by: bar.top - screen.top + bar.height / 2, bw: bar.width,
      }
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    if (barRef.current) observer.observe(barRef.current)
    if (enemyRef.current) observer.observe(enemyRef.current)
    const stage = enemyRef.current?.closest('.battle-stage')
    if (stage) observer.observe(stage)
    // Capture: scroll doesn't bubble, and the bar can sit in a scrolling .battle-commands (landscape phones).
    root.addEventListener('scroll', measure, { passive: true, capture: true })
    const fireGlow = glowSprites([[0, 'rgba(255,239,181,1)'], [.22, 'rgba(255,110,18,.8)'], [1, 'rgba(255,110,18,0)']])
    const barGlow = glowSprites([[0, 'rgba(255,239,181,1)'], [.22, 'rgba(255,75,6,.8)'], [1, 'rgba(255,75,6,0)']])
    const smoke = glowSprites([[0, 'rgb(35,20,16)'], [1, 'rgba(20,10,7,0)']])
    const sprite = (sprites: HTMLCanvasElement[], x: number, y: number, radius: number, strength: number) => {
      if (radius <= 0 || strength <= 0) return
      const pixels = radius * 2 * perfDpr(1.5)
      ctx.globalAlpha = Math.min(1, strength)
      ctx.drawImage(sprites.find(s => s.width >= pixels) ?? sprites[sprites.length - 1], x - radius, y - radius, radius * 2, radius * 2)
    }
    const glow = (x: number, y: number, radius: number, strength: number, sprites = fireGlow) => sprite(sprites, x, y, radius, strength)
    const POINTS = 48
    const spineX = new Float64Array(POINTS + 1), spineY = new Float64Array(POINTS + 1), spineR = new Float64Array(POINTS + 1)
    const frame = (now: number) => {
      const ms = now-start, t = ms/1000
      const { left, top, ox, oy, px, py, bx, by, bw } = geometry
      const time = exhaleAnimation?.currentTime
      const pose = exhale(typeof time === 'number' ? clamp(time / DRAGON_FIRE_MS.finish) : exhaleAnimation ? clamp(ms / DRAGON_FIRE_MS.finish) : 0)
      const cos = Math.cos(pose.angle), sin = Math.sin(pose.angle)
      const mx = left + ox + pose.x + cos * px - sin * py, my = top + oy + pose.y + sin * px + cos * py
      ctx.clearRect(0,0,width,height)
      const charge = clamp(ms/DRAGON_FIRE_MS.charge)
      const jet = clamp((ms-DRAGON_FIRE_MS.charge)/(DRAGON_FIRE_MS.impact-DRAGON_FIRE_MS.charge))
      const fade = 1-clamp((ms-DRAGON_FIRE_MS.release)/750)
      const impact = clamp((ms-DRAGON_FIRE_MS.impact)/260)
      ctx.globalCompositeOperation='screen'
      glow(mx,my,(7+charge*12)*(reduced?1:1+Math.sin(t*16)*.08),fade*.8)
      // Sparks converge on the mouth before the exhale.
      if (!reduced && ms < DRAGON_FIRE_MS.charge) for(let i=0;i<22;i++) {
        const angle=i*2.399+t*1.2, r=12+(1-charge)*(45+i%5*11)
        glow(mx+Math.cos(angle)*r,my+Math.sin(angle)*r,2+i%3,charge*.7)
      }
      ctx.globalAlpha=1
      if (jet>0 && fade>0) {
        const dx=bx-mx,dy=by-my,len=Math.hypot(dx,dy), nx=-dy/len,ny=dx/len
        const outline = (extra: number) => {
          ctx.beginPath()
          for(let side=0;side<2;side++) for(let i=0;i<=POINTS;i++) {
            const k=side?POINTS-i:i, r=Math.max(0,spineR[k]+extra)*(side?-1:1)
            const x=spineX[k]+nx*r, y=spineY[k]+ny*r
            if(side===0&&i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)
          }
          ctx.closePath()
        }
        // Broad red envelope, molten orange body, and a narrow white-hot core.
        for(let layer=0;layer<4;layer++) {
          const spread=[46,31,18,4][layer]*(reduced?.65:1)
          for(let k=0;k<=POINTS;k++) {
            const u=k/POINTS*jet
            const pulse=reduced?0:Math.sin(u*27-t*15+layer)*5+Math.sin(u*49+t*9)*3
            const bend=Math.sin(u*Math.PI)*55
            const tip = jet < .98 ? Math.min(1, (jet-u)/.08 + .06) : 1
            spineX[k]=mx+dx*u+nx*(bend+pulse); spineY[k]=my+dy*u+ny*(bend+pulse)
            spineR[k]=(3+u*spread)*(1+Math.sin(u*37-t*21+layer)*.22)*tip
          }
          const alpha=fade*(reduced?.48:.82)
          if (layer>0) {
            // Inner layers' 9px glow, as two feathered fills of the glow colour instead of a blurred shadow.
            const halo=ctx.createLinearGradient(mx,my,bx,by)
            halo.addColorStop(0,'rgba(255,165,42,1)');halo.addColorStop(.65,'rgba(255,165,42,1)');halo.addColorStop(1,`rgba(255,165,42,${[0,.53,.67,.6][layer]})`)
            ctx.fillStyle=halo;ctx.globalAlpha=alpha/2
            outline(-2.6);ctx.fill();outline(2.6);ctx.fill()
          }
          const g=ctx.createLinearGradient(mx,my,bx,by)
          g.addColorStop(0,['#c91f09','#ff5b0a','#ffca47','#fff6cc'][layer]);g.addColorStop(.65,['#f23507','#ff8e16','#ffe082','#fffbdc'][layer]);g.addColorStop(1,['#a9190500','#ff6a0a88','#ffb92caa','#fff0ae99'][layer])
          ctx.globalAlpha=alpha;ctx.fillStyle=g
          // Only the outer envelope keeps a real shadow blur.
          outline(0)
          if(layer===0){ctx.shadowColor='#fc370b';ctx.shadowBlur=24;ctx.fill();ctx.shadowBlur=0}else ctx.fill()
        }
        glow(mx+(bx-mx)*jet,my+(by-my)*jet,65,fade*.6)
        ctx.globalAlpha=1
      }
      if(impact>0) {
        const after=(ms-DRAGON_FIRE_MS.impact)/1000
        const energy=impact*fade
        glow(bx,by,bw*.7,energy*.48,barGlow)
        ctx.globalAlpha=1
        // Flames travel outward along the bar, then lift and curl into tongues.
        for(let i=0;i<(reduced?14:38);i++) {
          const u=i/(reduced?13:37), x=bx+(u-.5)*bw
          const arrived=clamp((after-Math.abs(u-.5)*.35)*5)
          const h=(22+Math.sin(i*13.7)*14+(reduced?0:Math.sin(t*12+i*2.4)*18))*arrived*fade
          if(h<=0)continue
          const w=7+i%4*3, drift=reduced?0:Math.sin(t*6+i)*16
          const g=ctx.createLinearGradient(x,by+8,x,by-h)
          g.addColorStop(0,'#fff5bd');g.addColorStop(.22,'#ffd34c');g.addColorStop(.55,'#ff7113');g.addColorStop(1,'#b8220800')
          ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x-w,by+9)
          ctx.bezierCurveTo(x-w*2,by-h*.3,x+drift-w,by-h*.65,x+drift,by-h)
          ctx.bezierCurveTo(x+drift+w,by-h*.35,x+w*2,by-h*.5,x+w,by+9);ctx.fill()
        }
        if(!reduced)for(let i=0;i<70;i++) {
          const age=(after+i*.037)%1.25, life=1-age/1.25
          const x=bx+Math.sin(i*91.7)*bw*.55+Math.sin(i*13)*age*30
          const y=by-age*(50+i%9*15)
          glow(x,y,1.3+i%3,life*fade*.9)
        }
        // Smoke survives the flame, with soft charcoal volumes and glowing ash.
        ctx.globalCompositeOperation='source-over'
        for(let i=0;i<12;i++) {
          const age=(after+i*.1)%1.8, opacity=clamp(after)*.12*(1-age/1.8)*(1-clamp((ms-3800)/600))
          const x=bx+Math.sin(i*13)*bw*.48+Math.sin(t+i)*12,y=by-age*48
          sprite(smoke,x,y,22+age*18,opacity)
        }
      }
      ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.globalCompositeOperation='source-over'
      if(ms<DRAGON_FIRE_MS.finish)raf=requestAnimationFrame(frame)
    }
    raf=requestAnimationFrame(frame)
    // Unmounted (already detached): release the backing store now rather than at GC.
    return()=>{cancelAnimationFrame(raf);observer.disconnect();root.removeEventListener('scroll',measure,{capture:true});if(!surface.isConnected)surface.width=surface.height=0}
  },[screenRef,enemyRef,barRef])
  return <div className="dragon-fire-overlay" aria-hidden="true" data-dragon-fire-effect>
    <div className="dragon-fire-shade" /><canvas ref={canvas} />
    <div className="dragon-fire-title">焦熱のいぶき</div>
  </div>
}
