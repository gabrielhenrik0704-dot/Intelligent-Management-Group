# IMG — Intelligent Management Group (versão simplificada)

Aplicação web com HTML, CSS, JavaScript, Bootstrap 5 e API Node.js em Vercel Functions. A interface visual parte do `IMG_NOVO` fornecido, sem Next.js.

## O que está conectado nesta primeira entrega
- Login com senha bcrypt e cookie de sessão HttpOnly/Secure/SameSite.
- Configuração inicial de organização e administrador protegida por chave de uso único.
- PostgreSQL (Neon) com isolamento por organização.
- Dashboard com contagens reais.
- CRUD inicial de colaboradores e departamentos.
- Solicitação, listagem, aprovação e rejeição de férias.
- Registro de auditoria para operações de cadastro e alteração.
- Cabeçalhos HTTP básicos de segurança e verificação de Origin em mutações.

## Publicação
1. Crie um projeto Vercel ligado ao repositório GitHub.
2. Adicione um PostgreSQL pela Vercel Marketplace (Neon) e configure `DATABASE_URL`.
3. Configure `SESSION_SECRET` com pelo menos 32 bytes aleatórios e `IMG_SETUP_KEY` com um segredo temporário forte.
4. Execute o conteúdo de `database/schema.sql` no console SQL do banco.
5. Abra `/setup.html` e informe a chave temporária `IMG_SETUP_KEY`, os dados da organização e do administrador.
6. Remova/rotacione `IMG_SETUP_KEY` depois da configuração inicial.
7. Acesse `/login.html`.

**Etapa 1:** execute também `database/02_etapa1.sql` e `database/03_modulos.sql`. Crie o acesso do colaborador em Colaboradores > Dar acesso.

## Desenvolvimento local
Requer Node.js 20+ e Vercel CLI. Copie `.env.example` para `.env.local`, preencha credenciais de um PostgreSQL e execute `npm install` e `npm run dev`.

## Escopo e limites desta entrega
Os módulos Jornada, Recrutamento, Desempenho, Folha, Documentos, Benefícios, Treinamentos, Comunicação, Relatórios e Assistente aparecem na navegação, mas ficam identificados como em implantação e não simulam gravação. Ainda precisam de implementação específica, testes de segurança e validação funcional antes de uso comercial/produção. Não usar dados reais de folha ou documentos sensíveis até concluir esses módulos e a revisão de segurança.
