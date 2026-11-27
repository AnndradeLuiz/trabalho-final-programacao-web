import { apiFetch, getToken, getUsuarioSalvo, resolverMidiaUrl } from './api.js';
import { iniciarCanoasAscii } from './ascii-canoas.js';
import { abrirChatModal } from './chat-modal.js';
import { desenharQrVisual } from './qrcode-helper.js';
import {
  atualizarSEO,
  definirEstadoBotao,
  formatarMoeda,
  iniciarBannerCookies,
  iniciarNavegacao,
  mostrarToast,
  renderSkeletonCards,
} from './ui.js';

const TITULO_PADRAO = 'Marketplace Universitário UFOPA | Compra, Venda e Doação no Campus';
const DESC_PADRAO =
  'Plataforma de compra, venda e doação de produtos usados entre estudantes da UFOPA com verificação institucional, horários no campus e garantia por QR Code.';

let estado = {
  pagina: 1,
  totalPaginas: 1,
  favoritosIds: new Set(),
};

function iconeCategoriaSvg(nome = '') {
  const n = nome.toLowerCase();
  if (n.includes('livro') || n.includes('apostila')) {
    return '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>';
  }
  if (n.includes('eletr') || n.includes('inform')) {
    return '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="12" x="3" y="4" rx="2"/><line x1="2" x2="22" y1="20" y2="20"/></svg>';
  }
  if (n.includes('laborat') || n.includes('aula')) {
    return '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6"/><path d="M10 3v6l-4.5 7.5A2 2 0 0 0 7.2 20h9.6a2 2 0 0 0 1.7-3.5L14 9V3"/><path d="M7 15h10"/></svg>';
  }
  if (n.includes('móve') || n.includes('move') || n.includes('repúb')) {
    return '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3"/><path d="M3 16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H7v-2a2 2 0 0 0-4 0Z"/><path d="M5 18v2M19 18v2"/></svg>';
  }
  if (n.includes('transporte')) {
    return '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg>';
  }
  return '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>';
}

function getHistoricoBuscas() {
  try {
    return JSON.parse(localStorage.getItem('ufopa_ultimas_buscas') || '[]');
  } catch {
    return [];
  }
}

function salvarBuscaHistorico(termo) {
  const limpo = termo.trim();
  if (!limpo) return;
  const atual = getHistoricoBuscas().filter((t) => t.toLowerCase() !== limpo.toLowerCase());
  atual.unshift(limpo);
  localStorage.setItem('ufopa_ultimas_buscas', JSON.stringify(atual.slice(0, 5)));
  renderChipsHistorico();
}

function renderChipsHistorico() {
  const lista = document.getElementById('chips-historico');
  if (!lista) return;
  const termos = getHistoricoBuscas();
  lista.innerHTML = '';

  for (const termo of termos) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.textContent = termo;
    btn.addEventListener('click', () => {
      document.getElementById('input-busca-hero').value = termo;
      estado.pagina = 1;
      carregarAnuncios();
    });
    li.appendChild(btn);
    lista.appendChild(li);
  }
}

function criarCardAnuncio(anuncio) {
  const li = document.createElement('li');
  const concluido = anuncio.status === 'vendido';

  const article = document.createElement('article');
  article.className = `anuncio-card${concluido ? ' concluido' : ''}`;
  article.tabIndex = 0;
  article.setAttribute('role', 'button');
  article.setAttribute('aria-label', `Ver detalhes de ${anuncio.titulo}`);

  article.addEventListener('click', () => abrirModalDetalhe(anuncio.id));
  article.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      abrirModalDetalhe(anuncio.id);
    }
  });

  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'card-media';
  const primeiraMidia = Array.isArray(anuncio.midias) && anuncio.midias[0];

  if (primeiraMidia) {
    const midiaUrl = resolverMidiaUrl(primeiraMidia);
    if (/\.(mp4|webm)$/i.test(primeiraMidia)) {
      const video = document.createElement('video');
      video.src = midiaUrl;
      video.muted = true;
      video.preload = 'metadata';
      mediaWrap.appendChild(video);
    } else {
      const img = document.createElement('img');
      img.src = midiaUrl;
      img.alt = `Foto do anúncio ${anuncio.titulo}`;
      img.width = 320;
      img.height = 240;
      img.loading = 'lazy';
      img.decoding = 'async';
      mediaWrap.appendChild(img);
    }
    if (anuncio.midias.length > 1) {
      const contadorCard = document.createElement('span');
      contadorCard.className = 'card-media-count';
      contadorCard.textContent = `1 / ${anuncio.midias.length}`;
      contadorCard.setAttribute('aria-label', `${anuncio.midias.length} mídias neste anúncio`);
      mediaWrap.appendChild(contadorCard);
    }
  } else {
    const semFoto = document.createElement('div');
    semFoto.className = 'card-sem-foto';
    semFoto.innerHTML = iconeCategoriaSvg(anuncio.categoria_nome || '');
    const catTxt = document.createElement('span');
    catTxt.textContent = anuncio.categoria_nome || 'Item UFOPA';
    semFoto.appendChild(catTxt);
    mediaWrap.appendChild(semFoto);
  }

  if (concluido) {
    const faixa = document.createElement('span');
    faixa.className = 'faixa-concluido';
    faixa.textContent = 'Concluído';
    mediaWrap.appendChild(faixa);
  }

  const ehFav = estado.favoritosIds.has(anuncio.id);
  const btnFav = document.createElement('button');
  btnFav.type = 'button';
  btnFav.className = `btn-coracao${ehFav ? ' salvo' : ''}`;
  btnFav.disabled = concluido;
  btnFav.setAttribute('aria-pressed', ehFav ? 'true' : 'false');
  btnFav.setAttribute(
    'aria-label',
    ehFav ? `Remover ${anuncio.titulo} dos favoritos` : `Salvar ${anuncio.titulo} nos favoritos`
  );
  btnFav.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="${
    ehFav ? 'currentColor' : 'none'
  }" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`;
  btnFav.addEventListener('click', (ev) => {
    ev.stopPropagation();
    alternarFavorito(anuncio.id, btnFav);
  });
  mediaWrap.appendChild(btnFav);

  const badges = document.createElement('div');
  badges.style.cssText = 'display:flex; gap:0.35rem; flex-wrap:wrap; align-items:center;';

  const badgeTipo = document.createElement('span');
  if (anuncio.tipo === 'doacao') {
    badgeTipo.className = 'badge badge-doacao';
    badgeTipo.innerHTML =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/></svg> Doação';
  } else {
    badgeTipo.className = 'badge badge-status';
    badgeTipo.textContent = 'Venda';
  }
  badges.appendChild(badgeTipo);

  if (anuncio.status === 'reservado') {
    const badgeStatus = document.createElement('span');
    badgeStatus.className = 'badge badge-status';
    badgeStatus.textContent = 'Reservado';
    badges.appendChild(badgeStatus);
  }

  const titulo = document.createElement('h3');
  titulo.className = 'card-titulo';
  titulo.textContent = anuncio.titulo;

  const infoCompacta = document.createElement('p');
  infoCompacta.className = 'card-info-compacta';
  const campusCurto = String(anuncio.campus || '').replace(/^Campus\s+/i, '');
  const diasTexto = (anuncio.dias_disponiveis || []).join(', ') || 'A combinar';
  infoCompacta.innerHTML =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
  const infoSpan = document.createElement('span');
  infoSpan.textContent = `${campusCurto} · ${diasTexto}`;
  infoCompacta.appendChild(infoSpan);

  const chips = document.createElement('div');
  chips.className = 'card-chips';
  const chipCurso = document.createElement('span');
  chipCurso.className = 'chip-curso';
  chipCurso.textContent = anuncio.curso;
  chips.appendChild(chipCurso);

  const rodape = document.createElement('div');
  rodape.className = 'card-rodape';
  const preco = document.createElement('p');
  preco.className = 'card-preco';
  preco.textContent = formatarMoeda(anuncio.valor, anuncio.tipo);
  rodape.appendChild(preco);

  article.append(mediaWrap, badges, titulo, infoCompacta, chips, rodape);
  li.appendChild(article);
  return li;
}

async function alternarFavorito(anuncioId, botao) {
  if (!getToken()) {
    mostrarToast('Faça login para salvar anúncios nos seus favoritos.', 'erro');
    return;
  }

  botao.disabled = true;
  try {
    if (estado.favoritosIds.has(anuncioId)) {
      await apiFetch(`/favoritos/${anuncioId}`, { method: 'DELETE' });
      estado.favoritosIds.delete(anuncioId);
      mostrarToast('Removido dos favoritos.', 'sucesso');
    } else {
      await apiFetch(`/favoritos/${anuncioId}`, { method: 'POST' });
      estado.favoritosIds.add(anuncioId);
      mostrarToast('Anúncio salvo nos favoritos!', 'sucesso');
    }
    await carregarFavoritos();
    await carregarAnuncios();
  } catch (err) {
    mostrarToast(err.message, 'erro');
  } finally {
    botao.disabled = false;
  }
}

async function carregarCategorias() {
  try {
    const data = await apiFetch('/categorias');
    const barra = document.getElementById('barra-categorias-olx');

    for (const cat of data.categorias) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-tab';
      btn.dataset.categoria = String(cat.id);
      btn.textContent = cat.nome;
      li.appendChild(btn);
      barra.appendChild(li);
    }

    barra.addEventListener('click', (ev) => {
      const btn = ev.target.closest('.cat-tab');
      if (!btn) return;

      barra.querySelectorAll('.cat-tab').forEach((b) => b.classList.remove('ativo'));
      btn.classList.add('ativo');
      document.getElementById('filtro-categoria').value = btn.dataset.categoria || '';
      estado.pagina = 1;
      carregarAnuncios();
    });
  } catch (err) {
    mostrarToast(err.message, 'erro');
  }
}

async function carregarFavoritos() {
  const secao = document.getElementById('secao-salvos');
  const lista = document.getElementById('lista-salvos');
  if (!getToken()) {
    secao.hidden = true;
    estado.favoritosIds.clear();
    return;
  }

  try {
    const data = await apiFetch('/favoritos');
    estado.favoritosIds = new Set(data.favoritos.map((f) => f.id));
    lista.innerHTML = '';

    if (data.favoritos.length === 0) {
      secao.hidden = true;
      return;
    }

    secao.hidden = false;
    for (const item of data.favoritos.slice(0, 4)) {
      lista.appendChild(criarCardAnuncio(item));
    }
  } catch {
    secao.hidden = true;
  }
}

async function carregarRecomendados(temFiltroAtivo) {
  const secao = document.getElementById('secao-recomendados');
  const lista = document.getElementById('lista-recomendados');
  if (temFiltroAtivo) {
    secao.hidden = true;
    return;
  }

  const historico = getHistoricoBuscas();
  const usuario = getUsuarioSalvo();
  const termo = historico[0] || '';
  const curso = !termo && usuario ? usuario.curso : '';

  if (!termo && !curso) {
    secao.hidden = true;
    return;
  }

  try {
    const params = new URLSearchParams({ limit: '4', status: 'disponivel' });
    if (termo) params.set('busca', termo);
    else if (curso) params.set('curso', curso);

    const data = await apiFetch(`/anuncios?${params.toString()}`);
    if (data.anuncios.length === 0) {
      secao.hidden = true;
      return;
    }
    secao.hidden = false;
    lista.innerHTML = '';
    for (const a of data.anuncios) {
      lista.appendChild(criarCardAnuncio(a));
    }
  } catch {
    secao.hidden = true;
  }
}

function atualizarContadorMaisFiltros() {
  const campus = document.getElementById('filtro-campus').value;
  const curso = document.getElementById('filtro-curso').value.trim();
  const dia = document.getElementById('filtro-dia').value;
  const ativos = [campus, curso, dia].filter(Boolean).length;
  const texto = document.getElementById('texto-mais-filtros');
  if (texto) {
    texto.textContent = ativos > 0 ? `Mais filtros (${ativos})` : 'Mais filtros';
  }
}

async function carregarAnuncios() {
  const lista = document.getElementById('lista-anuncios');
  renderSkeletonCards(lista, 6);

  const params = new URLSearchParams();
  const busca = document.getElementById('input-busca-hero').value.trim();
  const categoria_id = document.getElementById('filtro-categoria').value;
  const tipo = document.getElementById('filtro-tipo').value;
  const campus = document.getElementById('filtro-campus').value;
  const curso = document.getElementById('filtro-curso').value.trim();
  const dia = document.getElementById('filtro-dia').value;
  const sort = document.getElementById('filtro-sort').value;

  if (busca) params.set('busca', busca);
  if (categoria_id) params.set('categoria_id', categoria_id);
  if (tipo) params.set('tipo', tipo);
  if (campus) params.set('campus', campus);
  if (curso) params.set('curso', curso);
  if (dia) params.set('dia', dia);
  if (sort) params.set('sort', sort);
  params.set('page', String(estado.pagina));
  params.set('limit', '8');

  atualizarContadorMaisFiltros();

  const temFiltroAtivo = Boolean(busca || categoria_id || tipo || campus || curso || dia);
  carregarRecomendados(temFiltroAtivo);

  try {
    const data = await apiFetch(`/anuncios?${params.toString()}`);
    lista.innerHTML = '';

    if (data.anuncios.length === 0) {
      const vazio = document.createElement('li');
      vazio.textContent = 'Nenhum anúncio encontrado para os filtros selecionados.';
      lista.appendChild(vazio);
    } else {
      for (const anuncio of data.anuncios) {
        lista.appendChild(criarCardAnuncio(anuncio));
      }
    }

    estado.totalPaginas = data.paginacao.total_paginas;
    document.getElementById('resumo-resultados').textContent = `${data.paginacao.total} anúncio(s)`;
    document.getElementById('texto-paginacao').textContent =
      `Página ${data.paginacao.pagina} de ${data.paginacao.total_paginas}`;
    document.getElementById('btn-pag-ant').disabled = data.paginacao.pagina <= 1;
    document.getElementById('btn-pag-prox').disabled =
      data.paginacao.pagina >= data.paginacao.total_paginas;
  } catch (err) {
    lista.innerHTML = '';
    mostrarToast(err.message, 'erro');
  }
}

function alternarModoDetalhe(ativo) {
  const hero = document.querySelector('.hero-busca');
  const faixa = document.querySelector('.faixa-confianca');
  const barra = document.querySelector('.barra-olx-wrap');
  const vitrine = document.querySelector('main > .wrap:not(#secao-detalhe-anuncio):not(#secao-compra-checkout)');
  const detalhe = document.getElementById('secao-detalhe-anuncio');
  const checkout = document.getElementById('secao-compra-checkout');

  if (hero) hero.hidden = ativo;
  if (faixa) faixa.hidden = ativo;
  if (barra) barra.hidden = ativo;
  if (vitrine) vitrine.hidden = ativo;
  if (detalhe) detalhe.hidden = !ativo;
  if (checkout) checkout.hidden = true;
}

function alternarModoCheckout(ativo) {
  const hero = document.querySelector('.hero-busca');
  const faixa = document.querySelector('.faixa-confianca');
  const barra = document.querySelector('.barra-olx-wrap');
  const vitrine = document.querySelector('main > .wrap:not(#secao-detalhe-anuncio):not(#secao-compra-checkout)');
  const detalhe = document.getElementById('secao-detalhe-anuncio');
  const checkout = document.getElementById('secao-compra-checkout');

  if (hero) hero.hidden = ativo;
  if (faixa) faixa.hidden = ativo;
  if (barra) barra.hidden = ativo;
  if (vitrine) vitrine.hidden = ativo;
  if (detalhe) detalhe.hidden = true;
  if (checkout) checkout.hidden = !ativo;
}

function voltarParaVitrine(atualizarUrl = true) {
  alternarModoDetalhe(false);
  atualizarSEO(TITULO_PADRAO, DESC_PADRAO);
  if (atualizarUrl) {
    const url = new URL(window.location.href);
    url.searchParams.delete('anuncio');
    window.history.pushState({}, '', url.pathname + url.search);
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

const lightboxState = {
  imagens: [],
  titulo: '',
  indice: 0,
  inicializado: false,
};

function renderizarLightbox() {
  const modal = document.getElementById('modal-visualizador-imagem');
  const imgEl = document.getElementById('lightbox-img');
  const contEl = document.getElementById('lightbox-contador');
  const titEl = document.getElementById('lightbox-titulo');
  const btnAnt = document.getElementById('lightbox-ant');
  const btnProx = document.getElementById('lightbox-prox');
  const thumbsEl = document.getElementById('lightbox-thumbs');
  if (!modal || !imgEl || lightboxState.imagens.length === 0) return;

  const total = lightboxState.imagens.length;
  const atual = ((lightboxState.indice % total) + total) % total;
  lightboxState.indice = atual;

  imgEl.src = lightboxState.imagens[atual];
  imgEl.alt = `${lightboxState.titulo} — Imagem ${atual + 1} de ${total}`;
  if (contEl) contEl.textContent = `${atual + 1} / ${total}`;
  if (titEl) titEl.textContent = lightboxState.titulo;
  if (btnAnt) btnAnt.hidden = total <= 1;
  if (btnProx) btnProx.hidden = total <= 1;

  if (thumbsEl) {
    thumbsEl.innerHTML = '';
    if (total > 1) {
      lightboxState.imagens.forEach((src, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `lightbox-thumb-btn${idx === atual ? ' ativo' : ''}`;
        btn.setAttribute('aria-label', `Ver imagem ${idx + 1} de ${total}`);
        const tImg = document.createElement('img');
        tImg.src = src;
        tImg.alt = '';
        const num = document.createElement('span');
        num.textContent = String(idx + 1);
        btn.append(tImg, num);
        btn.addEventListener('click', () => {
          lightboxState.indice = idx;
          renderizarLightbox();
        });
        thumbsEl.appendChild(btn);
      });
    }
  }
}

function abrirVisualizadorImagens(imagens, indiceInicial, titulo) {
  const modal = document.getElementById('modal-visualizador-imagem');
  if (!modal || !Array.isArray(imagens) || imagens.length === 0) return;

  if (!lightboxState.inicializado) {
    lightboxState.inicializado = true;
    document.getElementById('lightbox-fechar')?.addEventListener('click', () => modal.close());
    document.getElementById('lightbox-ant')?.addEventListener('click', () => {
      lightboxState.indice -= 1;
      renderizarLightbox();
    });
    document.getElementById('lightbox-prox')?.addEventListener('click', () => {
      lightboxState.indice += 1;
      renderizarLightbox();
    });
    modal.addEventListener('click', (ev) => {
      if (ev.target === modal) modal.close();
    });
    modal.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowLeft' && lightboxState.imagens.length > 1) {
        ev.preventDefault();
        lightboxState.indice -= 1;
        renderizarLightbox();
      } else if (ev.key === 'ArrowRight' && lightboxState.imagens.length > 1) {
        ev.preventDefault();
        lightboxState.indice += 1;
        renderizarLightbox();
      }
    });
  }

  lightboxState.imagens = imagens;
  lightboxState.titulo = titulo || 'Imagem do anúncio';
  lightboxState.indice = Math.max(0, Math.min(imagens.length - 1, indiceInicial || 0));
  renderizarLightbox();
  if (!modal.open) modal.showModal();
}

async function abrirModalDetalhe(anuncioId, atualizarUrl = true) {
  const corpo = document.getElementById('detalhe-conteudo');
  alternarModoDetalhe(true);
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (atualizarUrl) {
    const url = new URL(window.location.href);
    url.searchParams.set('anuncio', String(anuncioId));
    window.history.pushState({ anuncioId }, '', url.pathname + url.search);
  }

  corpo.innerHTML = `
    <div class="painel-box">
      <div class="skeleton skeleton-line" style="height:28px; width:60%; margin-bottom:1rem;"></div>
      <div class="skeleton skeleton-img" style="max-height:280px;"></div>
    </div>
  `;

  try {
    const data = await apiFetch(`/anuncios/${anuncioId}`);
    const { anuncio: a, reputacao_anunciante: rep } = data;

    atualizarSEO(
      `${a.titulo} | Marketplace UFOPA`,
      `${a.titulo} - ${formatarMoeda(a.valor, a.tipo)} no ${a.campus}. ${a.descricao.slice(0, 110)}`
    );

    corpo.innerHTML = '';

    const grid = document.createElement('div');
    grid.className = 'detalhe-grid';

    // Coluna esquerda: Mídias + Descrição + Dados do campus
    const colEsq = document.createElement('div');
    colEsq.className = 'painel-box';
    colEsq.style.marginBlock = '0';

    if (Array.isArray(a.midias) && a.midias.length > 0) {
      const galeria = document.createElement('div');
      galeria.className = 'detalhe-galeria';
      const imagensUrls = a.midias
        .filter((url) => !/\.(mp4|webm)$/i.test(url))
        .map((url) => resolverMidiaUrl(url));
      let imgIndex = 0;

      for (const url of a.midias) {
        const midiaUrl = resolverMidiaUrl(url);
        if (/\.(mp4|webm)$/i.test(url)) {
          const video = document.createElement('video');
          video.src = midiaUrl;
          video.controls = true;
          galeria.appendChild(video);
        } else {
          const indiceAtual = imgIndex++;
          const btnImg = document.createElement('button');
          btnImg.type = 'button';
          btnImg.className = 'detalhe-media-btn';
          btnImg.setAttribute('aria-label', `Ampliar imagem ${indiceAtual + 1} de ${imagensUrls.length} do anúncio ${a.titulo}`);

          const img = document.createElement('img');
          img.src = midiaUrl;
          img.alt = `Mídia ${indiceAtual + 1} de ${imagensUrls.length} do anúncio ${a.titulo}`;
          img.width = 480;
          img.height = 360;
          img.loading = 'lazy';

          const badgeEnum = document.createElement('span');
          badgeEnum.className = 'detalhe-media-badge';
          badgeEnum.textContent = `${indiceAtual + 1} / ${imagensUrls.length}`;

          btnImg.append(img, badgeEnum);
          btnImg.addEventListener('click', () => abrirVisualizadorImagens(imagensUrls, indiceAtual, a.titulo));
          galeria.appendChild(btnImg);
        }
      }
      colEsq.appendChild(galeria);
    } else {
      const placeholder = document.createElement('div');
      placeholder.className = 'card-sem-foto';
      placeholder.style.cssText = 'height:240px; border-radius:12px; margin-bottom:1.25rem;';
      placeholder.innerHTML = iconeCategoriaSvg(a.categoria_nome || '');
      const catTxt = document.createElement('span');
      catTxt.textContent = a.categoria_nome || 'Item UFOPA';
      placeholder.appendChild(catTxt);
      colEsq.appendChild(placeholder);
    }

    const h2Desc = document.createElement('h2');
    h2Desc.style.marginTop = '0';
    h2Desc.textContent = 'Descrição';
    const desc = document.createElement('p');
    desc.textContent = a.descricao;

    const info = document.createElement('dl');
    info.className = 'card-meta';
    info.style.marginTop = '1rem';
    const detalhes = [
      ['Categoria', a.categoria_nome],
      ['Campus', a.campus],
      ['Curso', a.curso],
      ['Local de entrega', a.local_entrega],
      ['Dias na UFOPA', (a.dias_disponiveis || []).join(', ')],
      ['Horário', a.horario_disponivel],
      ['Status', a.status],
    ];
    for (const [k, v] of detalhes) {
      const dt = document.createElement('dt');
      dt.textContent = k;
      const dd = document.createElement('dd');
      dd.textContent = v;
      info.append(dt, dd);
    }
    colEsq.append(h2Desc, desc, info);

    // Coluna direita: Título, Preço, Vendedor, Compartilhar, Compra/QR e Chat
    const colDir = document.createElement('div');

    const resumoBox = document.createElement('div');
    resumoBox.className = 'painel-box';
    resumoBox.style.marginBlock = '0 1rem';

    const catLabel = document.createElement('span');
    catLabel.className = a.tipo === 'doacao' ? 'badge badge-doacao' : 'badge badge-status';
    catLabel.textContent = a.tipo === 'doacao' ? 'Doação' : 'Venda';

    const h1Titulo = document.createElement('h1');
    h1Titulo.id = 'detalhe-titulo';
    h1Titulo.style.cssText = 'font-size:1.7rem; line-height:1.2; margin:0.6rem 0 0.25rem;';
    h1Titulo.textContent = a.titulo;

    const precoEl = document.createElement('p');
    precoEl.className = 'detalhe-preco';
    precoEl.textContent = formatarMoeda(a.valor, a.tipo);

    const linkDireto = `${window.location.origin}/?anuncio=${a.id}`;
    const shareWrap = document.createElement('div');
    shareWrap.style.cssText = 'display:flex; gap:0.5rem; flex-wrap:wrap;';

    const btnCopiar = document.createElement('button');
    btnCopiar.type = 'button';
    btnCopiar.className = 'btn btn-secondary';
    btnCopiar.textContent = 'Copiar link';
    btnCopiar.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(linkDireto);
        mostrarToast('Link do anúncio copiado!', 'sucesso');
      } catch {
        mostrarToast('Não foi possível copiar o link.', 'erro');
      }
    });

    const linkZap = document.createElement('a');
    linkZap.className = 'btn btn-secondary';
    linkZap.target = '_blank';
    linkZap.rel = 'noopener noreferrer';
    linkZap.href = `https://wa.me/?text=${encodeURIComponent(
      `Olha esse anúncio na Vitrine UFOPA: ${a.titulo} (${formatarMoeda(a.valor, a.tipo)}) - ${linkDireto}`
    )}`;
    linkZap.textContent = 'Compartilhar no WhatsApp';

    shareWrap.append(btnCopiar, linkZap);
    resumoBox.append(catLabel, h1Titulo, precoEl, shareWrap);
    colDir.appendChild(resumoBox);

    const repBox = document.createElement('div');
    repBox.className = 'painel-box';
    repBox.style.marginBlock = '0 1rem';
    const tempoTexto =
      rep.tempo_medio_resposta_min !== null ? `${rep.tempo_medio_resposta_min} min` : 'Sem histórico';
    const notaTexto = rep.nota_media !== null ? `${rep.nota_media} / 5 (${rep.total_avaliacoes})` : 'Sem avaliações';

    repBox.innerHTML = `
      <div style="display:flex; align-items:center; gap:0.75rem; margin-bottom:0.5rem;">
        ${
          a.anunciante_foto
            ? `<img src="${resolverMidiaUrl(a.anunciante_foto)}" alt="Foto de ${a.anunciante_nome}" width="48" height="48" style="border-radius:50%; object-fit:cover;">`
            : ''
        }
        <div>
          <strong id="det-anunciante-nome"></strong>
          <p style="margin:0; font-size:0.85rem;" id="det-anunciante-curso"></p>
        </div>
      </div>
      <p style="margin:0; font-size:0.88rem;">
        Concluídas: <strong>${rep.vendas_concluidas}</strong> |
        Canceladas: <strong>${rep.vendas_canceladas}</strong> |
        Resp. média: <strong>${tempoTexto}</strong> |
        Avaliação: <strong>${notaTexto}</strong>
      </p>
    `;
    repBox.querySelector('#det-anunciante-nome').textContent = `${a.anunciante_nome} • Verificado UFOPA`;
    repBox.querySelector('#det-anunciante-curso').textContent = `${a.anunciante_curso} • ${a.anunciante_campus}`;
    colDir.appendChild(repBox);

    const usuario = getUsuarioSalvo();
    if (a.status === 'disponivel' && (!usuario || usuario.id !== a.aluno_id)) {
      const formasAceitas = Array.isArray(a.formas_pagamento) && a.formas_pagamento.length > 0
        ? a.formas_pagamento
        : ['pix', 'cartao', 'dinheiro'];

      const labelsPgto = formasAceitas.map((f) => {
        if (f === 'pix') return 'Pix';
        if (f === 'cartao') {
          if (a.aceita_parcelamento && Number(a.max_parcelas) > 1) {
            const taxaTxt = a.parcelamento_com_juros && Number(a.taxa_juros_mensal) > 0
              ? `com juros (${Number(a.taxa_juros_mensal).toFixed(2)}% a.m.)`
              : (a.parcelamento_com_juros ? 'com juros' : 'sem juros');
            return `Cartão (até ${a.max_parcelas}x ${taxaTxt})`;
          }
          return 'Cartão';
        }
        return 'Dinheiro';
      });

      const boxCompra = document.createElement('div');
      boxCompra.className = 'painel-box';
      boxCompra.style.marginBlock = '0 1rem';
      boxCompra.innerHTML = `
        <h3 style="margin-top:0;">${a.tipo === 'doacao' ? 'Solicitar doação' : 'Comprar item'}</h3>
        ${
          a.tipo === 'doacao'
            ? '<p style="margin:0 0 0.85rem; font-size:0.9rem;">Doação gratuita — sem cobrança.</p>'
            : `<p style="margin:0 0 0.85rem; font-size:0.9rem;">Formas aceitas: <strong>${labelsPgto.join(' • ')}</strong></p>`
        }
        <button type="button" id="btn-abrir-checkout" class="btn btn-accent" style="width:100%;">
          ${a.tipo === 'doacao' ? 'Solicitar doação' : 'Comprar'}
        </button>
      `;
      boxCompra.querySelector('#btn-abrir-checkout').addEventListener('click', () => {
        if (!getToken()) {
          mostrarToast('Faça login para realizar uma compra ou reserva.', 'erro');
          return;
        }
        abrirCheckoutCompra(a);
      });
      colDir.appendChild(boxCompra);
    }

    if (!usuario || usuario.id !== a.aluno_id) {
      const chatBox = document.createElement('div');
      chatBox.className = 'painel-box';
      chatBox.style.marginBlock = '0';
      chatBox.innerHTML = `
        <h3 style="margin-top:0;">Conversar com o anunciante</h3>
        <p style="margin:0 0 0.85rem; font-size:0.92rem; color:var(--cor-texto-secundario);">
          Abra o chat exclusivo para visualizar todo o histórico da conversa e combinar os detalhes com ${a.anunciante_nome || 'o anunciante'}.
        </p>
        <button type="button" id="btn-abrir-chat-anuncio" class="btn btn-accent" style="width:100%;">
          Abrir chat
        </button>
      `;
      colDir.appendChild(chatBox);

      chatBox.querySelector('#btn-abrir-chat-anuncio').addEventListener('click', () => {
        abrirChatModal({
          anuncioId: a.id,
          outroUsuarioId: a.aluno_id,
          tituloAnuncio: a.titulo,
          nomeOutro: a.anunciante_nome || 'Anunciante',
        });
      });
    }

    grid.append(colEsq, colDir);
    corpo.appendChild(grid);
  } catch (err) {
    corpo.innerHTML = `<div class="painel-box"><p>${err.message}</p></div>`;
    mostrarToast(err.message, 'erro');
  }
}

function abrirCheckoutCompra(anuncio) {
  const container = document.getElementById('checkout-conteudo');
  alternarModoCheckout(true);
  window.scrollTo({ top: 0, behavior: 'smooth' });

  const formasAceitas = Array.isArray(anuncio.formas_pagamento) && anuncio.formas_pagamento.length > 0
    ? anuncio.formas_pagamento
    : ['pix', 'cartao', 'dinheiro'];

  const nomesForma = {
    dinheiro: 'Dinheiro',
    pix: 'Pix',
    cartao: 'Cartão',
  };

  let formaSelecionada = '';

  container.innerHTML = `
    <div class="painel-box" style="max-width:680px; margin-inline:auto;">
      <h1 id="checkout-titulo" style="margin-top:0;">${anuncio.tipo === 'doacao' ? 'Confirmar solicitação' : 'Finalizar compra'}</h1>
      <p style="margin:0 0 1rem; font-size:0.95rem;">
        <strong id="chk-item-titulo"></strong> — <strong>${formatarMoeda(anuncio.valor, anuncio.tipo)}</strong><br>
        <small>Vendedor: <span id="chk-vendedor"></span> • ${anuncio.campus} (${anuncio.local_entrega})</small>
      </p>

      <div class="form-grupo" id="chk-grupo-forma">
        <label for="chk-select-forma">Forma de pagamento</label>
        <select id="chk-select-forma">
          <option value="">-- Selecione a forma de pagamento --</option>
        </select>
      </div>

      <div id="chk-painel-forma"></div>
      <div id="chk-resultado"></div>
    </div>
  `;

  container.querySelector('#chk-item-titulo').textContent = anuncio.titulo;
  container.querySelector('#chk-vendedor').textContent = anuncio.anunciante_nome;

  const grupoForma = container.querySelector('#chk-grupo-forma');
  const selectForma = container.querySelector('#chk-select-forma');
  const painelForma = container.querySelector('#chk-painel-forma');
  const resultadoWrap = container.querySelector('#chk-resultado');

  const renderPainelForma = () => {
    resultadoWrap.innerHTML = '';

    if (!formaSelecionada) {
      painelForma.innerHTML = '';
      return;
    }

    if (formaSelecionada === 'dinheiro') {
      painelForma.innerHTML = `
        <div class="painel-box" style="margin-block:0;">
          <h3 style="margin-top:0;">Pagamento em Dinheiro</h3>
          <p style="font-size:0.92rem;">
            O pagamento será feito presencialmente no ponto de encontro combinando horário com o vendedor.
          </p>
          <button type="button" id="btn-confirmar-dinheiro" class="btn btn-accent" style="width:100%;">
            Confirmar reserva em Dinheiro
          </button>
        </div>
      `;
      painelForma.querySelector('#btn-confirmar-dinheiro').addEventListener('click', async (ev) => {
        await confirmarTransacaoCheckout(
          ev.currentTarget,
          { anuncio_id: anuncio.id, forma_pagamento: 'dinheiro' },
          'dinheiro'
        );
      });
      return;
    }

    if (formaSelecionada === 'pix') {
      painelForma.innerHTML = `
        <div class="painel-box" style="margin-block:0;">
          <h3 style="margin-top:0;">Pagamento via Pix</h3>
          <p style="font-size:0.92rem;">
            Valor a pagar: <strong>${formatarMoeda(anuncio.valor, anuncio.tipo)}</strong>.
            Clique abaixo para gerar o QR Code e a chave Pix para copiar no seu banco.
          </p>
          <button type="button" id="btn-gerar-pix" class="btn btn-accent" style="width:100%;">
            Realizar pagamento Pix
          </button>
        </div>
      `;
      painelForma.querySelector('#btn-gerar-pix').addEventListener('click', async (ev) => {
        await confirmarTransacaoCheckout(
          ev.currentTarget,
          { anuncio_id: anuncio.id, forma_pagamento: 'pix' },
          'pix'
        );
      });
      return;
    }

    // Cartão
    const maxParc = anuncio.aceita_parcelamento ? Number(anuncio.max_parcelas) || 1 : 1;
    const comJuros = Boolean(anuncio.parcelamento_com_juros);
    const taxaMensal = Number(anuncio.taxa_juros_mensal) || 0;
    const valorTotal = Number(anuncio.valor) || 0;

    let opcoesParcelas = `<option value="1">1x de ${formatarMoeda(valorTotal, 'venda')} (à vista)</option>`;
    if (anuncio.aceita_parcelamento && maxParc > 1 && valorTotal > 0) {
      opcoesParcelas = '';
      for (let i = 1; i <= maxParc; i += 1) {
        if (i === 1) {
          opcoesParcelas += `<option value="1">1x de R$ ${valorTotal.toFixed(2)} (à vista)</option>`;
        } else if (comJuros && taxaMensal > 0) {
          const totalComJuros = valorTotal * Math.pow(1 + taxaMensal / 100, i);
          const parcVal = totalComJuros / i;
          opcoesParcelas += `<option value="${i}">${i}x de R$ ${parcVal.toFixed(2)} (${taxaMensal.toFixed(2)}% a.m. • Total R$ ${totalComJuros.toFixed(2)})</option>`;
        } else {
          const parcVal = valorTotal / i;
          const sufixo = comJuros ? 'com juros' : 'sem juros';
          opcoesParcelas += `<option value="${i}">${i}x de R$ ${parcVal.toFixed(2)} (${sufixo})</option>`;
        }
      }
    }

    painelForma.innerHTML = `
      <form id="form-checkout-cartao" class="painel-box" style="margin-block:0;">
        <h3 style="margin-top:0;">Pagamento com Cartão</h3>
        <div class="form-grupo">
          <label for="chk-select-tipo-cartao">Modalidade do cartão</label>
          <select id="chk-select-tipo-cartao" required>
            <option value="">-- Selecione Débito ou Crédito --</option>
            <option value="debito">Débito</option>
            <option value="credito">Crédito</option>
          </select>
        </div>
        <div id="chk-dados-cartao-wrap" hidden>
          <div class="form-grid">
            <div class="form-grupo" style="grid-column:1 / -1;">
              <label for="chk-cartao-numero">Número do cartão (somente números)</label>
              <input type="text" id="chk-cartao-numero" inputmode="numeric" required maxlength="19" placeholder="0000 0000 0000 0000">
            </div>
            <div class="form-grupo" style="grid-column:1 / -1;">
              <label for="chk-cartao-titular">Nome impresso no cartão (somente letras)</label>
              <input type="text" id="chk-cartao-titular" required placeholder="Nome completo">
            </div>
            <div class="form-grupo">
              <label for="chk-cartao-validade">Validade (LL/NN)</label>
              <input type="text" id="chk-cartao-validade" required maxlength="5" placeholder="EX/28">
            </div>
            <div class="form-grupo">
              <label for="chk-cartao-cvv">CVV (somente números)</label>
              <input type="password" id="chk-cartao-cvv" inputmode="numeric" required maxlength="4" placeholder="123">
            </div>
            <div class="form-grupo" id="chk-grupo-parcelas" hidden style="grid-column:1 / -1;">
              <label for="chk-cartao-parcelas">Parcelamento (Crédito)</label>
              <select id="chk-cartao-parcelas">${opcoesParcelas}</select>
            </div>
          </div>
          <button type="submit" class="btn btn-accent" style="width:100%;">Confirmar pagamento no Cartão</button>
        </div>
      </form>
    `;

    const selectTipoCartao = painelForma.querySelector('#chk-select-tipo-cartao');
    const dadosCartaoWrap = painelForma.querySelector('#chk-dados-cartao-wrap');
    const grupoParcelas = painelForma.querySelector('#chk-grupo-parcelas');
    const inputNumero = painelForma.querySelector('#chk-cartao-numero');
    const inputTitular = painelForma.querySelector('#chk-cartao-titular');
    const inputValidade = painelForma.querySelector('#chk-cartao-validade');
    const inputCvv = painelForma.querySelector('#chk-cartao-cvv');

    selectTipoCartao.addEventListener('change', () => {
      const val = selectTipoCartao.value;
      dadosCartaoWrap.hidden = !val;
      grupoParcelas.hidden = val !== 'credito';
    });

    inputNumero.addEventListener('input', () => {
      const digitos = inputNumero.value.replace(/\D/g, '').slice(0, 16);
      inputNumero.value = digitos.replace(/(\d{4})(?=\d)/g, '$1 ');
    });

    inputTitular.addEventListener('input', () => {
      inputTitular.value = inputTitular.value.replace(/[^a-zA-ZÀ-ÿ\s]/g, '');
    });

    inputValidade.addEventListener('input', () => {
      const bruto = inputValidade.value.replace(/[^a-zA-Z0-9]/g, '');
      let letras = '';
      let numeros = '';
      for (const ch of bruto) {
        if (letras.length < 2 && /[a-zA-Z]/.test(ch)) {
          letras += ch.toUpperCase();
        } else if (letras.length === 2 && numeros.length < 2 && /\d/.test(ch)) {
          numeros += ch;
        }
      }
      inputValidade.value = numeros.length > 0 ? `${letras}/${numeros}` : letras;
    });

    inputCvv.addEventListener('input', () => {
      inputCvv.value = inputCvv.value.replace(/\D/g, '').slice(0, 4);
    });

    painelForma.querySelector('#form-checkout-cartao').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const tipoCartao = selectTipoCartao.value;
      if (!tipoCartao) {
        mostrarToast('Selecione Débito ou Crédito.', 'erro');
        return;
      }
      const digitosCartao = inputNumero.value.replace(/\D/g, '');
      if (digitosCartao.length < 13) {
        mostrarToast('Informe um número de cartão válido (mínimo 13 dígitos).', 'erro');
        return;
      }
      if (inputTitular.value.trim().length < 2) {
        mostrarToast('Informe o nome impresso no cartão (somente letras).', 'erro');
        return;
      }
      if (!/^[A-Z]{2}\/\d{2}$/.test(inputValidade.value.trim())) {
        mostrarToast('Informe a validade no formato LL/NN (ex: EX/28).', 'erro');
        return;
      }
      if (inputCvv.value.length < 3) {
        mostrarToast('Informe o CVV com 3 ou 4 números.', 'erro');
        return;
      }

      const parcelas = tipoCartao === 'credito'
        ? Number(painelForma.querySelector('#chk-cartao-parcelas').value)
        : 1;
      const btn = ev.target.querySelector('button[type="submit"]');
      await confirmarTransacaoCheckout(
        btn,
        {
          anuncio_id: anuncio.id,
          forma_pagamento: 'cartao',
          tipo_cartao: tipoCartao,
          parcelas,
        },
        'cartao'
      );
    });
  };

  async function confirmarTransacaoCheckout(btn, payload, forma) {
    definirEstadoBotao(btn, true, 'Processando...');
    try {
      const resp = await apiFetch('/transacoes', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      mostrarToast(resp.mensagem, 'sucesso');
      painelForma.hidden = true;

      const chavePix = `UFOPA-PIX-${resp.transacao.codigo_qr}`;
      resultadoWrap.innerHTML = `
        <div class="qr-box" style="margin-top:0.5rem;">
          <h3 style="margin-top:0;">${forma === 'pix' ? 'Pix gerado com sucesso!' : 'Pedido confirmado!'}</h3>
          <canvas id="canvas-qr-checkout" width="190" height="190"></canvas>
          ${
            forma === 'pix'
              ? `
                <p style="margin:0.5rem 0 0.25rem; font-weight:700;">Chave Pix (Copia e Cola):</p>
                <p class="codigo-mono" id="texto-chave-pix">${chavePix}</p>
                <button type="button" id="btn-copiar-chave-pix" class="btn btn-secondary" style="margin-bottom:0.75rem;">
                  Copiar chave
                </button>
              `
              : `<p class="codigo-mono">${resp.transacao.codigo_qr}</p>`
          }
          <p style="margin:0.5rem 0; font-size:0.9rem;">
            <strong>Próximo passo:</strong> O vendedor entrará em contato para combinar o horário no campus.
            Acompanhe o status (concluída, cancelada ou atrasada) no seu painel.
          </p>
          <div style="display:flex; gap:0.6rem; justify-content:center; flex-wrap:wrap; margin-top:0.75rem;">
            <a href="perfil.html#sec-transacoes" class="btn btn-primary">Ir para Minhas Compras</a>
            <button type="button" id="btn-checkout-vitrine" class="btn btn-secondary">Voltar à vitrine</button>
          </div>
        </div>
      `;

      desenharQrVisual(
        resultadoWrap.querySelector('#canvas-qr-checkout'),
        forma === 'pix' ? chavePix : resp.transacao.codigo_qr
      );

      const btnCopiarPix = resultadoWrap.querySelector('#btn-copiar-chave-pix');
      if (btnCopiarPix) {
        btnCopiarPix.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(chavePix);
            mostrarToast('Chave Pix copiada para a área de transferência!', 'sucesso');
          } catch {
            mostrarToast('Não foi possível copiar a chave Pix.', 'erro');
          }
        });
      }

      resultadoWrap.querySelector('#btn-checkout-vitrine').addEventListener('click', () => {
        voltarParaVitrine(true);
      });

      await carregarAnuncios();
    } catch (err) {
      mostrarToast(err.message, 'erro');
    } finally {
      definirEstadoBotao(btn, false);
    }
  }

  if (anuncio.tipo === 'doacao') {
    grupoForma.hidden = true;
    painelForma.innerHTML = `
      <div class="painel-box" style="margin-block:0;">
        <h3 style="margin-top:0;">Solicitar doação gratuita</h3>
        <p style="font-size:0.92rem;">
          Este item é uma doação gratuita. Confirme abaixo para reservar e combinar a retirada no campus.
        </p>
        <button type="button" id="btn-confirmar-doacao" class="btn btn-accent" style="width:100%;">
          Confirmar solicitação de doação
        </button>
      </div>
    `;
    painelForma.querySelector('#btn-confirmar-doacao').addEventListener('click', async (ev) => {
      await confirmarTransacaoCheckout(
        ev.currentTarget,
        { anuncio_id: anuncio.id, forma_pagamento: 'dinheiro' },
        'doacao'
      );
    });
    return;
  }

  for (const forma of formasAceitas) {
    const opt = document.createElement('option');
    opt.value = forma;
    opt.textContent = nomesForma[forma] || forma;
    selectForma.appendChild(opt);
  }

  selectForma.addEventListener('change', () => {
    formaSelecionada = selectForma.value;
    painelForma.hidden = false;
    renderPainelForma();
  });

  renderPainelForma();
}

document.addEventListener('DOMContentLoaded', async () => {
  iniciarNavegacao();
  iniciarBannerCookies();
  iniciarCanoasAscii('hero-canoas-canvas');
  renderChipsHistorico();

  document.getElementById('btn-header-favoritos').addEventListener('click', () => {
    if (!getToken()) {
      mostrarToast('Faça login para ver seus anúncios salvos.', 'erro');
      return;
    }
    voltarParaVitrine(true);
    const secaoSalvos = document.getElementById('secao-salvos');
    if (secaoSalvos.hidden) {
      mostrarToast('Você ainda não salvou nenhum anúncio.', 'info');
    } else {
      secaoSalvos.scrollIntoView({ behavior: 'smooth' });
    }
  });

  const btnMaisFiltros = document.getElementById('btn-mais-filtros');
  const painelMaisFiltros = document.getElementById('painel-mais-filtros');
  btnMaisFiltros.addEventListener('click', () => {
    const aberto = !painelMaisFiltros.hidden;
    painelMaisFiltros.hidden = aberto;
    btnMaisFiltros.setAttribute('aria-expanded', aberto ? 'false' : 'true');
  });

  document.getElementById('btn-voltar-vitrine').addEventListener('click', () => {
    voltarParaVitrine(true);
  });

  document.getElementById('btn-voltar-detalhe').addEventListener('click', () => {
    alternarModoDetalhe(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  window.addEventListener('popstate', () => {
    const p = new URLSearchParams(window.location.search);
    const id = Number(p.get('anuncio'));
    if (id > 0) {
      abrirModalDetalhe(id, false);
    } else {
      voltarParaVitrine(false);
    }
  });

  document.getElementById('form-busca-hero').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const termo = document.getElementById('input-busca-hero').value;
    salvarBuscaHistorico(termo);
    estado.pagina = 1;
    carregarAnuncios();
  });

  const formFiltros = document.getElementById('form-filtros');
  formFiltros.addEventListener('submit', (ev) => {
    ev.preventDefault();
    estado.pagina = 1;
    carregarAnuncios();
  });

  formFiltros.querySelectorAll('select').forEach((sel) => {
    sel.addEventListener('change', () => {
      estado.pagina = 1;
      carregarAnuncios();
    });
  });

  document.getElementById('btn-limpar-filtros').addEventListener('click', () => {
    formFiltros.reset();
    document.getElementById('filtro-categoria').value = '';
    document.getElementById('input-busca-hero').value = '';
    document.querySelectorAll('#barra-categorias-olx .cat-tab').forEach((b) => {
      b.classList.toggle('ativo', b.dataset.categoria === '');
    });
    estado.pagina = 1;
    carregarAnuncios();
  });

  document.getElementById('btn-pag-ant').addEventListener('click', () => {
    if (estado.pagina > 1) {
      estado.pagina -= 1;
      carregarAnuncios();
    }
  });

  document.getElementById('btn-pag-prox').addEventListener('click', () => {
    if (estado.pagina < estado.totalPaginas) {
      estado.pagina += 1;
      carregarAnuncios();
    }
  });

  await Promise.all([carregarCategorias(), carregarFavoritos()]);
  await carregarAnuncios();

  const urlParams = new URLSearchParams(window.location.search);
  const anuncioParam = Number(urlParams.get('anuncio'));
  if (anuncioParam > 0) {
    abrirModalDetalhe(anuncioParam);
  }
});
