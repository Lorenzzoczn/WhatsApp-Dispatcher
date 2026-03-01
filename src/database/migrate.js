const fs = require('fs');
const path = require('path');
const db = require('./db');

async function migrate() {
  try {
    console.log('Executando migrations...');
    
    const schema = fs.readFileSync(
      path.join(__dirname, 'schema.sql'),
      'utf8'
    );
    
    await db.query(schema);
    
    console.log('✓ Migrations executadas com sucesso!');
    process.exit(0);
  } catch (error) {
    console.error('Erro ao executar migrations:', error);
    process.exit(1);
  }
}

migrate();
