# Pós Vendas: Dê Gayme Turbo

Beat 'em up arcade em JavaScript puro (canvas 2D), instalável como PWA. Funciona em pé, deitado, no teclado e sem internet.

## Rodar

```sh
python3 -m http.server 8080
```

Abra `http://localhost:8080`. Não há build nem dependências.

## Depois de mudar qualquer arquivo

```sh
node tools/build-sw.mjs
```

O comando refaz o `sw.js` com a lista de arquivos e uma versão nova. Sem ele, quem já instalou continua na versão antiga.

## Hospedar

Sirva a raiz do repositório como site estático em HTTPS (sem HTTPS o PWA não instala). Os caminhos são relativos, então funciona também em subpasta.

## Pastas

- `js/`: `core` (motor), `systems`, `entities`, `levels`, `ui`, `scenes`, e `pwa.js` (instalar e atualizar)
- `assets/`: sprites, capa e fontes (licença OFL)
- `tools/`: gerador do service worker
- `docs/` e `ARCHITECTURE.md`: escritos para a primeira versão do jogo; parte do que descrevem mudou no Turbo
