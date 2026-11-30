/**
 * 自动同意开关（每只大肥鱼一个跟班）
 *
 * 页面里有几只 dsh-pet 宠物，就挂几个小跟班：各自绕着自己的那只鱼转圈，
 * 偶尔撒欢跑远再慢慢荡回来，鼠标悬停时停下好点中。点任一个都切换「自动同意」。
 *
 * 鱼的位置来自 dsh-pet 的只读服务 `petApi7340.pose(petId)`（归一化中心坐标）；
 * 拿不到宠物时退回视口左下角一个独立按钮，保证开关永远可用。
 *
 * 切换走官方 `/permission <preset>`，状态读会话 `permissions` 投影，所见即真值。
 */

const AUTO = 'auto'

/** 持件动画：游动浮动、甩尾、眨眼、喷水、气泡、气球飘。 */
const ANIM_CSS = `
@keyframes dshao-bob { 0%,100% { transform: translateY(0) rotate(-2.5deg); } 50% { transform: translateY(-4px) rotate(2.5deg); } }
@keyframes dshao-tail { 0%,100% { transform: rotate(-12deg); } 50% { transform: rotate(16deg); } }
@keyframes dshao-blink { 0%,90%,100% { transform: scaleY(1); } 95% { transform: scaleY(.08); } 98% { transform: scaleY(1); } }
@keyframes dshao-spout { 0%,100% { opacity: .45; transform: translateY(0) scale(.9); } 50% { opacity: 1; transform: translateY(-2px) scale(1.06); } }
@keyframes dshao-bubble-rise { 0% { opacity: 0; transform: translateY(0) scale(.5); } 25% { opacity: .9; } 100% { opacity: 0; transform: translateY(-20px) scale(1.1); } }
@keyframes dshao-balloon-sway { 0%,100% { transform: rotate(-4deg); } 50% { transform: rotate(5deg); } }
.dshao-bob { animation: dshao-bob 2.9s ease-in-out infinite; transform-origin: 50% 60%; }
.dshao-tail { animation: dshao-tail 1.5s ease-in-out infinite; }
.dshao-blink { animation: dshao-blink 4.2s ease-in-out infinite; }
.dshao-spout { animation: dshao-spout 2.2s ease-in-out infinite; transform-origin: 22px 12px; }
.dshao-bubble { animation: dshao-bubble-rise 2.4s ease-out infinite; }
.dshao-balloon { animation: dshao-balloon-sway 3.4s ease-in-out infinite; transform-origin: 21px 32px; }
@media (prefers-reduced-motion: reduce) {
  .dshao-bob, .dshao-tail, .dshao-blink, .dshao-spout, .dshao-bubble, .dshao-balloon { animation: none !important; }
}
.dshao-orca-inner svg { width: 100%; height: 100%; display: block; }
.dshao-bub1, .dshao-bub2 { position: absolute; border-radius: 50%; background: #bfe9ff; pointer-events: none; animation: dshao-bubble-rise 2.6s ease-out infinite; opacity: .9; }
.dshao-bub1 { left: 30px; top: 6px; width: 4px; height: 4px; }
.dshao-bub2 { left: 36px; top: 10px; width: 3px; height: 3px; animation-delay: 1.3s; }
`

/**
 * 虎鲸：自绘分层 SVG + SMIL 动画（身体起伏、尾巴摆动、眨眼、胸鳍扇动、冒泡、跃起）。
 * 内联进 DOM 才会跑 SMIL，所以用 dangerouslySetInnerHTML 而不是 img。
 */
const ORCA_SVG = `<svg viewBox="0 0 48 52" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible">
  <!-- 游动：整体上下起伏（慢） -->
  <g>
    <animateTransform attributeName="transform" type="translate" values="0 0; 0 -2.2; 0 0; 0 -1.2; 0 0" keyTimes="0;0.3;0.6;0.8;1" dur="5.4s" repeatCount="indefinite"/>
    <!-- 喷水：水柱脉动 + 三滴水珠往上冒 -->
    <g>
      <animate attributeName="opacity" values="0.35;1;0.35" dur="3.6s" repeatCount="indefinite"/>
      <path d="M24 16c0-3 .3-5.2.7-7" stroke="#8fd3f4" stroke-width="1.7" stroke-linecap="round" fill="none"/>
      <circle cx="24" cy="12" r="1.1" fill="#bfe9ff">
        <animate attributeName="cy" values="12;4" dur="2.7s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.9;0" dur="2.7s" repeatCount="indefinite"/>
      </circle>
      <circle cx="26.6" cy="13" r="0.9" fill="#bfe9ff">
        <animate attributeName="cy" values="13;6" dur="3.2s" begin="0.9s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.8;0" dur="3.2s" begin="0.9s" repeatCount="indefinite"/>
      </circle>
      <circle cx="21.6" cy="13.4" r="0.8" fill="#bfe9ff">
        <animate attributeName="cy" values="13.4;7" dur="2.9s" begin="1.6s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.8;0" dur="2.9s" begin="1.6s" repeatCount="indefinite"/>
      </circle>
    </g>
    <!-- 偶尔跃出水面（每 13.5 秒一次） -->
    <g>
      <animateTransform attributeName="transform" type="translate" values="0 0; 0 0; 0 -15; 0 -19; 0 -15; 0 0; 0 0" keyTimes="0;0.6;0.67;0.71;0.76;0.83;1" dur="13.5s" repeatCount="indefinite"/>
      <!-- 水花（跃起时出现） -->
      <g opacity="0">
        <animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;0.6;0.7;0.82;1" dur="13.5s" repeatCount="indefinite"/>
        <path d="M6 41q9 -6 18 -1" stroke="#bfe9ff" stroke-width="1.4" fill="none" stroke-linecap="round"/>
        <path d="M10 44q8 -5 16 -1" stroke="#dff2fd" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".8"/>
      </g>
      <!-- 摆头：轻微左右摇摆 -->
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-2 24 30; 2 24 30; -2 24 30" dur="5.4s" repeatCount="indefinite"/>
        <!-- 尾巴（甩尾） -->
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-12 36 28; 16 36 28; -12 36 28" dur="2.1s" repeatCount="indefinite"/>
          <path d="M34 27c5-3.2 8.6-4 12.4-2-2.4 3.8-2.4 7.4 0 10.8-4.2.8-7.8-1.2-10.8-4.4z" fill="#24323f"/>
        </g>
        <!-- 身体 -->
        <ellipse cx="23" cy="28" rx="16" ry="12" fill="#2b3d52"/>
        <!-- 白肚 -->
        <path d="M10 30.5c3.4 6.6 8.6 9 14 9 5.2 0 9.4-2.2 12.6-7.4-4.2 2.3-8.4 3.4-12.6 3.4s-9.4-1.3-14-5z" fill="#f4fbff"/>
        <!-- 背鳍 -->
        <path d="M20.5 17l3.4-7.4 4.6 7.4z" fill="#22303f"/>
        <!-- 胸鳍（扇动） -->
        <g>
          <animateTransform attributeName="transform" type="rotate" values="8 22 32; -9 22 32; 8 22 32" dur="2.9s" repeatCount="indefinite"/>
          <path d="M20 33c3.6 2.6 6.6 3.6 9.6 3-2 3-5 4-8.6 2.4-2-.9-3.2-2.6-3.4-4.6z" fill="#22303f"/>
        </g>
        <!-- 眼斑 -->
        <ellipse cx="14.6" cy="24" rx="4.9" ry="3.9" fill="#ffffff"/>
        <!-- 眼睛（眨眼，慢） -->
        <ellipse cx="14.6" cy="24" rx="2.9" ry="3.5" fill="#1b2733">
          <animate attributeName="ry" values="3.5;3.5;0.3;3.5" keyTimes="0;0.9;0.94;1" dur="6.3s" repeatCount="indefinite"/>
        </ellipse>
        <circle cx="13.4" cy="22.4" r="1.1" fill="#ffffff">
          <animate attributeName="opacity" values="1;1;0;1" keyTimes="0;0.9;0.94;1" dur="6.3s" repeatCount="indefinite"/>
        </circle>
        <!-- 腮红 -->
        <ellipse cx="9.2" cy="29" rx="2.5" ry="1.6" fill="#ff9db3" opacity="0.8"/>
        <!-- 嘴 -->
        <path d="M11 30.6q2.3 1.9 4.6 0" stroke="#1b2733" stroke-width="1.1" fill="none" stroke-linecap="round"/>
      </g>
    </g>
    <!-- 水底小气泡（常驻上浮） -->
    <circle cx="13" cy="43" r="1.2" fill="#bfe9ff" opacity="0">
      <animate attributeName="cy" values="45;28" dur="5.4s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0;0.7;0" keyTimes="0;0.35;1" dur="5.4s" repeatCount="indefinite"/>
    </circle>
    <circle cx="33" cy="40" r="0.9" fill="#bfe9ff" opacity="0">
      <animate attributeName="cy" values="42;26" dur="6.6s" begin="2.4s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0;0.6;0" keyTimes="0;0.35;1" dur="6.6s" begin="2.4s" repeatCount="indefinite"/>
    </circle>
  </g>
</svg>`

/** 风筝：四色菱形 + 飘带尾巴，会漂浮、摇摆、拉升（开状态）。 */
const KITE_SVG = `<svg viewBox="0 0 48 60" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible">
  <g>
    <!-- 漂浮 -->
    <animateTransform attributeName="transform" type="translate" values="0 0; 0 -2.6; 0 0; 0 -1.3; 0 0" keyTimes="0;0.3;0.6;0.8;1" dur="5.4s" repeatCount="indefinite"/>
    <!-- 偶尔被风拉高（每 13.5 秒） -->
    <g>
      <animateTransform attributeName="transform" type="translate" values="0 0; 0 0; 0 -14; 0 -18; 0 -14; 0 0; 0 0" keyTimes="0;0.6;0.67;0.71;0.76;0.83;1" dur="13.5s" repeatCount="indefinite"/>
      <g>
        <!-- 摇摆 -->
        <animateTransform attributeName="transform" type="rotate" values="-7 24 22; 7 24 22; -7 24 22" dur="4.8s" repeatCount="indefinite"/>
        <!-- 尾巴（飘带，独立摆动） -->
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-9 24 42; 9 24 42; -9 24 42" dur="3.4s" repeatCount="indefinite"/>
          <path d="M24 42c3 4-3 7 1 11 2.4 2.4 4 3.6 3.4 6" stroke="#f3a6c0" stroke-width="1.5" fill="none" stroke-linecap="round"/>
          <path d="M24.6 46l-4.4-2.2 1 4.2z" fill="#ffd166"/>
          <path d="M27.4 51l-4-2.6.6 4.2z" fill="#8ecae6"/>
        </g>
        <!-- 菱形四块拼色 -->
        <path d="M24 5 L8 22 L24 22 Z" fill="#ff8a7a"/>
        <path d="M24 5 L40 22 L24 22 Z" fill="#ffd166"/>
        <path d="M24 22 L8 22 L24 41 Z" fill="#8ecae6"/>
        <path d="M24 22 L40 22 L24 41 Z" fill="#9be08f"/>
        <!-- 骨架 -->
        <path d="M24 5V41" stroke="#4a5a6a" stroke-width="1" opacity=".55"/>
        <path d="M8 22H40" stroke="#4a5a6a" stroke-width="1" opacity=".55"/>
        <!-- 外框 -->
        <path d="M24 5 L40 22 L24 41 L8 22 Z" fill="none" stroke="#3d4d5c" stroke-width="1.3" stroke-linejoin="round"/>
        <!-- 高光 -->
        <path d="M24 8 L36 21" stroke="#ffffff" stroke-width="1.1" opacity=".55" stroke-linecap="round"/>
      </g>
    </g>
  </g>
</svg>`
const BALLOON_SVG = `<svg viewBox="0 0 48 52" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible">
  <g>
    <!-- 漂浮 -->
    <animateTransform attributeName="transform" type="translate" values="0 0; 0 -3.2; 0 0; 0 -1.6; 0 0" keyTimes="0;0.3;0.6;0.8;1" dur="5.6s" repeatCount="indefinite"/>
    <!-- 气球线 -->
    <path d="M21 33c2.4 3-2.4 5.4 0 8.4 1.6 2 4 3 4.6 5.6" stroke="#8fc7e6" stroke-width="1.2" fill="none" stroke-linecap="round"/>
    <!-- 结 -->
    <path d="M18.6 32h5l-2.4 3z" fill="#9fd2ec"/>
    <!-- 气球本体：摇摆 + 变色 -->
    <g>
      <animateTransform attributeName="transform" type="rotate" values="-5 21 32; 5 21 32; -5 21 32" dur="5.6s" repeatCount="indefinite"/>
      <ellipse cx="21" cy="18" rx="12.4" ry="14" fill="#dff1fb" stroke="#8fc7e6" stroke-width="1.3">
        <animate attributeName="fill" values="#dff1fb; #ffe3ee; #e8f6dc; #e3ecff; #dff1fb" keyTimes="0;0.28;0.52;0.76;1" dur="10s" repeatCount="indefinite"/>
        <animate attributeName="stroke" values="#8fc7e6; #f2a3bd; #a9cf7a; #a8b9f0; #8fc7e6" keyTimes="0;0.28;0.52;0.76;1" dur="10s" repeatCount="indefinite"/>
      </ellipse>
      <!-- 高光 -->
      <ellipse cx="16.6" cy="13.2" rx="3.2" ry="4.4" fill="#ffffff" opacity="0.85" transform="rotate(-18 16.6 13.2)"/>
    </g>
  </g>
</svg>`

window.__ModuleLoader__.load({
  id: 'dsh-auto-approve-widget',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement

    return {
      inject: ['slots', 'sessions', 'remote', 'remote.permissionPresets'],
      apply(ctx) {
        ctx.effect(() => {
          const style = document.createElement('style')
          style.id = 'dsh-auto-approve-widget-anim'
          style.textContent = ANIM_CSS
          document.head.appendChild(style)
          return () => { style.remove() }
        }, 'auto-approve: widget animations')

        const notify = (text, success) => {
          const menus = typeof ctx.get === 'function' ? ctx.get('contextMenus') : undefined
          if (menus !== undefined && typeof menus.notify === 'function') {
            menus.notify(text, success === true)
            return
          }
          console.error(`[auto-approve] ${text}`)
        }

        /** 本页所有宠物的实况（多只鱼时全部返回）；拿不到返回空数组。 */
        const readPetPoses = () => {
          const api = typeof ctx.get === 'function' ? ctx.get('petApi7340') : undefined
          if (api === undefined || typeof api.getState !== 'function' || typeof api.pose !== 'function') return []
          const state = api.getState()
          if (state === null || state === undefined || state.pets === undefined) return []
          const poses = []
          for (const petId of Object.keys(state.pets)) {
            const pose = api.pose(petId)
            if (pose !== null && pose !== undefined) poses.push({ petId, pose })
          }
          return poses
        }

        /** 把鱼放到指定位置：POST /position（归一化坐标）。 */
        const movePet = (petId, x, y, mode = 'instant', duration) => {
          const query = `pet=${encodeURIComponent(petId)}&surface=web`
          const body = { x, y, mode }
          if (mode === 'line') body.duration = Math.max(0, duration === undefined ? 220 : duration)
          try {
            fetch(`dsh-pet-7340/position?${query}`, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(body),
              cache: 'no-store',
            }).then(() => {}, () => {})
          } catch { /* 老宿主没有该路由：忽略 */ }
        }

        /** 看门狗：所有宠物越界都拉回来。 */
        const guardPetPosition = () => {
          const pets = readPetPoses()
          let fixed = false
          for (const { petId, pose } of pets) {
            const safeX = Math.min(0.95, Math.max(0.05, pose.x))
            const safeY = Math.min(0.92, Math.max(0.08, pose.y))
            if (safeX === pose.x && safeY === pose.y) continue
            movePet(petId, safeX, safeY)
            fixed = true
          }
          if (fixed) notify('大肥鱼跑出屏幕了，已拉回来。')
        }

        ctx.effect(() => {
          const timer = window.setInterval(guardPetPosition, 1200)
          guardPetPosition()
          return () => { window.clearInterval(timer) }
        }, 'auto-approve: keep pets reachable')

        /**
         * 碰撞：两只鱼中心靠得太近就沿连线互相弹开。
         * 距离按像素算（归一化坐标 × 视口），阈值与推力是估出来的（dsh-pet 没暴露体型），
         * 同一对鱼 0.9 秒内只弹一次，避免连续触发把它们推出边界。
         */
        const COLLIDE_PX = 210
        const PUSH_PX = 92
        ctx.effect(() => {
          const lastAt = new Map()
          let announced = false
          const check = () => {
            const pets = readPetPoses()
            if (pets.length < 2) return
            const width = window.innerWidth
            const height = window.innerHeight
            for (let i = 0; i < pets.length; i += 1) {
              for (let j = i + 1; j < pets.length; j += 1) {
                const a = pets[i]
                const b = pets[j]
                const dx = (b.pose.x - a.pose.x) * width
                const dy = (b.pose.y - a.pose.y) * height
                const distance = Math.hypot(dx, dy)
                if (distance > COLLIDE_PX) continue
                const key = `${a.petId}|${b.petId}`
                const now = Date.now()
                if (now - (lastAt.get(key) === undefined ? 0 : lastAt.get(key)) < 900) continue
                lastAt.set(key, now)
                // 完全重合时给一个固定方向，避免除以 0。
                const ux = distance < 0.5 ? 1 : dx / distance
                const uy = distance < 0.5 ? 0 : dy / distance
                const pushX = (PUSH_PX * ux) / width
                const pushY = (PUSH_PX * uy) / height
                const aX = Math.min(0.95, Math.max(0.05, a.pose.x - pushX))
                const aY = Math.min(0.92, Math.max(0.08, a.pose.y - pushY))
                const bX = Math.min(0.95, Math.max(0.05, b.pose.x + pushX))
                const bY = Math.min(0.92, Math.max(0.08, b.pose.y + pushY))
                movePet(a.petId, aX, aY, 'line', 220)
                movePet(b.petId, bX, bY, 'line', 220)
                if (!announced) {
                  announced = true
                  notify('两条鱼撞上了，弹开～', true)
                }
              }
            }
          }
          const timer = window.setInterval(check, 140)
          return () => { window.clearInterval(timer) }
        }, 'auto-approve: pet collision')

        const readCurrent = (sessionId) => {
          const binding = ctx.sessions.binding(sessionId)
          const face = binding === undefined || binding.session === undefined
            ? undefined
            : binding.session.projections.faceOf('permissions')
          const snapshot = face === undefined ? undefined : face.getSnapshot()
          return snapshot === undefined ? undefined : snapshot.currentValue
        }

        const fallbackPreset = (catalog) => {
          if (catalog !== null && catalog !== undefined) {
            if (catalog.defaultPreset !== undefined && catalog.defaultPreset !== AUTO) return catalog.defaultPreset
            const options = catalog.options === undefined ? [] : catalog.options
            const first = options.find(option => option.value !== AUTO)
            if (first !== undefined) return first.value
          }
          return 'workspace-write'
        }

        const labelOf = (catalog, preset) => {
          if (preset === AUTO) return '自动审查'
          const options = catalog === null || catalog === undefined || catalog.options === undefined
            ? []
            : catalog.options
          const found = options.find(option => option.value === preset)
          return found === undefined || found.name === undefined ? preset : found.name
        }

        /** 图标：开着是风筝（会飘/摇/拉升），关着是气球（会飘会变色）；纯图形无外框。 */
        function ModeIcon(props) {
          const active = props.active === true
          if (active) {
            return h('div', {
              style: { position: 'relative', width: '46px', height: '52px', display: 'block' },
            }, h('div', {
              key: 'svg',
              style: { width: '100%', height: '100%', filter: 'drop-shadow(0 2px 5px rgba(20, 60, 90, .28))' },
              dangerouslySetInnerHTML: { __html: KITE_SVG },
            }))
          }
          return h('div', {
            style: { width: '46px', height: '52px', display: 'block' },
          }, h('div', {
            key: 'balloon',
            style: { width: '100%', height: '100%', filter: 'drop-shadow(0 2px 5px rgba(20, 60, 90, .28))' },
            dangerouslySetInnerHTML: { __html: BALLOON_SVG },
          }))
        }

        const chipStyle = (on, busy, fallback) => ({
          position: 'fixed',
          left: fallback ? '34px' : '0px',
          top: fallback ? 'auto' : '0px',
          bottom: fallback ? '120px' : 'auto',
          transform: 'translate(-50%, -50%)',
          zIndex: 9998,
          display: 'grid',
          placeItems: 'center',
          width: '46px',
          height: '52px',
          padding: 0,
          // 纯图形：没有边框、没有底色，只有图形本身。
          border: 'none',
          background: 'transparent',
          boxShadow: 'none',
          cursor: busy ? 'default' : 'pointer',
          opacity: busy ? 0.6 : 1,
          transition: 'opacity .18s ease',
        })

        /** 一只跟班：绕指定的鱼转圈；petId 为 null 时固定在左下角。 */
        function PetOrbitChip(props) {
          const { petId, on, busy, mode, onToggle, index = 0, count = 1 } = props
          const chipRef = React.useRef(null)
          // 多只鱼时按索引均匀错开起点：2 只差 180°，3 只差 120°，不会挤在同一侧。
          const spread = count > 1 ? (Math.PI * 2 * index) / count : 0
          const orbit = React.useRef({
            angle: spread,
            radius: 140,
            target: 140,
            x: null,
            y: null,
            last: 0,
            paused: false,
            next: 0,
          })

          React.useEffect(() => {
            if (petId === null) return undefined
            let raf = 0
            const step = (now) => {
              const state = orbit.current
              const dt = state.last === 0 ? 16 : Math.max(8, Math.min(64, now - state.last))
              state.last = now
              const element = chipRef.current
              const found = readPetPoses().find(item => item.petId === petId)
              if (found !== undefined && element !== null) {
                const fishX = found.pose.x * window.innerWidth
                const fishY = found.pose.y * window.innerHeight
                if (!state.paused) {
                  state.angle += dt * 0.0012 * (found.pose.facing === 'left' ? -1 : 1)
                }
                if (state.next === 0) state.next = now + 8000 + Math.random() * 7000
                if (now > state.next && !state.paused) {
                  state.target = 230
                  window.setTimeout(() => { state.target = 130 }, 1900)
                  state.next = now + 13000 + Math.random() * 9000
                }
                state.radius += (state.target - state.radius) * Math.min(1, dt / 700)
                // 边界钳制：鱼贴边时把轨道中心先往里收，再把落点夹进视口，
                // 否则跟班会绕到屏幕外，看不见也点不到。
                const margin = 24
                const edge = 150
                const centerX = Math.min(window.innerWidth - edge, Math.max(edge, fishX))
                const centerY = Math.min(window.innerHeight - edge, Math.max(edge, fishY))
                const rawX = centerX + Math.cos(state.angle) * state.radius
                const rawY = centerY + Math.sin(state.angle) * state.radius * 0.68
                const targetX = Math.min(window.innerWidth - margin, Math.max(margin, rawX))
                const targetY = Math.min(window.innerHeight - margin, Math.max(margin, rawY))
                if (state.x === null) { state.x = targetX; state.y = targetY }
                state.x += (targetX - state.x) * Math.min(1, dt / 140)
                state.y += (targetY - state.y) * Math.min(1, dt / 140)
                element.style.left = `${state.x}px`
                element.style.top = `${state.y}px`
                element.style.bottom = 'auto'
                element.style.opacity = '1'
              }
              raf = window.requestAnimationFrame(step)
            }
            raf = window.requestAnimationFrame(step)
            return () => { window.cancelAnimationFrame(raf) }
          }, [petId])

          return ReactDOM.createPortal(h('button', {
            ref: chipRef,
            type: 'button',
            title: on
              ? `大肥鱼：自动同意开着（${mode}）。点我切回询问。`
              : `大肥鱼：现在是询问模式（${mode}）。点我开启自动同意。`,
            disabled: busy,
            onPointerEnter: () => { orbit.current.paused = true },
            onPointerLeave: () => { orbit.current.paused = false },
            onClick: () => { void onToggle() },
            style: chipStyle(on, busy, petId === null),
          }, h(ModeIcon, { key: 'icon', active: on })), document.body)
        }

        function AutoApproveChip(props) {
          const sessionId = props.sessionId
          const [current, setCurrent] = React.useState(() => readCurrent(sessionId))
          const [catalog, setCatalog] = React.useState(null)
          const [busy, setBusy] = React.useState(false)
          const [tick, setTick] = React.useState(0)
          const [petIds, setPetIds] = React.useState([])

          React.useEffect(() => {
            let alive = true
            ctx.remote.permissionPresets.catalog().then(
              (result) => { if (alive && result !== undefined && result.ok === true) setCatalog(result.value) },
              () => {},
            )
            return () => { alive = false }
          }, [])

          React.useEffect(() => ctx.sessions.list.subscribe(() => { setTick(value => value + 1) }), [])

          React.useEffect(() => {
            const update = () => {
              const ids = readPetPoses().map(item => item.petId).sort()
              setPetIds(previous => (previous.length === ids.length && previous.every((id, index) => id === ids[index]) ? previous : ids))
            }
            update()
            const timer = window.setInterval(update, 1000)
            return () => { window.clearInterval(timer) }
          }, [])

          React.useEffect(() => {
            const binding = ctx.sessions.binding(sessionId)
            const face = binding === undefined || binding.session === undefined
              ? undefined
              : binding.session.projections.faceOf('permissions')
            if (face === undefined) return undefined
            const update = () => {
              const snapshot = face.getSnapshot()
              setCurrent(snapshot === undefined ? undefined : snapshot.currentValue)
            }
            update()
            return face.subscribe(update)
          }, [sessionId, tick])

          const on = current === AUTO
          const mode = current === undefined ? '读取中' : labelOf(catalog, current)

          const toggle = async () => {
            if (busy) return
            setBusy(true)
            try {
              const binding = ctx.sessions.binding(sessionId)
              if (binding === undefined || binding.session === undefined) throw new Error('会话尚未就绪')
              const target = on ? fallbackPreset(catalog) : AUTO
              const result = await binding.session.command(`/permission ${target}`)
              if (result === undefined || result.ok !== true) {
                const failure = result === undefined ? undefined : result.error
                throw new Error(failure === undefined ? '未知错误' : `${failure.code} ${failure.message}`)
              }
              if (result.value !== undefined && result.value.matched === false) {
                throw new Error('Host 没有提供 /permission 命令')
              }
              notify(target === AUTO ? '自动同意：开，鱼帮你点头。' : '自动同意：关，恢复逐次询问。', true)
            } catch (error) {
              notify(`切换失败：${error instanceof Error ? error.message : String(error)}`, false)
            } finally {
              setBusy(false)
            }
          }

          // 每只鱼一个跟班；一只都没有时留一个固定按钮兜底。
          const targets = petIds.length === 0 ? [null] : petIds
          return h(React.Fragment, null, targets.map((petId, index) => h(PetOrbitChip, {
            key: petId === null ? 'fallback' : petId,
            petId,
            index,
            count: targets.length,
            on,
            busy,
            mode,
            onToggle: toggle,
          })))
        }

        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'auto-approve',
          order: 20,
        }, AutoApproveChip))
      },
    }
  },
})
