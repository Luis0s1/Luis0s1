# Guia Rápido do Ecossistema (@luis0s1)

Arquivos principais do repositório central:
- `ecosystem.json` — dados do perfil e lista de projetos
- `script.js` — lógica do pop-up, tema automático, cache offline e pré-carregamento
- `style.css` — visual, blur e centralização responsiva (incluindo celular)
- `index.html` — página standalone que já abre o pop-up direto

---

## 1. Como usar as `tags` no `ecosystem.json`

Dentro de cada projeto em `"projects": [ ... ]`, você pode personalizar o comportamento sem mexer no `script.js` usando o objeto `"tags": { ... }`:

```json
"tags": {
  "repoLabel": {
    "en": "Offline",
    "pt": "Offline",
    "es": "Offline"
  },
  "siteLabel": {
    "en": "Live Demo",
    "pt": "Ver Site",
    "es": "Ver Sitio"
  },
  "nameLabel": "Xadra (Offline)",
  "logoUrl": "[https://github.com/Luis0s1/xadra-offline](https://github.com/Luis0s1/xadra-offline)",
  "svgIcon": "<svg>...</svg>"
}
```

- **`repoLabel`** — troca o texto do botão de repositório (aceita texto simples ou `{ en, pt, es }`).
- **`siteLabel`** — troca o texto do botão de site (aceita texto simples ou `{ en, pt, es }`).
- **`nameLabel`** — troca o nome exibido do projeto (aceita texto simples ou `{ en, pt, es }`).
- **`logoUrl`** — muda o link ao clicar na logo do projeto (por padrão abre a pasta `assets` do repositório).
- **`svgIcon`** — substitui a imagem da logo por um `<svg>` inline customizado.

---

## 2. Como vincular em qualquer site (PlayHub, Xadra, PulseChat, etc.)

Você **não** precisa copiar o `ecosystem.json` para cada site — o `script.js` já busca sempre a versão mais nova do repositório central e salva em cache para funcionar offline.

### Passo 1 — Importar CSS e JS
No `<head>`:
```html
<link rel="stylesheet" href="CAMINHO/style.css">
```

Antes de fechar o `</body>`:
```html
<script src="CAMINHO/script.js"></script>
```

### Passo 2 — Ligar a um botão existente
Basta adicionar o atributo `data-eco-open` (ou o id `eco-trigger`) em qualquer botão ou link do seu rodapé:
```html
<button type="button" data-eco-open>Ecossistema</button>
```

Ou chamar direto via JavaScript:
```javascript
window.openEcosystem();
```

### Opcional — Customizar o botão do rodapé
Se usar `#eco-trigger`, você pode ajustar sem mexer no CSS principal:
- `data-eco-label="Mais projetos"` — troca o texto do botão
- `data-eco-class="minha-classe"` — adiciona classes do próprio site
- `data-eco-style="font-size: 12px;"` — aplica estilo inline rápido

---

## 3. Regras básicas para não quebrar

- **JSON puro:** o `ecosystem.json` **não** aceita comentários (`/* ... */` ou `//`), vírgula sobrando no último item nem chaves `}` extras. Se der erro de sintaxe, o script cai no cache antigo e exibe `"Error loading ecosystem data"`.
- **Links completos:** sempre coloque `https://` em `siteUrl`, `repoUrl` e `logoUrl`.
- **Fechar o pop-up:** clicar no `×`, clicar fora da caixa ou apertar `Esc` fecha o modal.
- **Tema automático:** o pop-up segue a ordem **1º tema/cor do site**, **2º tema do celular/sistema** (`prefers-color-scheme`) e **3º fallback escuro** (`#000000` com texto `#f5f5f5`).
- **Offline automático:** o `script.js` já baixa o `ecosystem.json`, o avatar e todas as logos em segundo plano assim que a página carrega.
