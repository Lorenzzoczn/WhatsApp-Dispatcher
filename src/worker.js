const db = require('./database/db');
const whatsappService = require('./services/whatsapp');
require('dotenv').config();

class Worker {
  constructor() {
    this.isRunning = false;
    this.interval = 10000; // 10 segundos
  }

  async start() {
    console.log('🚀 Worker iniciado');
    
    try {
      await whatsappService.initialize();
    } catch (error) {
      console.error('Erro ao inicializar WhatsApp:', error);
    }

    this.isRunning = true;
    this.run();
  }

  async run() {
    while (this.isRunning) {
      try {
        await this.processarFilaEnvio();
        await this.processarFluxos();
      } catch (error) {
        console.error('Erro no worker:', error);
      }

      await this.sleep(this.interval);
    }
  }

  async processarFilaEnvio() {
    try {
      const result = await db.query(
        `SELECT * FROM fila_envio 
        WHERE status = 'pendente' 
        AND agendado_para <= NOW() 
        ORDER BY agendado_para 
        LIMIT 10`
      );

      for (const item of result.rows) {
        try {
          console.log(`Enviando mensagem para ${item.telefone}...`);
          
          await whatsappService.sendMessage(item.telefone, item.mensagem);

          await db.query(
            'UPDATE fila_envio SET status = $1, enviado_em = NOW() WHERE id = $2',
            ['enviado', item.id]
          );

          console.log(`✓ Mensagem enviada para ${item.telefone}`);
        } catch (error) {
          console.error(`Erro ao enviar para ${item.telefone}:`, error);
          
          await db.query(
            'UPDATE fila_envio SET status = $1, erro = $2 WHERE id = $3',
            ['erro', error.message, item.id]
          );
        }
      }
    } catch (error) {
      console.error('Erro ao processar fila de envio:', error);
    }
  }

  async processarFluxos() {
    try {
      const result = await db.query(
        `SELECT ef.*, c.telefone, c.nome 
        FROM execucao_fluxo ef
        JOIN contatos c ON c.id = ef.contato_id
        WHERE ef.status = 'em_andamento' 
        AND ef.proxima_execucao <= NOW()
        LIMIT 10`
      );

      for (const execucao of result.rows) {
        try {
          await this.processarProximaEtapa(execucao);
        } catch (error) {
          console.error(`Erro ao processar fluxo ${execucao.id}:`, error);
        }
      }
    } catch (error) {
      console.error('Erro ao processar fluxos:', error);
    }
  }

  async processarProximaEtapa(execucao) {
    const proximaEtapa = execucao.etapa_atual + 1;

    const etapa = await db.query(
      'SELECT * FROM fluxo_etapas WHERE fluxo_id = $1 AND ordem = $2',
      [execucao.fluxo_id, proximaEtapa]
    );

    if (etapa.rows.length === 0) {
      await db.query(
        'UPDATE execucao_fluxo SET status = $1, finalizado_em = NOW() WHERE id = $2',
        ['concluido', execucao.id]
      );
      console.log(`✓ Fluxo ${execucao.fluxo_id} concluído para contato ${execucao.contato_id}`);
      return;
    }

    const proximaExecucao = new Date(
      Date.now() + etapa.rows[0].delay_minutos * 60 * 1000
    );

    await db.query(
      `INSERT INTO fila_envio 
      (contato_id, telefone, mensagem, tipo, referencia_id, execucao_fluxo_id, agendado_para) 
      VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        execucao.contato_id,
        execucao.telefone,
        etapa.rows[0].mensagem,
        'fluxo',
        execucao.fluxo_id,
        execucao.id,
        proximaExecucao
      ]
    );

    await db.query(
      'UPDATE execucao_fluxo SET etapa_atual = $1, proxima_execucao = $2 WHERE id = $3',
      [proximaEtapa, proximaExecucao, execucao.id]
    );

    console.log(`✓ Próxima etapa agendada para contato ${execucao.contato_id}`);
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  stop() {
    console.log('Parando worker...');
    this.isRunning = false;
  }
}

const worker = new Worker();

process.on('SIGINT', () => {
  worker.stop();
  process.exit(0);
});

process.on('SIGTERM', () => {
  worker.stop();
  process.exit(0);
});

worker.start();
