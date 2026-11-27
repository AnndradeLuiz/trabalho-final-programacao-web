import { apiFetch, getToken, limparSessao, resolverMidiaUrl, salvarSessao } from './api.js';
import { abrirChatModal } from './chat-modal.js';
import { desenharQrVisual, iniciarLeitorCamera } from './qrcode-helper.js';
import {
  coletarBlocoDiasHorarios,
  definirEstadoBotao,
  formatarMoeda,
  iniciarBannerCookies,
  iniciarBlocoDiasHorarios,
  iniciarNavegacao,
  mostrarToast,
  preencherBlocoDiasHorarios,
  renderSkeletonCards,
} from './ui.js';

let usuarioAtual = null;
let pararCamera = null;

async function carregarPerfil() {
  let me;
  try {
    me = await apiFetch('/auth/me');
  } catch (err) {
    limparSessao();
    window.location.href = 'auth.html';
    return;
  }
  usuarioAtual = me.aluno;
  salvarSessao(getToken(), usuarioAtual);

  document.getElementById('titulo-perfil').textContent = usuarioAtual.nome;
  document.getElementById('perfil-subtitulo').textContent =
    `${usuarioAtual.email} • ${usuarioAtual.curso} • ${usuarioAtual.campus}`;

  const avatar = document.getElementById('perfil-avatar');
  if (usuarioAtual.foto_perfil_url) {
    avatar.src = resolverMidiaUrl(usuarioAtual.foto_perfil_url);
    avatar.style.display = 'block';
  }

  document.getElementById('perf-nome').value = usuarioAtual.nome;
  document.getElementById('perf-curso').value = usuarioAtual.curso;
  document.getElementById('perf-campus').value = usuarioAtual.campus;
  preencherBlocoDiasHorarios(
    'perf-disponibilidade-bloco',
    usuarioAtual.dias_universidade,
    usuarioAtual.horario_aula
  );

  // Pré-preenche anúncio com disponibilidade do aluno
  if (!document.getElementById('anuncio-edit-id').value) {
    document.getElementById('an-curso').value = usuarioAtual.curso;
    document.getElementById('an-campus').value = usuarioAtual.campus;
    preencherBlocoDiasHorarios(
      'an-disponibilidade-bloco',
      usuarioAtual.dias_universidade,
      usuarioAtual.horario_aula
    );
  }

  const rep = await apiFetch(`/alunos/${usuarioAtual.id}/reputacao`);
  const m = rep.metricas;
  const grid = document.getElementById('perfil-metricas');
  grid.innerHTML = `
    <div class="metrica-item"><span>Vendas concluídas</span><p class="metrica-valor">${m.vendas_concluidas}</p></div>
    <div class="metrica-item"><span>Vendas canceladas</span><p class="metrica-valor">${m.vendas_canceladas}</p></div>
    <div class="metrica-item"><span>Tempo médio resp.</span><p class="metrica-valor">${m.tempo_medio_resposta_min !== null ? `${m.tempo_medio_resposta_min} min` : '-'}</p></div>
    <div class="metrica-item"><span>Avaliação média</span><p class="metrica-valor">${m.nota_media !== null ? `${m.nota_media} ★` : '-'}</p></div>
  `;
}

async function carregarCategoriasAnuncio() {
  const data = await apiFetch('/categorias');
  const select = document.getElementById('an-categoria');
  select.innerHTML = '';
  for (const c of data.categorias) {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.nome;
    select.appendChild(opt);
  }
}

async function carregarMeusAnuncios() {
  const lista = document.getElementById('lista-meus-anuncios');
  renderSkeletonCards(lista, 3);

  try {
    const data = await apiFetch(`/anuncios?aluno_id=${usuarioAtual.id}&limit=50`);
    lista.innerHTML = '';
    if (data.anuncios.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'Você ainda não publicou anúncios.';
      lista.appendChild(li);
      return;
    }

    for (const a of data.anuncios) {
      const li = document.createElement('li');
      const card = document.createElement('article');
      card.className = 'anuncio-card';

      const titulo = document.createElement('h3');
      titulo.className = 'card-titulo';
      titulo.textContent = a.titulo;

      const preco = document.createElement('p');
      preco.className = 'card-preco';
      preco.textContent = `${formatarMoeda(a.valor, a.tipo)} (${a.status})`;

      const acoes = document.createElement('div');
      acoes.className = 'card-acoes';

      const btnEditar = document.createElement('button');
      btnEditar.type = 'button';
      btnEditar.className = 'btn btn-secondary';
      btnEditar.textContent = 'Editar';
      btnEditar.disabled = a.status === 'vendido';
      btnEditar.addEventListener('click', () => preencherEdicaoAnuncio(a));

      const btnExcluir = document.createElement('button');
      btnExcluir.type = 'button';
      btnExcluir.className = 'btn btn-danger';
      btnExcluir.textContent = 'Excluir';
      btnExcluir.disabled = a.status !== 'disponivel';
      btnExcluir.addEventListener('click', () => excluirAnuncio(a.id, btnExcluir));

      acoes.append(btnEditar, btnExcluir);
      card.append(titulo, preco, acoes);
      li.appendChild(card);
      lista.appendChild(li);
    }
  } catch (err) {
    lista.innerHTML = '';
    mostrarToast(err.message, 'erro');
  }
}

function mostrarVisaoPerfil(visao) {
  const principal = document.getElementById('perfil-visao-principal');
  const editarPerfil = document.getElementById('sec-editar-perfil');
  const formAnuncio = document.getElementById('sec-form-anuncio');

  if (principal) principal.hidden = visao !== 'principal';
  if (editarPerfil) editarPerfil.hidden = visao !== 'editar-perfil';
  if (formAnuncio) formAnuncio.hidden = visao !== 'form-anuncio';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetarFormularioAnuncio() {
  document.getElementById('form-anuncio').reset();
  document.getElementById('anuncio-edit-id').value = '';
  document.getElementById('titulo-tela-anuncio').textContent = 'Publicar Novo Anúncio';
  document.getElementById('titulo-form-anuncio').textContent = 'Dados do Anúncio';
  document.getElementById('subtitulo-form-anuncio').textContent =
    'Preencha os detalhes do produto ou doação para os alunos da UFOPA.';
  document.getElementById('btn-salvar-anuncio').textContent = 'Publicar anúncio';
  atualizarVisibilidadeDoacaoEPagamento();
  if (usuarioAtual) {
    preencherBlocoDiasHorarios(
      'an-disponibilidade-bloco',
      usuarioAtual.dias_universidade,
      usuarioAtual.horario_aula
    );
  }
}

function preencherEdicaoAnuncio(a) {
  document.getElementById('anuncio-edit-id').value = a.id;
  document.getElementById('titulo-tela-anuncio').textContent = 'Editar Anúncio';
  document.getElementById('titulo-form-anuncio').textContent = 'Atualizar Dados do Anúncio';
  document.getElementById('subtitulo-form-anuncio').textContent = a.titulo || 'Atualize as informações do seu anúncio.';
  document.getElementById('an-titulo').value = a.titulo;
  document.getElementById('an-categoria').value = a.categoria_id;
  if (a.tipo === 'doacao') {
    document.getElementById('an-doar-sim').checked = true;
  } else {
    document.getElementById('an-doar-nao').checked = true;
  }
  document.getElementById('an-valor').value = a.valor;
  document.getElementById('an-curso').value = a.curso;
  document.getElementById('an-campus').value = a.campus;
  document.getElementById('an-local').value = a.local_entrega;
  preencherBlocoDiasHorarios(
    'an-disponibilidade-bloco',
    a.dias_disponiveis,
    a.horario_disponivel
  );

  const formas = Array.isArray(a.formas_pagamento) && a.formas_pagamento.length > 0
    ? a.formas_pagamento
    : ['pix', 'cartao', 'dinheiro'];
  document.querySelectorAll('input[name="an-forma-pgto"]').forEach((cb) => {
    cb.checked = formas.includes(cb.value);
  });
  document.getElementById('an-aceita-parcelamento').checked = Boolean(a.aceita_parcelamento);
  document.getElementById('an-max-parcelas').value = String(a.max_parcelas || 1);
  document.getElementById('an-juros').value = a.parcelamento_com_juros ? 'true' : 'false';
  document.getElementById('an-taxa-juros').value = a.taxa_juros_mensal > 0 ? String(a.taxa_juros_mensal) : '';
  atualizarVisibilidadeDoacaoEPagamento();

  document.getElementById('an-descricao').value = a.descricao;
  document.getElementById('btn-salvar-anuncio').textContent = 'Salvar alterações';
  document.getElementById('btn-cancelar-edicao').hidden = false;
  mostrarVisaoPerfil('form-anuncio');
}

async function excluirAnuncio(id, btn) {
  definirEstadoBotao(btn, true, 'Excluindo...');
  try {
    const resp = await apiFetch(`/anuncios/${id}`, { method: 'DELETE' });
    mostrarToast(resp.mensagem, 'sucesso');
    await carregarMeusAnuncios();
  } catch (err) {
    mostrarToast(err.message, 'erro');
  } finally {
    definirEstadoBotao(btn, false);
  }
}

function formatarResumoStatusTransacao(t) {
  if (t.status === 'liberado') {
    return { texto: 'Concluída', cor: 'var(--cor-verde)', fundo: '#dff2e6' };
  }
  if (t.status === 'cancelado') {
    return { texto: 'Cancelada', cor: '#8b1e24', fundo: '#fde2e4' };
  }
  if (t.atrasada) {
    return { texto: 'Atrasada (combine o horário urgente)', cor: '#7c2d12', fundo: '#ffedd5' };
  }
  return { texto: 'Aguardando combinação / entrega', cor: 'var(--cor-texto-sobre-rosa)', fundo: '#fce4ec' };
}

function formatarDetalhePagamento(t) {
  let base = t.forma_pagamento.toUpperCase();
  if (t.forma_pagamento === 'cartao' && t.tipo_cartao) {
    base += ` (${t.tipo_cartao === 'credito' ? `Crédito ${t.parcelas || 1}x` : 'Débito'})`;
  }
  return base;
}

function atualizarVisibilidadeCartaoPerfil() {
  const cbCartao = document.getElementById('an-pgto-cartao');
  const blocoCartao = document.getElementById('bloco-config-cartao');
  const cbParc = document.getElementById('an-aceita-parcelamento');
  const grupoParcelas = document.getElementById('grupo-parcelas');
  const grupoJuros = document.getElementById('grupo-juros');
  const selectJuros = document.getElementById('an-juros');
  const grupoTaxaJuros = document.getElementById('grupo-taxa-juros');

  if (!cbCartao || !blocoCartao) return;
  blocoCartao.hidden = !cbCartao.checked;
  const mostrarParc = cbCartao.checked && cbParc && cbParc.checked;
  if (grupoParcelas) grupoParcelas.hidden = !mostrarParc;
  if (grupoJuros) grupoJuros.hidden = !mostrarParc;
  if (grupoTaxaJuros) {
    const comJuros = mostrarParc && selectJuros && selectJuros.value === 'true';
    grupoTaxaJuros.hidden = !comJuros;
  }
}

function atualizarVisibilidadeDoacaoEPagamento() {
  const ehDoacao = document.getElementById('an-doar-sim')?.checked;
  const grupoValor = document.getElementById('grupo-an-valor');
  const fieldsetPgto = document.getElementById('fieldset-pagamento');
  const inputValor = document.getElementById('an-valor');

  if (grupoValor) grupoValor.hidden = Boolean(ehDoacao);
  if (fieldsetPgto) fieldsetPgto.hidden = Boolean(ehDoacao);
  if (ehDoacao && inputValor) {
    inputValor.value = '0';
  }
  atualizarVisibilidadeCartaoPerfil();
}

async function carregarTransacoes() {
  const comprasEl = document.getElementById('lista-compras');
  const vendasEl = document.getElementById('lista-vendas');

  try {
    const data = await apiFetch('/transacoes/minhas');

    const contCompras = document.getElementById('cont-compras');
    const contVendas = document.getElementById('cont-vendas');
    if (contCompras) contCompras.textContent = String(data.compras.length);
    if (contVendas) contVendas.textContent = String(data.vendas.length);

    comprasEl.innerHTML = '';
    if (data.compras.length === 0) {
      comprasEl.textContent = '0 compras registradas.';
    } else {
      for (const t of data.compras) {
        const statusInfo = formatarResumoStatusTransacao(t);
        const box = document.createElement('article');
        box.className = 'anuncio-card';
        box.style.marginBottom = '1rem';
        box.innerHTML = `
          <h4 style="margin:0;"></h4>
          <p style="margin:0.25rem 0;">
            Pagamento: <strong>${formatarDetalhePagamento(t)}</strong> •
            <span style="display:inline-block; padding:0.15rem 0.5rem; border-radius:999px; font-weight:700; font-size:0.82rem; background:${statusInfo.fundo}; color:${statusInfo.cor};">${statusInfo.texto}</span>
          </p>
          <p style="margin:0; font-size:0.88rem;">Entrega: ${t.local_entrega} (${t.horario_disponivel})</p>
        `;
        box.querySelector('h4').textContent = `${t.anuncio_titulo} — R$ ${Number(t.valor).toFixed(2)}`;

        if (t.status === 'retido' || t.status === 'aguardando_entrega') {
          const acoesWrap = document.createElement('div');
          acoesWrap.style.cssText = 'display:flex; gap:0.5rem; flex-wrap:wrap; margin-top:0.5rem;';

          const linkContato = document.createElement('a');
          linkContato.href = `index.html?anuncio=${t.anuncio_id}`;
          linkContato.className = 'btn btn-secondary';
          linkContato.textContent = 'Entrar em contato com vendedor';
          acoesWrap.appendChild(linkContato);

          let qrWrap = null;
          if (t.codigo_qr) {
            qrWrap = document.createElement('div');
            qrWrap.className = 'qr-box';
            qrWrap.hidden = true;
            const canvas = document.createElement('canvas');
            canvas.width = 160;
            canvas.height = 160;
            const codeP = document.createElement('p');
            codeP.className = 'codigo-mono';
            codeP.textContent = t.codigo_qr;
            qrWrap.append(canvas, codeP);

            let qrDesenhado = false;
            const btnGerarCodigo = document.createElement('button');
            btnGerarCodigo.type = 'button';
            btnGerarCodigo.className = 'btn btn-accent';
            btnGerarCodigo.textContent = 'Gerar código / QR Code';
            btnGerarCodigo.addEventListener('click', () => {
              const abrir = qrWrap.hidden;
              qrWrap.hidden = !abrir;
              if (abrir && !qrDesenhado) {
                desenharQrVisual(canvas, t.codigo_qr);
                qrDesenhado = true;
              }
              btnGerarCodigo.textContent = abrir ? 'Ocultar código' : 'Gerar código / QR Code';
            });
            acoesWrap.appendChild(btnGerarCodigo);
          }

          const btnCancel = document.createElement('button');
          btnCancel.type = 'button';
          btnCancel.className = 'btn btn-danger';
          btnCancel.textContent = 'Cancelar pedido';
          btnCancel.addEventListener('click', async () => {
            definirEstadoBotao(btnCancel, true, 'Cancelando...');
            try {
              const r = await apiFetch(`/transacoes/${t.id}/cancelar`, { method: 'PATCH' });
              mostrarToast(r.mensagem, 'sucesso');
              await Promise.all([carregarTransacoes(), carregarPerfil()]);
            } catch (err) {
              mostrarToast(err.message, 'erro');
            } finally {
              definirEstadoBotao(btnCancel, false);
            }
          });
          acoesWrap.appendChild(btnCancel);

          box.appendChild(acoesWrap);
          if (qrWrap) box.appendChild(qrWrap);
        }

        if (t.status === 'liberado' && t.avaliacao_nota === null) {
          const formAv = document.createElement('form');
          formAv.style.cssText = 'display:flex; gap:0.4rem; flex-wrap:wrap; margin-top:0.5rem;';
          formAv.innerHTML = `
            <select name="nota" style="min-height:44px; padding:0.4rem; border-radius:8px;">
              <option value="5">5 ★</option><option value="4">4 ★</option><option value="3">3 ★</option>
              <option value="2">2 ★</option><option value="1">1 ★</option>
            </select>
            <input type="text" name="comentario" placeholder="Comentário opcional" style="flex:1; min-height:44px; padding:0.4rem; border-radius:8px;">
            <button type="submit" class="btn btn-accent">Avaliar</button>
          `;
          formAv.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            try {
              const nota = Number(formAv.nota.value);
              const comentario = formAv.comentario.value;
              const r = await apiFetch(`/transacoes/${t.id}/avaliar`, {
                method: 'POST',
                body: JSON.stringify({ avaliacao_nota: nota, avaliacao_comentario: comentario }),
              });
              mostrarToast(r.mensagem, 'sucesso');
              await carregarTransacoes();
            } catch (err) {
              mostrarToast(err.message, 'erro');
            }
          });
          box.appendChild(formAv);
        }
        comprasEl.appendChild(box);
      }
    }

    vendasEl.innerHTML = '';
    if (data.vendas.length === 0) {
      vendasEl.textContent = '0 vendas registradas.';
    } else {
      for (const v of data.vendas) {
        const statusInfo = formatarResumoStatusTransacao(v);
        const box = document.createElement('article');
        box.className = 'anuncio-card';
        box.style.marginBottom = '1rem';
        box.innerHTML = `
          <h4 style="margin:0;"></h4>
          <p style="margin:0;">Comprador: <strong class="comp-nome"></strong></p>
          <p style="margin:0.25rem 0;">
            Pagamento: <strong>${formatarDetalhePagamento(v)}</strong> •
            <span style="display:inline-block; padding:0.15rem 0.5rem; border-radius:999px; font-weight:700; font-size:0.82rem; background:${statusInfo.fundo}; color:${statusInfo.cor};">${statusInfo.texto}</span>
          </p>
        `;
        box.querySelector('h4').textContent = `${v.anuncio_titulo} — R$ ${Number(v.valor).toFixed(2)}`;
        box.querySelector('.comp-nome').textContent = v.comprador_nome;

        if (v.status === 'retido' || v.status === 'aguardando_entrega') {
          const avisoContato = document.createElement('p');
          avisoContato.style.cssText = 'margin:0.35rem 0; font-size:0.88rem;';
          avisoContato.textContent = v.atrasada
            ? 'Atenção: venda atrasada! Entre em contato com o comprador para combinar o horário.'
            : 'Entre em contato com o comprador para combinar o horário da entrega no campus.';
          box.appendChild(avisoContato);

          const acoesWrap = document.createElement('div');
          acoesWrap.style.cssText = 'display:flex; gap:0.5rem; flex-wrap:wrap; margin-top:0.35rem;';

          const btnContato = document.createElement('button');
          btnContato.type = 'button';
          btnContato.className = 'btn btn-secondary';
          btnContato.textContent = 'Entrar em contato';
          btnContato.addEventListener('click', () => {
            document.getElementById('lista-conversas').scrollIntoView({ behavior: 'smooth' });
            mostrarToast(`Envie uma mensagem para ${v.comprador_nome} em Mensagens e Dúvidas.`, 'info');
          });

          const btnConfirmar = document.createElement('button');
          btnConfirmar.type = 'button';
          btnConfirmar.className = 'btn btn-accent';
          btnConfirmar.textContent = 'Confirmar entrega (código)';
          btnConfirmar.addEventListener('click', () => abrirScannerModal(v.id));

          acoesWrap.append(btnContato, btnConfirmar);
          box.appendChild(acoesWrap);
        }
        vendasEl.appendChild(box);
      }
    }
  } catch (err) {
    mostrarToast(err.message, 'erro');
  }
}

function abrirScannerModal(transacaoId) {
  const modal = document.getElementById('modal-scanner');
  document.getElementById('scanner-transacao-id').value = transacaoId;
  document.getElementById('input-codigo-manual').value = '';
  modal.showModal();

  const video = document.getElementById('video-scanner');
  pararCamera = iniciarLeitorCamera(
    video,
    (codigoLido) => {
      document.getElementById('input-codigo-manual').value = codigoLido.trim().toUpperCase();
      mostrarToast('QR Code lido pela câmera! Confirme para liberar.', 'sucesso');
    },
    (aviso) => mostrarToast(aviso, 'info')
  );
}

async function carregarConversas() {
  const container = document.getElementById('lista-conversas');
  const contConversas = document.getElementById('cont-conversas');
  try {
    const data = await apiFetch('/mensagens/minhas');
    if (contConversas) contConversas.textContent = String(data.conversas.length);
    container.innerHTML = '';
    if (data.conversas.length === 0) {
      container.textContent = 'Nenhuma mensagem no momento.';
      return;
    }

    for (const c of data.conversas) {
      const box = document.createElement('article');
      box.className = 'anuncio-card conversa-card-linha';
      box.style.marginBottom = '0.9rem';
      box.style.cursor = 'default';
      box.innerHTML = `
        <div class="conversa-card-info">
          <h4 style="margin:0 0 0.25rem;"></h4>
          <p style="margin:0; font-size:0.9rem; color:var(--cor-texto-secundario);" class="ultima-msg"></p>
        </div>
        <button type="button" class="btn btn-accent btn-abrir-chat">Abrir chat</button>
      `;
      box.querySelector('h4').textContent = `${c.anuncio_titulo} — com ${c.outro_nome}`;
      const autorUltima = c.ultima_mensagem_minha ? 'Você' : c.outro_nome;
      box.querySelector('.ultima-msg').textContent = `Última mensagem (${autorUltima}): "${c.ultima_mensagem}"`;
      box.querySelector('.btn-abrir-chat').addEventListener('click', () => {
        abrirChatModal({
          anuncioId: c.anuncio_id,
          outroUsuarioId: c.outro_id,
          tituloAnuncio: c.anuncio_titulo,
          nomeOutro: c.outro_nome,
          aoEnviar: async () => {
            await Promise.all([carregarConversas(), carregarPerfil()]);
          },
        });
      });
      container.appendChild(box);
    }
  } catch (err) {
    mostrarToast(err.message, 'erro');
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  if (!getToken()) {
    window.location.href = 'auth.html';
    return;
  }

  iniciarNavegacao();
  iniciarBannerCookies();
  iniciarBlocoDiasHorarios('perf-disponibilidade-bloco');
  iniciarBlocoDiasHorarios('an-disponibilidade-bloco');

  document.getElementById('btn-acao-editar-perfil').addEventListener('click', () => {
    mostrarVisaoPerfil('editar-perfil');
  });

  document.getElementById('btn-acao-anunciar').addEventListener('click', () => {
    resetarFormularioAnuncio();
    mostrarVisaoPerfil('form-anuncio');
  });

  document.getElementById('an-pgto-cartao').addEventListener('change', atualizarVisibilidadeCartaoPerfil);
  document.getElementById('an-aceita-parcelamento').addEventListener('change', atualizarVisibilidadeCartaoPerfil);
  document.getElementById('an-juros').addEventListener('change', atualizarVisibilidadeCartaoPerfil);
  document.getElementById('an-doar-nao').addEventListener('change', atualizarVisibilidadeDoacaoEPagamento);
  document.getElementById('an-doar-sim').addEventListener('change', atualizarVisibilidadeDoacaoEPagamento);
  atualizarVisibilidadeDoacaoEPagamento();

  document.getElementById('btn-fechar-scanner').addEventListener('click', () => {
    if (pararCamera) pararCamera();
    document.getElementById('modal-scanner').close();
  });

  document.getElementById('form-confirmar-codigo').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const id = document.getElementById('scanner-transacao-id').value;
    const codigo = document.getElementById('input-codigo-manual').value.trim();
    const btn = ev.target.querySelector('button[type="submit"]');
    definirEstadoBotao(btn, true, 'Confirmando...');

    try {
      const resp = await apiFetch(`/transacoes/${id}/confirmar`, {
        method: 'POST',
        body: JSON.stringify({ codigo_qr: codigo }),
      });
      if (pararCamera) pararCamera();
      document.getElementById('modal-scanner').close();
      mostrarToast(resp.mensagem, 'sucesso');
      await Promise.all([carregarTransacoes(), carregarMeusAnuncios(), carregarPerfil()]);
    } catch (err) {
      mostrarToast(err.message, 'erro');
    } finally {
      definirEstadoBotao(btn, false);
    }
  });

  document.getElementById('form-perfil').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const btn = ev.target.querySelector('button[type="submit"]');
    definirEstadoBotao(btn, true, 'Salvando...');
    try {
      const formData = new FormData(ev.target);
      const disp = coletarBlocoDiasHorarios('perf-disponibilidade-bloco');
      formData.set('dias_universidade', disp.dias.join(','));
      formData.set('horario_aula', disp.horarioResumo);

      const resp = await apiFetch('/alunos/perfil', {
        method: 'PUT',
        body: formData,
      });
      mostrarToast(resp.mensagem, 'sucesso');
      mostrarVisaoPerfil('principal');
      await carregarPerfil();
    } catch (err) {
      mostrarToast(err.message, 'erro');
    } finally {
      definirEstadoBotao(btn, false);
    }
  });

  document.getElementById('btn-cancelar-perfil').addEventListener('click', () => {
    if (usuarioAtual) {
      document.getElementById('perf-nome').value = usuarioAtual.nome;
      document.getElementById('perf-curso').value = usuarioAtual.curso;
      document.getElementById('perf-campus').value = usuarioAtual.campus;
      preencherBlocoDiasHorarios(
        'perf-disponibilidade-bloco',
        usuarioAtual.dias_universidade,
        usuarioAtual.horario_aula
      );
    }
    document.getElementById('perf-foto').value = '';
    mostrarVisaoPerfil('principal');
  });

  document.getElementById('btn-cancelar-edicao').addEventListener('click', () => {
    resetarFormularioAnuncio();
    mostrarVisaoPerfil('principal');
  });

  document.getElementById('form-anuncio').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const disp = coletarBlocoDiasHorarios('an-disponibilidade-bloco');
    if (disp.dias.length === 0) {
      mostrarToast('Selecione pelo menos um dia disponível no campus.', 'erro');
      return;
    }

    const ehDoacao = document.getElementById('an-doar-sim').checked;
    const formasSelecionadas = Array.from(
      document.querySelectorAll('input[name="an-forma-pgto"]:checked')
    ).map((cb) => cb.value);

    if (!ehDoacao && formasSelecionadas.length === 0) {
      mostrarToast('Selecione pelo menos uma forma de pagamento aceita.', 'erro');
      return;
    }

    const editId = document.getElementById('anuncio-edit-id').value;
    const btn = document.getElementById('btn-salvar-anuncio');
    definirEstadoBotao(btn, true, 'Enviando...');

    try {
      const formData = new FormData(ev.target);
      formData.set('tipo', ehDoacao ? 'doacao' : 'venda');
      formData.set('dias_disponiveis', disp.dias.join(','));
      formData.set('horario_disponivel', disp.horarioResumo);
      if (ehDoacao) {
        formData.set('valor', '0');
        formData.set('formas_pagamento', 'dinheiro');
        formData.set('aceita_parcelamento', 'false');
        formData.set('max_parcelas', '1');
        formData.set('parcelamento_com_juros', 'false');
        formData.set('taxa_juros_mensal', '0');
      } else {
        formData.set('formas_pagamento', formasSelecionadas.join(','));
        formData.set(
          'aceita_parcelamento',
          document.getElementById('an-aceita-parcelamento').checked ? 'true' : 'false'
        );
        formData.set('max_parcelas', document.getElementById('an-max-parcelas').value);
        formData.set('parcelamento_com_juros', document.getElementById('an-juros').value);
        formData.set('taxa_juros_mensal', document.getElementById('an-taxa-juros').value || '0');
      }

      const rota = editId ? `/anuncios/${editId}` : '/anuncios';
      const metodo = editId ? 'PUT' : 'POST';
      const resp = await apiFetch(rota, { method: metodo, body: formData });

      mostrarToast(resp.mensagem, 'sucesso');
      resetarFormularioAnuncio();
      mostrarVisaoPerfil('principal');
      await carregarMeusAnuncios();
    } catch (err) {
      mostrarToast(err.message, 'erro');
    } finally {
      definirEstadoBotao(btn, false);
    }
  });

  await Promise.all([carregarPerfil(), carregarCategoriasAnuncio()]);
  await Promise.all([carregarMeusAnuncios(), carregarTransacoes(), carregarConversas()]);
});
