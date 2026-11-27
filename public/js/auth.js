import { apiFetch, salvarSessao } from './api.js';
import {
  coletarBlocoDiasHorarios,
  definirEstadoBotao,
  iniciarBannerCookies,
  iniciarBlocoDiasHorarios,
  mostrarToast,
} from './ui.js';

function validarCPF(cpfBruto) {
  const digits = String(cpfBruto || '').replace(/\D/g, '');
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;

  let soma = 0;
  for (let i = 0; i < 9; i += 1) soma += Number(digits[i]) * (10 - i);
  let resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  if (resto !== Number(digits[9])) return false;

  soma = 0;
  for (let i = 0; i < 10; i += 1) soma += Number(digits[i]) * (11 - i);
  resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  return resto === Number(digits[10]);
}

document.addEventListener('DOMContentLoaded', () => {
  iniciarBannerCookies();
  iniciarBlocoDiasHorarios('cad-disponibilidade-bloco');

  const inputCpf = document.getElementById('cad-cpf');
  inputCpf.addEventListener('input', () => {
    const d = inputCpf.value.replace(/\D/g, '').slice(0, 11);
    inputCpf.value = d
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  });

  const secaoLogin = document.getElementById('secao-login');
  const secaoCadastro = document.getElementById('secao-cadastro');
  const btnMostrarCadastro = document.getElementById('btn-mostrar-cadastro');
  const btnMostrarLogin = document.getElementById('btn-mostrar-login');
  const formLogin = document.getElementById('form-login');
  const formCadastro = document.getElementById('form-cadastro');

  btnMostrarCadastro.addEventListener('click', () => {
    secaoLogin.hidden = true;
    secaoCadastro.hidden = false;
    document.getElementById('cad-nome').focus();
  });

  btnMostrarLogin.addEventListener('click', () => {
    secaoCadastro.hidden = true;
    secaoLogin.hidden = false;
    document.getElementById('login-email').focus();
  });

  formLogin.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const btn = formLogin.querySelector('button[type="submit"]');
    definirEstadoBotao(btn, true, 'Entrando...');

    try {
      const email = document.getElementById('login-email').value.trim();
      const senha = document.getElementById('login-senha').value;
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, senha }),
      });

      salvarSessao(data.token, data.aluno);
      mostrarToast('Login realizado! Redirecionando...', 'sucesso');
      setTimeout(() => {
        window.location.href = 'perfil.html';
      }, 600);
    } catch (err) {
      mostrarToast(err.message, 'erro');
    } finally {
      definirEstadoBotao(btn, false);
    }
  });

  formCadastro.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!validarCPF(inputCpf.value)) {
      mostrarToast('CPF inválido. Verifique os dígitos informados.', 'erro');
      inputCpf.focus();
      return;
    }

    const email = document.getElementById('cad-email').value.trim().toLowerCase();
    if (!email.endsWith('@discente.ufopa.edu.br')) {
      mostrarToast('Use seu e-mail institucional (@discente.ufopa.edu.br).', 'erro');
      return;
    }

    const btn = formCadastro.querySelector('button[type="submit"]');
    definirEstadoBotao(btn, true, 'Validando...');

    try {
      const formData = new FormData(formCadastro);
      const disp = coletarBlocoDiasHorarios('cad-disponibilidade-bloco');
      formData.set('dias_universidade', disp.dias.join(','));
      if (disp.horarioResumo) formData.set('horario_aula', disp.horarioResumo);
      formData.set('aceite_termos', document.getElementById('cad-termos').checked ? 'true' : 'false');

      const data = await apiFetch('/auth/cadastro', {
        method: 'POST',
        body: formData,
      });

      salvarSessao(data.token, data.aluno);
      mostrarToast('Cadastro validado com sucesso!', 'sucesso');
      setTimeout(() => {
        window.location.href = 'perfil.html';
      }, 700);
    } catch (err) {
      mostrarToast(err.message, 'erro');
    } finally {
      definirEstadoBotao(btn, false);
    }
  });
});
