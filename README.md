# ✦ React AI Chat

[![CI](https://github.com/Godoy94/react-ai-chat/actions/workflows/ci.yml/badge.svg)](https://github.com/Godoy94/react-ai-chat/actions/workflows/ci.yml)

Chat com IA no estilo ChatGPT feito com **React 18 + TypeScript + Vite**. As respostas chegam em **streaming**, são renderizadas como **Markdown** com **realce de código** e botão de copiar. Funciona sem nenhuma chave, usando um provedor *mock*, e pode ser conectado a qualquer API **compatível com OpenAI** (OpenAI, OpenRouter, Ollama, LM Studio…).

![Screenshot do chat](docs/screenshot.png)

## ✨ Funcionalidades

- **Conversas na barra lateral**: criar, renomear (duplo clique ou ✏️), excluir (com confirmação) e alternar entre elas, tudo salvo no `localStorage`. O título é gerado a partir da primeira mensagem.
- **Streaming de respostas** com cursor piscante, indicador de "digitando" e rolagem automática (que respeita quando você rola para cima).
- **Botão Parar**: interrompe a geração via `AbortController` e mantém o texto parcial.
- **Markdown completo** (GFM: tabelas, listas, citações) com **realce de sintaxe** (highlight.js) e **botão de copiar** em cada bloco de código e em cada resposta. HTML cru não é renderizado.
- **Camada de provedores** (`ChatProvider`) com duas implementações:
  - **Mock** (padrão): transmite respostas prontas e coerentes (React, TypeScript, JavaScript, prompts…) e se adapta ao preset ativo. Roda sem chave e sem internet.
  - **OpenAI-compatível**: `POST {baseUrl}/chat/completions` com `stream: true`, parser de SSE próprio e mensagens de erro amigáveis (401, 429, falha de rede/CORS).
- **Configurações** em modal: provedor, URL base, modelo e chave de API. A chave fica **somente no `localStorage` do navegador** e nunca é commitada nem enviada a ninguém além do provedor configurado.
- **Presets de system prompt**: Assistente geral, Revisor de código, Professor de inglês, Engenheiro de prompts, Tutor de React e Resumidor (cada conversa guarda o seu).
- **Tema claro/escuro** com preferência salva e **layout responsivo** (a barra lateral vira um menu deslizante no celular).
- **Acessibilidade**: rótulos, `aria-live` na lista de mensagens, foco visível, `Esc` fecha diálogos.

## 🧰 Stack

React 18 · TypeScript · Vite · react-markdown + remark-gfm · rehype-highlight (highlight.js) · Vitest · Testing Library · ESLint · GitHub Actions

## 🔌 Usando um provedor real

1. Abra **⚙️ Configurações** e escolha **OpenAI-compatível**.
2. Informe a URL base (ex.: `https://api.openai.com/v1`, `https://openrouter.ai/api/v1` ou `http://localhost:11434/v1` para o Ollama), o modelo e a chave.
3. Salve. Novas mensagens passam a usar esse provedor.

> A chave é guardada apenas no seu navegador. Como o app roda 100% no front-end, o provedor precisa permitir CORS. Para uso em produção, o ideal é intermediar a chamada por um backend seu.

## 📁 Estrutura de pastas

```
src/
├── components/      # Sidebar, ChatView, Message, Markdown, CodeBlock, Composer,
│   └── __tests__/   # SettingsModal, ConfirmDialog, CopyButton
├── hooks/           # useConversations, useChat (streaming/stop), useSettings, useTheme
├── services/        # providers (mock + OpenAI-compatível), sse, mockAnswers,
│   └── __tests__/   # presets, conversations (reducer), storage
├── types/           # tipos do domínio
├── utils/           # id, texto/clipboard
├── test/            # setup do Vitest
├── App.tsx
└── styles.css       # temas claro/escuro via variáveis CSS
```

## 🚀 Como rodar

Requer Node.js 20+.

```bash
npm install
npm run dev      # servidor de desenvolvimento
npm test         # testes (Vitest)
npm run lint     # ESLint
npm run build    # build de produção (typecheck + Vite)
npm run preview  # serve o build localmente
```

## 🧪 Testes

Cobrem a camada de provedores (mock e OpenAI-compatível com `fetch` simulado, erros, cancelamento), o parser de SSE (chunks divididos, CRLF, multibyte, `[DONE]`), o reducer de conversas, a renderização de Markdown/código/cópia e os fluxos do app (enviar, streaming, parar, presets, renomear/excluir, configurações, tema).

## 👤 Autor

**Gustavo Godoy** · [LinkedIn](https://www.linkedin.com/in/gustavogodoy1994/) · [GitHub](https://github.com/Godoy94)
