# GNOSIA — Inteligência Educacional

**Sistema de Monitoramento da Aprendizagem e Indicadores Educacionais (SIMAE)**

Plataforma pensada para a rede municipal de Ensino Fundamental: gestão escolar, planejamento pedagógico, avaliações e indicadores. Marca de trabalho: GNOSIA (disponibilidade para registro ainda não verificada).

## Versão 0.1.0 — demonstração

- Painel com indicadores calculados sobre os registros fictícios.
- Cadastro, pesquisa, edição e exclusão de escolas, turmas, alunos por código e equipe escolar.
- Planejamento por turma, docente, disciplina e habilidade curricular.
- Banco de questões objetivas/discursivas, montagem e impressão de provas.
- Registro de notas (0–100%), relatório agregado e impressão.
- Cadastro manual de indicadores de teste, com identificação da origem.
- Proteção básica dos vínculos e histórico no modelo demonstrativo.

**Não é um sistema de produção.** O acesso não é autenticado; registros existem exclusivamente na memória da sessão e desaparecem ao recarregar. Não insira informações de alunos reais. Os dados exemplificativos não são resultados oficiais nem equivalem às escalas SAEB/SAEPI/IDEB. Os códigos BNCC são validados apenas pelo formato, sem catálogo curricular oficial.

## Executar localmente

Requer Node 20 ou superior. Sem dependências externas.

```sh
npm start
```

Abra http://localhost:8080. Para testar: `npm run check`.

## Banco Neon

A migração inicial está em [db/001_initial.sql](db/001_initial.sql). Cria o esquema privado `gnosia`, com 21 tabelas, integridade relacional e RLS fechada (nenhum acesso público). A migração é transacional e destinada a um banco novo; não repetir se o esquema já existir.

**Nunca** coloque uma senha ou string de conexão Neon em HTML, JavaScript de navegador, commits ou GitHub Pages. O acesso real será por backend autenticado, com credenciais de menor privilégio armazenadas no ambiente do servidor e políticas de autorização testadas. Não existe sincronização Neon nesta versão.

## Próximas etapas

1. Autenticação (Better Auth ou provedor equivalente), convite/validação de profissionais, autorização por rede/escola/turma e API de dados segura. Testar tentativas de acesso cruzado antes de abrir a aplicação para dados reais.
2. Persistência real; matrículas longitudinais, transferências e propostas de progressão com aprovação humana.
3. Catálogo curricular oficial e importação verificável dos indicadores.
4. Histórico individual, análise por habilidade, banco de questões versionado, critérios de correção e validação da leitura OMR. Não automatizar decisões educacionais sem revisão responsável.
5. Verificação de acessibilidade, rastreabilidade de alterações, proteção dos dados de alunos e piloto com autorização institucional.
6. Implantação privada/ambiente institucional. Nenhuma publicação pública nesta versão.

O projeto permanece no repositório privado SIMAE, sem alterar Passo Seguro ou Curativo Azul.

### Migração aplicada em 17/12/2026

A migração inicial foi executada no Neon, no projeto GNOSIA (São Paulo), banco `neondb`, branch `production`. A verificação independente confirmou 21 tabelas, 21 com RLS habilitada e forçada, e zero políticas de acesso. O esquema encontra-se pronto para a etapa de autorização, mas permanece fechado à aplicação. Não há credenciais ou dados pessoais neste repositório.
