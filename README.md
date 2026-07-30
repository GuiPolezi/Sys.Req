# HelpDesk — versão Alpha (v0.0.6)

Sistema de organização de solicitações e atendimentos (helpdesk) para **validar requisitos**
antes de construir a versão real. Continua **100% em `localStorage`** — sem backend.

## Documentação

- **[`docs/SISTEMA.md`](docs/SISTEMA.md)** — documentação completa: arquitetura, modelo de dados,
  funcionalidades, permissões, telas, design e limitações. **Comece por aqui.**
- [`docs/DESIGN.md`](docs/DESIGN.md) — requisitos organizados (RC/RP/RCS/RPR), requisitos não-funcionais e diagramas UML.

## Como rodar

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm run build    # build de produção
npm run lint     # oxlint
```

## Contas de demonstração (senha `123`)

| Login   | Papel        | O que faz                                                        |
|---------|--------------|------------------------------------------------------------------|
| `ana`   | Suporte      | Administração completa: grupos, categorias, sistemas, serviços, cidades, SLAs, membros, permissões, ranking, auditoria + **triagem e validação** |
| `bruno` | Dev          | Atende Desktop, pega chamados da fila, finaliza com **resumo da correção** |
| `carla` | Dev          | Atende Web — tem um chamado **aguardando validação** do suporte   |
| `davi`  | Solicitante  | Abre chamados (Itajubá), alerta de urgência, **avalia** chamados concluídos |
| `elis`  | Solicitante  | Solicitante de Itajubá (vê também os chamados da cidade)          |
| `fabio` | Dev          | **Tem um convite pendente** — logue e veja o fluxo de aceite (RP02) |

> Botão **"Recarregar dados demo"** na tela de login restaura tudo.

## Papéis e permissões

Desde a **v0.0.5** o papel é **por grupo**, não por conta: todo mundo entra no grupo como
**solicitante** (pelo código único ou por convite) e os técnicos promovem para dev/suporte
na página **Equipe** — onde também se marcam **⭐ gerentes** e se configuram as
**permissões do grupo** (exclusão de chamados, atribuição — a urgência é sempre do suporte).

- **Suporte** — administra o grupo (categorias, sistemas, serviços, cidades, SLAs,
  membros, permissões); faz a **triagem** e a **validação** de todos os chamados; é o único
  que **altera a urgência**; atribui e reabre chamados; ranking, auditoria e atendimentos avulsos.
- **Dev** — atende chamados **da sua categoria** (triados para ele ou pegos da fila),
  finaliza com **resumo da correção obrigatório** (vai à validação do suporte),
  solicita **análise técnica** ao suporte, ganha XP (gamificação).
- **⭐ Gerente** — técnico que também pode **atribuir chamados** da fila, conforme a permissão do grupo.
- **Solicitante** — abre chamados, envia **alerta de urgência**, **avalia** o chamado concluído
  (⭐ 1–5 e/ou comentário); vê os seus + os da sua cidade; no chat, participa apenas de **DMs**.

> **Fluxo padrão (v0.0.6):** todo chamado nasce **em triagem** — o suporte assume
> (ticket de suporte), encaminha a um **dev da categoria** ou manda para a **fila sem
> atribuição**. Dev finaliza → **validação do suporte** (rejeições contadas) → concluído →
> avaliação do solicitante. Dentro de um chamado, as ações de trabalho são do **técnico
> responsável**; um chamado concluído fica **encerrado** e só o suporte reabre.

## Principais novidades por versão

- **v0.0.3** — abertura de chamado em **3 passos** (sistema → serviço → formulário); **sistemas do
  grupo**; atribuição **balanceada por categoria**; **notificações** com badges; **cadastro de
  clientes**; **encerramento** do chamado concluído (reabertura pelo suporte); carga da equipe no painel.
- **v0.0.4** — redesign **"Aero"** (vidro/aqua, tema claro/escuro), sem mudanças de lógica.
- **v0.0.5** — **cadastro único** (papel por grupo); **gerentes** e **permissões configuráveis**;
  **gestão de membros** (perfil, senha, papel, remoção); tickets com **nº sequencial** e novos filtros;
  **DMs**; **painel personalizável** (widgets); **relatórios CSV**; **cadastro de cidades**;
  **SLA** (configuração + acompanhamento); **workflows** com etapas → **subchamados** encadeados;
  **análise técnica** dev ⇄ suporte.
- **v0.0.6** — **código ÚNICO de acesso** por grupo (entrada sempre como solicitante; técnicos
  promovem depois); aba **Visão geral** na Equipe com **técnicos online** (presença) e categorias ×
  membros; novos widgets no painel (por sistema, por cidade, tempo médio de resolução, análises
  pendentes, atendimentos dos últimos 7 dias); **FLUXO PADRÃO de chamados**: criação sem
  atribuição → **triagem do suporte** (assumir / dev da categoria / fila) → finalização do dev
  com **resumo obrigatório** → **validação do suporte** com **contador de rejeições** →
  conclusão → **avaliação por estrelas** do solicitante. **Workflows e subchamados removidos**
  (o fluxo padrão é o único fluxo); **categoria travada pelo sistema** na abertura; **urgência
  exclusiva do suporte**; redesign completo estilo **macOS** (superfícies sólidas, hairlines,
  vidro fosco na barra/menus, paleta de sistema Apple, tipografia SF).

## Estrutura do código

```
docs/                 ← SISTEMA.md (documentação completa) + DESIGN.md (requisitos + UML)
src/
├── lib/
│   ├── store.js      ← ÚNICA camada de persistência (localStorage, 18 coleções)
│   ├── domain.js     ← regras de negócio, fluxo padrão, permissões, SLA, auditoria, estatísticas
│   ├── report.js     ← exportação CSV
│   ├── theme.js      ← tema claro/escuro
│   └── seed.js       ← dados de demonstração
├── context/AuthContext.jsx  ← sessão: usuário + grupo ativo + papel efetivo + refresh()
├── components/       ← Layout, UI compartilhada, Charts (SVG puro), RichText (editor)
└── pages/            ← telas (Dashboard, Tickets, Pool, Assigned, Services, Systems, Cities,
                        Slas, Team, Invites, Chat, Attendances, Ranking, Audit…)
```

## Migração futura (Supabase / banco real)

Toda a persistência está isolada em **`src/lib/store.js`**. Para migrar:
1. Reimplemente `db.all/find/insert/update/remove` chamando o Supabase (ou API).
2. Torne-as `async` e ajuste `domain.js`/páginas para `await`.
3. O restante do app (componentes, layout, regras) permanece igual.

> Chat e notificações em tempo real entre dispositivos exigem backend — no alpha (localStorage)
> funcionam por usuário/máquina. Senhas em texto plano e imagens como data URL também são
> limitações aceitas apenas no protótipo.
