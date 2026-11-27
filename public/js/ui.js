import { getUsuarioSalvo, limparSessao } from './api.js';

export function mostrarToast(mensagem, tipo = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${tipo}`;
  toast.textContent = mensagem;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('saindo');
    setTimeout(() => toast.remove(), 380);
  }, 3900);
}

export function renderSkeletonCards(container, quantidade = 6) {
  container.innerHTML = '';
  for (let i = 0; i < quantidade; i += 1) {
    const li = document.createElement('li');
    li.className = 'skeleton-card';
    li.setAttribute('aria-hidden', 'true');
    li.innerHTML = `
      <div class="skeleton skeleton-img"></div>
      <div class="skeleton skeleton-line"></div>
      <div class="skeleton skeleton-line short"></div>
      <div class="skeleton skeleton-line"></div>
    `;
    container.appendChild(li);
  }
}

export function definirEstadoBotao(botao, carregando, textoCarregando = 'Carregando...') {
  if (!botao) return;
  if (carregando) {
    botao.dataset.textoOriginal = botao.textContent;
    botao.textContent = textoCarregando;
    botao.disabled = true;
  } else {
    botao.textContent = botao.dataset.textoOriginal || botao.textContent;
    botao.disabled = false;
  }
}

export function atualizarSEO(titulo, descricao) {
  if (titulo) document.title = titulo;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && descricao) {
    metaDesc.setAttribute('content', descricao);
  }
}

export function formatarMoeda(valor, tipo) {
  if (tipo === 'doacao' || Number(valor) === 0) {
    return 'Doação gratuita';
  }
  return Number(valor).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function iniciarNavegacao() {
  const navAuth = document.getElementById('nav-auth-area');
  if (!navAuth) return;

  const usuario = getUsuarioSalvo();
  if (usuario) {
    navAuth.innerHTML = `
      <a href="perfil.html" class="nav-cta">Meu Painel (${usuario.nome.split(' ')[0]})</a>
      <button type="button" id="btn-sair-nav">Sair</button>
    `;
    document.getElementById('btn-sair-nav').addEventListener('click', () => {
      limparSessao();
      window.location.href = 'index.html';
    });
  } else {
    navAuth.innerHTML = `
      <a href="auth.html" class="nav-cta">Entrar / Cadastrar</a>
    `;
  }
}

export function iniciarBannerCookies() {
  if (localStorage.getItem('ufopa_cookies_aceitos') === 'true') return;

  const banner = document.createElement('aside');
  banner.className = 'cookie-banner';
  banner.setAttribute('aria-label', 'Consentimento de cookies');
  banner.innerHTML = `
    <p>
      Utilizamos cookies e armazenamento local para manter sua sessão e suas últimas buscas.
      Leia nossa <a href="privacidade.html">Política de Privacidade</a> e <a href="termos.html">Termos de Uso</a>.
    </p>
    <button type="button" class="btn btn-primary" id="btn-aceitar-cookies">Aceitar e continuar</button>
  `;
  document.body.appendChild(banner);

  document.getElementById('btn-aceitar-cookies').addEventListener('click', () => {
    localStorage.setItem('ufopa_cookies_aceitos', 'true');
    banner.remove();
  });
}

const DIAS_SEMANA = [
  { valor: 'Seg', label: 'Seg' },
  { valor: 'Ter', label: 'Ter' },
  { valor: 'Qua', label: 'Qua' },
  { valor: 'Qui', label: 'Qui' },
  { valor: 'Sex', label: 'Sex' },
  { valor: 'Sab', label: 'Sáb' },
];

const TURNOS_DIA = ['Manhã', 'Tarde', 'Noite', 'Integral'];

export function iniciarBlocoDiasHorarios(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.className = 'horarios-semana-bloco';
  container.innerHTML = '';

  for (const d of DIAS_SEMANA) {
    const row = document.createElement('div');
    row.className = 'horario-dia-linha';

    const label = document.createElement('label');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = d.valor;
    label.append(cb, ` ${d.label}`);

    const sel = document.createElement('select');
    sel.disabled = true;
    sel.setAttribute('aria-label', `Turno de ${d.label}`);
    for (const t of TURNOS_DIA) {
      const opt = document.createElement('option');
      opt.value = t;
      opt.textContent = t;
      sel.appendChild(opt);
    }

    cb.addEventListener('change', () => {
      sel.disabled = !cb.checked;
    });

    row.append(label, sel);
    container.appendChild(row);
  }
}

export function preencherBlocoDiasHorarios(containerId, dias = [], horarioStr = '') {
  const container = document.getElementById(containerId);
  if (!container) return;
  const listaDias = Array.isArray(dias) ? dias : [];

  const mapaTurnos = {};
  if (typeof horarioStr === 'string') {
    for (const parte of horarioStr.split(',')) {
      const [dia, turno] = parte.split(':').map((s) => s.trim());
      if (dia && turno) mapaTurnos[dia] = turno;
    }
  }

  container.querySelectorAll('.horario-dia-linha').forEach((row) => {
    const cb = row.querySelector('input[type="checkbox"]');
    const sel = row.querySelector('select');
    const ativo = listaDias.includes(cb.value);
    cb.checked = ativo;
    sel.disabled = !ativo;
    if (mapaTurnos[cb.value] && TURNOS_DIA.includes(mapaTurnos[cb.value])) {
      sel.value = mapaTurnos[cb.value];
    } else if (typeof horarioStr === 'string') {
      const match = TURNOS_DIA.find((t) => horarioStr.includes(t));
      if (match) sel.value = match;
    }
  });
}

export function coletarBlocoDiasHorarios(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return { dias: [], horarioResumo: '' };

  const dias = [];
  const partes = [];
  container.querySelectorAll('.horario-dia-linha').forEach((row) => {
    const cb = row.querySelector('input[type="checkbox"]');
    const sel = row.querySelector('select');
    if (cb.checked) {
      dias.push(cb.value);
      partes.push(`${cb.value}:${sel.value}`);
    }
  });

  return {
    dias,
    horarioResumo: partes.join(', ').slice(0, 80),
  };
}
