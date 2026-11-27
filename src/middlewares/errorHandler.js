function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // JSON malformado enviado pelo cliente
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ erro: 'JSON inválido na requisição.' });
  }

  // Erros de upload do Multer
  if (err.name === 'MulterError') {
    const mensagens = {
      LIMIT_FILE_SIZE: 'Arquivo excede o tamanho máximo permitido.',
      LIMIT_FILE_COUNT: 'Número máximo de arquivos por envio excedido (máximo 10).',
      LIMIT_UNEXPECTED_FILE: 'Campo de arquivo inesperado no envio.',
    };
    return res.status(400).json({
      erro: mensagens[err.code] || `Erro no upload: ${err.message}`,
    });
  }

  const status = err.statusCode || err.status || 500;
  const mensagem =
    status >= 500
      ? 'Erro interno do servidor. Tente novamente em instantes.'
      : err.message || 'Requisição inválida.';

  if (status >= 500) {
    console.error('[Erro Interno]', err);
  }

  return res.status(status).json({ erro: mensagem });
}

module.exports = errorHandler;
