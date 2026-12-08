# GO Bunker! · Sistema de gestão da agência

Sistema modular da GO Bunker! Mídia e Tecnologia. Cada módulo é uma área do sistema, todos sobre o mesmo núcleo de dados.

| Módulo | Função | Status |
|---|---|---|
| **GO CL** | Captação de leads: atrair, cativar, briefing, proposta e contrato | Pronto |
| **GO UP** | Work OS: demandas, fluxo configurável, modelos, equipe, postagens e estatísticas | Pronto |
| **GO GRAND** | Financeiro: lançamentos, recorrentes, indicadores e comparativos | Pronto |
| **GO THERE** | Portal do cliente: etapas, mural, pedidos de arquivo, entregas e acessos | Pronto |
| **AJUSTES** | Minha conta (foto, cargo, contato, nascimento), senha e dados da agência | Pronto |
| **BUNKER CHAT** | Chat em tempo real (equipe, conversas diretas, cliente por projeto) e Assistente Bunker | Pronto |

## Stack

- **Next.js 16** como **app estático** (`output: "export"`): o build gera a pasta `out/` com HTML, CSS e JS. Roda em qualquer hospedagem, inclusive compartilhada (Locaweb), e instala como app (manifesto em `public/`).
- **Supabase**: Postgres, Auth, Storage, Realtime e **Edge Functions**. As telas falam direto com o banco; o RLS decide o que cada pessoa vê.
- O que precisa de chave secreta roda em `supabase/functions`: `acessos` (criar e remover logins) e `assistente` (Assistente Bunker).
- Tudo que é do banco fica em `supabase/migrations`, versionado no Git.

## Rodando no seu computador

```bash
npm install
cp .env.example .env.local   # URL e chave publicável do Supabase
npm run dev                  # http://localhost:3000
npm run build                # gera out/ para publicar
```

## Publicação

O GitHub Actions (`.github/workflows/publicar.yml`) gera o app a cada envio e manda por FTP para a hospedagem. Cadastre em GitHub › Settings › Secrets and variables › Actions: `FTP_SERVIDOR`, `FTP_USUARIO`, `FTP_SENHA` e, se quiser outra pasta, `FTP_PASTA` (padrão `public_html/`).

No Supabase: Authentication › URL Configuration com o endereço do app (Site URL e Redirect URLs), e o segredo `GROQ_API_KEY` em Edge Functions › Secrets.

Rotas com código usam `?id=` (ex.: `/go-cl/lead/?id=...`), para funcionar sem servidor.

## Estrutura

```
supabase/
  migrations/      # o banco inteiro, em ordem
  seed.sql         # modelos de mensagem e contrato padrão
src/
  app/
    entrar/        # login
    (sistema)/     # tudo que exige login: área de trabalho e módulos
  lib/
    supabase/      # clientes do Supabase (navegador, servidor, proxy)
    data/          # camada de acesso a dados: as telas só falam com isto
    go-cl/         # regras do GO CL (etapas, modelos, contrato)
    modules.ts     # registro dos módulos e quem acessa cada um
    types.ts
```

## Regras da arquitetura

1. **Cada dado tem um dono.** Contrato é do GO CL, demanda do GO UP, dinheiro do GO GRAND. Os outros só leem ou reagem a eventos.
2. **Eventos entre módulos** ficam na tabela `events`. Ex.: ao assinar um contrato, o banco cria o cliente, gera o projeto e grava `contract.signed` com os valores. O GO GRAND vai ler esse evento para lançar as receitas.
3. **Segurança no banco (RLS) em todas as tabelas.** Papéis: `owner`, `admin`, `team`, `client`. O cliente só enxerga o que é dele, e o financeiro é só da administração.
4. **Chave secreta nunca no front-end.** Integrações sensíveis (IA, PDF, e-mail) vão para funções no servidor.

## Fluxo do GO CL

```
novo → abordado → cativando → briefing → proposta → negociação → ganho / perdido
```

- Modelos de mensagem por etapa, com variáveis `{{contato}}`, `{{empresa}}`, `{{segmento}}`, `{{cidade}}`, `{{agencia}}`.
- Briefing com diretrizes, propósitos, metas, campanhas, entregas e resultados prováveis.
- Contrato numerado (`GB-2026-0001`), gerado a partir do modelo padrão. Ao **enviar**, o texto é congelado. Ao **assinar**:
  1. cria o cliente no núcleo (ou usa o existente)
  2. marca o lead como ganho
  3. gera o projeto inicial (GO UP)
  4. emite `contract.signed` (GO GRAND)

## Visual

- Visual único: tema Studio, com tokens em `src/app/globals.css` (`data-theme="studio"` fixo no `<html>`).
- Fotos de perfil no bucket público `fotos` do Supabase (cada pessoa só grava na própria pasta), reduzidas para 512px antes do envio.
- Ícones 3D: [Fluent Emoji 3D](https://github.com/microsoft/fluentui-emoji) da Microsoft (licença MIT), em `public/icons/3d`. Qualquer emoji passado para `<Tile>` ou `<Icon3D>` vira o ícone 3D quando existe.

## Assistente Bunker

- Equipe: conversa particular pelo 🤖 na lista do chat. Em qualquer conversa de canal ou projeto, quem escrever `@assistente` recebe resposta.
- Responde com a base de conhecimento (Bunker Chat › 🤖 › Treinar) e com os dados que quem pergunta pode ver. Nas conversas de projeto, usa só o que o cliente pode ver. O financeiro nunca entra.
- Ligar de graça: crie uma chave em console.groq.com (sem cartão) e cadastre `GROQ_API_KEY` no Netlify. Alternativas: `GEMINI_API_KEY` (grátis) ou `ANTHROPIC_API_KEY` (pago). Modelo opcional em `ASSISTENTE_MODELO`. Limite de 30 perguntas por pessoa por hora.
- As perguntas e o contexto são processados pelo provedor escolhido (fora do Brasil); nos planos grátis ele pode guardar o conteúdo. Não cadastre dados sensíveis na base.

## Indo para produção ou para servidor próprio

- **Nuvem Supabase:** crie o projeto na região São Paulo, `npx supabase link` e `npm run db:push`. Rode o `seed.sql` uma vez pelo SQL Editor.
- **Servidor próprio:** suba o Supabase self-hosted (Docker), rode as mesmas migrações, publique as funções de `supabase/functions` e troque URL e chave no build. O código não muda.
- **Backup:** `pg_dump` agendado + cópia do Storage, guardados fora do servidor.
