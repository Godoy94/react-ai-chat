import { PRESETS } from './presets'

const NOTE = '\n\n---\n*Resposta simulada pelo provedor mock. Configure um provedor OpenAI-compatível em ⚙️ Configurações para respostas reais.*'

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const extractCode = (text: string) => {
  const match = text.match(/```(\w+)?\n([\s\S]*?)```/)
  return match ? { lang: match[1] ?? 'text', code: match[2].trim() } : null
}

const TOPICS: { test: RegExp; answer: (q: string) => string }[] = [
  {
    test: /\b(ola|oi|bom dia|boa tarde|boa noite|hello|hi)\b/,
    answer: () =>
      `Olá! 👋 Sou um assistente de demonstração. Posso ajudar com:\n\n- **Programação** (React, TypeScript, JavaScript)\n- **Engenharia de prompts**\n- **Resumos** e **explicações** de conceitos\n\nExperimente perguntar *"Como funciona o useEffect?"* ou escolha um **preset** no topo da conversa.`,
  },
  {
    test: /useeffect|hook|usestate|react/,
    answer: () =>
      `## Hooks no React\n\nHooks permitem usar estado e ciclos de vida em **componentes de função**.\n\n- \`useState\` guarda estado local.\n- \`useEffect\` sincroniza o componente com algo externo (API, timers, eventos).\n- \`useMemo\` e \`useCallback\` evitam recálculos desnecessários.\n\n\`\`\`tsx\nimport { useEffect, useState } from 'react'\n\nfunction Relogio() {\n  const [agora, setAgora] = useState(new Date())\n\n  useEffect(() => {\n    const id = setInterval(() => setAgora(new Date()), 1000)\n    return () => clearInterval(id) // limpeza ao desmontar\n  }, [])\n\n  return <p>{agora.toLocaleTimeString('pt-BR')}</p>\n}\n\`\`\`\n\n> Dica: sempre declare todas as dependências usadas dentro do efeito e retorne uma função de limpeza quando criar *subscriptions*.`,
  },
  {
    test: /typescript|tipo|interface|generic/,
    answer: () =>
      `## TypeScript em poucas linhas\n\nTypeScript adiciona **tipagem estática** ao JavaScript, pegando erros antes de executar.\n\n\`\`\`ts\ninterface Usuario {\n  id: number\n  nome: string\n  email?: string // opcional\n}\n\nfunction primeiro<T>(itens: T[]): T | undefined {\n  return itens[0]\n}\n\nconst u: Usuario = { id: 1, nome: 'Ana' }\nconst n = primeiro([1, 2, 3]) // number | undefined\n\`\`\`\n\n| Recurso | Para que serve |\n| --- | --- |\n| \`interface\` | Descrever o formato de objetos |\n| \`type\` | Uniões, interseções e aliases |\n| Generics | Reaproveitar lógica com tipos diferentes |`,
  },
  {
    test: /prompt|engenharia de prompt|few.?shot|chain.?of.?thought/,
    answer: () =>
      `## Estrutura de um bom prompt\n\n1. **Papel**: quem o modelo deve ser.\n2. **Contexto**: informações de fundo relevantes.\n3. **Tarefa**: o que fazer, de forma específica.\n4. **Formato de saída**: lista, JSON, tabela…\n5. **Exemplos** (*few-shot*): 1 a 3 pares de entrada e saída.\n6. **Restrições**: tamanho, tom, o que evitar.\n\nExemplo:\n\n\`\`\`text\nVocê é um analista financeiro. Dado o extrato abaixo,\nclassifique cada transação em uma categoria e responda\nsomente em JSON no formato {"descricao": "", "categoria": ""}.\n\nExemplo:\n"Uber 23,90" -> {"descricao": "Uber", "categoria": "Transporte"}\n\`\`\`\n\nPara raciocínio complexo, peça para o modelo **pensar passo a passo** antes da resposta final.`,
  },
  {
    test: /javascript|closure|promise|async|await/,
    answer: () =>
      `## Async/await em JavaScript\n\n\`async/await\` é açúcar sintático sobre **Promises** e deixa o código assíncrono parecido com o síncrono.\n\n\`\`\`js\nasync function buscarCep(cep) {\n  try {\n    const resposta = await fetch(\`https://viacep.com.br/ws/\${cep}/json/\`)\n    if (!resposta.ok) throw new Error('Falha na requisição')\n    return await resposta.json()\n  } catch (erro) {\n    console.error(erro)\n    return null\n  }\n}\n\`\`\`\n\nUse \`Promise.all\` para executar chamadas independentes **em paralelo**.`,
  },
  {
    test: /resum|resumo/,
    answer: () =>
      `## Resumo\n\n- Ponto principal identificado no texto.\n- Contexto e motivação.\n- Principais argumentos.\n- Consequências ou próximos passos.\n\n**Ideia central:** envie o texto completo e eu produzo um resumo em até 5 tópicos.`,
  },
]

const DEFAULT_ANSWER = (q: string) =>
  `Entendi sua pergunta: *"${q.trim().slice(0, 120)}${q.length > 120 ? '…' : ''}"*.\n\nComo estou no **modo de demonstração**, não consigo gerar uma resposta real, mas o fluxo completo funciona:\n\n1. Sua mensagem é enviada ao provedor.\n2. A resposta chega em **streaming**, pedaço por pedaço.\n3. O texto é renderizado como **Markdown**, com realce de código:\n\n\`\`\`python\ndef saudacao(nome: str) -> str:\n    return f"Olá, {nome}!"\n\nprint(saudacao("mundo"))\n\`\`\`\n\nTente perguntar sobre **React**, **TypeScript**, **JavaScript** ou **prompts**.`

const codeReview = (q: string) => {
  const found = extractCode(q)
  const header = '## Revisão de código\n\n'
  if (!found) {
    return `${header}Cole um trecho de código em um bloco \`\`\` e eu faço a revisão. Enquanto isso, meu checklist:\n\n- [ ] Nomes claros e consistentes\n- [ ] Funções pequenas, com uma responsabilidade\n- [ ] Tratamento de erros e casos de borda\n- [ ] Testes cobrindo o comportamento principal\n- [ ] Sem segredos ou dados sensíveis no código`
  }
  return `${header}Analisei o trecho em **${found.lang}** (${found.code.split('\n').length} linha(s)).\n\n### Pontos de atenção\n\n1. **Legibilidade**: prefira nomes descritivos e evite abreviações.\n2. **Tratamento de erros**: valide entradas e trate falhas explicitamente.\n3. **Testes**: cubra os casos de borda (vazio, nulo, valores extremos).\n\n### Seu código\n\n\`\`\`${found.lang}\n${found.code}\n\`\`\`\n\n> Sugestão: extraia a lógica principal para uma função pura, facilitando testes e reuso.`
}

const englishTeacher = (q: string) => {
  const sentence = q.trim().replace(/\s+/g, ' ')
  const fixed = sentence.charAt(0).toUpperCase() + sentence.slice(1) + (/[.!?]$/.test(sentence) ? '' : '.')
  return `## Let's practice! 🇺🇸\n\n**Your sentence:**\n> ${sentence}\n\n**Suggested version:**\n> ${fixed}\n\n### Dicas (em português)\n\n- Comece frases com letra maiúscula e termine com pontuação.\n- Verifique a concordância do verbo com o sujeito (*he works*, *they work*).\n- Prefira vocabulário simples e frases curtas.\n\n**Practice:** write a new sentence using the *present perfect* (for example, "I have worked with React for three years.").`
}

const promptEngineer = (q: string) =>
  `## Prompt melhorado\n\nPrompt original:\n> ${q.trim().slice(0, 200)}\n\nVersão sugerida:\n\n\`\`\`text\nPapel: você é um especialista no assunto, didático e objetivo.\nContexto: [descreva a situação e o público].\nTarefa: ${q.trim().slice(0, 120)}\nFormato: responda em tópicos, com um exemplo prático no final.\nRestrições: no máximo 200 palavras, em português do Brasil.\n\`\`\`\n\n**Por que funciona:** define papel, contexto, formato e limites, reduzindo ambiguidade.`

/** Retorna uma resposta pronta (Markdown) coerente com a pergunta e com o preset ativo. */
export const mockAnswer = (userText: string, systemPrompt = ''): string => {
  const preset = PRESETS.find((p) => p.prompt === systemPrompt)
  let body: string
  if (preset?.id === 'revisor-codigo') body = codeReview(userText)
  else if (preset?.id === 'professor-ingles') body = englishTeacher(userText)
  else if (preset?.id === 'engenheiro-prompts') body = promptEngineer(userText)
  else {
    const text = norm(userText)
    body = (TOPICS.find((t) => t.test.test(text))?.answer ?? DEFAULT_ANSWER)(userText)
  }
  return body + NOTE
}
