# saldo — app de controle financeiro (PWA)

App instalável no celular (Android e iPhone), com login por e-mail e dados sincronizados no Firebase.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | Telas do app (login, criar conta, painel, movimentações, relatórios, configurações) |
| `app.js` | Lógica do app |
| `firebase-config.js` | **Onde você cola a configuração do seu Firebase** |
| `manifest.webmanifest` | Nome, ícone e cores do app instalado |
| `sw.js` | Service worker: faz o app abrir sem internet |
| `firestore.rules` | Regras de segurança: cada pessoa só vê os próprios dados |
| `icon-*.png`, `maskable-512.png`, `apple-touch-icon.png` | Ícones do app |

## 1. Criar o Firebase (grátis, uns 10 minutos)

1. Entre em https://console.firebase.google.com e clique em **Criar um projeto**. Pode chamar de `saldo` e desativar o Google Analytics.
2. **Login:** menu *Criação > Authentication > Vamos começar*. Na aba *Método de login*, ative **E-mail/senha** (só a primeira chave).
3. **Banco de dados:** menu *Criação > Firestore Database > Criar banco de dados*.
   - Local: `southamerica-east1 (São Paulo)`.
   - Modo: **produção**.
4. **Regras:** no Firestore, abra a aba **Regras**, apague o que estiver lá, cole o conteúdo de `firestore.rules` e clique em **Publicar**.
5. **App web:** em *Configurações do projeto* (engrenagem) > *Seus apps*, clique no ícone `</>`, dê um nome e registre. Não precisa marcar o Hosting.
6. O Firebase mostra um bloco `const firebaseConfig = { ... }`. Copie só o que está entre as chaves e cole em `firebase-config.js`, ficando assim:

```js
window.FIREBASE_CONFIG = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  storageBucket: "...",
  messagingSenderId: "...",
  appId: "..."
};
```

Essas chaves podem ficar públicas no GitHub. Quem protege os dados são as regras do passo 4.

## 2. Publicar no GitHub Pages

1. No GitHub, crie um repositório **público** chamado `saldo`.
2. Envie todos os arquivos desta pasta para a raiz do repositório. Pode arrastar os arquivos em *Add file > Upload files*.
3. Vá em *Settings > Pages*. Em **Source** escolha *Deploy from a branch*, depois a branch `main` e a pasta `/ (root)`, e salve.
4. Em 1 ou 2 minutos o app fica no ar em: `https://kingdark17.github.io/saldo/`
5. **Importante:** volte no Firebase em *Authentication > Configurações > Domínios autorizados*, clique em **Adicionar domínio** e coloque `kingdark17.github.io`. Sem isso, o login dá erro.

## 3. Instalar no celular

- **Android (Chrome):** abra o link, entre na conta, vá em *Configurações > Instalar*. Também funciona pelo menu ⋮ > *Instalar app*.
- **iPhone (Safari):** abra o link, toque em Compartilhar (□↑) e depois em *Adicionar à Tela de Início*.

## Atualizar o app depois

Quando mudar algum arquivo, aumente a versão no topo do `sw.js` (`saldo-v1` → `saldo-v2`). Assim os celulares baixam a versão nova. A atualização aparece na segunda vez que o app for aberto.

## Bom saber

- **Offline:** o app funciona sem internet. O que você lançar fica no celular e sobe sozinho quando a conexão voltar.
- **Esqueci a senha:** o Firebase envia um e-mail de redefinição. Pode cair no spam.
- **Limites do plano grátis (Spark):** 50 mil leituras e 20 mil gravações por dia. É muito mais do que um uso pessoal gasta.
