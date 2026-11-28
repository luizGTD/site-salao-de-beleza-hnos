/*
 * A cena 3D: uma pérola líquida e iridescente, uma fita de seda que gira em volta,
 * pérolas pequenas em órbita e pó dourado. Fica fixa atrás da página.
 *
 * O app.js diz para onde ela vai em cada seção escrevendo em window.SEDA_3D
 * ({ x, y, escala, ruido, cor, fita, giro }); aqui os valores são perseguidos com suavidade.
 * Mouse: inclina a joia e "afunda" a superfície na direção do cursor.
 * Clique/toque na pérola: um pulso.
 *
 * Para a abertura não travar, o Three.js é só baixado cedo (modulepreload no index.html);
 * a cena é montada logo depois que o site abre, e a pérola surge crescendo.
 */
let THREE, RoomEnvironment;

const raiz = document.documentElement;
const canvas = document.getElementById('cena');
const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
const movel = matchMedia('(max-width: 860px)').matches;

let renderer;

// espera o site abrir (e o topo entrar), depois um momento ocioso, e então monta a cena
function depoisDeAbrir(fn) {
  let feito = false;
  const rodar = () => { if (!feito) { feito = true; fn(); } };
  const agendar = () => setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(rodar, { timeout: 600 }) : rodar()), 600);
  if (!raiz.classList.contains('carregando')) agendar();
  else document.addEventListener('seda:comecar', agendar, { once: true });
  setTimeout(rodar, 6000); // garantia, se o aviso de abertura nunca vier
}

depoisDeAbrir(async () => {
  try {
    THREE = await import('three');
    ({ RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'));
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    renderer = null;
  }
  if (!renderer || !renderer.getContext()) {
    raiz.classList.add('sem-3d');
    window.SEDA_3D_PRONTO = false;
    return;
  }
  iniciar();
});

function iniciar() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, movel ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 6);

  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  // luzes: quente por cima, rosada à esquerda, fria atrás (contorno)
  const sol = new THREE.DirectionalLight(0xffe6cf, 2.2);
  sol.position.set(3, 4, 5);
  const rosa = new THREE.PointLight(0xffb2a1, 30, 20, 2);
  rosa.position.set(-4, -1, 3);
  const contorno = new THREE.PointLight(0xc8d8ff, 24, 20, 2);
  contorno.position.set(2, 2, -4);
  cena.add(sol, rosa, contorno, new THREE.AmbientLight(0xfff4ea, 0.35));

  // ------------------------------------------------------------ ruído (simplex 3D, Ashima)
  const RUIDO = /* glsl */`
    vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
    vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
    vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
    vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
    float snoise(vec3 v){
      const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
      vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
      vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
      vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
      i=mod289(i);
      vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
      float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
      vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
      vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
      vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
      vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
      vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
      vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
      vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
      p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
      vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
      return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
    }`;

  // ------------------------------------------------------------ a pérola líquida
  const uPerola = {
    uTempo: { value: 0 },
    uForca: { value: 0.16 },
    uFreq: { value: 0.8 },
    uToque: { value: new THREE.Vector3() },
    uPulso: { value: 0 }
  };
  const matPerola = new THREE.MeshPhysicalMaterial({
    color: 0xf1e4da,
    roughness: 0.07,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    iridescence: 1,
    iridescenceIOR: 1.32,
    iridescenceThicknessRange: [100, 760],
    sheen: 0.6,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color(0xffd6c4),
    envMapIntensity: 1.45
  });
  matPerola.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uPerola);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTempo; uniform float uForca; uniform float uFreq; uniform vec3 uToque; uniform float uPulso;
        ${RUIDO}
        vec3 deslocar(vec3 p){
          vec3 n = normalize(p);
          float t = uTempo * 0.32;
          float d = snoise(n * uFreq + vec3(t, t * 0.8, -t * 0.6)) * 0.62
                  + snoise(n * uFreq * 2.4 - vec3(t * 1.2)) * 0.07;
          float k = max(dot(n, normalize(uToque + vec3(0.0, 0.0, 0.0001))), 0.0);
          d -= pow(k, 5.0) * length(uToque) * 0.55;
          d += sin(dot(n, vec3(0.0, 1.0, 0.0)) * 9.0 - uTempo * 7.0) * uPulso * 0.18;
          return p + n * d * uForca;
        }`)
      .replace('#include <beginnormal_vertex>', `
        vec3 pD = deslocar(position);
        vec3 eixo = abs(normal.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 tg = normalize(cross(normal, eixo));
        vec3 bt = normalize(cross(normal, tg));
        vec3 pA = deslocar(position + tg * 0.012);
        vec3 pB = deslocar(position + bt * 0.012);
        vec3 objectNormal = normalize(cross(pA - pD, pB - pD));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = pD;');
  };
  const perola = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, movel ? 28 : 56), matPerola);

  // ------------------------------------------------------------ a fita de seda
  const uFita = { uTempo: { value: 0 } };
  const matFita = new THREE.MeshPhysicalMaterial({
    color: 0xd9b48f,
    roughness: 0.42,
    metalness: 0.15,
    sheen: 1,
    sheenRoughness: 0.25,
    sheenColor: new THREE.Color(0xfff1e2),
    clearcoat: 0.4,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 1,
    envMapIntensity: 1
  });
  matFita.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uFita);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTempo;
        vec3 fita(vec2 q){
          float u = q.x; float v = q.y;
          float t = uTempo;
          float a = u * 0.52 + t * 0.22;
          float r = 1.95 + sin(u * 0.45 + t * 0.35) * 0.28;
          vec3 centro = vec3(cos(a) * r, sin(u * 0.33 + t * 0.25) * 0.85 + u * 0.06, sin(a) * r * 0.62);
          float tw = u * 0.55 + t * 0.5;
          vec3 largura = normalize(vec3(-sin(a) * 0.3, cos(tw), sin(tw)));
          float onda = sin(u * 2.2 - t * 1.6) * 0.06;
          return centro + largura * v + vec3(0.0, onda, 0.0);
        }`)
      .replace('#include <beginnormal_vertex>', `
        vec3 fP = fita(position.xy);
        vec3 fU = fita(position.xy + vec2(0.02, 0.0));
        vec3 fV = fita(position.xy + vec2(0.0, 0.02));
        vec3 objectNormal = normalize(cross(fU - fP, fV - fP));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = fP;');
  };
  const fitaGeo = new THREE.PlaneGeometry(11.5, 0.42, movel ? 220 : 420, 6);
  const fitaMesh = new THREE.Mesh(fitaGeo, matFita);
  fitaMesh.frustumCulled = false;

  // ------------------------------------------------------------ pérolas em órbita
  const QTD = movel ? 9 : 16;
  const matMini = new THREE.MeshPhysicalMaterial({
    color: 0xf6ece4, roughness: 0.12, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.4,
    iridescenceThicknessRange: [200, 600], envMapIntensity: 1.3
  });
  const minis = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 32, 16), matMini, QTD);
  const orbitas = [];
  for (let i = 0; i < QTD; i++) {
    orbitas.push({
      raio: 1.7 + Math.random() * 1.6,
      vel: (0.08 + Math.random() * 0.18) * (Math.random() < 0.5 ? -1 : 1),
      fase: Math.random() * Math.PI * 2,
      incl: (Math.random() - 0.5) * 1.4,
      alt: (Math.random() - 0.5) * 1.6,
      tam: 0.035 + Math.random() * 0.085
    });
  }
  const aux = new THREE.Object3D();

  // ------------------------------------------------------------ pó dourado
  const PO = movel ? 260 : 620;
  const poGeo = new THREE.BufferGeometry();
  const pos = new Float32Array(PO * 3);
  const sem = new Float32Array(PO);
  for (let i = 0; i < PO; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 12;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 8;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1;
    sem[i] = Math.random();
  }
  poGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  poGeo.setAttribute('aSem', new THREE.BufferAttribute(sem, 1));
  const matPo = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTempo: { value: 0 }, uCor: { value: new THREE.Color(0xa98157) }, uEsc: { value: renderer.getPixelRatio() }, uAlfa: { value: 1 } },
    vertexShader: /* glsl */`
      attribute float aSem; uniform float uTempo; uniform float uEsc; varying float vA;
      void main(){
        vec3 p = position;
        p.y = mod(p.y + uTempo * (0.05 + aSem * 0.08) + 4.0, 8.0) - 4.0;
        p.x += sin(uTempo * 0.3 + aSem * 20.0) * 0.15;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (1.2 + aSem * 2.6) * uEsc * (6.0 / -mv.z);
        vA = 0.35 + 0.65 * abs(sin(uTempo * (0.6 + aSem) + aSem * 30.0));
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uCor; uniform float uAlfa; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(uCor, a * vA * 0.75 * uAlfa);
      }`
  });
  const po = new THREE.Points(poGeo, matPo);

  // ------------------------------------------------------------ montagem
  const joia = new THREE.Group();     // segue a rolagem (posição, escala)
  const inclina = new THREE.Group();  // segue o mouse
  inclina.add(perola, fitaMesh, minis);
  joia.add(inclina);
  cena.add(joia, po);

  // ------------------------------------------------------------ estado
  const padrao = { x: 1.25, y: -0.05, escala: 1, ruido: 1, cor: '#f1e4da', fita: 1, giro: 0 };
  const atual = { x: movel ? 0 : 1.25, y: movel ? 0.55 : -0.05, escala: 0.0001, ruido: 1, fita: 0, giro: 0 };
  const corAlvo = new THREE.Color(padrao.cor);
  const mouse = { x: 0, y: 0, sx: 0, sy: 0, vel: 0, px: 0, py: 0 };
  let pulso = 0;
  let entrada = 0;     // 0..1, cresce quando a abertura termina
  let comecou = !raiz.classList.contains('carregando'); // em geral o site já abriu quando a cena é montada

  window.addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  }, { passive: true });

  // toque na pérola
  const raio = new THREE.Raycaster();
  const ponto = new THREE.Vector2();
  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('a, button, input, textarea, summary, label, dialog')) return;
    ponto.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    raio.setFromCamera(ponto, camera);
    const centro = new THREE.Vector3();
    perola.getWorldPosition(centro);
    const esc = joia.scale.x * 1.35;
    if (raio.ray.distanceSqToPoint(centro) < esc * esc) {
      pulso = 1;
      document.dispatchEvent(new CustomEvent('seda:pulso'));
    }
  });

  document.addEventListener('seda:comecar', () => { comecou = true; });
  // se a abertura não avisar (sem GSAP, por exemplo), começa sozinha
  setTimeout(() => { comecou = true; }, 4500);

  function aoRedimensionar() {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', aoRedimensionar);

  // ------------------------------------------------------------ laço
  const relogio = new THREE.Clock();
  let tempo = 0;
  const suave = (a, b, k) => a + (b - a) * k;

  function quadro() {
    const dt = Math.min(relogio.getDelta(), 0.05);
    tempo += dt * (reduzir ? 0.25 : 1);
    const alvo = Object.assign({}, padrao, window.SEDA_3D || {});
    const k = 1 - Math.pow(0.025, dt); // ~ suavização independente da taxa de quadros

    if (comecou) entrada = Math.min(1, entrada + dt * 0.7);
    const e = 1 - Math.pow(1 - entrada, 3);

    atual.x = suave(atual.x, alvo.x, k);
    atual.y = suave(atual.y, alvo.y, k);
    atual.escala = suave(atual.escala, alvo.escala * e, k * 1.2);
    atual.ruido = suave(atual.ruido, alvo.ruido, k);
    atual.fita = suave(atual.fita, alvo.fita * e, k);
    atual.giro = suave(atual.giro, alvo.giro, k * 0.6);
    corAlvo.set(alvo.cor);
    matPerola.color.lerp(corAlvo, k * 0.8);

    // mouse com inércia e velocidade
    mouse.sx = suave(mouse.sx, mouse.x, k * 0.9);
    mouse.sy = suave(mouse.sy, mouse.y, k * 0.9);
    const v = Math.hypot(mouse.x - mouse.px, mouse.y - mouse.py) / Math.max(dt, 0.001);
    mouse.vel = suave(mouse.vel, Math.min(v * 0.05, 1), 0.08);
    mouse.px = mouse.x; mouse.py = mouse.y;

    pulso = Math.max(0, pulso - dt * 0.9);

    uPerola.uTempo.value = tempo;
    uPerola.uForca.value = (0.075 + mouse.vel * 0.05 + pulso * 0.08) * atual.ruido;
    uPerola.uPulso.value = pulso;
    uPerola.uToque.value.set(mouse.sx, mouse.sy, 0.7).normalize().multiplyScalar(0.25 + mouse.vel * 0.75);
    uFita.uTempo.value = tempo;
    matFita.opacity = atual.fita;
    fitaMesh.visible = atual.fita > 0.02;
    matPo.uniforms.uTempo.value = tempo;
    matPo.uniforms.uAlfa.value = e;

    joia.position.set(atual.x, atual.y, 0);
    joia.scale.setScalar(Math.max(atual.escala, 0.0001));
    inclina.rotation.x = suave(inclina.rotation.x, -mouse.sy * 0.25, k);
    inclina.rotation.y = suave(inclina.rotation.y, mouse.sx * 0.4 + atual.giro, k);
    perola.rotation.y += dt * (0.08 + pulso * 1.5);
    perola.rotation.z = Math.sin(tempo * 0.2) * 0.2;
    joia.position.y += Math.sin(tempo * 0.8) * 0.04;

    for (let i = 0; i < QTD; i++) {
      const o = orbitas[i];
      const a = o.fase + tempo * o.vel * (1 + pulso * 3);
      aux.position.set(Math.cos(a) * o.raio, o.alt + Math.sin(a * 2) * 0.15, Math.sin(a) * o.raio * 0.7);
      aux.position.applyAxisAngle(new THREE.Vector3(1, 0, 0), o.incl);
      aux.scale.setScalar(o.tam * (1 + pulso * 0.6));
      aux.updateMatrix();
      minis.setMatrixAt(i, aux.matrix);
    }
    minis.instanceMatrix.needsUpdate = true;

    po.rotation.y = mouse.sx * 0.08;
    po.position.y = -(window.SEDA_ROLAGEM || 0) * 0.0006;

    renderer.render(cena, camera);
    requestAnimationFrame(quadro);
  }

  // prepara os shaders sem travar a página (compileAsync usa a compilação paralela da GPU,
  // quando existe): a abertura segue animando enquanto isso. Só então a pérola começa a aparecer.
  function comecar() {
    window.SEDA_3D_PRONTO = true;
    document.dispatchEvent(new CustomEvent('seda:3d-pronto'));
    relogio.getDelta();
    requestAnimationFrame(quadro);
  }
  if (renderer.compileAsync) renderer.compileAsync(cena, camera).then(comecar, comecar);
  else { renderer.compile(cena, camera); comecar(); }
}
