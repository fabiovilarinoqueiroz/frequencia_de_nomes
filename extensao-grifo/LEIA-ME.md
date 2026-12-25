# Grifo

Extensão para Chrome (119 ou mais novo). Desenha, grifa e apaga em qualquer página, registra acerto ou erro e leva a questão para a conversa do programa de estudos no Claude.

## Instalar
1. Baixe esta pasta para um lugar fixo do computador.
2. Abra `chrome://extensions` e ligue o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e escolha a pasta `extensao-grifo`.
4. Fixe o ícone na barra do Chrome.

## Usar
1. Na página da questão, clique no ícone (ou `Alt+Shift+G`). A barra aparece. Repita se recarregar a página.
2. **Caneta** (C), **Grifar** (G), **Borracha** (B), desfazer (`Ctrl+Z`). `Esc` volta ao mouse para responder.
3. Escolha a matéria e clique no resultado:
   - **Acertei**: conta 1 questão e 1 acerto.
   - **Errei**: arraste sobre a questão, confira os campos e guarde na fila.
   - **Chutei**: como o erro. Conta 1 questão e nenhum acerto.
4. Se a matéria não estiver no plano de hoje, escolha **outro dia** ou **Estudo avulso**. A escolha vale até o fim do dia. O botão ao lado da matéria mostra e muda o destino.
5. Abra a conversa do Meu plano Contagem no Claude, clique em **Colocar nesta conversa**, confira e envie a mensagem.

A extensão não grava no programa. Quem registra é o Claude, na conversa, a partir da mensagem. Do programa ela só lê as matérias de cada dia, quando ele está aberto na tela Meu dia.

## Limites
- Os desenhos somem ao recarregar a página e não saem no print.
- Não funciona no leitor de PDF do Chrome, na loja de extensões nem em páginas `chrome://`.
- O destaque automático em Acertei ou Errei é só sugestão. Você confirma.
- Vão até 5 questões erradas por mensagem. O resto continua na fila.
- Se o Claude mudar o campo de mensagem, `ponte.js` precisa acompanhar.

## Privacidade
A fila fica neste navegador. A extensão não tem servidor e só age na aba em que você clica no ícone e nas páginas do Claude.

## Arquivos
`grifo.js` barra e desenho · `detecta.js` leitura do resultado · `ponte.js` leitura do plano e mensagem na conversa · `fundo.js` print e contador
