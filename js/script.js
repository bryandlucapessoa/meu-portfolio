const TOTAL_FOTOS = 18;
const EMBARALHAR = true;
const DURACAO = 900;

const aleatorio = (min, max) => Math.random() * (max - min) + min;
const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

let fotos = Array.from({ length: TOTAL_FOTOS }, (_, i) =>
  `fotos/foto${String(i + 1).padStart(2, "0")}.jpg`
);
if (EMBARALHAR) fotos = embaralhar(fotos);

const livro = document.getElementById("livro");
const chao = document.getElementById("chao");

function comSombra(face) {
  const s = document.createElement("div");
  s.className = "sombra-face";
  face.append(s);
  face._s = s;
  return face;
}

function criarFoto(src) {
  const moldura = document.createElement("div");
  moldura.className = "foto";
  moldura.style.setProperty("--giro", `${aleatorio(-2.6, 2.6).toFixed(2)}deg`);
  moldura.style.setProperty("--fita", `${aleatorio(-6, 6).toFixed(1)}deg`);

  const img = document.createElement("img");
  img.src = src;
  img.alt = "Foto de infância";
  img.decoding = "async";
  img.draggable = false;
  img.addEventListener("error", () => moldura.remove());

  moldura.append(img);
  return moldura;
}

function facePapel(lado, src, extra = "") {
  const f = document.createElement("div");
  f.className = `face ${lado} papel ${extra}`.trim();
  f.style.setProperty("--sx", `${aleatorio(5, 40)}%`);
  f.style.setProperty("--sy", `${aleatorio(5, 35)}%`);
  f.style.setProperty("--ex", `${aleatorio(60, 95)}%`);
  f.style.setProperty("--ey", `${aleatorio(65, 98)}%`);
  if (src) f.append(criarFoto(src));
  return comSombra(f);
}

function faceCapaFrente() {
  const f = document.createElement("div");
  f.className = "face frente couro";
  f.innerHTML = `
    <div class="lombada"></div>
    <div class="costura"></div>
    <div class="titulo"><h1>Minhas<br>memórias</h1></div>
    <i class="canto tr"></i><i class="canto br"></i>`;
  return comSombra(f);
}

function faceCapaTras() {
  const f = document.createElement("div");
  f.className = "face verso couro espelho";
  f.innerHTML = `
    <div class="lombada"></div>
    <div class="costura"></div>
    <i class="canto tl"></i><i class="canto bl"></i>`;
  return comSombra(f);
}

const folhas = [];

function addFolha(tipo, frente, verso) {
  const el = document.createElement("div");
  el.className = `folha ${tipo}`;
  el.append(frente, verso);
  livro.append(el);
  folhas.push({
    el,
    p: 0,
    arrastando: false,
    topo: false,
    sombras: [frente._s, verso._s]
  });
}

addFolha("capa", faceCapaFrente(), facePapel("verso", null, "forro"));

const totalFolhas = Math.ceil(fotos.length / 2);
for (let k = 0; k < totalFolhas; k++) {
  addFolha("miolo", facePapel("frente", fotos[2 * k]), facePapel("verso", fotos[2 * k + 1]));
}

addFolha("capa", facePapel("frente", null, "forro"), faceCapaTras());

const N = folhas.length;

let atual = 0;
let ocupado = false;
let interagiu = false;
let arrasto = null;

function render() {
  const p0 = folhas[0].p;
  const pl = folhas[N - 1].p;

  livro.style.transform = `translateX(calc(var(--w) * ${(p0 + pl) / 2}))`;
  chao.style.left = `calc(var(--w) * ${-p0})`;
  chao.style.width = `calc(var(--w) * ${p0 + 1 - pl})`;

  folhas.forEach((f, i) => {
    f.el.style.transform = `rotateY(${-180 * f.p}deg)`;
    f.el.style.zIndex = f.topo || f.arrastando ? 200 : f.p < 0.5 ? 100 - i : 100 + i;
    const s = f.arrastando ? Math.sin(Math.PI * f.p) * 0.5 : 0;
    f.sombras.forEach((el) => (el.style.opacity = s));
  });
}

function animar(idx, alvo) {
  const f = folhas[idx];
  ocupado = true;
  f.arrastando = false;
  f.topo = true;
  livro.classList.add("animando");
  f.p = alvo;
  atual = alvo ? idx + 1 : idx;
  render();
  setTimeout(() => {
    f.topo = false;
    ocupado = false;
    render();
  }, DURACAO + 40);
}

livro.addEventListener("pointerdown", (e) => {
  if (ocupado || (e.pointerType === "mouse" && e.button !== 0)) return;

  const lombadaX = livro.getBoundingClientRect().left;
  const lado = e.clientX >= lombadaX ? 1 : -1;
  const idx = lado > 0 ? atual : atual - 1;
  if (idx < 0 || idx >= N) return;

  interagiu = true;
  livro.setPointerCapture(e.pointerId);
  livro.classList.remove("animando");

  const f = folhas[idx];
  f.arrastando = true;
  arrasto = {
    id: e.pointerId,
    foto: e.target.closest ? e.target.closest(".foto") : null,
    idx,
    lado,
    x0: e.clientX,
    p0: lado > 0 ? 0 : 1,
    sens: livro.offsetWidth * 1.1,
    moveu: false,
    hist: [{ x: e.clientX, t: performance.now() }]
  };
  f.p = arrasto.p0;
  render();
});

livro.addEventListener("pointermove", (e) => {
  if (!arrasto || e.pointerId !== arrasto.id) return;
  const dx = e.clientX - arrasto.x0;
  if (Math.abs(dx) > 6) arrasto.moveu = true;

  folhas[arrasto.idx].p = limitar(arrasto.p0 - dx / arrasto.sens, 0, 1);

  arrasto.hist.push({ x: e.clientX, t: performance.now() });
  if (arrasto.hist.length > 5) arrasto.hist.shift();
  render();
});

function soltar(cancelado) {
  if (!arrasto) return;
  const { idx, lado, moveu, hist, foto } = arrasto;
  arrasto = null;
  const f = folhas[idx];

  if (!cancelado && !moveu && foto) {
    animar(idx, lado > 0 ? 0 : 1);
    abrirZoom(foto);
    return;
  }

  let alvo;
  if (cancelado) {
    alvo = lado > 0 ? 0 : 1;
  } else if (!moveu) {
    alvo = lado > 0 ? 1 : 0;
  } else {
    const a = hist[0];
    const b = hist[hist.length - 1];
    const v = (b.x - a.x) / Math.max(1, b.t - a.t);
    if (lado > 0) alvo = f.p > 0.35 || v < -0.5 ? 1 : 0;
    else alvo = f.p < 0.65 || v > 0.5 ? 0 : 1;
  }
  animar(idx, alvo);
}

livro.addEventListener("pointerup", () => soltar(false));
livro.addEventListener("pointercancel", () => soltar(true));

document.addEventListener("keydown", (e) => {
  if (zoom) {
    if (e.key === "Escape") fecharZoom();
    return;
  }
  if (ocupado || arrasto) return;
  if (e.key === "ArrowRight" && atual < N) {
    interagiu = true;
    animar(atual, 1);
  } else if (e.key === "ArrowLeft" && atual > 0) {
    interagiu = true;
    animar(atual - 1, 0);
  }
});

function dica() {
  if (interagiu || ocupado || atual !== 0) return;
  livro.classList.add("animando");
  folhas[0].p = 0.08;
  render();
  setTimeout(() => {
    if (interagiu) return;
    folhas[0].p = 0;
    render();
  }, 650);
}
setInterval(dica, 4200);

let zoom = null;
const PAD_ZOOM = 14;

function posicionar(el, caixa, giro) {
  el.style.left = `${caixa.left}px`;
  el.style.top = `${caixa.top}px`;
  el.style.width = `${caixa.width}px`;
  el.style.height = `${caixa.height}px`;
  el.style.transform = `rotate(${giro})`;
}

function abrirZoom(foto) {
  if (zoom) return;
  const img = foto.querySelector("img");
  if (!img || !img.naturalWidth) return;

  const giro = foto.style.getPropertyValue("--giro") || "0deg";
  const origem = () => {
    const r = foto.getBoundingClientRect();
    const w = foto.offsetWidth;
    const h = foto.offsetHeight;
    return { left: r.left + r.width / 2 - w / 2, top: r.top + r.height / 2 - h / 2, width: w, height: h };
  };

  const fundo = document.createElement("div");
  fundo.className = "zoom";
  const caixa = document.createElement("div");
  caixa.className = "zoom__foto";
  const copia = document.createElement("img");
  copia.src = img.currentSrc || img.src;
  copia.alt = img.alt;
  copia.draggable = false;
  caixa.append(copia);
  fundo.append(caixa);
  document.body.append(fundo);

  const proporcao = img.naturalWidth / img.naturalHeight;
  const maxL = window.innerWidth * 0.92 - PAD_ZOOM;
  const maxA = window.innerHeight * 0.9 - PAD_ZOOM;
  const largura = Math.min(maxL, maxA * proporcao);
  const altura = largura / proporcao;
  const destino = {
    left: (window.innerWidth - (largura + PAD_ZOOM)) / 2,
    top: (window.innerHeight - (altura + PAD_ZOOM)) / 2,
    width: largura + PAD_ZOOM,
    height: altura + PAD_ZOOM
  };

  posicionar(caixa, origem(), giro);
  void caixa.offsetWidth;
  fundo.classList.add("aberto");
  posicionar(caixa, destino, "0deg");

  zoom = { fundo, caixa, origem, giro, aberturaEm: performance.now(), fechando: false };
  fundo.addEventListener("click", fecharZoom);
}

function fecharZoom() {
  if (!zoom || zoom.fechando) return;
  if (performance.now() - zoom.aberturaEm < 300) return;
  const z = zoom;
  z.fechando = true;
  z.fundo.classList.remove("aberto");
  posicionar(z.caixa, z.origem(), z.giro);
  setTimeout(() => {
    z.fundo.remove();
    zoom = null;
  }, 420);
}

render();