require("dotenv").config();
const mysql = require("mysql2/promise");

const config = {
  host: process.env.MYSQLHOST,
  user: process.env.MYSQLUSER,
  password: process.env.MYSQLPASSWORD,
  database: process.env.MYSQL_DATABASE,
  port: process.env.MYSQLPORT,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

async function createTables() {
  let connection;
  
  try {
    console.log("🔗 Conectando ao banco de dados...");
    connection = await mysql.createConnection(config);
    console.log("✅ Conectado ao MySQL!");

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id VARCHAR(255) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        senha VARCHAR(255) NOT NULL,
        nome VARCHAR(255),
        pronome VARCHAR(100),
        genero VARCHAR(100),
        sexualidade VARCHAR(100),
        nascimento DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log("✅ Tabela 'usuarios' verificada");

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS postagens (
        id INT AUTO_INCREMENT PRIMARY KEY,
        titulo VARCHAR(255) NOT NULL,
        descricao TEXT NOT NULL,
        id_usuario VARCHAR(255) NOT NULL,
        imagem VARCHAR(500),
        filme VARCHAR(255),
        data TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        votos INT DEFAULT 0,
        FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE CASCADE
      )
    `);
    console.log("✅ Tabela 'postagens' verificada");

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS comentarios (
        id INT AUTO_INCREMENT PRIMARY KEY,
        id_usuario VARCHAR(255) NOT NULL,
        id_postagem INT NOT NULL,
        texto TEXT NOT NULL,
        data TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE CASCADE,
        FOREIGN KEY (id_postagem) REFERENCES postagens(id) ON DELETE CASCADE
      )
    `);
    console.log("✅ Tabela 'comentarios' verificada");

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS curtidas (
        id INT AUTO_INCREMENT PRIMARY KEY,
        id_usuario VARCHAR(255) NOT NULL,
        id_postagem INT NOT NULL,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE CASCADE,
        FOREIGN KEY (id_postagem) REFERENCES postagens(id) ON DELETE CASCADE
      )
    `);
    console.log("✅ Tabela 'curtidas' verificada");

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS avaliacoes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        id_usuario VARCHAR(255) NOT NULL,
        id_postagem INT NOT NULL,
        nota INT NOT NULL CHECK (nota >= 1 AND nota <= 5),
        data TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE CASCADE,
        FOREIGN KEY (id_postagem) REFERENCES postagens(id) ON DELETE CASCADE
      )
    `);
    console.log("✅ Tabela 'avaliacoes' verificada");


    await connection.execute(`
      CREATE TABLE IF NOT EXISTS interacoes_grafo (
        id INT AUTO_INCREMENT PRIMARY KEY,
        usuario_id VARCHAR(255) NOT NULL,
        filme_titulo VARCHAR(255) NOT NULL,
        tipo_interacao VARCHAR(50) NOT NULL,
        peso DECIMAL(3,2) DEFAULT 1.00,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("✅ Tabela 'interacoes_grafo' criada");

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS avaliacoes_estrelas (
        id INT AUTO_INCREMENT PRIMARY KEY,
        usuario_id VARCHAR(255) NOT NULL,
        filme_titulo VARCHAR(255) NOT NULL,
        estrelas INT NOT NULL,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("✅ Tabela 'avaliacoes_estrelas' criada");

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS curtidas_filmes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        usuario_id VARCHAR(255) NOT NULL,
        filme_titulo VARCHAR(255) NOT NULL,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await connection.execute(`DROP VIEW IF EXISTS vw_analise_usuarios`);
    console.log("✅ View 'vw_analise_usuarios' excluída (se existir)");

    console.log("✅ Tabela 'curtidas_filmes' criada");

    console.log("\n🎉 BANCO CONFIGURADO COM SUCESSO!");
    console.log("📊 Estrutura mantida:");
    console.log("   ✅ Suas tabelas originais intactas");
    console.log("   ✅ 3 tabelas do grafo adicionadas");
    console.log("   ✅ Sem views, triggers ou complexidades");
    console.log("   ✅ Compatível com seu sistema atual");

  } catch (error) {
    console.error("❌ Erro ao configurar banco:", error);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
      console.log("🔌 Conexão fechada");
    }
  }
}

if (require.main === module) {
  createTables()
    .then(() => {
      console.log("🚀 Configuração concluída!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Falha:", error);
      process.exit(1);
    });
}

module.exports = {
  createTables,
  config
};

