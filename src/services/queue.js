const Queue = require('bull');
const whatsappService = require('./whatsapp');
const db = require('../database/db');

const messageQueue = new Queue('message-queue', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
  },
});

// Processar mensagens da fila
messageQueue.process(async (job) => {
  const { filaId, telefone, mensagem } = job.data;

  try {
    await whatsappService.sendMessage(telefone, mensagem);

    await db.query(
      'UPDATE fila_envio SET status = $1, enviado_em = NOW() WHERE id = $2',
      ['enviado', filaId]
    );

    return { success: true, filaId };
  } catch (error) {
    await db.query(
      'UPDATE fila_envio SET status = $1, erro = $2 WHERE id = $3',
      ['erro', error.message, filaId]
    );

    throw error;
  }
});

// Adicionar mensagem à fila
async function addToQueue(filaId, telefone, mensagem, delay = 0) {
  await messageQueue.add(
    { filaId, telefone, mensagem },
    { delay: delay * 1000 }
  );
}

module.exports = {
  messageQueue,
  addToQueue,
};
