# Wild's World na Google Play: guia do dono

Pesquisa feita em 29/12/2026. As regras do Google mudam: confira no Play Console antes de enviar.

O app Android será uma **TWA** (Trusted Web Activity): uma "casca" que abre o seu jogo publicado na internet, em tela cheia. É criada com a ferramenta **Bubblewrap** (versão atual no npm: 1.28.1).

## 1. O que colocar no `web/index.html` (ainda NÃO foi feito)

Dentro do `<head>` **de cima** (antes do `</head>`):

```html
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#17120e">
<link rel="icon" type="image/png" sizes="192x192" href="icons/icone-192.png">
<link rel="apple-touch-icon" href="icons/icone-192.png">
```

Apague a linha `<link rel="icon" href="data:,">` que existe no arquivo (senão ela pode esconder o ícone).

Registro do service worker, antes do `</body>`:

```html
<script>
if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}));
}
</script>
```

Também falta um **link para a política de privacidade dentro do jogo** (o Google exige), por exemplo no menu:

```html
<a href="politica-de-privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a>
```

Sobre atualizações: com internet, o jogador recebe sempre a versão nova ao abrir. Sem internet, joga a última que baixou. Só mude `VERSAO` no `sw.js` se mudar a lista de arquivos dele ou trocar uma música mantendo o nome. As músicas ficam disponíveis offline depois de tocarem uma vez com o service worker ativo.

## 2. Passos do dono

### Antes de tudo: decidir o endereço (muito importante)
O Android confere se o site é seu pelo arquivo `https://SEU-DOMINIO/.well-known/assetlinks.json`, **na raiz do domínio**. Hoje o jogo está em `wesleyalisson067-dot.github.io/Meus-projetos-/web/`, um projeto dentro do domínio. Duas saídas:

- **A) Grátis:** criar o repositório `wesleyalisson067-dot.github.io` e colocar lá `.well-known/assetlinks.json` e um arquivo vazio `.nojekyll` (sem ele o GitHub ignora pastas que começam com ponto). O jogo pode continuar onde está.
- **B) Recomendado para ganhar dinheiro:** domínio próprio (ex.: `wildsworld.com.br`) apontado para o GitHub Pages. O AdSense costuma exigir domínio próprio.

Decida **antes de lançar**: trocar de endereço depois apaga o acesso aos jogos salvos (ficam presos ao endereço antigo) e exige nova versão do app.

Sem o `assetlinks.json` certo, o app abre com a barra do navegador em cima.

### Conta
1. Criar conta em play.google.com/console (taxa única de US$ 25).
2. Verificar identidade (documento) e um aparelho Android pelo app Play Console.
3. **Verificação de desenvolvedor no Brasil:** desde 30/09/2026 é obrigatória para instalar apps em celulares certificados. Apps do Play são, em geral, registrados automaticamente; confira o aviso na tela inicial do Console.
4. Se for vender algo: criar o perfil de pagamentos. Confira quais dados seus (nome, país, endereço) ficarão **públicos** na loja.

### Gerar o app
Precisa de Node.js em um computador (o Bubblewrap baixa o Java e o Android SDK).

```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest=https://SEU-ENDERECO/web/manifest.webmanifest
bubblewrap build
```

- Nome do pacote (não muda nunca mais): ex. `br.com.seunome.wildsworld`.
- Alvo exigido desde 31/08/2026: **Android 16 (API 36)**. Use o Bubblewrap atual e confira `targetSdkVersion 36`.
- **Guarde o arquivo de chave (keystore) e as senhas** em dois lugares. Nunca coloque no GitHub.
- O envio é o arquivo `.aab`.

### assetlinks.json
Depois do primeiro envio, no Play Console → Integridade do app, copie o SHA-256 da **chave de assinatura do app** (do Google) e junte com o da sua chave de envio:

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "br.com.seunome.wildsworld",
    "sha256_cert_fingerprints": ["SHA256_DO_GOOGLE", "SHA256_DA_SUA_CHAVE"]
  }
}]
```

### Teste obrigatório (conta pessoal criada depois de 13/11/2023)
- Teste **fechado** com pelo menos **12 testadores inscritos por 14 dias seguidos**. Chame uns 20, para sobrar.
- Peça para jogarem de verdade e anote as opiniões: o Google pergunta sobre elas.
- Depois clique em "Solicitar produção" no painel. A análise costuma levar até 7 dias.

### Formulários do Console
- **Política de privacidade:** `https://SEU-ENDERECO/web/politica-de-privacidade.html`. Antes, preencha `[SEU NOME...]` e `[SEU E-MAIL...]` no arquivo.
- **Segurança dos dados:** pela leitura do código (sem anúncios, análise, login ou servidor próprio; saves só no aparelho), a resposta proposta é "não coleta nem compartilha dados". Ressalva: o jogo carrega a fonte do Google Fonts, e o Google recebe o IP. O ideal é copiar a fonte Pixelify Sans para dentro do jogo (licença OFL).
- **Anúncios:** "Não" (mude se colocar anúncios).
- **Classificação (IARC):** responder com verdade: violência de fantasia e um pouco de sangue.
- **Público-alvo:** marque **13 anos ou mais**. Incluir crianças ativa a política de Famílias, bem mais rígida.
- **Acesso ao app:** sem login.

## 3. Textos da ficha da loja

**Nome (até 30):** `Wild's World: Sobrevivência`

**Descrição curta (até 80):** `Explore, construa e sobreviva à noite num mundo aberto em pixel art.`

**Descrição completa:**

```
Você está sozinho na natureza. Junte madeira e pedra, fabrique ferramentas, acenda o fogo e prepare-se: quando anoitece, os monstros saem.

• Mundo aberto com vários biomas: floresta, montanhas, deserto, floresta sombria, pântano, neve e vulcão
• Sobrevivência: vida, fome, sede, energia, dia e noite
• Fabrique armas, ferramentas e armaduras
• Construa sua casa e cuide da sua própria vila
• Vilas com comércio e missões
• Criaturas perigosas e chefes
• Crie o seu personagem e evolua poderes
• Funciona offline depois da primeira abertura
• Sem anúncios

Em português.
```

Antes de publicar, confira se cada item ainda bate com o jogo (ele está mudando). Tire "Sem anúncios" se colocar anúncios. Categoria: Jogo → Aventura (ou RPG).

**Imagens:**
- Ícone 512×512 PNG: `web/icons/icone-512.png`.
- Gráfico de destaque 1024×500 (JPG ou PNG sem transparência): **falta fazer**.
- Capturas de tela do jogo: **faltam**. Faça de 4 a 8, do celular deitado, mostrando biomas, vila, combate e criação de personagem.

## 4. Ganhar dinheiro

| Opção | O que exige | Observação |
|---|---|---|
| **Compras dentro do jogo** (visuais, pacotes) | Perfil de pagamentos; `playBilling` no Bubblewrap; código com Digital Goods API + Payment Request | Para itens digitais, o Play obriga o sistema de pagamento do Google. Itens permanentes precisam ser confirmados em até 3 dias (normalmente por um servidor), senão há reembolso automático. |
| **Anúncio com recompensa** (assistir para reviver, ganhar moedas) | AdSense aprovado para jogos H5 (Ad Placement API), com análise do domínio e do jogo | Não confirmei em fonte oficial o funcionamento dentro de TWA: **confira antes**. A alternativa é trocar a TWA por Capacitor com AdMob (mais trabalho). |
| **App pago** | Perfil de pagamentos | O jogo está grátis na web, então poucos pagariam. App lançado grátis não pode virar pago. |

Qualquer uma exige atualizar a política de privacidade, o formulário de dados e a ficha. Anúncios também exigem aviso de consentimento onde a lei pede.

Sugestão: lançar **grátis e sem anúncios**, passar no teste, medir se as pessoas voltam e só então adicionar anúncio com recompensa e um pacote "apoiador".

## 5. Licenças e origem dos arquivos

**Documentados:**
- 5 músicas, listadas como CC0 em `web/assets/music/CREDITOS.txt`.
- Árvores, arbustos e pedras: "Idylwild's Foliage Pack", CC0 (mesmo arquivo).
- Não consegui reabrir as páginas do OpenGameArt para reconferir (erro 403). Abra os 6 links e salve um print de cada licença.

**Sem origem ou licença documentada (resolver antes de publicar):**
- `web/assets/atlas.png`: criaturas, casas e itens, recortados de uma "folha de conceito" enviada por você. Quem desenhou? Qual ferramenta?
- `web/assets/heroi/*` e `heroi_spritesheet.png`: quadros do herói.
- `web/assets/deserto/*`: o templo foi feito por IA (ferramenta não anotada); cactos, rochas, caverna e casas de adobe vêm de um "pacote" sem nome.
- `web/assets/capacetes/referencia.png` e os capacetes derivados (arte registrada como sua, sem dizer como foi feita).
- `web/logo_top.png` (base dos ícones), `web/logo.png` (ainda com o nome antigo "Ashen Wild"; não use na loja), `web/og.png`, `web/biomes.jpg`.
- Fonte Pixelify Sans: licença OFL (Google Fonts), falta citar nos créditos.

O que fazer: escrever, para cada item, quem criou, com qual ferramenta, quando e a licença. Arte de IA: confira se os termos da ferramenta permitem uso comercial. Se algo veio da internet e não tem licença, troque.

**Nome:** ainda não pesquisei se "Wild's World" está livre. Antes de publicar, procure na Play Store e no INPI (atenção a nomes parecidos, como "Animal Crossing: Wild World", da Nintendo).

## 6. O que falta (lista)
- [ ] Colocar as linhas da seção 1 e o link da política no `index.html`
- [ ] Preencher nome e e-mail na política
- [ ] Escolher o domínio e publicar o `assetlinks.json`
- [ ] Documentar a origem das artes
- [ ] Gráfico de destaque e capturas de tela
- [ ] Testar em celulares Android reais (toque, tela deitada, botão voltar do Android, que hoje pode fechar o jogo)
- [ ] Testar se o progresso é salvo ao fechar o app de repente
- [ ] Criar a conta, gerar o app, fazer o teste fechado de 14 dias
- [ ] Jogo bem acabado: o Google recusa apps com falhas, travamentos ou pouco conteúdo

## Fontes
- Nível de API: https://support.google.com/googleplay/android-developer/answer/11926878
- Teste fechado: https://support.google.com/googleplay/android-developer/answer/14151465
- Verificação de desenvolvedor: https://developer.android.com/developer-verification
- Play Billing em TWA: https://developer.chrome.com/docs/android/trusted-web-activity/receive-payments-play-billing
- Anúncios em jogos H5: https://support.google.com/adsense/answer/9959170
- Imagens da ficha: https://support.google.com/googleplay/android-developer/answer/9866151
