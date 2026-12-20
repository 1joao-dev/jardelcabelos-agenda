# Acesso online — Jardel Cabelos

O app possui três perfis: **owner** (dono / developer), **admin** (barbeiro) e **client** (cliente). A opção escolhida na interface não concede permissões: elas são determinadas no banco a partir da conta autenticada e do e-mail confirmado.

## Ativação

1. Crie ou selecione um projeto Supabase dedicado ao Jardel Cabelos. Não reutilize tabelas de outros apps.
2. Execute a migration `supabase/migrations/202612200001_studio.sql` no SQL Editor do Supabase. Ela cria o armazenamento privado, as funções autenticadas, a lista de administradores e o controle de conflito de reservas.
3. Em Authentication, habilite autenticação por e-mail e confirmação de e-mail. Configure Site URL `https://jardelcabelos-agenda.vercel.app` e URLs de redirecionamento permitidas `https://jardelcabelos-agenda.vercel.app/entrar.html`. Para uso público, configure um provedor de SMTP; verifique os limites de envio antes de liberar.
4. No SQL Editor, autorize o e-mail confirmado do proprietário:
   ```sql
   insert into studio_private.staff(email, role)
   values (lower('EMAIL_DO_DONO'), 'owner');
   ```
   O proprietário cria sua própria conta e senha em **Dono / Dev → Primeiro acesso** e confirma o e-mail. Em Configurações → Gerenciar acessos, autoriza o e-mail do administrador. O administrador cria a conta usando esse e-mail. Não coloque senhas no GitHub.
5. No projeto Vercel, configure as variáveis `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (ou `SUPABASE_ANON_KEY`) e, **somente após aplicar a migration e configurar o dono**, `STUDIO_AUTH_ENABLED=true`. Redeploy. Não use service-role keys na aplicação.
6. Entre como dono e configure **Horário de funcionamento**. Os agendamentos online começam desabilitados; defina dias, horários e preços dos serviços antes de liberar. O cliente poderá reservar de 30 em 30 minutos, respeitando duração, conflitos, o horário local de Fortaleza e janela de 60 dias. Máximo de cinco reservas futuras por cliente.
7. Antes da ativação, faça backup dos registros locais. Após ativar, o dono pode migrá-los de um navegador se a agenda online estiver vazia. A cópia de origem permanece no navegador. Não importe um backup em uma agenda ativa sem revisar o conteúdo.

## Segurança

O Vercel Function utiliza cookies HttpOnly, Secure e SameSite=Lax. As tabelas são privadas, com RLS habilitada e sem concessões a clientes. Cada função verifica o perfil no banco e a propriedade da reserva; os agendamentos são protegidos por bloqueio de linha e controle de revisão para impedir gravações simultâneas. O perfil proprietário não é selecionável por cadastro ou metadados. Não habilite auth antes de configurar Supabase; nesse intervalo, o app original continua local e `/entrar.html` informa que a autenticação ainda não está ativa.

## Testes de aceite após conectar o banco

- cadastrar e confirmar e-mail do dono e administrador; cliente deve receber somente perfil cliente;
- confirmar que clientes diferentes não conseguem acessar reservas alheias nem endpoints de equipe;
- disputar o mesmo horário em dois dispositivos e validar que só um agendamento é aceito;
- registrar recebimento na administração e atualizar o dashboard;
- testar recuperação de senha e confirmação de e-mail em dispositivo real;
- revisar horários, preços, privacidade e backups.
