const usaMesmaOrigem =
  window.location.hostname === 'localhost' && window.location.port === '3000';

export const SERVER_ORIGIN = usaMesmaOrigem ? '' : 'http://localhost:3000';
const API_BASE = `${SERVER_ORIGIN}/api`;

export function resolverMidiaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${SERVER_ORIGIN}${url}`;
}

export function getToken() {
  return localStorage.getItem('ufopa_token') || '';
}

export function getUsuarioSalvo() {
  try {
    const raw = localStorage.getItem('ufopa_aluno');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function salvarSessao(token, aluno) {
  localStorage.setItem('ufopa_token', token);
  localStorage.setItem('ufopa_aluno', JSON.stringify(aluno));
}

export function limparSessao() {
  localStorage.removeItem('ufopa_token');
  localStorage.removeItem('ufopa_aluno');
}

export async function apiFetch(caminho, opcoes = {}) {
  const headers = new Headers(opcoes.headers || {});
  const token = getToken();

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const isFormData = opcoes.body instanceof FormData;
  if (!isFormData && opcoes.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const resposta = await fetch(`${API_BASE}${caminho}`, {
    ...opcoes,
    headers,
  });

  const tipo = resposta.headers.get('content-type') || '';
  const dados = tipo.includes('application/json') ? await resposta.json() : {};

  if (!resposta.ok) {
    if (resposta.status === 401) {
      limparSessao();
    }
    throw new Error(dados.erro || `Erro na requisição (${resposta.status})`);
  }

  return dados;
}
