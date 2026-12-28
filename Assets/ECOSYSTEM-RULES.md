# Regras do Ecossistema de Rodapé (`@luis0s1`)

Este guia explica como vincular o pop-up do ecossistema ao rodapé de qualquer site, como personalizar apenas um site específico usando atributos ou `tags`, e como o sistema de verificação diária funciona.

> **Uso Livre:** Qualquer pessoa tem **100% de liberdade** para copiar, modificar, adaptar e reutilizar este sistema em seus próprios sites e repositórios. Basta trocar a URL do `ecosystem.json` e os links dos seus projetos.

---

## 1. Como vincular no rodapé de um site

Coloque o CSS no `<head>`, o botão minimalista dentro do `<footer>` e o script no final da página:

```html
<link rel="stylesheet" href="./assets/style.css">

<footer>
  <button type="button" class="eco-trigger" id="eco-trigger" aria-haspopup="dialog" aria-controls="eco-modal">
    <span id="eco-trigger-label">LUIS0S1</span>
  </button>
</footer>

<script src="./assets/script.js" defer></script>
```

O botão do rodapé **não tem ponto verde** — ele herda automaticamente a cor (`color`) e a fonte (`font-family`) do `<footer>` onde estiver colocado.

---

## 2. Como personalizar o botão só para um site específico

Você pode adaptar o botão diretamente no HTML daquele site sem mexer no `script.js` nem no `style.css`:

* `data-eco-label="Projetos"` — troca o texto do botão só nesse site.
* `data-eco-class="minha-classe"` — adiciona classes CSS próprias do site ao botão.
* `data-eco-style="border-radius: 6px; padding: 4px 10px;"` — aplica estilos inline extras só nesse botão.

Exemplo:

```html
<button
  type="button"
  class="eco-trigger"
  id="eco-trigger"
  data-eco-label="Meus Sites"
  data-eco-style="border-radius: 8px;"
>
  <span id="eco-trigger-label">LUIS0S1</span>
</button>
```

---

## 3. Como funciona a atualização e verificação por dia

* O script salva **apenas o dia do mês** (ex.: `2`, `12`, `28`) em `localStorage`.
* Toda vez que a página é recarregada, ele faz uma busca leve em segundo plano primeiro no repositório (`ECOSYSTEM_URL`) e, se não encontrar, nos caminhos locais (`./ecosystem.json` e `../ecosystem.json`).
* Se o dia salvo for diferente do dia atual ou o conteúdo tiver mudado, ele atualiza os dados e salva o novo dia automaticamente.
* **Sem internet:** exibe a mensagem *Sem conexão com a internet* (no idioma do site/aparelho: `en`, `pt` ou `es`).
* **Erro ao carregar:** exibe a mensagem *Erro ao carregar os dados do ecossistema*.

---

## 4. Guia Rápido de Tags (`ecosystem.json`)

Dentro de cada projeto em `ecosystem.json`, use `"tags": {}` para personalizar só aquele item:

```json
{
  "repoLabel": {
    "en": "Offline",
    "pt": "Offline",
    "es": "Offline"
  },
  "siteLabel": {
    "en": "Open App",
    "pt": "Abrir App",
    "es": "Abrir App"
  },
  "nameLabel": "Xadra (Offline)",
  "logoUrl": "https://github.com/Luis0s1/xadra-chess-web",
  "svgIcon": "<svg>...</svg>"
}
```
