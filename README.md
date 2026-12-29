# 🤖 Portfólio do Marcos Vinícius

Site pessoal com a **Cogni**, o robô do meu TCC, em 3D. A página é um filme curto: mostra o robô, as peças soltas com o nome de cada uma e termina com ele montado, usando as duas medalhas.

Tem dois temas: no **escuro** é clima de cinema, no **claro** é um estúdio branco. O site segue o tema do aparelho, e o botão de lua ou sol no menu troca.

## ▶️ Como abrir

Dá dois cliques no `index.html`. Não precisa instalar nada.

## 🕹️ O que dá para fazer

| Ação | O que acontece |
|---|---|
| Rolar a página | A Cogni aparece desmontada, mostra cada peça e é montada |
| Arrastar para os lados | Ela gira |
| Passar o mouse nos botões dela | A tela mostra o nome da seção |
| Clicar nos botões dela | Vai para a seção |
| Clicar em "Jogar com a Cogni" | Jogo da memória: ela pisca os botões, você repete. Dá para usar as teclas 1 a 4 e ligar o som |
| Clicar em uma foto | Ela abre grande, e as setas passam para a próxima |
| Clicar na lua ou no sol do menu | Troca o tema, e o site lembra da escolha |

## 📂 O que tem em cada lugar

| Arquivo | Para que serve |
|---|---|
| `index.html` | Todos os textos e a estrutura da página |
| `curriculo-marcos-vinicius.pdf` | Currículo do botão "Baixar currículo", sem telefone |
| `css/tokens.css` | Cores, tamanhos de letra e espaços. As cores do claro ficam no começo e as do escuro no fim |
| `css/base.css` | Fontes, botões e menu do topo |
| `css/stage.css` | A parte da Cogni em 3D e os textos que passam por cima |
| `css/sections.css` | As outras seções |
| `js/cogni-model.js` | Constrói o robô, peça por peça |
| `js/cogni-textures.js` | Tinta com marca de pincel, madeira e placa, tudo desenhado por código |
| `js/cogni-contact.js` | Sombra nos cantos onde as peças se encostam (só no computador) |
| `js/cogni-face.js` | Desenha os olhos na tela |
| `js/cogni-scenes.js` | O roteiro: câmera, luz e cor de cada cena, no claro e no escuro |
| `js/cogni-light.js` | Luminária, brilho dos olhos, chão e poeira |
| `js/cogni-labels.js` | Os nomes das peças na cena desmontada |
| `js/cogni-medals.js` | As duas medalhas que caem no final |
| `js/cogni-game.js` | O jogo da memória |
| `js/cogni-stage.js` | Junta tudo com a rolagem, o mouse e o toque |
| `js/page.js` | Tema, fotos ampliadas, vídeo, copiar e-mail e menu |
| `js/lib/three.bundle.js` | Three.js, a biblioteca de 3D. Não mexer |

## 🌐 No ar

O endereço é https://marcos-silva-ti.vercel.app, pelo Vercel. Ele está ligado a este repositório: mudou um arquivo aqui, o site atualiza sozinho em cerca de um minuto.

A imagem que aparece ao mandar o link no WhatsApp é a `img/compartilhar.jpg`. Mudou o endereço do site? Troca também no começo do `index.html`.

## 🧯 E se o 3D não funcionar?

Em navegador sem 3D, aparece uma imagem da Cogni no lugar. Para quem pede menos movimento no sistema, ela muda de uma cena para a outra sem animação.

Com a página parada, o robô para de flutuar depois de 5 segundos e quase não gasta placa de vídeo nem bateria.

## 🙌 Créditos

- Cogni: Beatriz Valentina, Gabrielly Rodrigues, Marcos Vinícius, Nicolas Carvalho e Ronny Bezerra.
- Carcaça de madeira: avô do Nicolas.
- 3D: [Three.js](https://threejs.org) r188, licença MIT.
- Fontes: [Anybody](https://fonts.google.com/specimen/Anybody) e [Atkinson Hyperlegible Next](https://fonts.google.com/specimen/Atkinson+Hyperlegible+Next), as duas com licença livre (OFL).
