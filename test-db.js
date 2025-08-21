const mysql = require('mysql2/promise');
require('dotenv').config();

async function testDB() {
    const pool = mysql.createPool({
        host: process.env.MYSQLHOST,
        user: process.env.MYSQLUSER,
        password: process.env.MYSQLPASSWORD,
        database: process.env.MYSQL_DATABASE,
        port: process.env.MYSQLPORT,
        ssl: { rejectUnauthorized: false }
    });

    try {
        const [rows] = await pool.execute('SELECT id, id_usuario, titulo, descricao, imagem, data, filme FROM postagens ORDER BY data DESC LIMIT 5');
        console.log('Postagens no banco:', rows.length);
        rows.forEach(p => {
            console.log('- ID:', p.id);
            console.log('  Título:', p.titulo);
            console.log('  Usuário:', p.id_usuario);
            console.log('  Imagem:', p.imagem);
            console.log('  Data:', p.data);
            console.log('  ---');
        });
    } catch (error) {
        console.error('Erro:', error);
    } finally {
        process.exit();
    }
}

testDB();
