# GNOSIA — Inteligência Educacional

**Sistema de Monitoramento da Aprendizagem e Indicadores Educacionais (SIMAE)**

Plataforma pensada para a rede municipal de Ensino Fundamental: gestão escolar, planejamento pedagógico, avaliações e indicadores. Identidade do produto: GNOSIA (disponibilidade para registro ainda não verificada).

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

## Versão 0.2.0 — avaliação mensal e celular

- Questões têm fonte de referência (SAEB, SAEPI ou INTERNA), edição e código, sem confundir códigos e escalas. As referências oficiais ainda precisam ser importadas e verificadas.
- Avaliações possuem mês de referência coerente com a data. Uma prova pode reunir questões de diferentes matrizes da mesma disciplina.
- A prova imprime um cartão de até 30 itens objetivos, com quatro marcadores. O professor seleciona a prova, fotografa a folha e toca nos centros dos quatro marcadores em ordem. A leitura OMR local sugere marcações; respostas duplas ou incertas são revisadas. Nenhuma nota é finalizada automaticamente.
- Questões discursivas têm foto temporária, critério e pontuação manual pelo professor. OCR/manuscritos e sugestão de correção por IA não foram implementados.
- A nota revisada gera percentual interno e resumo por matriz/habilidade. Não é proficiência oficial.
- PWA: manifesto, ícones, serviço de cache da interface e botão de instalação. Para instalar no celular, acesse um endereço HTTPS compatível com o navegador. A disponibilidade do comando de instalação depende do dispositivo. As imagens permanecem em memória e não são enviadas ao servidor.
- A migração `db/002_monthly_assessment.sql` prepara a modelagem de matrizes versionadas, habilidades e revisão por item, sem conceder acesso público. A API ainda está pendente.
- Fontes de referência para próxima importação: [INEP — Matrizes e escalas SAEB](https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/saeb/matrizes-e-escalas) e documentação da SEDUC/PI sobre SAEPI. Não foram reproduzidas questões oficiais.

## Identidade visual

Preto `#121212`, laranja `#FF6B00`, branco `#FFFFFF` e cinza claro `#F4F4F5`. Interface responsiva com contraste de texto e botão Instalar Gnosia. Logotipo e ícones definitivos pendentes.
