🔧 INSTRUÇÕES PARA CORRIGIR OS COMENTÁRIOS

❌ PROBLEMA: Erro 404 nas rotas de comentários
📋 CAUSA: As novas rotas de comentários foram adicionadas mas o servidor precisa ser reiniciado

✅ SOLUÇÃO:

1. **PARAR O SERVIDOR:**
   - No terminal onde o servidor está rodando, pressione Ctrl+C
   - OU mate o processo: taskkill /F /PID 20888 (substitua pelo PID atual)

2. **REINICIAR O SERVIDOR:**
   ```bash
   cd c:\source\Site-main
   node server.js
   ```

3. **VERIFICAR SE FUNCIONOU:**
   - Acesse http://localhost:3000/api/test-comentarios
   - Deve retornar: {"message": "Rota de comentários funcionando!", "timestamp": "..."}

4. **REATIVAR CONTADORES:**
   - Após reiniciar, descomente a linha no post-renderer.js linha ~180:
   ```javascript
   // DE:
   // this.carregarContadorComentarios(post.id);
   
   // PARA:
   this.carregarContadorComentarios(post.id);
   ```

🚀 **FUNCIONALIDADES IMPLEMENTADAS:**
- ✅ Sistema completo de comentários
- ✅ Modal para visualizar e adicionar comentários  
- ✅ Contador dinâmico por post
- ✅ Backend com rotas para buscar, criar e contar comentários
- ✅ Login com Google corrigido

📝 **ROTAS ADICIONADAS:**
- GET /api/comentarios/:postId - Buscar comentários
- POST /api/comentarios - Criar comentário  
- GET /api/comentarios/count/:postId - Contar comentários
- GET /api/test-comentarios - Teste (remover depois)

⚡ **APÓS REINICIAR O SERVIDOR:**
- Clique no ícone de comentários em qualquer post
- Modal abrirá mostrando comentários existentes
- Adicione novos comentários no formulário
- Contadores serão atualizados automaticamente
