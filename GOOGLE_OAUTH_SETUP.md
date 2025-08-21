# 🔑 Configuração do Google OAuth - Salus T

## ⚠️ IMPORTANTE: Client ID Necessário

Para o login com Google funcionar, você precisa configurar um **Client ID** válido no Google Cloud Console.

## 🛠️ Como Configurar

### 1. **Acesse o Google Cloud Console**
```
🔗 https://console.cloud.google.com/
```

### 2. **Crie ou Selecione um Projeto**
- Clique em "Select a project" no topo
- Crie um novo projeto ou selecione um existente
- Nome sugerido: "Salus-T-OAuth"

### 3. **Ative a API necessária**
- Vá em "APIs & Services" > "Library"
- Procure por "Google+ API" ou "Google Identity Services"
- Clique em "Enable"

### 4. **Criar Credenciais OAuth 2.0**
- Vá em "APIs & Services" > "Credentials"
- Clique em "Create Credentials" > "OAuth 2.0 Client ID"
- Selecione "Web application"

### 5. **Configure as URLs autorizadas**

**Origens JavaScript autorizadas:**
```
http://localhost:3000
https://localhost:3000
http://127.0.0.1:3000
```

**URIs de redirecionamento autorizados:**
```
http://localhost:3000
http://localhost:3000/
https://localhost:3000
https://localhost:3000/
```

### 6. **Copie o Client ID**
- Após criar, copie o Client ID gerado
- Ele terá formato: `123456789-abcdef.apps.googleusercontent.com`

### 7. **Atualize o Código**

**No arquivo `views/index.html`, linha ~104:**
```javascript
client_id: "YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com", 
```

**Substitua por:**
```javascript
client_id: "SEU_CLIENT_ID_REAL_AQUI.apps.googleusercontent.com", 
```

## 🧪 Testando

1. **Reinicie o servidor**
```bash
node server.js
```

2. **Acesse o site**
```
http://localhost:3000
```

3. **Clique no ícone do Google**
- Deve abrir o modal oficial do Google
- Selecione uma conta
- Complete o perfil se for novo usuário
- Seja redirecionado para a home se for usuário existente

## 🎯 Fluxo Funcional

### ✅ Novo Usuário:
1. Clica no Google → Modal do Google abre
2. Faz login → Redireciona para `/completar-cadastro.html`
3. Preenche dados → Cadastro salvo no banco
4. Redireciona para `/home`

### ✅ Usuário Existente:
1. Clica no Google → Modal do Google abre
2. Faz login → Verifica se dados estão completos
3. Redireciona direto para `/home`

## 🔧 Arquivos Atualizados

- ✅ `views/index.html` - Interface de login reativada
- ✅ `views/completar-cadastro.html` - Página criada
- ✅ `public/script/login-google.js` - Callback atualizado
- ✅ `public/script/completar-cadastro.js` - Script existente
- ✅ `server.js` - Rotas adicionadas:
  - `POST /verificar-usuario`
  - `GET /usuarios/email/:email`
  - `POST /completar-cadastro`

## 🚀 Status

✅ **Pronto para usar** - Basta configurar o Client ID!

---

**💡 Dica:** Se não configurar o Client ID, o sistema continuará funcionando normalmente com login por email, mas mostrará uma mensagem educativa quando clicar no Google.
