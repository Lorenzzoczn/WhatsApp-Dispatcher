const wppconnect = require('@wppconnect-team/wppconnect');
require('dotenv').config();

class WhatsAppService {
  constructor() {
    this.client = null;
    this.isReady = false;
    this.mockMode = process.env.WPPCONNECT_MOCK === 'true';
  }

  async initialize() {
    if (this.mockMode) {
      console.log('⚠️  Modo MOCK ativado - mensagens não serão enviadas');
      this.isReady = true;
      return;
    }

    try {
      this.client = await wppconnect.create({
        session: process.env.WPPCONNECT_SESSION || 'dispatcher-session',
        catchQR: (base64Qr, asciiQR) => {
          console.log('QR Code gerado:');
          console.log(asciiQR);
        },
        statusFind: (statusSession, session) => {
          console.log('Status:', statusSession);
        },
      });

      this.isReady = true;
      console.log('✓ WhatsApp conectado com sucesso!');
    } catch (error) {
      console.error('Erro ao conectar WhatsApp:', error);
      throw error;
    }
  }

  async sendMessage(phone, message) {
    if (this.mockMode) {
      console.log(`[MOCK] Enviando para ${phone}: ${message.substring(0, 50)}...`);
      return { success: true, mock: true };
    }

    if (!this.isReady) {
      throw new Error('WhatsApp não está conectado');
    }

    try {
      const formattedPhone = phone.replace(/\D/g, '') + '@c.us';
      await this.client.sendText(formattedPhone, message);
      return { success: true };
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      throw error;
    }
  }
}

module.exports = new WhatsAppService();
