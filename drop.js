// The first picture, while the town loads: a still of the real game and its depth. The haze stands as far out as the loading has come.
// Runs in its own thread, so it keeps moving while the game builds its shaders.
let gl, u, c, p = 0, to = 0, t0 = performance.now(), last = t0, on = true, still = false, fade = 0
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'
const FS = `precision highp float;varying vec2 v;uniform sampler2D A,D;uniform vec2 s;uniform float p,t,k;
float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float f(vec2 q){return n(q)*.55+n(q*2.1+7.)*.28+n(q*4.3+3.)*.17;}
void main(){vec2 q=vec2((v.x-.5)*s.x+.5,v.y);float d=texture2D(D,q).r;
float w=f(vec2(q.x*3.4+t*.035,q.y*6.-t*.012)+f(q*vec2(5.,9.)-t*.03)*.9);
float e=p*1.75-.12,g=smoothstep(e-.62,e+.05,d+(w-.5)*.55);
vec3 b=texture2D(A,q,6.5).rgb*.45+texture2D(A,vec2(q.x,.62),7.).rgb*.55;b=mix(b,vec3(.80,.66,.52),.42)*(.80+.32*w);
vec3 c=mix(texture2D(A,q).rgb,b,g);gl_FragColor=vec4(c+(h(gl_FragCoord.xy+t)-.5)/160.,1.);}`
onmessage = async ({ data: d }) => {
  if (d.c) { c = d.c; gl = c.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' }); still = d.still; if (!gl) return postMessage('no')
    const P = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(P, o) } gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return postMessage('no'); gl.useProgram(P)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(P, 'a'), 2, gl.FLOAT, false, 0, 0); u = (n) => gl.getUniformLocation(P, n)
    const load = async (n, i) => { const b = await createImageBitmap(await (await fetch(n)).blob(), { imageOrientation: 'flipY' }); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); const two = true; gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, two ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return b.width / b.height }
    try { await Promise.all([load(d.a, 0), load(d.d, 1)]) } catch { return postMessage('no') }
    gl.uniform1i(u('A'), 0); gl.uniform1i(u('D'), 1); U = { s: u('s'), p: u('p'), t: u('t') }; t0 = last = performance.now(); draw(); postMessage('up')
  } else if (d.w) { W = d.w; H = d.h; if (c) { c.width = W; c.height = H } } else if (d.p !== undefined) to = Math.max(to, d.p); else if (d.stop) on = false
}
let U, W = 2, H = 2, told = false; const WIDE = 2048 / 864
function draw() {
  if (!on) return; const n = performance.now(), dt = Math.min(.1, (n - last) / 1000); last = n; p += Math.min((to - p) * (1 - Math.exp(-dt * 3.2)) + (to >= 1 ? dt * .22 : 0), Math.max(0, to - p)); if (still) p = to
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H } gl.viewport(0, 0, W, H); gl.uniform2f(U.s, W / H / WIDE, 1); gl.uniform1f(U.p, p); gl.uniform1f(U.t, still ? 0 : (n - t0) / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3)
  if (p > .995 && !told) { told = true; postMessage('clear') } (self.requestAnimationFrame || ((f) => setTimeout(f, 16)))(draw)
}
