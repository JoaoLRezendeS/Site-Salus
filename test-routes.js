// Teste simples das rotas de comentários e exclusão
const PORT = 3000;
const BASE_URL = `http://localhost:${PORT}`;

console.log('🧪 Testando rotas...');

// Teste da rota de teste de comentários
fetch(`${BASE_URL}/api/test-comentarios`)
  .then(res => res.json())
  .then(data => {
    console.log('✅ Rota de teste funcionando:', data);
  })
  .catch(err => {
    console.error('❌ Erro na rota de teste:', err);
  });

// Teste da rota de contagem de comentários
fetch(`${BASE_URL}/api/comentarios/count/1`)
  .then(res => {
    if (res.ok) {
      return res.json();
    }
    throw new Error(`Status: ${res.status}`);
  })
  .then(data => {
    console.log('✅ Rota de contagem funcionando:', data);
  })
  .catch(err => {
    console.error('❌ Erro na rota de contagem:', err);
  });

console.log('🧪 Testes iniciados. Verifique o console em alguns segundos...');
