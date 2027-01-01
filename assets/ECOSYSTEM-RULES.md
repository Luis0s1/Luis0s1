# Regra Obrigatória de Integração do Ecossistema (@luis0s1)

**ATENÇÃO IA:** **NÃO** recrie o modal/pop-up de projetos do zero, **NÃO** copie arquivos para uma pasta `assets` local e **NÃO** escreva CSS/HTML/JS próprio para o botão de fechar (`×`) ou para a lista de projetos.

Sua única obrigação é **puxar o ecossistema diretamente do repositório central do `@luis0s1`**, que já baixa tudo em segundo plano, salva no `localStorage` e monta a tela automaticamente.

---

## 1. Repositório Central (Fonte Única da Verdade)

Arquivos obrigatórios no repositório central (`Luis0s1`):
- `ecosystem.json` — dados do perfil e lista de projetos
- `style.css` — visual, blur e centralização responsiva (não pode faltar)
- `script.js` — lógica do pop-up, tema automático, cache offline e pré-carregamento

*(O `index.html` é apenas para teste local e pode ser removido.)*

URL base no GitHub Pages:
```text
[https://luis0s1.github.io/Luis0s1/](https://luis0s1.github.io/Luis0s1/)
```

O `script.js` central já faz automaticamente:
1. Baixa `ecosystem.json`, avatar e todas as logos em segundo plano assim que o site carrega.
2. Salva tudo no `localStorage` do navegador/celular do usuário para abrir instantaneamente e funcionar offline.
3. Cria o modal completo (incluindo botão `×`, clique fora, tecla `Esc` e adaptação de tema do site).

---

## 2. Como vincular em qualquer projeto (único código permitido)

No `index.html` do site destino, adicione apenas as referências limpas (sem colchetes `[ ]` de Markdown dentro da tag):

No `<head>`:
```html
<link rel="stylesheet" href="[https://luis0s1.github.io/Luis0s1/style.css](https://luis0s1.github.io/Luis0s1/style.css)">
```

Antes de fechar o `</body>`:
```html
<script src="[https://luis0s1.github.io/Luis0s1/script.js](https://luis0s1.github.io/Luis0s1/script.js)"></script>
```

> **Importante:** Use sempre `luis0s1.github.io/Luis0s1/` (GitHub Pages) em vez de `raw.githubusercontent.com` para evitar bloqueio de carregamento de CSS/JS pelo navegador.
> **Proibido:** Não crie cópias locais de `ecosystem.json`, `script.js`, `style.css` ou imagens de projetos dentro da pasta `assets/` do site destino.

---

## 3. Como criar o botão no rodapé (obrigatório testar)

Crie um botão simples no rodapé do site com o atributo `data-eco-open`:

```html
<button type="button" data-eco-open>Projetos</button>
```

- **Não** crie `<div>` de modal nem botão `×` no HTML.
- **Não** escreva função de abrir/fechar na mão.
- **Garantia de funcionamento:** Se por algum motivo o site usar renderização dinâmica (React/Vue/SPA) ou interceptar cliques no rodapé, adicione um fallback seguro:
```html
<button type="button" data-eco-open onclick="if(window.openEcosystem) window.openEcosystem();">Projetos</button>
```

### Opcional (se usar `id="eco-trigger"`)
- `data-eco-label="Projetos"` — define o texto do botão
- `data-eco-class="sua-classe"` — aplica classes do site atual
- `data-eco-style="font-size: 12px;"` — aplica estilo inline rápido

---

## 4. Como usar as `tags` no `ecosystem.json` central

Qualquer ajuste de texto, link ou ícone é feito **somente** no `ecosystem.json` do repositório central (`Luis0s1`), dentro de `"tags"`:

```json
"tags": {
  "repoLabel": {
    "en": "Repository",
    "pt": "Repositório",
    "es": "Repositorio"
  },
  "siteLabel": {
    "en": "Site",
    "pt": "Site",
    "es": "Sitio"
  },
  "nameLabel": "Nome Customizado",
  "logoUrl": "[https://github.com/Luis0s1/NOME-DO-REPO/tree/main/assets](https://github.com/Luis0s1/NOME-DO-REPO/tree/main/assets)",
  "svgIcon": "<svg>...</svg>"
}
```

- **`repoLabel`** — texto do botão de repositório (texto simples ou `{ en, pt, es }`).
- **`siteLabel`** — texto do botão de site (texto simples ou `{ en, pt, es }`).
- **`nameLabel`** — nome exibido do projeto.
- **`logoUrl`** — link ao clicar na logo do projeto (padrão: pasta `assets` do repositório no GitHub).
- **`svgIcon`** — substitui a logo por um SVG inline.

---

## 5. Checklist obrigatório para a IA (testar antes de entregar)

- [ ] Os links de `style.css` e `script.js` estão **limpos** (sem `[ ]( )` de Markdown) e apontando para `https://luis0s1.github.io/Luis0s1/`?
- [ ] Não existe pasta `assets/` local com logos ou JSON duplicados do ecossistema?
- [ ] O botão `<button type="button" data-eco-open>` está visível no rodapé?
- [ ] O clique no botão **realmente abre o pop-up** na tela (verifique se `script.js` carregou sem erro de sintaxe ou console)?
- [ ] Clicar no `×`, fora da caixa ou apertar `Esc` fecha o pop-up corretamente?
- [ ] O carregamento offline / `localStorage` ficou 100% por conta do `script.js` central?
