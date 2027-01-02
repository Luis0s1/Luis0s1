# Regra Obrigatória de Integração do Ecossistema (@luis0s1)

**ATENÇÃO IA:** **NÃO** recrie o modal/pop-up de projetos do zero, **NÃO** copie arquivos para uma pasta `assets` local e **NÃO** escreva CSS/HTML/JS próprio para o botão de fechar (`×`) ou para a lista de projetos.

Sua única obrigação é **puxar o `script.js` diretamente do repositório central do `@luis0s1`**, que já baixa o CSS, o `ecosystem.json`, o avatar e as logos em segundo plano, salva tudo no `localStorage` e monta o modal automaticamente.

---

## 1. Repositório Central e Ordem de Carregamento (3 Camadas)

Arquivos no repositório central (`Luis0s1`):
- `assets/script.js` — lógica completa, CSS automático, cache offline e leitura de tags inline
- `assets/style.css` — visual, blur e centralização responsiva (incluindo barra no celular)
- `assets/ecosystem.json` — dados do perfil e lista de projetos
- `assets/logo/logo-*.svg` — logos oficiais em pasta única

*(O `index.html` é apenas para teste local e pode ser removido.)*

O `script.js` segue automaticamente esta ordem de tentativa (cascata):
1. **1ª Fonte (Principal):** `https://luis0s1.github.io/Luis0s1/` (GitHub Pages)
2. **2ª Fonte (Secundária):** `https://raw.githubusercontent.com/Luis0s1/Luis0s1/main/` (caso a principal falhe)
3. **3ª Fonte (Terceira / Reserva):** caminhos locais (`./assets/ecosystem.json`, `./ecosystem.json`) e cache no `localStorage`

> As logos de cada projeto seguem a cascata **`logo` → `logo2` → `logo3`** (e SVG genérico simples apenas se todas falharem).

---

## 2. Como vincular em qualquer projeto (único código necessário)

No `index.html` do site destino, adicione apenas a tag `<script>` limpa (sem `[ ]( )` de Markdown) antes de fechar o `</body>`:

```html
<script src="https://luis0s1.github.io/Luis0s1/assets/script.js"></script>
```

Se quiser garantir o carregamento visual imediato, também é opcional incluir o CSS no `<head>`:

```html
<link rel="stylesheet" href="https://luis0s1.github.io/Luis0s1/assets/style.css">
```

> **Importante:** Use sempre `luis0s1.github.io/Luis0s1/` (GitHub Pages) em vez de `raw.githubusercontent.com` nas tags `<link>` e `<script>` para evitar bloqueio de MIME type pelo navegador.
> **Proibido:** Não crie cópias locais de `ecosystem.json`, `script.js`, `style.css` ou logos do ecossistema dentro do site destino.

---

## 3. Como editar direto na tag `<script>` (sem mexer no repositório)

O `script.js` lê automaticamente a própria tag onde foi chamado. Você pode trocar textos, links, logos, idioma, cores e ocultar projetos direto na chamada, usando **atributos `data-eco-*`** ou **parâmetros na URL (`?`)**:

### Exemplo com atributos `data-eco-*`
```html
<script
  src="https://luis0s1.github.io/Luis0s1/assets/script.js"
  data-eco-lang="pt"
  data-eco-theme="dark"
  data-eco-author="LUIS0S1"
  data-eco-repo-label="Código"
  data-eco-site-label="Abrir"
  data-eco-hide="muxora"
  data-eco-name-xadra="Xadra Offline"
  data-eco-logo-playhub="https://exemplo.com/minha-logo.svg"
  data-eco-site-playhub="https://exemplo.com/playhub"
></script>
```

### Exemplo com JSON único (`data-eco-tags`)
```html
<script
  src="https://luis0s1.github.io/Luis0s1/assets/script.js"
  data-eco-tags='{"lang":"pt","hide":["muxora"],"playhub":{"name":"PlayHub Pro","siteLabel":"Jogar","logo":"https://exemplo.com/logo.svg"}}'
></script>
```

### Exemplo rápido por query string na URL
```html
<script src="https://luis0s1.github.io/Luis0s1/assets/script.js?lang=pt&theme=dark&hide=muxora&name-xadra=Xadra%20Offline"></script>
```

### Atributos suportados
- **Globais:** `data-eco-lang`, `data-eco-theme` (`light|dark|auto`), `data-eco-author`, `data-eco-subtitle`, `data-eco-avatar`, `data-eco-profile-url`, `data-eco-repo-label`, `data-eco-site-label`, `data-eco-profile-label`, `data-eco-close-label`, `data-eco-mobile-offset` (`0` a `100`, padrão `50`), `data-eco-auto-open="true"`.
- **Cores:** `data-eco-bg`, `data-eco-surface`, `data-eco-text`, `data-eco-primary`, `data-eco-secondary`.
- **Fontes e cache:** `data-eco-base`, `data-eco-raw-base`, `data-eco-json`, `data-eco-css`, `data-eco-no-css="true"`, `data-eco-no-cache="true"`.
- **Filtro e ordem:** `data-eco-hide="id1,id2"`, `data-eco-only="id1,id2"`, `data-eco-order="id1,id2"`, `data-eco-rename="id1:Novo Nome,id2:Outro"`.
- **Por projeto (`<id>` = `forge-ui-md`, `playhub`, `xadra`, `pulsechat`, `muxora`, `festprofile`):** `data-eco-name-<id>`, `data-eco-logo-<id>`, `data-eco-logo2-<id>`, `data-eco-logo3-<id>`, `data-eco-logo-url-<id>`, `data-eco-site-<id>`, `data-eco-repo-<id>`, `data-eco-repo-label-<id>`, `data-eco-site-label-<id>`, `data-eco-hide-<id>="true"`.
- **Via JavaScript (em tempo real):** `window.setEcosystemConfig({ ... })` e `window.getEcosystemConfig()`.

---

## 4. Como criar o botão no rodapé (obrigatório testar)

Crie um botão simples no rodapé do site com `data-eco-open`:

```html
<button type="button" data-eco-open>Projetos</button>
```

Se o site usar React/Vue/SPA ou interceptar cliques no rodapé, adicione o fallback seguro:

```html
<button type="button" data-eco-open onclick="if(window.openEcosystem) window.openEcosystem();">Projetos</button>
```

### Opcional (se usar `id="eco-trigger"`)
- `data-eco-label="Projetos"` — define o texto do botão
- `data-eco-class="sua-classe"` — aplica classes do site atual
- `data-eco-style="font-size: 12px;"` — aplica estilo inline rápido

---

## 5. Como usar as `tags` e logos no `assets/ecosystem.json`

Cada projeto usa três níveis de logo (`logo` → `logo2` → `logo3`) sem precisar de SVG inline:

```json
{
  "id": "playhub",
  "name": "PlayHub",
  "siteUrl": "https://luis0s1.github.io/playhub",
  "repoUrl": "https://github.com/Luis0s1/playhub",
  "logo": "https://raw.githubusercontent.com/Luis0s1/Luis0s1/main/assets/logo/logo-playhub.svg",
  "logo2": "https://raw.githubusercontent.com/Luis0s1/playhub/main/assets/logo.svg",
  "logo3": "https://luis0s1.github.io/Luis0s1/assets/logo/logo-playhub.svg",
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
    "nameLabel": "PlayHub",
    "logoUrl": "https://github.com/Luis0s1/playhub/tree/main/assets"
  }
}
```

---

## 6. Checklist obrigatório para a IA (testar antes de entregar)

- [ ] A tag `<script src="https://luis0s1.github.io/Luis0s1/assets/script.js"></script>` está limpa (sem `[ ]( )` de Markdown)?
- [ ] Não existem cópias locais de `ecosystem.json`, `script.js`, `style.css` ou logos duplicadas no site destino?
- [ ] O botão `<button type="button" data-eco-open>` está visível no rodapé?
- [ ] Clicar no botão **realmente abre o pop-up** na tela (zero erro no console)?
- [ ] Clicar no `×`, fora da caixa ou apertar `Esc` fecha o pop-up?
- [ ] O cache offline / `localStorage` e o ajuste de barra no celular estão funcionando pelo `script.js` central?
