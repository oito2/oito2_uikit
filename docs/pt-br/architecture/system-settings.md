🌐 [English](../../en/architecture/system-settings.md) | **Português** | 🏠 [Índice](../index.md)

---

# Configurações do sistema

Como um app oito2 descobre o ambiente de desktop, o layout dos botões da janela, a cor de acento, a preferência por claro ou escuro e a preferência de alto contraste do sistema em que roda. O trabalho é dividido de propósito: o plugin Rust só **lê** valores brutos, e o pacote TypeScript os **compõe**, então cada regra é uma função pura testada sem a plataforma.

```text
tauri-plugin-oito2-settings        @oito2/ui-settings                       @oito2/ui
(sobre o oito2_settings)
  read_raw_settings()  ─ RawSettings ─►  composeSystemSettings(raw, platform)  ─►  SystemScope
  read_settings command                  SystemSettingsScope                        useSystemSettings()
  oito2-settings://changed              loadSystemSettings()
```

Para configurar isso em um app, veja o [guia de integração com o desktop](../guides/desktop-integration.md) e o [README do `@oito2/ui-settings`](../../../packages/ui-settings/README.md).

## O que os componentes consomem: `SystemSettings`

Definido em `packages/ui/src/lib/foundation/system-settings.ts`:

| Campo                | Tipo                         | Significado                                                                   |
| -------------------- | ---------------------------- | ----------------------------------------------------------------------------- |
| `platform`           | `Platform`                   | Sistema operacional e se roda na web                                          |
| `desktopEnvironment` | `DesktopEnvironment \| null` | O desktop Linux; `null` fora do Linux nativo                                  |
| `windowControlStyle` | `WindowControlStyle`         | A aparência dos botões da janela                                              |
| `windowButtonLayout` | `WindowButtonLayout`         | Os botões de cada lado, em ordem                                              |
| `accentColor`        | `string \| null`             | O acento do sistema em hex                                                    |
| `colorScheme`        | `Brightness \| null`         | O esquema claro ou escuro que o sistema pede; `null` sem preferência          |
| `highContrast`       | `boolean`                    | Se o sistema pede alto contraste                                              |
| `reduceMotion`       | `boolean \| null`            | Se o sistema pede movimento reduzido; `null` quando desconhecido              |
| `textScaleFactor`    | `number \| null`             | A escala de texto do desktop, como lida; `null` quando desconhecida           |
| `cursorSize`         | `number \| null`             | O tamanho do cursor em pixels; `null` quando desconhecido ou o padrão do tema |

O `SystemScope` o fornece; `useSystemSettings()` o lê, recorrendo a `fallbackSystemSettings(Platform.current())` sem escopo. O fallback deriva tudo da plataforma: no Linux nativo o desktop é `unknown` (estilo `gnome`), no Windows o estilo é `windows`, no macOS `macos`, na web e em plataformas de toque `none`; o layout é `WindowButtonLayout.defaultFor(style)` (fechar, minimizar, maximizar no lado inicial no macOS; minimizar, maximizar, fechar no lado final nos demais); sem acento; sem preferência de esquema de cores; sem alto contraste; movimento reduzido, escala de texto e tamanho do cursor desconhecidos (`null`).

## `tauri-plugin-oito2-settings` (Rust)

O plugin é uma camada fina do Tauri sobre o crate [`oito2_settings`](https://docs.rs/oito2_settings) do [oito2_rs](https://github.com/oito2/oito2_rs), que as outras interfaces Rust do OITO2 compartilham. O crate guarda todos os leitores e observadores de cada plataforma; o plugin só os expõe ao webview e reexporta `read_raw_settings`, `RawSettings`, `ConfigValues`, `SettingValue`, `ColorScheme`, `Error` e `Result`.

### Comando e evento

| Nome                       | Tipo    | Comportamento                                                                                                                 |
| -------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `read_settings`            | Comando | Executa `read_raw_settings()` em uma thread bloqueante (`spawn_blocking`) e devolve `RawSettings`                             |
| `oito2-settings://changed` | Evento  | Emitido com o novo `RawSettings` depois que uma configuração observada muda, e só quando os valores diferem dos últimos lidos |

O `init()` inicia o `oito2_settings::watch` em uma thread própria quando o app começa (o observador lê as configurações uma vez antes de retornar) e guarda o observador no estado do app enquanto ele roda. A observação funciona no Linux, no Windows e no macOS; no macOS as notificações chegam pelo run loop principal do app, que todo app Tauri roda. Quando o observador não consegue iniciar, o plugin escreve o motivo no stderr e o app continua funcionando sem eventos de mudança.

Os erros são serializados como `{ kind, message }`, com `kind` `unsupported` ou `internal`. O conjunto de permissões padrão `oito2-settings:default` permite `read_settings`; escutar o evento é coberto por `core:default`.

### `RawSettings`

Serializado em camelCase: `xdgCurrentDesktop`, `desktopSession`, `xdgSessionType`, `gsettings` (valores por `schema/chave`: uma string, um booleano ou um número), `config` (`kwinButtonsOnLeft`, `kwinButtonsOnRight`, `kdeAccentColor`, `kdeColorScheme`, `kdeLookAndFeelPackage`, `xfwmButtonLayout`, `cosmicShowMinimize`, `cosmicShowMaximize`, `cosmicIsDark`, `kdeAnimationDurationFactor`, `kdeForceFontDpi`, `kdeCursorSize`, `xfceDpi`, `xfceCursorSize`, `cosmicCursorSize`, `lxqtCursorSize`), `systemAccent` (`#RRGGBB` ou `null`; o acento do portal de configurações no Linux), `systemHighContrast`, `colorScheme` (`light`, `dark` ou `null`), `systemReduceMotion` (`boolean` ou `null`) e `systemTextScaleFactor` (`number` ou `null`). Um plugin anterior a esses campos omite alguns deles; o `@oito2/ui-settings` lê um campo ausente como `null`.

### Fontes

O que cada plataforma lê (ambiente, GSettings, o portal XDG e os arquivos de configuração no Linux; o Windows Runtime no Windows; o AppKit no macOS) e como cada fonte é observada está documentado junto do crate: [fontes das configurações](https://github.com/oito2/oito2_rs/blob/main/docs/pt-br/reference/settings-sources.md), [leitores](https://github.com/oito2/oito2_rs/blob/main/docs/pt-br/architecture/readers.md), [observadores](https://github.com/oito2/oito2_rs/blob/main/docs/pt-br/architecture/watchers.md) e o [contrato JSON](https://github.com/oito2/oito2_rs/blob/main/docs/pt-br/reference/json-contract.md).

## `@oito2/ui-settings` (TypeScript)

### `composeSystemSettings(raw, platform)`

No **Linux nativo**, o ambiente de desktop vem de `detectDesktopEnvironment` (a primeira entrada reconhecida de `XDG_CURRENT_DESKTOP`, depois `DESKTOP_SESSION`). O resto segue esta matriz, exatamente como implementado em `compose.ts`:

| Ambiente de desktop                                       | Estilo dos controles | Fonte do layout dos botões                                                 | Padrão quando a fonte falta     | Acento                                               | Alto contraste                                                                           |
| --------------------------------------------------------- | -------------------- | -------------------------------------------------------------------------- | ------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `kde`                                                     | `breeze`             | `kwinrc` `ButtonsOnLeft` / `ButtonsOnRight`                                | `MS` / `HIAX` (padrões do KWin) | O acento do portal, senão `kdeglobals` `AccentColor` | Contraste do portal, ou `ColorScheme` contendo `contrast`                                |
| `xfce`                                                    | `xfwm`               | `xfwm4.xml` `button_layout`                                                | `O\|SHMC` (padrão do xfwm4)     | O acento do portal                                   | Contraste do portal, `high-contrast` do GNOME, ou um `gtk-theme` contendo `highcontrast` |
| `cosmic`                                                  | `cosmic`             | Flags `show_minimize` / `show_maximize`; fechar sempre; tudo no lado final | Uma flag ausente mostra o botão | O acento do portal                                   | Igual ao `xfce`                                                                          |
| `cinnamon`                                                | `gnome`              | GSettings `org.cinnamon.desktop.wm.preferences/button-layout`              | `defaultFor('gnome')`           | O acento do portal                                   | Igual ao `xfce`                                                                          |
| `mate`                                                    | `gnome`              | GSettings `org.mate.Marco.general/button-layout`                           | `defaultFor('gnome')`           | O acento do portal                                   | Igual ao `xfce`                                                                          |
| `gnome`, `budgie`, `lxqt`, `pantheon`, `unity`, `unknown` | `gnome`              | GSettings `org.gnome.desktop.wm.preferences/button-layout`                 | `defaultFor('gnome')`           | O acento do portal                                   | Igual ao `xfce`                                                                          |

O acento do portal é o `systemAccent`, o `accent-color` do portal de configurações, e vale em todos os desktops. Sem ele, o KDE usa `kdeglobals` `AccentColor` e o GNOME (só `gnome`, não o resto da família) o acento nomeado: `org.gnome.desktop.interface/accent-color` quando ele nomeia um dos nove `accentColors` (`blue`, `teal`…, `slate`), convertido para o hex desse acento. Os demais desktops ficam sem acento (`null`).

O **esquema de cores** é o `colorScheme` do `RawSettings` (o portal de configurações no Linux) quando ele é `light` ou `dark`. Quando o portal não declara preferência, decide o armazenamento próprio de cada desktop Linux, como no `oito2_foundation`:

| Ambiente de desktop                                                   | Esquema de cores sem preferência do portal                                                                           |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `kde`                                                                 | `dark` quando `kdeColorScheme` (senão `kdeLookAndFeelPackage`) contém `dark`, senão `null`                           |
| `cosmic`                                                              | `cosmicIsDark`: `dark` quando `true`, `light` quando `false`, `null` quando ausente                                  |
| `xfce`, `lxqt`                                                        | `null`: não há armazenamento além do portal                                                                          |
| `gnome`, `budgie`, `cinnamon`, `mate`, `pantheon`, `unity`, `unknown` | GSettings `org.gnome.desktop.interface/color-scheme`: `prefer-dark` → `dark`, `prefer-light` → `light`, senão `null` |

O **movimento reduzido** é `true` quando alguma fonte o pede, `false` quando uma fonte declara não pedir e `null` quando nenhuma está disponível. As fontes são o `systemReduceMotion` (o `reduced-motion` do portal) mais as de cada desktop:

| Ambiente de desktop                               | Fontes de movimento reduzido além do portal                                                                                                         |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kde`                                             | `kdeAnimationDurationFactor` igual a `0` → `true`; outro valor ou ausente → `false` (o KDE nunca é `null`)                                          |
| `cinnamon`                                        | `org.cinnamon.desktop.interface/enable-animations` e `org.cinnamon/desktop-effects-workspace` (`false` → `true`)                                    |
| `mate`                                            | `org.mate.interface/enable-animations` e `gtk-enable-animations` (`false` → `true`)                                                                 |
| `xfce`, `lxqt`, `cosmic`                          | Nenhuma                                                                                                                                             |
| `gnome`, `budgie`, `pantheon`, `unity`, `unknown` | `org.gnome.desktop.interface/enable-animations` (`false` → `true`) e `org.gnome.desktop.a11y.interface/reduced-motion` (`reduce` / `no-preference`) |

A **escala de texto** e o **tamanho do cursor** vêm do armazenamento de cada desktop; um DPI é dividido por 96, e um tamanho de 0 ou menos é o padrão do tema de cursor (`null`):

| Ambiente de desktop                               | Escala de texto                                                                          | Tamanho do cursor                            |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------- |
| `kde`                                             | `1` no Wayland (`xdgSessionType`); no X11 `kdeForceFontDpi` / 96, `1` quando não forçado | `kdeCursorSize`, `24` quando ausente         |
| `xfce`                                            | `xfceDpi` / 96, `1` quando ausente, `null` quando 0 ou menos ou não numérico             | `xfceCursorSize`                             |
| `cinnamon`                                        | `org.cinnamon.desktop.interface/text-scaling-factor` (acima de 0)                        | `org.cinnamon.desktop.interface/cursor-size` |
| `mate`                                            | `org.mate.font-rendering/dpi` / 96 (0 ou menos é o DPI automático: `null`)               | `org.mate.peripherals-mouse/cursor-size`     |
| `cosmic`                                          | `null`                                                                                   | `cosmicCursorSize`                           |
| `lxqt`                                            | `null`                                                                                   | `lxqtCursorSize`                             |
| `gnome`, `budgie`, `pantheon`, `unity`, `unknown` | `org.gnome.desktop.interface/text-scaling-factor` (acima de 0)                           | `org.gnome.desktop.interface/cursor-size`    |

O `textScaleFactor` é a preferência do desktop como lida. Um webview pode já aplicar parte dela (o WebKitGTK segue o DPI de fonte), então o `@oito2/ui` não escala o texto a menos que se peça: um `SystemSettingsScope` (ou `SystemScope`) com `applyTextScale` faz o `ThemeProvider` dentro dele definir `--oito2-text-scale` com o fator no KDE Plasma, Xfce, Cinnamon, MATE, COSMIC e LXQt, cuja escala de texto o webview não segue; os estilos de tipo multiplicam seus tamanhos por ela. O fator substitui a escala em vez de multiplicá-la, e a família GNOME (GNOME, Budgie, Pantheon, Unity e desktops desconhecidos) e as outras plataformas mantêm o tamanho de texto do próprio webview. `appliedTextScale(settings)` devolve o fator que se aplica. Fica desligado por padrão até a rodada do LiveCD medir cada desktop.

Quando `reduceMotion` é `true`, o `ThemeProvider` grava `data-oito2-reduce-motion` na sua raiz: toda animação que `prefers-reduced-motion: reduce` desliga também desliga dentro dele, e os componentes que animam por script (transições de página, carrosséis, alertas, tours, sumário, marquee, ícones animados, skeletons) conferem os dois. Movimento reduzido é a configuração do sistema **ou** a consulta do navegador; a configuração nunca religa animações. O tamanho do cursor só é exposto.

No **Windows e no macOS** (e em qualquer plataforma que não seja Linux), não há ambiente de desktop, o estilo e o layout são os padrões da plataforma, `accentColor` é `systemAccent`, `colorScheme` é o `colorScheme` do `RawSettings`, `highContrast` é `systemHighContrast`, `reduceMotion` é `systemReduceMotion`, `textScaleFactor` é `systemTextScaleFactor` e `cursorSize` é `null`.

Os parsers de layout de botões ficam no `@oito2/ui` (`WindowButtonLayout.parseGnome`, `parseKde`, `parseXfwm`); eles pulam tokens desconhecidos e botões repetidos.

### `SystemSettingsScope`

Um `SystemScope` alimentado por um `SettingsSource` (padrão: `tauriSettingsSource` dentro do Tauri, nenhum no navegador):

1. Começa por `initialSettings` ou `fallbackSystemSettings(platform)`.
2. Depois de montado, lê as configurações (`invoke('plugin:oito2-settings|read_settings')`).
3. Escuta `oito2-settings://changed`.
4. Lê de novo sempre que a janela recupera o foco, o que também capta mudanças feitas enquanto o observador do plugin não pôde iniciar.

Cada leitura leva um número de geração, então uma leitura lenta nunca sobrescreve uma mais nova. Valores novos que não podem ser compostos, ou que são iguais aos atuais (`sameSystemSettings`), são ignorados; mudanças reais chamam `onSettingsChange`. Uma leitura com falha mantém as configurações atuais.

`loadSystemSettings(options)` faz uma única leitura e resolve para os padrões da plataforma no navegador ou em caso de falha.

## Testes

| O quê                           | Onde                                                                                                               |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Regras de composição            | `packages/ui-settings/src/lib/compose.test.ts` (Node), com `RawSettings` escritos à mão, esquema de cores incluído |
| Detecção, layouts, fallback     | `packages/ui/src/lib/foundation/*.test.ts`, comparados com `fixtures/parity/foundation.json` do oito2_ui           |
| O escopo                        | `SystemSettingsScope.svelte.test.ts`, com um `source` falso                                                        |
| Contrato JSON do plugin         | `cargo test -p tauri-plugin-oito2-settings` (campos camelCase do `RawSettings`, tipos de erro)                     |
| Leitores, parsers, observadores | Os testes do `oito2_settings` no oito2_rs                                                                          |
| Um desktop real                 | `cargo test -p tauri-plugin-oito2-settings -- --ignored --nocapture` imprime o que o plugin lê na máquina          |
