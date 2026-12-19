# Jardel Cabelos — Agenda

Painel web responsivo para uma barbearia, com identidade visual verde e dourado, animação de entrada, motion design, cards 3D e suporte a movimento reduzido.

## Funcionalidades
- Agenda diária/semanal, criação e edição de horários, cancelamento e conclusão, com bloqueio de sobreposição.
- Cadastro de clientes e serviços, durações e preços personalizáveis.
- Recebimentos por data de pagamento e forma de pagamento; despesas registradas; fechamento diário/semanal/mensal e CSV.
- Backup JSON com validação e restauração, modo de demonstração separado.
- Valores calculados em centavos para evitar erros de arredondamento. Sem dependências externas.

## Dados e privacidade
Esta primeira versão é **local-first**: usa localStorage no navegador. Não tem conta, banco remoto ou sincronização entre aparelhos. Dados de cada perfil/navegador são independentes. Não compartilhar o perfil com outras pessoas; guardar backups regulares em local seguro. A aplicação não transmite registros a um servidor. Limpar dados do navegador pode apagar registros. O saldo exibido é receitas menos despesas registradas, não lucro contábil. Os preços iniciais estão em branco para você configurar os reais.

## Desenvolvimento
Node.js 20+.
- `npm test` — testes da lógica de negócio.
- `npm run build` — gera o diretório `dist/`.
- `npm run dev` — servidor local (Python 3) na porta 4173.

## Vercel
Importe este repositório como projeto estático. O arquivo vercel.json define o build e a pasta de saída. A hospedagem da interface não é um backup dos dados.
