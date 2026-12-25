# Grifo

Extensão para Chrome (119 ou mais novo). Desenha, grifa e apaga em qualquer página, registra acerto ou erro e envia para o programa de estudos no Claude.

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
4. Abra o programa no Claude. Na faixa do Grifo, clique em **Enviar** e deixe a aba aberta.

Erros e chutes entram pelo formulário **Lançar erro** do programa. Questões e acertos são somados ao bloco da matéria no dia. Sem bloco no dia, a soma espera na fila.

## Limites
- Os desenhos somem ao recarregar a página e não saem no print.
- Não funciona no leitor de PDF do Chrome, na loja de extensões nem em páginas `chrome://`.
- O destaque automático em Acertei ou Errei é só sugestão. Você confirma.
- Se o programa mudar os campos do formulário, `ponte.js` precisa acompanhar.

## Privacidade
A fila fica neste navegador. A extensão não tem servidor e só age na aba em que você clica no ícone e nas páginas do Claude.

## Arquivos
`grifo.js` barra e desenho · `detecta.js` leitura do resultado · `ponte.js` envio ao programa · `fundo.js` print e contador
