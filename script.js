/* =========================================================
   Portfólio do Tiago — comportamento
   1) utilidades
   2) fundo que reage ao mouse
   3) abertura: terminal digitando + nome em superposição
   4) esfera de Bloch interativa
   5) circuito de Bell que roda de verdade
   6) terminal (easter egg)
   7) menu ativo e seções aparecendo ao rolar
   8) artigos (lista em artigos.js)
   9) badges e certificado (lista em badges.js)
  10) o cofre do Ártico (filme congelado e a medição)
   ========================================================= */

/* ---------- 1) UTILIDADES ---------- */

// Avisa ao CSS que o JavaScript está ativo (usado nas animações de entrada).
document.documentElement.classList.add('js');

// Se a pessoa pediu ao sistema para reduzir animações, respeitamos.
const reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Lê uma cor definida no :root do CSS, para os canvas usarem as mesmas cores.
function corCSS(nome) {
  return getComputedStyle(document.documentElement).getPropertyValue(nome).trim();
}

// Converte "#7CF5C2" em "rgba(124, 245, 194, a)".
function rgba(hex, a) {
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

const espera = (ms) => new Promise((resolver) => setTimeout(resolver, ms));
const limitar = (x, min, max) => Math.min(max, Math.max(min, x));

const CORES = {
  a1: corCSS('--a1'),
  a2: corCSS('--a2'),
  fio: corCSS('--fio-claro'),
  forte: corCSS('--forte'),
  suave: corCSS('--suave'),
  apagado: corCSS('--apagado'),
};

document.getElementById('ano').textContent = new Date().getFullYear();

// Calcula o tempo de casa a partir de data-desde="AAAA-MM" (ex.: "2020-08")
document.querySelectorAll('[data-desde]').forEach((el) => {
  const [ano, mes] = el.dataset.desde.split('-').map(Number);
  const hoje = new Date();
  const meses = (hoje.getFullYear() - ano) * 12 + (hoje.getMonth() + 1 - mes);
  const anos = Math.floor(meses / 12);
  if (anos >= 1) el.textContent = ` · ${anos} ${anos === 1 ? 'ano' : 'anos'}`;
});


/* ---------- 2) FUNDO QUE REAGE AO MOUSE ----------
   Uma grade de pontos. Perto do mouse, os pontos são empurrados por
   um "pacote de onda": uma oscilação sin(k·r − ω·t) dentro de um
   envelope gaussiano. Cada clique solta uma onda circular que se espalha. */
(function fundo() {
  const canvas = document.getElementById('fundo');
  const ctx = canvas.getContext('2d');
  const ESPACO = 30;          // distância entre os pontos (px)
  const RAIO_MOUSE = 150;     // tamanho da região afetada pelo mouse
  const mouse = { x: -9999, y: -9999 };
  const ondas = [];           // ondas criadas pelos cliques
  let largura = 0, altura = 0;
  const excitados = [];       // pontos que vão ganhar brilho colorido

  function redimensionar() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    largura = window.innerWidth;
    altura = window.innerHeight;
    canvas.width = largura * dpr;
    canvas.height = altura * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function desenhar(t) {
    ctx.clearRect(0, 0, largura, altura);
    ctx.fillStyle = CORES.fio;
    excitados.length = 0;

    // Remove ondas que já perderam a força
    for (let i = ondas.length - 1; i >= 0; i--) {
      ondas[i].forca = 1 - (t - ondas[i].inicio) / 2600;
      if (ondas[i].forca <= 0) ondas.splice(i, 1);
    }

    for (let gx = ESPACO / 2; gx < largura; gx += ESPACO) {
      for (let gy = ESPACO / 2; gy < altura; gy += ESPACO) {
        let px = gx, py = gy, energia = 0;

        // Pacote de onda em volta do mouse
        const dx = gx - mouse.x, dy = gy - mouse.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < RAIO_MOUSE * 3) {
          const envelope = Math.exp(-(d * d) / (2 * RAIO_MOUSE * RAIO_MOUSE));
          const desloc = envelope * 8 * Math.sin(d * 0.06 - t * 0.005);
          px += (dx / d) * desloc;
          py += (dy / d) * desloc;
          energia += envelope;
        }

        // Ondas circulares dos cliques
        for (const o of ondas) {
          const ox = gx - o.x, oy = gy - o.y;
          const od = Math.hypot(ox, oy) || 1;
          const raio = (t - o.inicio) * 0.45;
          const frente = Math.exp(-((od - raio) ** 2) / (2 * 22 * 22)) * o.forca;
          px += (ox / od) * frente * 10;
          py += (oy / od) * frente * 10;
          energia += frente;
        }

        energia = Math.min(1, energia);
        ctx.globalAlpha = 0.35 + energia * 0.3;
        ctx.fillRect(px - 0.75, py - 0.75, 1.5, 1.5);
        if (energia > 0.08) excitados.push(px, py, energia);
      }
    }

    // Segunda passada: pontos "excitados" ganham a cor de destaque
    ctx.fillStyle = CORES.a1;
    for (let i = 0; i < excitados.length; i += 3) {
      const e = excitados[i + 2];
      const tam = 1.5 + e * 1.6;
      ctx.globalAlpha = e * 0.85;
      ctx.fillRect(excitados[i] - tam / 2, excitados[i + 1] - tam / 2, tam, tam);
    }
    ctx.globalAlpha = 1;
  }

  function loop(t) {
    desenhar(t);
    requestAnimationFrame(loop);
  }

  redimensionar();
  window.addEventListener('resize', () => {
    redimensionar();
    if (reduzMovimento) desenhar(0);
  });

  if (reduzMovimento) {
    desenhar(0); // só a grade parada
    return;
  }

  window.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  document.addEventListener('mouseleave', () => { mouse.x = -9999; mouse.y = -9999; });
  window.addEventListener('pointerdown', (e) => {
    ondas.push({ x: e.clientX, y: e.clientY, inicio: performance.now(), forca: 1 });
    if (ondas.length > 6) ondas.shift();
  });

  requestAnimationFrame(loop);
})();


/* ---------- 3) ABERTURA ----------
   O comando é digitado letra por letra enquanto o nome fica
   "em superposição", trocando entre símbolos. Quando o comando
   termina, cada letra colapsa no seu valor real. */
const nomeEl = document.getElementById('nome');
const PALAVRAS = nomeEl.textContent.trim().split(/\s+/);   // ex.: ['Tiago', 'Rodrigues']
const NOME = PALAVRAS.flatMap((p) => [...p]);              // só as letras, sem os espaços
const SIMBOLOS = 'ψφθαβℏ∂∑∫01⟩⟨√πΔΩλ';
let letras = [];
let emSuperposicao = false;

// Cada palavra vira um bloco que nunca se quebra no meio; entre as palavras fica
// um espaço comum, então o nome pula para a linha de baixo quando não cabe.
function montarNome() {
  nomeEl.textContent = '';
  letras = [];
  PALAVRAS.forEach((palavra, i) => {
    if (i > 0) nomeEl.appendChild(document.createTextNode(' '));
    const bloco = document.createElement('span');
    bloco.className = 'palavra';
    bloco.setAttribute('aria-hidden', 'true');
    [...palavra].forEach((ch) => {
      const s = document.createElement('span');
      s.textContent = ch;
      bloco.appendChild(s);
      letras.push(s);
    });
    nomeEl.appendChild(bloco);
  });
}

// Fixa a largura de cada letra para o nome não "tremer" durante o efeito.
function fixarLarguras() {
  letras.forEach((s, i) => {
    s.style.width = '';
    s.textContent = NOME[i];
    s.style.width = s.getBoundingClientRect().width + 'px';
  });
}

function superposicao(atrasoInicial) {
  if (emSuperposicao || reduzMovimento) return Promise.resolve();
  emSuperposicao = true;
  return new Promise((resolver) => {
    const inicio = performance.now();
    const passoLetra = letras.length > 8 ? 85 : 140;   // nomes longos colapsam mais rápido
    const colapsaEm = letras.map((_, i) => atrasoInicial + i * passoLetra);

    function passo() {
      const dt = performance.now() - inicio;
      let todasColapsaram = true;
      letras.forEach((s, i) => {
        if (dt < colapsaEm[i]) {
          todasColapsaram = false;
          s.textContent = SIMBOLOS[Math.floor(Math.random() * SIMBOLOS.length)];
          s.classList.add('instavel');
        } else {
          s.textContent = NOME[i];
          s.classList.remove('instavel');
        }
      });
      if (todasColapsaram) {
        emSuperposicao = false;
        resolver();
      } else {
        setTimeout(passo, 55);
      }
    }
    passo();
  });
}

(async function abertura() {
  const alvo = document.getElementById('digitando');
  const texto = alvo.dataset.texto;
  montarNome();
  await document.fonts.ready;
  fixarLarguras();

  if (reduzMovimento) {
    alvo.textContent = texto;
    return;
  }

  // O nome fica em superposição durante toda a digitação
  superposicao(texto.length * 70 + 250);
  for (const ch of texto) {
    alvo.textContent += ch;
    await espera(45 + Math.random() * 50);
  }

  // Passar o mouse no nome "prepara" a superposição de novo
  nomeEl.addEventListener('mouseenter', () => superposicao(300));
  window.addEventListener('resize', () => { if (!emSuperposicao) fixarLarguras(); });
})();


/* ---------- 4) ESFERA DE BLOCH INTERATIVA ----------
   Todo estado de um qubit, |ψ⟩ = cos(θ/2)|0⟩ + e^(iφ)·sen(θ/2)|1⟩,
   é um ponto na superfície de uma esfera de raio 1:
       x = sen θ · cos φ,   y = sen θ · sen φ,   z = cos θ
   Cada porta quântica de 1 qubit é uma ROTAÇÃO dessa esfera. */
(function bloch() {
  const canvas = document.getElementById('bloch');
  const ctx = canvas.getContext('2d');
  const saida = document.getElementById('bloch-saida');
  const p0Barra = document.getElementById('p0-barra');
  const p1Barra = document.getElementById('p1-barra');
  const p0Txt = document.getElementById('p0-txt');
  const p1Txt = document.getElementById('p1-txt');
  const avisoColapso = document.getElementById('bloch-colapso');

  // --- matemática de vetores 3D ---
  const ponto = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const vetorial = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
  const norma = (a) => Math.hypot(a.x, a.y, a.z);
  const deAngulos = (theta, phi) => ({
    x: Math.sin(theta) * Math.cos(phi),
    y: Math.sin(theta) * Math.sin(phi),
    z: Math.cos(theta),
  });

  // Fórmula de Rodrigues: gira o vetor p em torno do eixo n (unitário) por um ângulo a.
  function girar(p, n, a) {
    const c = Math.cos(a), s = Math.sin(a), k = ponto(n, p) * (1 - c);
    const nxp = vetorial(n, p);
    return {
      x: p.x * c + nxp.x * s + n.x * k,
      y: p.y * c + nxp.y * s + n.y * k,
      z: p.z * c + nxp.z * s + n.z * k,
    };
  }

  // Cada porta = (eixo de rotação, ângulo)
  const R = Math.SQRT1_2;
  const PORTAS = {
    H: { eixo: { x: R, y: 0, z: R }, angulo: Math.PI },
    X: { eixo: { x: 1, y: 0, z: 0 }, angulo: Math.PI },
    Y: { eixo: { x: 0, y: 1, z: 0 }, angulo: Math.PI },
    Z: { eixo: { x: 0, y: 0, z: 1 }, angulo: Math.PI },
    S: { eixo: { x: 0, y: 0, z: 1 }, angulo: Math.PI / 2 },
    T: { eixo: { x: 0, y: 0, z: 1 }, angulo: Math.PI / 4 },
  };

  // --- estado ---
  let v = deAngulos(Math.PI / 4, Math.PI / 4);  // estado inicial
  let animacao = null;                           // rotação em andamento
  let rastro = [];                               // caminho deixado pela ponta do vetor
  const historico = [];                          // últimas portas aplicadas
  const vista = { giro: -0.6, inclinacao: 0.38 };
  let arrastando = false, ultimo = null, visivel = true;
  let tamanho = 290, centro = 145, raio = 104;

  function redimensionar() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    tamanho = canvas.clientWidth || 290;
    canvas.width = tamanho * dpr;
    canvas.height = tamanho * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    centro = tamanho / 2;
    raio = tamanho * 0.36;
  }

  // Projeta um ponto 3D na tela, levando em conta como a esfera está girada.
  function projetar(p) {
    const cg = Math.cos(vista.giro), sg = Math.sin(vista.giro);
    const ci = Math.cos(vista.inclinacao), si = Math.sin(vista.inclinacao);
    const x1 = p.x * cg - p.y * sg;
    const y1 = p.x * sg + p.y * cg;
    const cima = p.z * ci - x1 * si;
    return {
      x: centro + raio * y1,
      y: centro - raio * cima,
      prof: x1 * ci + p.z * si,   // > 0: na frente; < 0: atrás
    };
  }

  // Desenha uma curva fechada; a parte de trás fica mais apagada.
  function curva(f, cor) {
    ctx.strokeStyle = cor;
    ctx.lineWidth = 1;
    let ant = projetar(f(0));
    for (let i = 1; i <= 96; i++) {
      const atual = projetar(f((i / 96) * 2 * Math.PI));
      ctx.globalAlpha = (ant.prof + atual.prof) / 2 >= 0 ? 0.85 : 0.25;
      ctx.beginPath();
      ctx.moveTo(ant.x, ant.y);
      ctx.lineTo(atual.x, atual.y);
      ctx.stroke();
      ant = atual;
    }
    ctx.globalAlpha = 1;
  }

  function rotulo(p, texto, cor) {
    const q = projetar({ x: p.x * 1.22, y: p.y * 1.22, z: p.z * 1.22 });
    ctx.globalAlpha = q.prof >= -0.2 ? 1 : 0.45;
    ctx.fillStyle = cor;
    ctx.fillText(texto, q.x, q.y);
    ctx.globalAlpha = 1;
  }

  function desenhar() {
    ctx.clearRect(0, 0, tamanho, tamanho);

    // Corpo da esfera, com um brilho suave
    const brilho = ctx.createRadialGradient(centro - raio * 0.4, centro - raio * 0.5, raio * 0.1, centro, centro, raio);
    brilho.addColorStop(0, rgba(CORES.a1, 0.10));
    brilho.addColorStop(1, rgba(CORES.a1, 0.0));
    ctx.fillStyle = brilho;
    ctx.beginPath();
    ctx.arc(centro, centro, raio, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = CORES.fio;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Equador e dois meridianos
    curva((t) => ({ x: Math.cos(t), y: Math.sin(t), z: 0 }), CORES.fio);
    curva((t) => ({ x: Math.cos(t), y: 0, z: Math.sin(t) }), CORES.fio);
    curva((t) => ({ x: 0, y: Math.cos(t), z: Math.sin(t) }), CORES.fio);

    // Eixos x, y, z
    ctx.setLineDash([3, 4]);
    for (const e of [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }]) {
      const a = projetar({ x: -e.x, y: -e.y, z: -e.z }), b = projetar(e);
      ctx.strokeStyle = CORES.apagado;
      ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Nomes dos estados nos polos e no equador
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    rotulo({ x: 0, y: 0, z: 1 }, '|0⟩', CORES.suave);
    rotulo({ x: 0, y: 0, z: -1 }, '|1⟩', CORES.suave);
    rotulo({ x: 1, y: 0, z: 0 }, '|+⟩', CORES.apagado);
    rotulo({ x: -1, y: 0, z: 0 }, '|−⟩', CORES.apagado);
    rotulo({ x: 0, y: 1, z: 0 }, '|+i⟩', CORES.apagado);
    rotulo({ x: 0, y: -1, z: 0 }, '|−i⟩', CORES.apagado);

    // Rastro da ponta do vetor durante as rotações
    for (let i = 1; i < rastro.length; i++) {
      const a = projetar(rastro[i - 1]), b = projetar(rastro[i]);
      ctx.strokeStyle = CORES.a2;
      ctx.globalAlpha = (i / rastro.length) * 0.8;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Projeção do vetor no plano do equador (linhas tracejadas)
    const c = projetar({ x: 0, y: 0, z: 0 });
    const ponta = projetar(v);
    const sombra = projetar({ x: v.x, y: v.y, z: 0 });
    ctx.setLineDash([2, 4]);
    ctx.strokeStyle = CORES.suave;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y); ctx.lineTo(sombra.x, sombra.y); ctx.lineTo(ponta.x, ponta.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // O vetor de estado |ψ⟩
    ctx.globalAlpha = ponta.prof >= 0 ? 1 : 0.65;
    ctx.strokeStyle = CORES.a1;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.shadowColor = CORES.a1;
    ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(ponta.x, ponta.y); ctx.stroke();
    ctx.fillStyle = CORES.a1;
    ctx.beginPath(); ctx.arc(ponta.x, ponta.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = CORES.forte;
    ctx.beginPath(); ctx.arc(c.x, c.y, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.font = '13px "JetBrains Mono", monospace';
    ctx.fillStyle = CORES.a1;
    ctx.fillText('|ψ⟩', ponta.x + 18, ponta.y - 12);
    ctx.globalAlpha = 1;
  }

  // Mostra θ, φ, as amplitudes e as probabilidades
  function atualizarTexto() {
    const fmt = (n, casas = 3) => (Math.abs(n) < 5e-4 ? 0 : n).toFixed(casas);
    const graus = (r) => (r * 180 / Math.PI).toFixed(1) + '°';
    const theta = Math.acos(limitar(v.z, -1, 1));
    let phi = Math.atan2(v.y, v.x);
    if (phi < 0) phi += 2 * Math.PI;
    if (Math.sin(theta) < 1e-3) phi = 0;   // nos polos a fase não importa
    const alfa = Math.cos(theta / 2);
    const beta = Math.sin(theta / 2);
    const p0 = alfa * alfa, p1 = 1 - p0;

    saida.innerHTML =
`<span class="p">&gt;&gt;&gt;</span> θ = <span class="v">${fmt(theta)}</span> <span class="p"># ${graus(theta)}</span>
<span class="p">&gt;&gt;&gt;</span> φ = <span class="v">${fmt(phi)}</span> <span class="p"># ${graus(phi)}</span>
<span class="p">&gt;&gt;&gt;</span> α = <span class="v">${fmt(alfa)}</span>
<span class="p">&gt;&gt;&gt;</span> β = <span class="v">${fmt(beta)}</span>·e<sup>i·${fmt(phi, 2)}</sup>
<span class="p"># portas: ${historico.length ? historico.join(' → ') : '—'}</span>`;

    p0Barra.style.width = (p0 * 100) + '%';
    p1Barra.style.width = (p1 * 100) + '%';
    p0Txt.textContent = fmt(p0);
    p1Txt.textContent = fmt(p1);
  }

  function terminarAnimacao() {
    if (animacao) { v = animacao.fim; animacao = null; }
  }

  function rotacionar(eixo, angulo, nomePorta) {
    terminarAnimacao();
    historico.push(nomePorta);
    if (historico.length > 7) historico.shift();
    const fim = girar(v, eixo, angulo);
    if (reduzMovimento || angulo < 1e-6) {
      v = fim;
      atualizarTexto();
      return;
    }
    rastro = [];
    animacao = { de: v, eixo, angulo, fim, inicio: performance.now(), duracao: 750 };
  }

  // Gira o vetor pelo menor caminho até um ponto alvo (usado em medir e reset)
  function irPara(alvo, nomePorta) {
    terminarAnimacao();
    const eixo = vetorial(v, alvo);
    const n = norma(eixo);
    const angulo = Math.acos(limitar(ponto(v, alvo), -1, 1));
    const eixoUnit = n < 1e-6 ? { x: 1, y: 0, z: 0 } : { x: eixo.x / n, y: eixo.y / n, z: eixo.z / n };
    rotacionar(eixoUnit, angulo, nomePorta);
  }

  // Medir: com probabilidade P(0) = cos²(θ/2) o estado colapsa em |0⟩; senão em |1⟩.
  function medir() {
    terminarAnimacao();
    const p0 = (1 + v.z) / 2;
    const resultado = Math.random() < p0 ? 0 : 1;
    irPara({ x: 0, y: 0, z: resultado === 0 ? 1 : -1 }, `M=${resultado}`);
    avisoColapso.textContent = `medição: colapsou em |${resultado}⟩  (a chance era ${(resultado === 0 ? p0 : 1 - p0).toFixed(3)})`;
    avisoColapso.classList.add('mostrar');
    clearTimeout(medir.timer);
    medir.timer = setTimeout(() => avisoColapso.classList.remove('mostrar'), 3200);
  }

  function quadro(agora) {
    if (animacao) {
      const k = Math.min(1, (agora - animacao.inicio) / animacao.duracao);
      const suave = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;   // ease-in-out
      v = girar(animacao.de, animacao.eixo, animacao.angulo * suave);
      rastro.push({ ...v });
      if (k >= 1) { v = animacao.fim; animacao = null; }
      atualizarTexto();
    } else if (rastro.length) {
      rastro.shift();   // o rastro some aos poucos
    }
    if (rastro.length > 90) rastro.shift();
    if (!arrastando && !reduzMovimento) vista.giro += 0.0025;
    if (visivel) desenhar();
    requestAnimationFrame(quadro);
  }

  // --- controles ---
  document.querySelectorAll('[data-porta]').forEach((botao) => {
    botao.addEventListener('click', () => {
      const p = PORTAS[botao.dataset.porta];
      rotacionar(p.eixo, p.angulo, botao.dataset.porta);
    });
  });
  document.getElementById('btn-medir').addEventListener('click', medir);
  document.getElementById('btn-reset').addEventListener('click', () => {
    historico.length = 0;
    irPara({ x: 0, y: 0, z: 1 }, 'reset');
    historico.length = 0;
  });

  // Arrastar para girar a esfera
  canvas.addEventListener('pointerdown', (e) => {
    arrastando = true;
    ultimo = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!arrastando) return;
    vista.giro -= (e.clientX - ultimo.x) * 0.01;
    vista.inclinacao = limitar(vista.inclinacao + (e.clientY - ultimo.y) * 0.01, -1.3, 1.3);
    ultimo = { x: e.clientX, y: e.clientY };
  });
  const soltar = () => { arrastando = false; };
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);

  // Setas do teclado também giram (acessibilidade)
  canvas.addEventListener('keydown', (e) => {
    const passos = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] };
    if (!passos[e.key]) return;
    e.preventDefault();
    vista.giro += passos[e.key][0];
    vista.inclinacao = limitar(vista.inclinacao + passos[e.key][1], -1.3, 1.3);
  });

  // Só desenha quando a esfera está na tela (economiza bateria)
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(canvas);

  redimensionar();
  window.addEventListener('resize', redimensionar);
  document.fonts.ready.then(desenhar);
  atualizarTexto();
  requestAnimationFrame(quadro);
})();


/* ---------- 5) CIRCUITO DE BELL ----------
   Depois de H e CNOT, o estado é (|00⟩ + |11⟩)/√2.
   Cada "shot" mede os dois qubits: sai 00 ou 11, com 50% de chance cada.
   O ruído opcional inverte cada bit medido com 2% de chance,
   imitando os erros de leitura de um computador quântico real. */
let rodarBell = () => {};

(function bell() {
  const circuito = document.getElementById('circuito');
  const botao = document.getElementById('rodar');
  const seletor = document.getElementById('shots');
  const ruido = document.getElementById('ruido');
  const saida = document.getElementById('bell-saida');
  const barras = {};
  document.querySelectorAll('.barra').forEach((b) => {
    barras[b.dataset.k] = { coluna: b.querySelector('.coluna'), valor: b.querySelector('.valor') };
  });
  let rodando = false;

  async function rodar() {
    if (rodando) return;
    rodando = true;
    botao.disabled = true;
    botao.textContent = '$ rodando…';

    // Reinicia a animação do pulso percorrendo o circuito
    circuito.classList.remove('rodando');
    void circuito.offsetWidth;   // força o navegador a "perceber" a remoção
    circuito.classList.add('rodando');
    await espera(reduzMovimento ? 0 : 1300);

    const shots = Number(seletor.value);
    const p = ruido.checked ? 0.02 : 0;
    const contagem = { '00': 0, '01': 0, '10': 0, '11': 0 };
    const amostras = [];

    for (let i = 0; i < shots; i++) {
      const bit = Math.random() < 0.5 ? 0 : 1;   // o resultado "compartilhado" do par emaranhado
      let q0 = bit, q1 = bit;
      if (p) {
        if (Math.random() < p) q0 ^= 1;
        if (Math.random() < p) q1 ^= 1;
      }
      const chave = `${q0}${q1}`;
      contagem[chave]++;
      if (amostras.length < 30) amostras.push(chave);
    }

    const maior = Math.max(...Object.values(contagem));
    for (const k in contagem) {
      barras[k].coluna.style.height = (contagem[k] / maior) * 82 + '%';
      barras[k].valor.textContent = contagem[k];
    }

    const concordancia = ((contagem['00'] + contagem['11']) / shots * 100).toFixed(1);
    // Ordem fixa: o JavaScript poria '10' e '11' antes de '00' (chaves que parecem números vêm primeiro)
    const dicionario = ['00', '01', '10', '11']
      .filter((k) => contagem[k] > 0)
      .map((k) => `'${k}': ${contagem[k]}`)
      .join(', ');

    saida.innerHTML =
`<span class="m">→ {${dicionario}}</span>
<span class="p"># q₀ e q₁ concordaram em ${concordancia}% das medições</span>
<span class="p"># primeiros shots: ${amostras.join(' ')} …</span>`;

    botao.disabled = false;
    botao.textContent = '$ rodar de novo';
    rodando = false;
  }

  botao.addEventListener('click', rodar);
  rodarBell = rodar;
})();


/* ---------- 6) TERMINAL (easter egg) ---------- */
(function terminal() {
  const saida = document.getElementById('term-saida');
  const form = document.getElementById('term-form');
  const entrada = document.getElementById('term-entrada');
  const historico = [];
  let posicao = 0;

  function escrever(texto, classe) {
    const linha = document.createElement('div');
    if (classe) linha.className = classe;
    linha.textContent = texto;   // textContent: nunca interpreta HTML digitado
    saida.appendChild(linha);
    saida.scrollTop = saida.scrollHeight;
  }

  const SECOES = { pesquisa: 'pesquisa', atalhos: 'pesquisa', inicio: 'inicio', sobre: 'inicio', bell: 'bell', projetos: 'projetos', certificacoes: 'certificacoes', certificados: 'certificacoes', mainframe: 'certificacoes', estudos: 'estudos', formacao: 'estudos', artigos: 'artigos', terminal: 'terminal', contato: 'contato' };

  const ARQUIVOS = {
    'bloch.py':
`import numpy as np

def vetor_de_bloch(psi):
    a, b = psi
    x = 2 * np.real(np.conj(a) * b)
    y = 2 * np.imag(np.conj(a) * b)
    z = abs(a)**2 - abs(b)**2
    return x, y, z`,
    'bell.qasm':
`OPENQASM 2.0;
include "qelib1.inc";
qreg q[2];
creg c[2];
h q[0];
cx q[0], q[1];
measure q -> c;`,
  };

  const COMANDOS = {
    help() {
      escrever(
`comandos disponíveis:
  whoami          quem sou eu
  ls              lista as seções e arquivos
  cd <seção>      vai até uma seção (ex.: cd projetos)
  cat <arquivo>   mostra um arquivo (bloch.py, bell.qasm)
  pesquisa        a pesquisa em andamento: Atalhos no Espaço-Tempo
  projetos        lista os projetos em destaque
  certificados    badges e certificado (--todos inclui os em andamento)
  formacao        mostra a formação acadêmica
  artigos         lista os artigos publicados
  contato         e-mail e links
  github          abre o GitHub do Tiago
  linkedin        abre o LinkedIn do Tiago
  qubit           prepara |+⟩ e mede
  bell            roda o circuito de Bell
  gato            o experimento mental mais famoso
  artico          mede o código do Tiago congelado no Ártico
  date            data e hora
  echo <texto>    repete o texto
  clear           limpa a tela`);
    },
    whoami() {
      escrever('Tiago: Junior Support Operator em mainframe na CSU Digital desde 2020, desenvolvedor de sistemas por formação e futuro físico (graduação em Física a partir de 2027).', 'ok');
    },
    ls() {
      escrever('inicio/  bell/  projetos/  mainframe/  estudos/  artigos/  contato/  bloch.py  bell.qasm');
    },
    cd(args) {
      const destino = SECOES[(args[0] || '').replace(/[./]/g, '')];
      if (!destino) return escrever(`cd: seção não encontrada: ${args[0] || ''}`, 'erro');
      escrever(`→ /${destino}`, 'ok');
      document.getElementById(destino).scrollIntoView({ behavior: reduzMovimento ? 'auto' : 'smooth' });
    },
    cat(args) {
      const arquivo = ARQUIVOS[args[0]];
      if (!arquivo) return escrever(`cat: ${args[0] || '?'}: arquivo não encontrado`, 'erro');
      escrever(arquivo);
    },
    projetos() {
      escrever(
`Atalhos-no-Espaco-Tempo/        ● pesquisa em andamento: warp drives e buracos de minhoca (digite pesquisa)
Simulador_de_portas_quanticas/  ★ Qubit Lab: jogo de portas quânticas, 100 fases, simulador em NumPy
meu_universo_cientifico/   emaranhamento, decoerência, três corpos, Manim…
criptografia_de_cesar/     cifra clássica em Python
Python_Cheat_Sheet/        referência de Python para ciência computacional`);
      escrever('digite github para ver todos os repositórios', 'ok');
    },
    pesquisa() {
      escrever('Atalhos no Espaço-Tempo · estudo de 6 anos (dez/2026 – nov/2032)', 'ok');
      escrever(
`warp drives, buracos de minhoca atravessáveis, condições de energia e causalidade
na Relatividade Geral, com os resultados reproduzidos em Python.

  [●] ano 1  fundamentos                  ← agora
  [ ] ano 2  relatividade geral
  [ ] ano 3  condições de energia e causalidade
  [ ] ano 4  energia negativa quântica
  [ ] ano 5  fronteira e relatividade numérica
  [ ] ano 6  monografia

primeira simulação: buraco de minhoca de Morris & Thorne (1988)`);
      escrever('digite cd pesquisa para ver na página', 'ok');
    },
    certificados(args) {
      // "certificados --todos" mostra também os badges em andamento
      const todos = args.includes('--todos') || args.includes('-a');
      const prog = resumoPrograma();
      escrever(`${PROGRAMA.nome} · ${PROGRAMA.trilha}`, 'ok');
      escrever(`progresso: ${prog.feitos}/${prog.total} badges (${prog.pct}%) · certificado: ${statusCertificado()}`, 'med');
      grupos().forEach((g) => {
        const itens = g.badges.filter((b) => todos || b.concluido);
        const feitos = g.badges.filter((b) => b.concluido).length;
        escrever(`\n${g.nome} (${feitos}/${g.badges.length})`);
        itens.forEach((b) => escrever(`  ${b.concluido ? '[✓]' : '[ψ]'} ${b.nome} · ${b.emissor}${b.concluido && b.data ? ' · ' + formatarData(b.data) : ''}${b.validade ? ' (válido até ' + formatarData(b.validade) + ')' : ''}`));
        const faltam = g.badges.length - feitos;
        if (!todos && faltam > 0) escrever(`  [ψ] + ${faltam} em andamento`, 'med');
      });
      escrever(todos ? 'digite cd mainframe para ver na página' : 'digite certificados --todos para ver também os em andamento', 'ok');
    },
    github() {
      escrever('abrindo github.com/TiagoRodriguesskt …', 'ok');
      window.open('https://github.com/TiagoRodriguesskt', '_blank', 'noopener');
    },
    formacao() {
      escrever(
`[✓] Técnico em Desenvolvimento de Sistemas
[✓] Tecnólogo em Análise e Desenvolvimento de Sistemas
[✓] Pós-graduação em Engenharia de Software`);
      escrever('[ψ] Graduação em Física: início em 2027', 'med');
    },
    artigos() {
      if (listaArtigos.length === 0) {
        escrever('total 0 · nenhum artigo publicado ainda. O primeiro sai em breve!', 'med');
        return;
      }
      listaArtigos.forEach((a) => escrever(`${formatarData(a.data).padEnd(9)} ${a.titulo}  (${a.onde || 'link'})`));
      escrever('digite cd artigos para ver os cartões', 'ok');
    },
    contato() {
      escrever(
`e-mail    tiagorodriguesskt@gmail.com
github    github.com/TiagoRodriguesskt
linkedin  linkedin.com/in/tiago-rodrigues-0b5417124`);
    },
    linkedin() {
      escrever('abrindo o LinkedIn do Tiago …', 'ok');
      window.open('https://www.linkedin.com/in/tiago-rodrigues-0b5417124/', '_blank', 'noopener');
    },
    async qubit() {
      escrever('preparando |+⟩ = (|0⟩ + |1⟩)/√2 …');
      await espera(600);
      escrever(`medição: |${Math.random() < 0.5 ? 0 : 1}⟩`, 'med');
    },
    bell() {
      escrever('rodando o circuito de Bell…', 'ok');
      document.getElementById('bell').scrollIntoView({ behavior: reduzMovimento ? 'auto' : 'smooth' });
      setTimeout(rodarBell, reduzMovimento ? 0 : 600);
    },
    gato() {
      const vivo = Math.random() < 0.5;
      escrever('abrindo a caixa…');
      setTimeout(() => escrever(vivo ? 'o gato está vivo. ufa.' : 'o gato… estava só dormindo. ufa.', 'med'), 700);
    },
    artico() {
      escrever('$ cd /svalbard/arctic-world-archive', 'ok');
      escrever('2 fev 2020: o GitHub tira uma "foto" de todo o código aberto ativo.');
      escrever('jul 2020: o filme chega ao cofre, para durar ~1000 anos. Código do Tiago está nele.');
      escrever('o repositório não está mais acessível; o conteúdo segue em superposição.  ❄  medindo…', 'med');
      document.getElementById('artico').scrollIntoView({ behavior: reduzMovimento ? 'auto' : 'smooth', block: 'center' });
      setTimeout(() => { if (typeof medirArtico === 'function') medirArtico(); }, reduzMovimento ? 0 : 700);
    },
    svalbard() { COMANDOS.artico(); },
    date() {
      escrever(new Date().toLocaleString('pt-BR'));
    },
    echo(args) {
      escrever(args.join(' '));
    },
    sudo() {
      escrever('permissão negada: nem o observador tem esse poder.', 'erro');
    },
    clear() {
      saida.textContent = '';
    },
  };

  escrever('Bem-vindo ao terminal do Tiago. Digite help para ver os comandos.', 'ok');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bruto = entrada.value.trim();
    entrada.value = '';
    if (!bruto) return;
    historico.push(bruto);
    posicao = historico.length;
    escrever(`tiago@qubit:~$ ${bruto}`, 'cmd');
    const [nome, ...args] = bruto.split(/\s+/);
    const comando = COMANDOS[nome.toLowerCase()];
    if (comando) comando(args);
    else escrever(`comando não encontrado: ${nome}. Digite help.`, 'erro');
  });

  // Setas ↑ e ↓ navegam pelos comandos anteriores, como num terminal de verdade
  entrada.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && posicao > 0) {
      posicao--;
      entrada.value = historico[posicao];
      e.preventDefault();
    } else if (e.key === 'ArrowDown') {
      posicao = Math.min(historico.length, posicao + 1);
      entrada.value = historico[posicao] || '';
      e.preventDefault();
    }
  });
})();


/* ---------- 8) ARTIGOS ----------
   Lê a lista ARTIGOS (do arquivo artigos.js) e monta um cartão para cada
   artigo, do mais novo para o mais antigo. Com a lista vazia, mostra um
   aviso de "em breve". Fica antes do bloco 7 para os cartões já existirem
   quando a navegação começar a observar a página. */
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

// Lista de artigos válidos, já ordenada. Usada pela seção e pelo terminal.
const listaArtigos = (typeof ARTIGOS !== 'undefined' && Array.isArray(ARTIGOS) ? ARTIGOS : [])
  .filter((a) => a && a.titulo && /^https:\/\//.test(a.link || ''))   // só links https
  .sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')));

// "2027-03" vira "mar 2027"
function formatarData(data) {
  const [ano, mes] = String(data || '').split('-');
  return MESES[Number(mes) - 1] ? `${MESES[Number(mes) - 1]} ${ano}` : (ano || '');
}

(function artigos() {
  const lista = document.getElementById('lista-artigos');

  // Link do perfil acadêmico no fim da seção (só se estiver preenchido e for https)
  const perfil = typeof PERFIL_ACADEMICO !== 'undefined' ? PERFIL_ACADEMICO : null;
  if (perfil && /^https:\/\//.test(perfil.link || '')) {
    const caixa = document.getElementById('perfil-academico');
    const link = document.createElement('a');
    link.href = perfil.link;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = `$ open perfil  →  todos os artigos no ${perfil.nome || 'perfil acadêmico'} ↗`;
    caixa.appendChild(link);
    caixa.hidden = false;
  }

  // Atalho para criar um elemento com classe e texto
  // (textContent: o conteúdo nunca é interpretado como HTML)
  function criar(tag, classe, texto) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto) el.textContent = texto;
    return el;
  }

  if (listaArtigos.length === 0) {
    const vazio = criar('div', 'janela artigos-vazio');
    const barra = criar('div', 'janela-barra');
    const bolinhas = criar('div', 'bolinhas');
    bolinhas.setAttribute('aria-hidden', 'true');
    bolinhas.append(criar('span'), criar('span'), criar('span'));
    barra.append(bolinhas, criar('span', '', 'artigos/ — vazio'));

    const corpo = criar('pre', 'artigos-vazio-corpo');
    corpo.append(
      criar('span', 'p', '$ '), 'ls -la artigos/\n',
      'total 0\n\n',
      criar('span', 'm', '# primeiro artigo em breve'), '\n',
      criar('span', 'p', '# temas: computação quântica · física computacional · simulação em Python'),
      criar('span', 'cursor-bloco')
    );
    vazio.append(barra, corpo);
    lista.appendChild(vazio);
    return;
  }

  listaArtigos.forEach((a, i) => {
    const onde = a.onde || 'link externo';
    const cartao = criar('a', 'artigo');
    cartao.href = a.link;
    cartao.target = '_blank';
    cartao.rel = 'noopener';

    const numero = criar('span', 'artigo-num', String(listaArtigos.length - i).padStart(2, '0'));
    numero.setAttribute('aria-hidden', 'true');

    // Se o link for um DOI (doi.org/...), mostra o identificador no cartão
    const doi = (a.link.match(/doi\.org\/(.+)$/) || [])[1];
    const meta = [formatarData(a.data), onde, doi ? `DOI ${decodeURIComponent(doi)}` : '']
      .filter(Boolean).join(' · ');

    const corpo = criar('div', 'artigo-corpo');
    corpo.append(
      criar('span', 'artigo-meta', meta),
      criar('h3', '', a.titulo)
    );
    if (a.resumo) corpo.append(criar('p', '', a.resumo));
    if (Array.isArray(a.tags) && a.tags.length) corpo.append(criar('div', 'tags', a.tags.join(' · ')));
    corpo.append(criar('span', 'artigo-link', `ler no ${onde} ↗`));

    cartao.append(numero, corpo);
    lista.appendChild(cartao);
  });
})();


/* ---------- 9) BADGES E CERTIFICADO ----------
   Lê PROGRAMA, GRUPOS e BADGES (do arquivo badges.js) e monta a parte de
   badges da seção Mainframe: a barra de progresso do programa, o cartão
   do certificado final, os filtros e um grupo de cartões por categoria.
   Os badges concluídos viram links para o Credly; os em andamento ficam
   tracejados, com um ψ no lugar da imagem. Também fica antes do bloco 7. */

// Lista de badges válidos. Um badge só conta como concluído se tiver link https.
const listaBadges = (typeof BADGES !== 'undefined' && Array.isArray(BADGES) ? BADGES : [])
  .filter((b) => b && b.nome && b.grupo)
  .map((b) => ({ ...b, concluido: b.status === 'concluido' && /^https:\/\//.test(b.link || '') }));

// Os grupos com os seus badges: concluídos primeiro (mais novos antes), depois os em andamento
function grupos() {
  const lista = typeof GRUPOS !== 'undefined' && Array.isArray(GRUPOS) ? GRUPOS : [];
  return lista.map((g) => ({
    ...g,
    badges: listaBadges
      .filter((b) => b.grupo === g.id)
      .sort((a, b) => (b.concluido - a.concluido) || String(b.data || '').localeCompare(String(a.data || ''))),
  })).filter((g) => g.badges.length > 0);
}

// Quantos badges do programa (grupos com programa: true) já foram concluídos
function resumoPrograma() {
  const doPrograma = grupos().filter((g) => g.programa).flatMap((g) => g.badges);
  const feitos = doPrograma.filter((b) => b.concluido).length;
  const total = doPrograma.length;
  return { feitos, total, pct: total ? Math.round((feitos / total) * 100) : 0 };
}

function statusCertificado() {
  const c = typeof PROGRAMA !== 'undefined' && PROGRAMA.certificado;
  if (c && c.status === 'concluido') return `concluído${c.data ? ' em ' + formatarData(c.data) : ''}`;
  return `em andamento, previsto para ${formatarData(typeof PROGRAMA !== 'undefined' ? PROGRAMA.previsao : '')}`;
}

const NIVEIS = { fundamental: 'fundamental', intermediario: 'intermediário', avancado: 'avançado', certificado: 'certificado profissional' };

(function badges() {
  const caixa = document.getElementById('badges');
  if (!caixa || typeof PROGRAMA === 'undefined') return;

  function criar(tag, classe, texto) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto) el.textContent = texto;
    return el;
  }

  // Barra de progresso e texto do cartão do programa
  const prog = resumoPrograma();
  const barra = document.getElementById('progresso-barra');
  if (barra) barra.style.setProperty('--p', prog.pct + '%');
  const texto = document.getElementById('progresso-texto');
  if (texto) texto.textContent = `${prog.feitos} de ${prog.total} badges do programa · ${prog.pct}% concluído`;

  // Certificado final
  const cert = PROGRAMA.certificado || {};
  const cartaoCert = document.getElementById('certificado-final');
  const previsao = document.getElementById('certificado-previsao');
  if (cartaoCert && cert.status === 'concluido') {
    cartaoCert.classList.add('concluido');
    cartaoCert.querySelector('.cf-estado').textContent = '|1⟩';
    cartaoCert.querySelector('.cf-topo').textContent = '● concluído · certificado final';
    previsao.textContent = cert.data ? `recebido em ${formatarData(cert.data)}` : 'recebido';
    if (/^https:\/\//.test(cert.link || '')) {
      const link = criar('a', '', ' · ver certificado ↗');
      link.href = cert.link;
      link.target = '_blank';
      link.rel = 'noopener';
      previsao.append(link);
    }
  } else if (previsao) {
    previsao.textContent = `previsto para ${formatarData(PROGRAMA.previsao)} · estado: superposição até lá`;
  }

  // Um cartão para cada badge
  function cartaoBadge(b) {
    const nivel = NIVEIS[b.nivel] || '';
    let el;
    if (b.concluido) {
      el = criar('a', 'cert');
      el.href = b.link;
      el.target = '_blank';
      el.rel = 'noopener';
      const img = criar('img');
      img.src = /^https:\/\//.test(b.img || '') ? b.img : 'img/icone-192.png';
      img.alt = '';
      img.width = 52;
      img.height = 52;
      img.loading = 'lazy';
      el.append(img);
    } else {
      el = criar('div', 'cert pendente');
      const psi = criar('span', 'cert-psi', 'ψ');
      psi.setAttribute('aria-hidden', 'true');
      el.append(psi);
    }
    let info = [b.emissor, nivel].filter(Boolean).join(' · ');
    if (b.concluido && b.data) info += ` · ${formatarData(b.data)}`;
    if (b.validade) info += ` · válido até ${formatarData(b.validade)}`;
    const corpo = criar('span', 'cert-texto');
    corpo.append(criar('span', 'cert-nome', b.nome), criar('span', 'cert-info', info));
    if (!b.concluido) corpo.append(criar('span', 'cert-info m', '● em andamento'));
    el.append(corpo);
    el.dataset.status = b.concluido ? 'concluido' : 'andamento';
    return el;
  }

  // Um bloco para cada grupo
  const blocos = grupos().map((g) => {
    const feitos = g.badges.filter((b) => b.concluido).length;
    const bloco = criar('div', 'grupo-badges' + (g.programa ? '' : ' fora'));
    const cabeca = criar('div', 'grupo-cabeca');
    cabeca.append(
      criar('h3', '', g.nome),
      criar('span', 'grupo-conta', g.programa ? `${feitos}/${g.badges.length} concluídos` : `${feitos} badges`),
      criar('span', 'grupo-desc', `# ${g.descricao || ''}`)
    );
    const grade = criar('div', 'certs-lista');
    g.badges.forEach((b) => grade.append(cartaoBadge(b)));
    bloco.append(cabeca, grade);
    caixa.append(bloco);
    return bloco;
  });

  // Filtros: mostram só os cartões com aquele status e escondem grupos vazios
  const cartoes = [...caixa.querySelectorAll('.cert')];
  const contar = (st) => cartoes.filter((c) => !st || c.dataset.status === st).length;
  const filtros = document.getElementById('badges-filtros');
  const opcoes = [['', 'todos'], ['concluido', 'concluídos'], ['andamento', 'em andamento']];
  const botoes = opcoes.map(([st, rotulo]) => {
    const botao = criar('button', 'filtro', rotulo + ' ');
    botao.type = 'button';
    botao.append(criar('span', 'n', `(${contar(st)})`));
    botao.setAttribute('aria-pressed', st === '' ? 'true' : 'false');
    botao.addEventListener('click', () => {
      botoes.forEach((x) => x.setAttribute('aria-pressed', String(x === botao)));
      cartoes.forEach((c) => { c.hidden = st !== '' && c.dataset.status !== st; });
      blocos.forEach((bl) => { bl.hidden = !bl.querySelector('.cert:not([hidden])'); });
    });
    return botao;
  });
  filtros.append(...botoes);
  filtros.hidden = false;
})();

/* ---------- 10) O COFRE DO ÁRTICO ----------
   Desenha, no canvas do cartão "Algum código meu está congelado no Ártico",
   um rolo de filme como o piqlFilm do cofre de Svalbard: cada quadro é uma
   grade de pontos (os dados gravados), passando devagar, com neve caindo.
   O botão "medir o estado" (e o comando artico do terminal) faz a "medição":
   o filme acelera, os quadros piscam e o resultado aparece. Como ninguém
   sabe qual repositório foi para o cofre, o resultado é sempre honesto:
   o estado continua desconhecido. Também fica antes do bloco 7. */

let medirArtico = null;

(function cofreArtico() {
  const tela = document.getElementById('artico-filme');
  const botao = document.getElementById('artico-medir');
  const saida = document.getElementById('artico-saida');
  const cartao = document.getElementById('artico');
  if (!tela || !botao || !saida) return;
  const ctx = tela.getContext('2d');

  // Ajusta o canvas ao tamanho real na tela (nítido em telas de alta densidade)
  let L = 0, A = 0;
  function medir() {
    const r = tela.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    L = Math.max(1, r.width);
    A = Math.max(1, r.height);
    tela.width = Math.round(L * dpr);
    tela.height = Math.round(A * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Um quadro do filme: uma grade 8 × 8 de bits, como um QR code
  const BITS = 8;
  const novoQuadro = () => Array.from({ length: BITS * BITS }, () => Math.random() < 0.5);
  const quadros = Array.from({ length: 6 }, novoQuadro);
  const neve = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random(), v: 0.15 + Math.random() * 0.35, r: 0.6 + Math.random() * 1.4 }));

  let deslocamento = 0;   // quanto o filme já andou
  let velocidade = 6;     // pixels por segundo
  let brilho = 0;         // flash da medição (0 a 1)
  let ultimo = performance.now();
  let visivel = true;

  function desenhar(agora) {
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    deslocamento += velocidade * dt;
    brilho = Math.max(0, brilho - dt * 0.8);

    ctx.clearRect(0, 0, L, A);
    const fundo = ctx.createLinearGradient(0, 0, 0, A);
    fundo.addColorStop(0, '#0B1430');
    fundo.addColorStop(1, '#050815');
    ctx.fillStyle = fundo;
    ctx.fillRect(0, 0, L, A);

    // A fita do filme, no centro
    const largura = Math.min(L * 0.62, 112);
    const x0 = (L - largura) / 2;
    const passo = largura * 0.9;                   // altura de cada quadro
    ctx.fillStyle = '#121B3A';
    ctx.fillRect(x0, 0, largura, A);

    // Furos laterais (perfurações do filme)
    ctx.fillStyle = '#050815';
    const furo = 7;
    for (let y = -(deslocamento % (furo * 2)); y < A; y += furo * 2) {
      ctx.fillRect(x0 + 3, y, 4, furo * 0.6);
      ctx.fillRect(x0 + largura - 7, y, 4, furo * 0.6);
    }

    // Os quadros com os bits
    const lado = largura - 22;
    const celula = lado / BITS;
    const inicio = deslocamento % passo;
    const primeiro = Math.floor(deslocamento / passo);
    for (let i = -1; i * passo - inicio < A; i++) {
      const y = i * passo - inicio + (passo - lado) / 2;
      const q = quadros[((primeiro + i) % quadros.length + quadros.length) % quadros.length];
      for (let k = 0; k < BITS * BITS; k++) {
        if (!q[k]) continue;
        const cx = x0 + 11 + (k % BITS) * celula;
        const cy = y + Math.floor(k / BITS) * celula;
        ctx.fillStyle = `rgba(${143 + 112 * brilho}, ${211 + 44 * brilho}, 255, ${0.35 + 0.5 * brilho})`;
        ctx.fillRect(cx + 0.5, cy + 0.5, celula - 1, celula - 1);
      }
    }

    // Neve caindo por cima de tudo
    ctx.fillStyle = 'rgba(220, 240, 255, .85)';
    for (const f of neve) {
      f.y += f.v * dt * (1 + velocidade / 30);
      f.x += Math.sin(agora / 1000 + f.v * 10) * 0.0006;
      if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
      ctx.beginPath();
      ctx.arc(f.x * L, f.y * A, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (visivel && !reduzMovimento) requestAnimationFrame(desenhar);
  }

  medir();
  window.addEventListener('resize', medir);
  desenhar(performance.now());

  // Só anima enquanto o cartão estiver na tela
  if ('IntersectionObserver' in window && !reduzMovimento) {
    new IntersectionObserver(([e]) => {
      const antes = visivel;
      visivel = e.isIntersecting;
      if (visivel && !antes) { ultimo = performance.now(); requestAnimationFrame(desenhar); }
    }).observe(tela);
  }

  // Escreve uma linha na saída, com uma pausa antes
  const espera = (ms) => new Promise((ok) => setTimeout(ok, reduzMovimento ? 0 : ms));
  function linha(texto, classe) {
    const span = document.createElement('span');
    if (classe) span.className = classe;
    span.textContent = texto + '\n';
    saida.append(span);
  }

  let medidas = 0;
  medirArtico = async function () {
    if (botao.disabled) return;
    botao.disabled = true;
    medidas += 1;
    saida.textContent = '';
    cartao.classList.add('medindo');
    velocidade = 140;                      // o filme acelera
    linha('$ piql-reader --frame 0 --repo TiagoRodriguesskt/???', 'gelo');
    await espera(700);
    linha('lendo o filme… 2 fev 2020 · 21 TB · 186 rolos');
    await espera(900);
    quadros.forEach((_, i) => { quadros[i] = novoQuadro(); });
    brilho = 1;                            // flash: a "medição"
    if (reduzMovimento) desenhar(performance.now());
    await espera(500);
    linha('repositório: inacessível  ·  conteúdo: desconhecido', 'med');
    await espera(600);
    linha(medidas === 1
      ? 'o colapso não aconteceu: o código segue no filme, feito para durar até ~3020.'
      : `medição nº ${medidas}: mesmo resultado. alguns estados só se revelam com o tempo.`);
    velocidade = 6;
    cartao.classList.remove('medindo');
    botao.textContent = '▸ medir de novo';
    botao.disabled = false;
  };
  botao.addEventListener('click', medirArtico);
})();


/* ---------- 7) MENU ATIVO E SEÇÕES APARECENDO ---------- */
(function navegacao() {
  const links = [...document.querySelectorAll('.circuito-nav a')];

  // Acende a "porta" do menu correspondente à seção que está no meio da tela
  const observarSecao = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((l) => l.classList.toggle('ativa', l.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });

  links
    .map((l) => document.querySelector(l.getAttribute('href')))
    .filter(Boolean)
    .forEach((s) => observarSecao.observe(s));

  // Cada seção aparece suavemente na primeira vez que entra na tela
  const revelar = new IntersectionObserver((entradas, obs) => {
    entradas.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('visivel');
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.revelar').forEach((el) => revelar.observe(el));
})();
