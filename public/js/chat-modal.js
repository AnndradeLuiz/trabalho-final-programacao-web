import { apiFetch, getToken, getUsuarioSalvo, resolverMidiaUrl } from './api.js';
import { definirEstadoBotao, mostrarToast } from './ui.js';

const chatState = {
  anuncioId: null,
  outroUsuarioId: null,
  tituloAnuncio: '',
  nomeOutro: '',
  fotoOutro: '',
  conversas: [],
  filtro: '',
  aoEnviar: null,
};

function obterIniciais(nome) {
  const partes = String(nome || 'U').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'U';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

function formatarHora(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function formatarRotuloDia(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';

  const hoje = new Date();
  const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const inicioData = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDias = Math.round((inicioHoje - inicioData) / 86400000);

  if (diffDias === 0) return 'Hoje';
  if (diffDias === 1) return 'Ontem';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatarDataLista(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';

  const hoje = new Date();
  const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const inicioData = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDias = Math.round((inicioHoje - inicioData) / 86400000);

  if (diffDias === 0) return formatarHora(iso);
  if (diffDias === 1) return 'Ontem';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

function criarAvatarElemento(nome, fotoUrl, extraClass = '') {
  const wrap = document.createElement('div');
  wrap.className = `chat-wa-avatar ${extraClass}`.trim();
  if (fotoUrl) {
    const img = document.createElement('img');
    img.src = resolverMidiaUrl(fotoUrl);
    img.alt = nome || 'Avatar';
    img.addEventListener('error', () => {
      wrap.textContent = obterIniciais(nome);
    });
    wrap.appendChild(img);
  } else {
    wrap.textContent = obterIniciais(nome);
  }
  return wrap;
}

function iconeCheckDuplo() {
  return `
    <svg class="chat-wa-check" width="16" height="11" viewBox="0 0 16 11" fill="none" aria-hidden="true">
      <path d="M11.071.653a.457.457 0 0 0-.304-.102.493.493 0 0 0-.381.178l-6.19 7.636-2.405-2.272a.463.463 0 0 0-.336-.146.47.47 0 0 0-.343.146l-.311.31a.445.445 0 0 0-.14.337c0 .136.047.25.14.343l2.996 2.996a.724.724 0 0 0 .501.203.697.697 0 0 0 .546-.266l6.672-8.417a.497.497 0 0 0 .108-.299.441.441 0 0 0-.19-.374l-.363-.273Zm3.562 0a.457.457 0 0 0-.304-.102.493.493 0 0 0-.381.178l-6.19 7.636-1.2-1.134-.635.783 1.547 1.547a.724.724 0 0 0 .501.203.697.697 0 0 0 .546-.266l6.672-8.417a.497.497 0 0 0 .108-.299.441.441 0 0 0-.19-.374l-.374-.255Z" fill="currentColor"/>
    </svg>
  `;
}

function garantirModalChat() {
  let modal = document.getElementById('modal-chat-exclusivo');
  if (modal) return modal;

  modal = document.createElement('dialog');
  modal.id = 'modal-chat-exclusivo';
  modal.className = 'modal-box chat-modal-box';
  modal.setAttribute('aria-labelledby', 'chat-modal-titulo');
  modal.innerHTML = `
    <div class="chat-wa-shell">
      <aside class="chat-wa-sidebar" aria-label="Lista de conversas">
        <header class="chat-wa-sidebar-header">
          <span class="chat-wa-brand">Conversas</span>
          <div class="chat-wa-icon-group">
            <button type="button" id="chat-wa-refresh-lista" class="chat-wa-icon-btn" title="Atualizar conversas" aria-label="Atualizar conversas">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/>
              </svg>
            </button>
            <button type="button" id="chat-wa-fechar-sidebar" class="chat-wa-icon-btn chat-wa-fechar-mobile" title="Fechar chat" aria-label="Fechar chat">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12"/>
              </svg>
            </button>
          </div>
        </header>

        <div class="chat-wa-busca-wrap">
          <div class="chat-wa-busca-box">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
            </svg>
            <input type="search" id="chat-wa-busca" placeholder="Pesquisar conversa ou anúncio" autocomplete="off">
          </div>
        </div>

        <div id="chat-wa-lista" class="chat-wa-lista" role="list"></div>
      </aside>

      <section class="chat-wa-main" aria-label="Conversa ativa">
        <header class="chat-wa-main-header">
          <div class="chat-wa-main-perfil">
            <button type="button" id="chat-wa-voltar" class="chat-wa-icon-btn chat-wa-voltar-btn" title="Voltar para conversas" aria-label="Voltar para conversas">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6"/>
              </svg>
            </button>
            <div id="chat-wa-header-avatar"></div>
            <div class="chat-modal-titulos">
              <h2 id="chat-modal-titulo">Conversa</h2>
              <p id="chat-modal-subtitulo" class="chat-modal-subtitulo"></p>
            </div>
          </div>
          <div class="chat-wa-icon-group">
            <button type="button" id="chat-modal-atualizar" class="chat-wa-icon-btn" title="Atualizar mensagens" aria-label="Atualizar mensagens">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/>
              </svg>
            </button>
            <button type="button" id="chat-modal-fechar" class="chat-wa-icon-btn" title="Fechar chat" aria-label="Fechar chat">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12"/>
              </svg>
            </button>
          </div>
        </header>

        <div id="chat-modal-historico" class="chat-wa-mensagens" aria-live="polite"></div>

        <form id="chat-modal-form" class="chat-wa-composer">
          <label for="chat-modal-input" class="sr-only">Digite uma mensagem</label>
          <input type="text" id="chat-modal-input" required maxlength="1000" placeholder="Digite uma mensagem" autocomplete="off">
          <button type="submit" id="chat-modal-enviar" class="chat-wa-send-btn" aria-label="Enviar mensagem" title="Enviar">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          </button>
        </form>
      </section>
    </div>
  `;

  document.body.appendChild(modal);

  const fechar = () => modal.close();
  modal.querySelector('#chat-modal-fechar').addEventListener('click', fechar);
  modal.querySelector('#chat-wa-fechar-sidebar').addEventListener('click', fechar);

  modal.querySelector('#chat-wa-voltar').addEventListener('click', () => {
    modal.querySelector('.chat-wa-shell')?.classList.add('mostrar-lista');
  });

  modal.querySelector('#chat-modal-atualizar').addEventListener('click', async () => {
    await Promise.all([carregarHistoricoChat(), carregarListaConversas()]);
  });

  modal.querySelector('#chat-wa-refresh-lista').addEventListener('click', () => carregarListaConversas());

  modal.querySelector('#chat-wa-busca').addEventListener('input', (ev) => {
    chatState.filtro = ev.target.value.trim().toLowerCase();
    renderizarListaConversas();
  });

  modal.querySelector('#chat-modal-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!getToken()) {
      mostrarToast('Faça login para enviar mensagens.', 'erro');
      return;
    }
    const input = modal.querySelector('#chat-modal-input');
    const btn = modal.querySelector('#chat-modal-enviar');
    const conteudo = input.value.trim();
    if (!conteudo || !chatState.anuncioId) return;

    definirEstadoBotao(btn, true, '');
    try {
      const payload = {
        anuncio_id: chatState.anuncioId,
        conteudo,
      };
      if (chatState.outroUsuarioId) {
        payload.destinatario_id = chatState.outroUsuarioId;
      }

      await apiFetch('/mensagens', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      input.value = '';
      await Promise.all([carregarHistoricoChat(), carregarListaConversas()]);
      if (typeof chatState.aoEnviar === 'function') {
        await chatState.aoEnviar();
      }
      input.focus();
    } catch (err) {
      mostrarToast(err.message || 'Erro ao enviar mensagem.', 'erro');
    } finally {
      definirEstadoBotao(btn, false);
    }
  });

  return modal;
}

function atualizarCabecalhoAtivo() {
  const modal = garantirModalChat();
  modal.querySelector('#chat-modal-titulo').textContent = chatState.nomeOutro || 'Conversa';
  modal.querySelector('#chat-modal-subtitulo').textContent = chatState.tituloAnuncio || 'Anúncio';

  const avatarWrap = modal.querySelector('#chat-wa-header-avatar');
  avatarWrap.innerHTML = '';
  avatarWrap.appendChild(criarAvatarElemento(chatState.nomeOutro, chatState.fotoOutro, 'chat-wa-avatar-sm'));
}

function renderizarListaConversas() {
  const modal = garantirModalChat();
  const container = modal.querySelector('#chat-wa-lista');
  if (!container) return;

  let itens = [...chatState.conversas];

  // Se a conversa aberta ainda não tem mensagens salvas, exibe no topo da lista
  if (chatState.anuncioId) {
    const jaExiste = itens.some(
      (c) =>
        Number(c.anuncio_id) === Number(chatState.anuncioId) &&
        (!chatState.outroUsuarioId || Number(c.outro_id) === Number(chatState.outroUsuarioId))
    );
    if (!jaExiste) {
      itens.unshift({
        anuncio_id: chatState.anuncioId,
        anuncio_titulo: chatState.tituloAnuncio,
        outro_id: chatState.outroUsuarioId,
        outro_nome: chatState.nomeOutro,
        outro_foto: chatState.fotoOutro,
        ultima_mensagem: 'Nova conversa',
        ultima_mensagem_em: new Date().toISOString(),
        ultima_mensagem_minha: false,
        temporaria: true,
      });
    }
  }

  if (chatState.filtro) {
    itens = itens.filter((c) => {
      const texto = `${c.outro_nome || ''} ${c.anuncio_titulo || ''} ${c.ultima_mensagem || ''}`.toLowerCase();
      return texto.includes(chatState.filtro);
    });
  }

  container.innerHTML = '';
  if (itens.length === 0) {
    const vazio = document.createElement('p');
    vazio.className = 'chat-wa-lista-vazia';
    vazio.textContent = chatState.filtro ? 'Nenhuma conversa encontrada.' : 'Nenhuma conversa iniciada ainda.';
    container.appendChild(vazio);
    return;
  }

  for (const c of itens) {
    const ativo =
      Number(c.anuncio_id) === Number(chatState.anuncioId) &&
      (!chatState.outroUsuarioId || !c.outro_id || Number(c.outro_id) === Number(chatState.outroUsuarioId));

    const item = document.createElement('button');
    item.type = 'button';
    item.className = `chat-wa-item ${ativo ? 'ativo' : ''}`.trim();
    item.setAttribute('role', 'listitem');

    const avatar = criarAvatarElemento(c.outro_nome, c.outro_foto);

    const corpo = document.createElement('div');
    corpo.className = 'chat-wa-item-corpo';

    const linhaTopo = document.createElement('div');
    linhaTopo.className = 'chat-wa-item-topo';

    const nomeEl = document.createElement('strong');
    nomeEl.className = 'chat-wa-item-nome';
    nomeEl.textContent = c.outro_nome || 'Usuário';

    const horaEl = document.createElement('span');
    horaEl.className = 'chat-wa-item-hora';
    horaEl.textContent = formatarDataLista(c.ultima_mensagem_em);

    linhaTopo.append(nomeEl, horaEl);

    const anuncioEl = document.createElement('span');
    anuncioEl.className = 'chat-wa-item-anuncio';
    anuncioEl.textContent = c.anuncio_titulo || 'Anúncio';

    const previewEl = document.createElement('p');
    previewEl.className = 'chat-wa-item-preview';
    if (c.ultima_mensagem_minha) {
      previewEl.innerHTML = `${iconeCheckDuplo()} <span>Você: </span>`;
      const txt = document.createElement('span');
      txt.textContent = c.ultima_mensagem || '';
      previewEl.appendChild(txt);
    } else {
      previewEl.textContent = c.temporaria ? 'Nova conversa' : (c.ultima_mensagem || '');
    }

    corpo.append(linhaTopo, anuncioEl, previewEl);
    item.append(avatar, corpo);

    item.addEventListener('click', async () => {
      chatState.anuncioId = Number(c.anuncio_id);
      chatState.outroUsuarioId = c.outro_id ? Number(c.outro_id) : null;
      chatState.tituloAnuncio = c.anuncio_titulo || 'Anúncio';
      chatState.nomeOutro = c.outro_nome || 'Usuário';
      chatState.fotoOutro = c.outro_foto || '';
      atualizarCabecalhoAtivo();
      renderizarListaConversas();
      modal.querySelector('.chat-wa-shell')?.classList.remove('mostrar-lista');
      await carregarHistoricoChat();
      modal.querySelector('#chat-modal-input')?.focus();
    });

    container.appendChild(item);
  }
}

async function carregarListaConversas() {
  try {
    const data = await apiFetch('/mensagens/minhas');
    const conversas = Array.isArray(data?.conversas) ? data.conversas : [];
    conversas.sort((a, b) => new Date(b.ultima_mensagem_em) - new Date(a.ultima_mensagem_em));
    chatState.conversas = conversas;

    // Atualiza foto do contato ativo se encontrada na lista
    const ativa = conversas.find(
      (c) =>
        Number(c.anuncio_id) === Number(chatState.anuncioId) &&
        (!chatState.outroUsuarioId || Number(c.outro_id) === Number(chatState.outroUsuarioId))
    );
    if (ativa && ativa.outro_foto && !chatState.fotoOutro) {
      chatState.fotoOutro = ativa.outro_foto;
      atualizarCabecalhoAtivo();
    }

    renderizarListaConversas();
  } catch {
    renderizarListaConversas();
  }
}

async function carregarHistoricoChat() {
  const modal = garantirModalChat();
  const lista = modal.querySelector('#chat-modal-historico');
  if (!lista || !chatState.anuncioId) return;

  lista.innerHTML = '<p class="chat-wa-vazio">Carregando mensagens...</p>';
  try {
    const query = chatState.outroUsuarioId
      ? `?outro_usuario_id=${encodeURIComponent(chatState.outroUsuarioId)}`
      : '';
    const data = await apiFetch(`/mensagens/anuncio/${chatState.anuncioId}${query}`);
    const mensagens = Array.isArray(data?.mensagens) ? data.mensagens : [];

    lista.innerHTML = '';
    if (mensagens.length === 0) {
      lista.innerHTML = '<p class="chat-wa-vazio">Nenhuma mensagem ainda. Envie a primeira mensagem para iniciar a conversa!</p>';
      return;
    }

    const usuario = getUsuarioSalvo();
    let ultimoDia = '';
    let ultimoAutorId = null;

    for (const m of mensagens) {
      const diaAtual = formatarRotuloDia(m.criado_em);
      if (diaAtual && diaAtual !== ultimoDia) {
        const sep = document.createElement('div');
        sep.className = 'chat-wa-dia';
        sep.textContent = diaAtual;
        lista.appendChild(sep);
        ultimoDia = diaAtual;
        ultimoAutorId = null;
      }

      const ehMinha = Boolean(usuario && Number(m.remetente_id) === Number(usuario.id));
      const mesmaSequencia = ultimoAutorId === Number(m.remetente_id);
      ultimoAutorId = Number(m.remetente_id);

      const linha = document.createElement('div');
      linha.className = `chat-wa-msg-row ${ehMinha ? 'minha' : 'outra'} ${mesmaSequencia ? 'sequencia' : 'primeira'}`;

      const bolha = document.createElement('div');
      bolha.className = 'chat-wa-bubble';

      const texto = document.createElement('span');
      texto.className = 'chat-wa-bubble-text';
      texto.textContent = m.conteudo;

      const meta = document.createElement('span');
      meta.className = 'chat-wa-bubble-meta';
      const hora = document.createElement('time');
      hora.textContent = formatarHora(m.criado_em);
      meta.appendChild(hora);
      if (ehMinha) {
        meta.insertAdjacentHTML('beforeend', iconeCheckDuplo());
      }

      bolha.append(texto, meta);
      linha.appendChild(bolha);
      lista.appendChild(linha);
    }

    lista.scrollTop = lista.scrollHeight;
  } catch (err) {
    lista.innerHTML = `<p class="chat-wa-vazio">${err.message || 'Não foi possível carregar o histórico.'}</p>`;
  }
}

export async function abrirChatModal({ anuncioId, outroUsuarioId = null, tituloAnuncio = '', nomeOutro = '', aoEnviar = null }) {
  if (!getToken()) {
    mostrarToast('Faça login para abrir o chat e ver o histórico.', 'erro');
    return;
  }
  const modal = garantirModalChat();
  chatState.anuncioId = Number(anuncioId);
  chatState.outroUsuarioId = outroUsuarioId ? Number(outroUsuarioId) : null;
  chatState.tituloAnuncio = tituloAnuncio || 'Anúncio';
  chatState.nomeOutro = nomeOutro || 'Anunciante';
  chatState.fotoOutro = '';
  chatState.aoEnviar = aoEnviar;

  atualizarCabecalhoAtivo();
  modal.querySelector('.chat-wa-shell')?.classList.remove('mostrar-lista');

  if (!modal.open) modal.showModal();
  await Promise.all([carregarListaConversas(), carregarHistoricoChat()]);
  modal.querySelector('#chat-modal-input')?.focus();
}
