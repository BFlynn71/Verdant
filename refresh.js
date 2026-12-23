{
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const $ = id => document.getElementById(id);

/* The opening film plays once and rests on its last frame, as it does in the game. */
const film = document.querySelector('.phone video');
if (film) {
  if (calm.matches) { film.removeAttribute('src'); film.poster = 'img/new/phone-still.jpg'; film.load(); }
  else film.play().catch(() => { film.poster = 'img/new/phone-still.jpg'; });
}

/* The peace lily: one picture on a bendable sheet. Everything above the pot leans out and down as it dries. */
const canvas = $('lily');
if (canvas && typeof LILY_PICTURE === 'string') $('lily-img').src = LILY_PICTURE;
const lily = canvas && setUpLily(canvas, $('lily-img'));
if (canvas) {
  const scene = document.querySelector('.sill-scene'), button = $('pour'), label = button.firstElementChild;
  const words = m => m < .25 ? 'very dry' : m < .6 ? 'getting there' : m < 1 ? 'nearly' : 'just right';
  let water = .08, bend = 1, speed = 0, pouring = false, full = false, pressedAt = 0, last = 0, frame = 0;
  const show = () => {
    $('soil-bar').style.transform = `scaleX(${water})`;
    $('soil-label').textContent = 'Soil: ' + words(water);
    if (lily) lily(bend); else $('lily-img').style.filter = `saturate(${1 - bend * .5})`;
  };
  const tick = now => {
    const dt = Math.min(.033, (now - last) / 1000 || .016); last = now;
    if (pouring) water = Math.min(1, water + dt * .42);
    const goal = 1 - Math.max(0, Math.min(1, (water - .2) / .75));
    if (calm.matches) { bend = goal; speed = 0; }
    else { speed += ((goal - bend) * 34 - speed * 4.6) * dt; bend += speed * dt; }
    show();
    if (water >= 1 && !full) {
      full = true; stop(); scene.classList.add('done');
      label.textContent = 'Let it dry out again'; $('lily-status').textContent = 'Nicely watered. The peace lily stands back up.';
    }
    frame = pouring || Math.abs(speed) > .002 || Math.abs(goal - bend) > .002 ? requestAnimationFrame(tick) : 0;
  };
  const run = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  const start = () => { pouring = true; scene.classList.add('pouring'); run(); };
  const stop = () => { pouring = false; scene.classList.remove('pouring'); };
  let justReset = false;
  const press = () => {
    if (full) { full = false; justReset = true; water = .08; scene.classList.remove('done'); label.textContent = 'Hold to pour'; $('lily-status').textContent = 'The soil is dry again and the peace lily has wilted.'; run(); }
    else { justReset = false; pressedAt = performance.now(); start(); }
  };
  button.addEventListener('pointerdown', e => { if (e.button) return; button.setPointerCapture(e.pointerId); press(); });
  /* A long hold stops when you let go. A quick tap keeps pouring, so nobody has to hold. */
  const lift = () => { if (!justReset && performance.now() - pressedAt > 350) stop(); };
  button.addEventListener('pointerup', lift);
  button.addEventListener('pointercancel', stop);
  button.addEventListener('click', e => { if (e.detail === 0) { pressedAt = Infinity; press(); } });
  button.addEventListener('contextmenu', e => e.preventDefault());
  const ready = () => { if (lily) { lily(1); $('lily-img').style.visibility = 'hidden'; } show(); };
  $('lily-img').complete ? ready() : $('lily-img').addEventListener('load', ready);
}

function setUpLily(canvas, img) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, `
    attribute vec2 p; uniform mediump float w; varying vec2 uv; varying float leaf;
    void main() {
      uv = p;
      vec2 d = vec2(p.x - .5, .735 - p.y);
      float up = smoothstep(0., .16, d.y);
      float r = length(d), a = atan(d.x, max(d.y, .0001));
      float bent = a * (1. + w * 1.75 * r / .6) + w * .16 * r * r / .3;
      bent = clamp(bent, -2.25, 2.25);
      vec2 q = vec2(sin(bent), cos(bent)) * r * (1. - .2 * w);
      d = mix(d, q, up);
      leaf = up;
      vec2 s = vec2(.5 + d.x, .735 - d.y);
      gl_Position = vec4((s.x * 2. - 1.) / 1.4, 1. - s.y * 2., 0., 1.);
    }`));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
    precision mediump float; uniform sampler2D t; uniform float w; varying vec2 uv; varying float leaf;
    void main() {
      vec4 c = texture2D(t, uv);
      float g = dot(c.rgb, vec3(.3, .59, .11));
      vec3 dry = mix(vec3(g), c.rgb, .55) * vec3(1.04, .98, .78);
      c.rgb = mix(c.rgb, dry, clamp(w, 0., 1.) * leaf);
      gl_FragColor = c;
    }`));
  gl.linkProgram(program); gl.useProgram(program);
  const n = 48, points = [], order = [];
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) points.push(x / n, y / n);
  for (let y = n - 1; y >= 0; y--) for (let x = 0; x < n; x++) { const i = y * (n + 1) + x; order.push(i, i + 1, i + n + 1, i + 1, i + n + 2, i + n + 1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'p'); gl.linkProgram(program); gl.useProgram(program);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = gl.getUniformLocation(program, 'w');
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let loaded = false;
  return w => {
    if (!loaded) {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      loaded = true;
    }
    const scale = Math.min(2, devicePixelRatio || 1), W = Math.round(canvas.clientWidth * scale), H = Math.round(canvas.clientHeight * scale);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(at, w); gl.drawElements(gl.TRIANGLES, order.length, gl.UNSIGNED_SHORT, 0);
  };
}

/* How to play: on a phone the contents become a bar that shows where you are. */
const toc = document.querySelector('.toc');
if (toc) {
  const links = [...toc.querySelectorAll('ol a')], parts = links.map(a => document.querySelector(a.getAttribute('href')));
  const now = document.createElement('button');
  now.type = 'button'; now.className = 'toc-now'; now.setAttribute('aria-expanded', 'false');
  toc.prepend(now); toc.classList.add('live');
  const open = yes => { toc.classList.toggle('open', yes); now.setAttribute('aria-expanded', yes); };
  now.addEventListener('click', () => open(!toc.classList.contains('open')));
  toc.addEventListener('click', e => { if (e.target.closest('ol a')) open(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
  const mark = () => {
    let i = 0; parts.forEach((p, k) => { if (p && p.getBoundingClientRect().top < 160) i = k; });
    links.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    now.textContent = `${i + 1} of ${links.length}: ${links[i].textContent}`;
  };
  addEventListener('scroll', mark, { passive: true }); mark();
}
}
