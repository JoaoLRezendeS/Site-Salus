require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");
const bcrypt = require("bcrypt");
const multer = require("multer");
const nodemailer = require("nodemailer");
const crypto = require("crypto");

const app = express();
const PORT = 3000;

const pool = mysql.createPool({
  host: process.env.MYSQLHOST,
  user: process.env.MYSQLUSER,
  password: process.env.MYSQLPASSWORD,
  database: process.env.MYSQL_DATABASE,
  port: process.env.MYSQLPORT,
  ssl: { rejectUnauthorized: false },
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 60000,
  acquireTimeout: 60000
});

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
});
const tokens = new Map();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use("/images", express.static(path.join(__dirname, "public", "images")));
app.use("/images", express.static(path.join(__dirname, "public", "filme-img")));

const upload = multer({
  storage: multer.diskStorage({
    destination: (_, __, cb) => cb(null, path.join(__dirname, "public/uploads")),
    filename: (_, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
  })
});

const generateRandomId = len => Array.from({ length: len }, () => "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 62)]).join("");

function validarDataNascimento(data) {
  if (!data) return { valida: false, erro: 'Data de nascimento é obrigatória' };
  const nascimento = new Date(data), hoje = new Date();
  hoje.setHours(0,0,0,0); nascimento.setHours(0,0,0,0);
  if (isNaN(nascimento.getTime())) return { valida: false, erro: 'Data inválida' };
  if (nascimento > hoje) return { valida: false, erro: 'Data de nascimento não pode ser no futuro' };
  const idadeMin = new Date(); idadeMin.setFullYear(hoje.getFullYear() - 13);
  if (nascimento > idadeMin) return { valida: false, erro: 'Idade mínima é 13 anos' };
  const idadeMax = new Date(); idadeMax.setFullYear(hoje.getFullYear() - 120);
  if (nascimento < idadeMax) return { valida: false, erro: 'Data muito antiga (máximo 120 anos)' };
  return { valida: true };
}

app.post("/cadastro", async (req, res) => {
  const { nome, pronome, genero, sexualidade, nascimento, email, senha } = req.body;
  if (![nome, pronome, genero, sexualidade, nascimento, email, senha].every(Boolean))
    return res.status(400).json({ success: false, message: "Preencha todos os campos." });
  const validacaoData = validarDataNascimento(nascimento);
  if (!validacaoData.valida) return res.status(400).json({ success: false, message: validacaoData.erro });
  try {
    const [existe] = await pool.execute("SELECT id FROM usuarios WHERE email = ?", [email]);
    if (existe.length) return res.status(409).json({ success: false, message: "E-mail já cadastrado." });
    const senhaCriptografada = await bcrypt.hash(senha, 10);

    const id = generateRandomId(9);
    await pool.execute(
      `INSERT INTO usuarios (id, nome, pronome, genero, sexualidade, nascimento, email, senha)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, nome, pronome, genero, sexualidade, nascimento, email, senhaCriptografada]
    );
    res.json({ success: true, message: "Cadastro realizado com sucesso!" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Erro ao cadastrar." });
  }
});

app.post("/login", async (req, res) => {
  const { email, senha } = req.body;
  try {
    const [rows] = await pool.execute("SELECT * FROM usuarios WHERE email = ?", [email]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(senha, user.senha)))
      return res.status(400).json({ success: false, message: "Credenciais inválidas." });
    const { senha: _, ...userData } = user;
    res.json({ success: true, message: "Login bem-sucedido!", user: userData });
  } catch {
    res.status(500).json({ success: false, message: "Erro ao fazer login." });
  }
});

app.post("/esqueci-a-senha", async (req, res) => {
  const { email } = req.body;
  try {
    const [rows] = await pool.execute("SELECT * FROM usuarios WHERE email = ?", [email]);
    if (!rows.length) return res.status(404).json({ success: false, message: "E-mail não cadastrado." });
    const token = crypto.randomBytes(32).toString("hex");
    tokens.set(token, { email, expira: Date.now() + 3600000 });
    const link = `http://localhost:${PORT}/recuperar-a-senha?token=${token}`;
    await transporter.sendMail({
      from: `Salus T <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Recuperação de Senha - Salus T",
      html: `<p><a href="${link}">Clique aqui para redefinir sua senha</a></p>`
    });
    res.json({ success: true, message: "E-mail enviado com sucesso." });
  } catch {
    res.status(500).json({ success: false, message: "Erro ao processar." });
  }
});

app.post("/redefinir-senha", async (req, res) => {
  const { token, novaSenha } = req.body;
  const dados = tokens.get(token);
  if (!dados || dados.expira < Date.now())
    return res.status(400).json({ success: false, message: "Token inválido ou expirado." });
  try {
    const hash = await bcrypt.hash(novaSenha, 10);
    await pool.execute("UPDATE usuarios SET senha = ? WHERE email = ?", [hash, dados.email]);
    tokens.delete(token);
    res.json({ success: true, message: "Senha atualizada com sucesso!" });
  } catch {
    res.status(500).json({ success: false, message: "Erro ao redefinir senha." });
  }
});

app.get("/usuarios/email/:email", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT id, nome, pronome, genero, sexualidade, nascimento, email FROM usuarios WHERE email = ?`,
      [decodeURIComponent(req.params.email)]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: "Usuário não encontrado." });
    res.json({ success: true, user: rows[0] });
  } catch {
    res.status(500).json({ success: false, message: "Erro ao buscar usuário." });
  }
});

app.post("/atualizar-perfil", async (req, res) => {
  const { email, nome, pronome, genero, sexualidade, nascimento } = req.body;
  const validacaoData = validarDataNascimento(nascimento);
  if (!validacaoData.valida) return res.status(400).json({ success: false, message: validacaoData.erro });
  try {
    const [updateResult] = await pool.execute(
      `UPDATE usuarios SET nome = ?, pronome = ?, genero = ?, sexualidade = ?, nascimento = ? WHERE email = ?`,
      [nome, pronome, genero, sexualidade, nascimento, email]
    );
    if (!updateResult.affectedRows) return res.status(404).json({ success: false, message: "Usuário não encontrado." });
    const [updatedUserRows] = await pool.execute(
      `SELECT id, nome, pronome, genero, sexualidade, nascimento, email FROM usuarios WHERE email = ?`,
      [email]
    );
    res.json({ success: true, user: updatedUserRows[0] });
  } catch {
    res.status(500).json({ success: false, message: "Erro ao atualizar perfil." });
  }
});

app.post("/postagens", upload.single("imagem"), async (req, res) => {
  const { titulo, descricao, id_usuario, filme } = req.body;
  const imagem = req.file ? `/uploads/${req.file.filename}` : null;
  console.log("POST /postagens req.body:", req.body, "req.file:", req.file);

  console.log("id_usuario:", id_usuario, "titulo:", titulo, "descricao:", descricao, "filme:", filme, "imagem:", imagem);

  const safeIdUsuario = typeof id_usuario === "undefined" ? null : id_usuario;
  const safeTitulo = typeof titulo === "undefined" ? null : titulo;
  const safeDescricao = typeof descricao === "undefined" ? null : descricao;
  const safeFilme = typeof filme === "undefined" ? null : filme;

  try {
    const [result] = await pool.execute(
      `INSERT INTO postagens (id_usuario, titulo, descricao, imagem, data, filme)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        safeIdUsuario,
        safeTitulo,
        safeDescricao,
        imagem,
        new Date(),
        safeFilme
      ]
    );
    res.status(201).json({ id: result.insertId, id_usuario, titulo, descricao, imagem, filme });
  } catch (err) {
    console.error("Erro ao criar postagem:", err);
    res.status(500).json({ success: false, message: "Erro ao criar postagem." });
  }
});

app.get("/postagens", async (req, res) => {
  try {
    let query = `SELECT p.*, u.nome FROM postagens p JOIN usuarios u ON p.id_usuario = u.id`;
    const params = [];
    if (req.query.filme) {
      query += ` WHERE p.filme = ?`;
      params.push(req.query.filme);
    }
    query += ` ORDER BY p.data DESC`;
    const [rows] = await pool.execute(query, params);
    res.json(rows);
  } catch {
    res.status(500).json({ success: false, message: "Erro ao buscar postagens." });
  }
});

app.post("/api/rate-movie", async (req, res) => {
  const { userId, filmeTitulo, estrelas } = req.body;
  if (!userId || !filmeTitulo || estrelas === undefined || estrelas < 1 || estrelas > 5)
    return res.status(400).json({ success: false, message: "Dados de avaliação inválidos." });
  try {
    await pool.execute(
      `INSERT INTO avaliacoes_estrelas (usuario_id, filme_titulo, estrelas, timestamp)
       VALUES (?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE estrelas = VALUES(estrelas), timestamp = NOW()`,
      [userId, filmeTitulo, estrelas]
    );
    res.json({ success: true, message: "Avaliação salva com sucesso." });
  } catch {
    res.status(500).json({ success: false, message: "Erro ao salvar avaliação." });
  }
});

app.get("/api/user-ratings/:userId", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT filme_titulo, estrelas, timestamp FROM avaliacoes_estrelas WHERE usuario_id = ? ORDER BY timestamp DESC`,
      [req.params.userId]
    );
    res.json(rows);
  } catch {
    res.status(500).json({ success: false, message: "Erro ao buscar avaliações do usuário." });
  }
});

app.get("/api/postagens", async (req, res) => {
  try {
    console.log('🔍 Buscando postagens...');
    const [rows] = await pool.execute(
      `SELECT id, id_usuario, titulo, descricao, imagem, data, filme, votos
       FROM postagens 
       ORDER BY data DESC 
       LIMIT 20`
    );
    console.log('📊 Postagens encontradas:', rows.length);
    console.log('📝 Primeiras postagens:', rows.slice(0, 2));
    res.json({ success: true, postagens: rows });
  } catch (error) {
    console.error('❌ Erro ao buscar postagens:', error);
    res.status(500).json({ success: false, message: "Erro ao buscar postagens." });
  }
});


app.get("/api/comentarios/:postId", async (req, res) => {
  try {
    const { postId } = req.params;
    console.log("🔍 Buscando comentários para post:", postId);
    
    const [comentarios] = await pool.execute(`
      SELECT 
        c.*,
        u.nome as autor
      FROM comentarios c
      LEFT JOIN usuarios u ON c.id_usuario = u.id
      WHERE c.id_postagem = ?
      ORDER BY c.data DESC
    `, [postId]);
    
    console.log("✅ Comentários encontrados:", comentarios.length);
    res.json(comentarios);
  } catch (error) {
    console.error("❌ Erro ao buscar comentários:", error);
    res.status(500).json({ error: "Erro ao carregar comentários" });
  }
});

app.post("/api/comentarios", async (req, res) => {
  try {
    const { post_id, texto, autor, user_id } = req.body;
    console.log("💬 Criando comentário:", { post_id, texto, autor, user_id });
    
    if (!post_id || !texto || !user_id) {
      return res.status(400).json({ error: "Dados obrigatórios: post_id, texto, user_id" });
    }
    
    const [result] = await pool.execute(`
      INSERT INTO comentarios (id_postagem, texto, id_usuario)
      VALUES (?, ?, ?)
    `, [post_id, texto, user_id]);
    
    console.log("✅ Comentário criado com ID:", result.insertId);
    
    const [comentario] = await pool.execute(`
      SELECT 
        c.*,
        u.nome as autor
      FROM comentarios c
      LEFT JOIN usuarios u ON c.id_usuario = u.id
      WHERE c.id = ?
    `, [result.insertId]);
    
    res.json(comentario[0]);
  } catch (error) {
    console.error("❌ Erro ao criar comentário:", error);
    res.status(500).json({ error: "Erro ao enviar comentário" });
  }
});

app.get("/api/comentarios/count/:postId", async (req, res) => {
  try {
    const { postId } = req.params;
    
    const [result] = await pool.execute(`
      SELECT COUNT(*) as count FROM comentarios WHERE id_postagem = ?
    `, [postId]);
    
    res.json({ count: result[0].count });
  } catch (error) {
    console.error("❌ Erro ao contar comentários:", error);
    res.status(500).json({ error: "Erro ao contar comentários" });
  }
});


app.post('/verificar-usuario', async (req, res) => {
  const { email } = req.body;
  console.log('🔍 Verificando usuário:', email);

  if (!email) {
    return res.status(400).json({ error: 'E-mail é obrigatório.' });
  }

  try {
    const [rows] = await pool.execute('SELECT id, email FROM usuarios WHERE email = ?', [email]);
    const usuario = rows[0];

    if (usuario) {
      console.log('✅ Usuário existente encontrado:', usuario.id);
      res.json({ novoUsuario: false, usuario });
    } else {
      console.log('👤 Novo usuário detectado');
      res.json({ novoUsuario: true });
    }
  } catch (error) {
    console.error('❌ Erro ao verificar usuário:', error);
    res.status(500).json({ error: 'Erro interno do servidor.' });
  }
});

app.get('/usuarios-oauth/email/:email', async (req, res) => {
  const email = decodeURIComponent(req.params.email);
  console.log('🔍 Buscando dados do usuário (OAuth):', email);

  try {
    const [rows] = await pool.execute('SELECT * FROM usuarios WHERE email = ?', [email]);
    const usuario = rows[0];

    if (usuario) {
      console.log('✅ Dados do usuário encontrados');
      res.json(usuario);
    } else {
      console.log('❌ Usuário não encontrado');
      res.status(404).json({ error: 'Usuário não encontrado.' });
    }
  } catch (error) {
    console.error('❌ Erro ao buscar usuário:', error);
    res.status(500).json({ error: 'Erro interno do servidor.' });
  }
});

app.post('/completar-cadastro', async (req, res) => {
  const { nome, pronome, genero, sexualidade, nascimento, email } = req.body;
  console.log('📝 Completando cadastro para:', email);

  if (!nome || !pronome || !genero || !sexualidade || !nascimento || !email) {
    return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
  }

  try {
    const [existingUsers] = await pool.execute('SELECT id FROM usuarios WHERE email = ?', [email]);
    const usuarioExistente = existingUsers[0];

    if (usuarioExistente) {
      console.log('📝 Atualizando usuário existente:', usuarioExistente.id);
      await pool.execute(`
        UPDATE usuarios 
        SET nome = ?, pronome = ?, genero = ?, sexualidade = ?, nascimento = ? 
        WHERE email = ?
      `, [nome, pronome, genero, sexualidade, nascimento, email]);
      
      const [updatedUsers] = await pool.execute('SELECT * FROM usuarios WHERE email = ?', [email]);
      const usuario = updatedUsers[0];
      
      console.log('✅ Cadastro atualizado com sucesso');
      res.json(usuario);
    } else {
      console.log('👤 Criando novo usuário');
      const id = generateRandomId(9);
      await pool.execute(`
        INSERT INTO usuarios (id, nome, pronome, genero, sexualidade, nascimento, email) 
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [id, nome, pronome, genero, sexualidade, nascimento, email]);
      
      const [newUsers] = await pool.execute('SELECT * FROM usuarios WHERE id = ?', [id]);
      const usuario = newUsers[0];
      
      console.log('✅ Novo usuário criado com sucesso');
      res.json(usuario);
    }
  } catch (error) {
    console.error('❌ Erro ao completar cadastro:', error);
    res.status(500).json({ error: 'Erro interno do servidor.' });
  }
});

app.get("/api/test-comentarios", (req, res) => {
  res.json({ message: "Rota de comentários funcionando!", timestamp: new Date() });
});

app.delete("/api/postagens/:postId", async (req, res) => {
  try {
    const { postId } = req.params;
    const { user_id } = req.body;
    
    console.log("🗑️ Tentativa de exclusão:", { postId, user_id });
    
    if (!user_id) {
      return res.status(400).json({ success: false, message: "ID do usuário é obrigatório" });
    }
    
    const [posts] = await pool.execute(
      "SELECT id_usuario FROM postagens WHERE id = ?",
      [postId]
    );
    
    if (posts.length === 0) {
      return res.status(404).json({ success: false, message: "Post não encontrado" });
    }
    
    if (posts[0].id_usuario !== user_id) {
      return res.status(403).json({ success: false, message: "Você só pode excluir seus próprios posts" });
    }
    
    await pool.execute("DELETE FROM comentarios WHERE id_postagem = ?", [postId]);
    console.log("🗑️ Comentários relacionados excluídos");
    
    const [result] = await pool.execute("DELETE FROM postagens WHERE id = ?", [postId]);
    
    if (result.affectedRows > 0) {
      console.log("✅ Post excluído com sucesso");
      res.json({ success: true, message: "Post excluído com sucesso" });
    } else {
      res.status(500).json({ success: false, message: "Erro ao excluir post" });
    }
    
  } catch (error) {
    console.error("❌ Erro ao excluir post:", error);
    res.status(500).json({ success: false, message: "Erro interno do servidor" });
  }
});


["/", "/perfil", "/home", "/mapa", "/filmes", "/cadastro", "/completar-cadastro", "/esqueci-a-senha", "/redefinir-senha"].forEach(route =>
  app.get(route, (req, res) =>
    res.sendFile(path.join(__dirname, "views", route === "/" ? "index.html" : route.replace("/", "") + ".html"))
  )
);

app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
