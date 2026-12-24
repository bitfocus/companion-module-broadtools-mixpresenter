## BroadTools MixPresenter

![MixPresenter](mixpresenter-64.png)

Controls BroadTools MixPresenter (live production switcher for events) from a Stream Deck. The two main modes are **Scenes** and **Rundown**.

Product page: https://app.broad.tools/apps/mixpresenter

### Setup

- **Idioma / Language**: _Português_ (default) or _English_.
- **IP**: the computer running MixPresenter (`127.0.0.1` if it is this one).
- **Port**: in the app under **File > Network control** (default **31880**). Network control must be enabled.
- **Password (PIN)**: only needed if the app has a password and Companion runs on another computer. A wrong PIN shows as an authentication error on the connection; after 5 wrong attempts the app blocks that computer for 30 seconds (the module shows the PIN error and tries again).
- **Button style**: **Faixa / Stripe** (default: graphite key with a stripe, icon and top label in the family color) or **Bloco / Block** (the whole key painted in the family color). Changing it repaints every button made from the module presets, including the ones already on the Stream Deck.
- **Source click sends to**: **Preview** (default) or **Program**. Applies to scene, source and rundown item keys that follow the setting; the **PVW** and **PGM** versions always go to the same place.
- **Audio volume on the keys**: **dB** (default, "-6.0 dB"; 100 = 0 dB) or **%** (0 to 125). MixPresenter 1.1.0 or newer.

If Companion runs on another computer, allow port 31880 in the Windows firewall of the MixPresenter computer.

### Connection status

- **OK**: connected; tally and variables update about 5 times per second.
- **Event channel (MixPresenter 1.2.0)**: the module opens the app event channel (`/api/events`, Server-Sent Events) and stops polling: the app pushes the full state when something changes (and every 5 s) and a light "time" update every 200 ms (video, timer, audio meters). If the channel drops or goes silent, the module goes back to polling `/api/state` at once (tally keeps working) and reopens the channel after 1 s, 2 s, 4 s… (up to 30 s). Older apps answer 404 and the module simply keeps polling. The `transporte` variable shows **Events** or **Polling**. The PIN goes on the channel too.
- **Connection failure**: MixPresenter is closed, network control is off or the IP/port is wrong. The module keeps retrying (every 0.5 s, then 1 s, then every 2 s) and reconnects by itself. A short pause of the app (for example while it opens a large PowerPoint) does not drop the tallies.
- **Authentication failure**: wrong password (PIN), or too many wrong attempts (blocked for 30 s).
- **Warning "MixPresenter without a license: commands blocked"**: the app has no active license (or trial), so it only reports its state and refuses commands. Tally and displays keep working. The status goes back to OK by itself when the license is active again.
- **License (MixPresenter 1.1.0 or newer)**: the app reports the license in its state, so the module shows it without trying a command: `licenca` (OK / Trial / Test / No license), `licenca_dias` and `licenca_dias_texto` ("3 days", only when the license expires), and the status reads "Trial: 3 days". With older apps the module still learns it from the refused commands (HTTP 403).
- **"MixPresenter does not know the command …: update MixPresenter to version 1.1.0 or newer"**: an action of the 1.1.0 features (audio, mode, view, return, LiveRemote) was used with an older app. Nothing breaks: the warning goes to the log and to `ultimo_erro`. The 1.2.0 actions (LED, outputs, playlist, video loop/end/IN-OUT, layers, KV, aspect fit, hidden slides, cues, clicker rule, shortcuts) ask for **version 1.2.0** the same way.
- **Trial countdown (MixPresenter 1.2.0)**: while on trial the app sends the minutes/seconds left; the status reads "Trial: 42 min" (and "0:59" in the last minute), the **License** key shows the time left (`licenca_tempo`) and turns amber in the last hour and orange in the last 5 minutes.
- Commands the app refuses (for example "no active presentation" or "item does not exist") are written to the module log as warnings, and the text goes to the `ultimo_erro` variable until the next command works.
- **Connection: reconnect now** forces a new connection.

### Colors

Since module 2.1.0 every family of keys has its own color, so each group is easy to find on the Stream Deck. In the **Stripe** style (default) the key is graphite and the family color is the top stripe, the icon and the top label; in the **Block** style the whole key is painted in the family color. Where the concept is the same as in the BroadTools Proteus Switcher module, the color is the same (presentations blue, videos orange, images turquoise, web silver, output graphite).

| Family                                                          | Color                                      |
| --------------------------------------------------------------- | ------------------------------------------ |
| Scenes                                                          | indigo                                     |
| Rundown (items, blocks, GO, ON AIR / NEXT / BLOCK displays)     | green                                      |
| Presentations and slides                                        | blue (slide commands light blue)           |
| Images                                                          | turquoise                                  |
| Videos (rows and video on air)                                  | burnt orange (transport keys light orange) |
| Captures                                                        | magenta                                    |
| Compositions                                                    | olive                                      |
| Web                                                             | silver                                     |
| Playlists                                                       | pink                                       |
| TAKE and GO                                                     | dark red                                   |
| CUT, BLACK, KV, FREEZE, transition and fades, PREVIEW / PROGRAM | graphite                                   |
| Timer                                                           | lime green                                 |
| Meeting and Return                                              | aqua                                       |
| Audio (mute keys, meters, audio sources row)                    | cerulean blue (volume +/- light blue)      |
| LiveRemote remotes (row, messages, screen, requests, mix-minus) | petrol teal                                |
| Mode and view (LIVE / Setup, Panel / Rundown)                   | graphite                                   |
| NovaStar and LED crops                                          | lavender (LED row menu dark lavender)      |
| Output windows, video outputs, KV row and aspect fit            | graphite                                   |
| Composition layers                                              | olive                                      |
| Playlist on air                                                 | pink                                       |
| Video loop, end action and IN/OUT                               | light orange                               |
| Hidden slides and next visible slide                            | blue                                       |
| Timer cues, +/- time and timer output                           | lime green (cues row menu dark lime)       |
| LiveRemote clicker rule                                         | petrol teal                                |
| App shortcuts                                                   | dark graphite                              |
| Proteus (slots, lamps, slides; backup and black keys graphite)  | blue (green lamp = responding)             |
| App and connection                                              | dark graphite                              |

In the Block style the menu key of each row uses a darker shade of the row color. Displays (times, names, slide counter) are black in both styles, with a stripe and label in the family color.

States paint the whole key, in both styles and on top of any family: red = on Program / on air, amber = on Preview / NEXT / active, orange = ending (last 10 s), FREEZE on or the row has more pages, brown = paused, green = responding (Proteus main/backup lamps), dimmed = empty or app not connected.

Buttons placed from 2.0 presets keep their old colors. To get the new colors, drag the preset again (or import updated page files).

### Scenes mode

A rotating row of scenes: one menu button plus as many scene buttons as you want (up to 16). The module counts how many buttons of the row are on each Companion page and pages by that number. The menu shows the name and page ("pg 1/3") and moves to the next page on each press. The first entry is always **Presentation** (the scene of the active presentation).

### Rundown mode

- **GO**: the NEXT item goes on air and the following item goes to Preview. **Previous / Next** change the NEXT item.
- Displays: **ON AIR** (with position "3/12"), **NEXT** (press = GO) and **BLOCK** (name and time).
- **Blocks** row: press = first item of the block to Preview (red = block on air, amber = block of the NEXT item).
- **Rundown items** row: the items in order (red = on air, amber = next). A press follows the setting; PVW = set as NEXT, PGM = straight to air.

### Sources, presentations and rotating rows

Each list in the app becomes a row: **Scenes, Rundown items, Blocks, Images, Videos, Captures, Compositions, Web, Playlists and Presentations**. In Presentations a press **activates** the presentation (amber): it receives the slide commands without going on air.

Each row button uses the local variables `botao` (position 1, 2, 3...) and `nome`; the menu uses `titulo` and `pagina`. To move a button, change only its `botao` local variable. Row actions and feedbacks have a **Companion page** option set to `$(this:page)`: leave it as is. The **Row: change page** action offers next, previous, first and **page of what is on air**.

### Fixed items by position or by name

**List: item N** (and the feedbacks **List: item N on Program / on Preview / does not exist**) can choose the item by **position in the list** or by **item name** (as shown in the app, not case sensitive, variables allowed). By name, the button keeps working if the order of the list changes in the app. **Presentation: activate** can also pick the presentation from a list.

### Commands

- **Transition and output**: TAKE (amber when something is in Preview), CUT, BLACK, KV, FREEZE (toggle), Fade/Cut (shows the time) and fades of 300 ms, 500 ms, 1 s and 2 s (the **TAKE transition** action takes any time in ms). PREVIEW and PROGRAM displays.
- **Presentation**: previous/next slide, go to slide 1 (or any slide with **Go to slide N**), "3/24" display with the name, and the **Presentation** scene to PVW or PGM (red when the presentation is on Program, amber on Preview).
- **Video on air**: Play/Pause, Play, Pause, restart, -10 s / +10 s, **go to a point** (seconds from the start or before the end; the preset jumps to 10 s before the end to rehearse the exit), remaining (orange in the last 10 s), elapsed and total.
- **Timer**: display (orange on warning, red on overrun, brown when paused; press = start/pause), start/pause, stop, previous/next cue, current cue and presets of 1, 3, 5, 10, 15, 20, 30, 45 and 60 min. **Timer: load a time** takes any minutes and seconds.
- **Meeting**: camera on/off, camera = Program, camera = what is in Preview, off. The action can also show a chosen source.
- **NovaStar**: presets 1 to 8 of the first processor (the action chooses the processor and the preset).
- **Fixed sources**: one key per position in the panel (1 to 20), with tally.

### Audio (MixPresenter 1.1.0)

- **Outputs** (PGM, Preview, Remotes, Remotes Bus): one **mute** key per output with the volume and a **two-bar L/R level meter** drawn on the key (-60 to 0 dBFS; green up to -12 dB, yellow up to -3 dB, red above, like the app). Muted = red key with the crossed speaker icon, as in the app. **Volume +** and **Volume −** keys (steps of 5; 100 = 0 dB, 125 = +1.9 dB) and a **peak level** display with the meter.
- **Stream Deck+**: the mute keys (outputs and audio sources row) also carry rotate actions: turn the dial = volume (steps of 2), press = mute.
- **Audio sources row**: a rotating row that follows the sources currently playing in the Audio panel (in the app order), so a page of mute keys always matches what is playing. Each button shows the name, the volume and the meter (local variables `nome`, `volume`, `nivel_l`, `nivel_r`). The **volume −** and **volume +** rows use the same positions.
- Actions: **Audio: output**, **Audio: source** (by position in the Audio panel or by source) and **Audio: source of row button N**, each with mute (toggle / on / off), volume (value 0 to 125) or volume +/− (adds to the current one).
- Feedbacks: **output muted**, **source muted**, **row source muted**, and value feedbacks (volume in dB or %, level L/R, peak, name) for local variables.

### LiveRemote remotes (MixPresenter 1.1.0)

- **Remotes row**: one key per remote speaker with the name and the status (on air, connected, waiting, no signal). A press sends the speaker's camera to Preview or Program through the usual routes (PVW and PGM versions too). Red = on Program, amber = on Preview, dimmed = no signal.
- **Messages** to the remote on Program: "30 s", "1 min", "2 min", "5 min", "Wrap up" and a free text (edit the text in the action). The action can also target the remote on Preview, a remote from the list or a whole group. The message goes out in the language of the connection.
- **Screen**: give the screen to the remote on air, take it back (lit while someone in that group is sharing).
- **Screen request**: the **Approve** key blinks amber while a request is waiting and shows who asked (`pedido_nome`); **Decline** next to it. Without a group/remote the app answers the first waiting request.
- **Mix-minus** of the remotes on/off, **LiveRemote** display (connected, "3/5 connected") and **Remote on air** display.
- When the app is not linked to the LiveRemote Host, the keys go dimmed with "No LiveRemote" and the commands are refused ("LiveRemote desconectado" in the log and in `ultimo_erro`).
- Actions **Remote: camera (or screen) to Preview or Program**, **LiveRemote: message / screen / screen request / mix-minus**; the remote and group lists update by themselves when the remotes change in the app.

### Mode, view and return (MixPresenter 1.1.0)

- **LIVE** toggles Setup / Live (red while live), **Setup** key, and the Live view: **Panel / Rundown** toggle (shows the current view) and one key for each.
- **Return** (what goes to the remotes and the stage): Automatic, Presenter, Slide, Program, Preview and Timer only. The key of the chosen mode turns amber; the Automatic key shows the effective mode. **Timer in the corner** on/off and a **RETURN** display.

### LED, outputs and screens (MixPresenter 1.2.0)

- **LED crops row**: one key per LED crop of the app (local variables `botao` and `nome`); a press turns the crop on/off, amber = on. The **LED: crop on / off** action picks the crop by position or by name (dropdown from the app) with toggle / on / off. Display **LED crops on** ("2/3").
- **Output windows**: **PGM**, **Preview** and **Return** keys open/close the output window (amber = open) and show the screen; the action **Output window** chooses the screen from the app list (empty = the last one used).
- **Timer output** on/off (amber = on), with the screen and NDI in the action.
- **Video outputs** 1 to 4 (NDI, card…): name from the app, amber = on, dimmed = no output at that position. The action takes any position or name.
- **NDI of the output windows (MixPresenter 1.3.1)**: **NDI PGM**, **NDI Preview** and **NDI Return** keys turn the NDI of each output window on/off (amber = NDI on). Action **Output window: NDI of PGM / Preview / Return** (toggle / on / off, command `/api/ndi?bus=pgm|preview|retorno&on=1|0|toggle`), feedback **Output window with NDI on** and variables `output_pgm_ndi`, `output_preview_ndi`, `output_retorno_ndi` (Yes/No).

### NovaStar status (MixPresenter 1.2.0)

The app now answers the preset command at once and reports each processor in its state. The **NovaStar preset 1–8** keys light amber on the last preset lit, orange while the preset was sent and the processor has not confirmed, and go dimmed with "Offline" when the processor is off the network. A **NovaStar** display shows "Preset 3" / "Offline" and the last error (`nova_status`, `nova_preset`, `nova_online`, `nova_erro`).

### Playlist, video on air and compositions (MixPresenter 1.2.0)

- **Playlist on air** (the one on Program): Play/Pause (red playing, brown paused), previous / next item, **Loop** (amber on) and a display with the current item and "2/5". The action can also target a playlist from the list.
- **Video on air**: **Loop** (amber on), what happens **at the end** (Stop, Next rundown item, BLACK, KV or a scene; the key of the current action is amber), **IN** and **OUT** here (the key shows the time, amber when set) and **Clear IN/OUT**. The action also sets IN/OUT in seconds.
- **Composition layers**: keys for layers 1 to 6 of the composition on Program (layer name on the key, amber = visible, dimmed = no such layer). The action **Composition: show / hide a layer** also works on the composition on Preview or on any layer picked from a dropdown of all compositions and layers (it updates when the compositions change).

### KV and aspect fit (MixPresenter 1.2.0)

- **KV row**: the app images in a row; a press makes the image the KV without taking it to air (amber = current KV). The **KV** key still takes the KV to air; the **KV chosen** display shows its name (press = KV on air).
- **Aspect fit**: one key per mode for Program and for Preview (letterbox, fill, stretch, blurred, KV, BG), amber on the current one.

### Presentation, meeting and timer (MixPresenter 1.2.0)

- **Hide / show the current slide** (amber = hidden; hidden slides are skipped) and **Next visible slide** display with the presentation type (PDF, PPT, web). The action can hide any slide N.
- **Meeting**: the app now reports what the meeting camera shows (`meetKey`), so **Meeting: camera = Program** and **= Preview** light up when chosen. The **Meeting camera on** feedback has a new **Showing** option (Program / Preview / a source); left empty it works as before.
- **Timer cues row**: the cues of the timer in a row (press = go to the cue, amber = current cue); **+1 / −1 min** and **+5 / −5 min** keys and a **mode** display. Actions **Timer: go to cue N** (dropdown from the cues) and **Timer: add / remove time**.

### Reload the web presentation (MixPresenter 1.4.4)

- **Reload the web presentation (same slide)**: refreshes the page of the Canva, Google Slides or other link-based presentation on air without taking it off air. The presentation input stays frozen on the last frame (Program, Preview, Return and outputs) while the page reloads, gets back into presentation mode and goes back to the same slide. Amber while reloading (`pres_recarregando` variable). PowerPoint and PDF do not reload. In Proteus mode the command goes to Proteus (`apresentacao_recarregar`). While reloading, Next/Previous/Go to slide are refused ("recarregando a apresentação" in `ultimo_erro`) so they do not move the page away from the saved slide. Needs MixPresenter 1.4.4 or newer (older versions log "update MixPresenter to version 1.4.4").

### LiveRemote clicker rule (MixPresenter 1.2.0)

Keys for the remote on Program: **Always**, **Slot** (during their slot), **On PGM** (only with the camera on Program), **Locked** and **Screen** (with the screen on air). The current rule is amber, **Locked** is red. A display shows the rule and why the clicker is blocked now. The action can target the remote on Preview, any remote or a whole group. It needs LiveRemote Host 1.0.3: if the app refuses, its error text goes to the log and to `ultimo_erro`.

### App shortcuts (MixPresenter 1.2.0)

**App shortcut**: any action that has a keyboard shortcut in the app (the same list as the Keyboard shortcuts window). The dropdown is filled from the app when the module connects.

### Proteus (MixPresenter 1.3.0+)

When the app is in **Proteus mode** (the presentation comes from a BroadTools Proteus Switcher on the network), the module reads the `proteus` object of the app state. Preset section **Proteus**:

- **Presentation slots 1 to 12**: one key per Proteus slot with its name (`proteus_slot_N`); press = the slot goes on air in Proteus (red = on air, amber = standby, dimmed = empty slot). The **Presentations** row and the `apresentacao_N` variables also show the Proteus slots in Proteus mode, so existing Presentations keys keep working (press = on air in Proteus).
- **Backup takes over** (amber while the backup is in command, orange when the main one is down) and **Back to main** (amber when the backup took over): action **Proteus: backup takes over / back to main** (`/api/proteus/backup?acao=assumir|voltar`, without the confirmation window of the app). The app refuses it when there is no backup or Proteus mode is off; the reason goes to the log and to `ultimo_erro`.
- **Main** and **Backup** lamps: green = responding, red (main) / orange (backup) = down, amber = the backup took over. **Proteus** display: Connected / Searching and who is in command.
- **Previous / next slide** and the "3/12" display, **Black**, **Take the presentation off**, video **Play/Pause** and **time remaining**.
- Action **Proteus: command**: the common Proteus commands (take, slides, go to slide N, black, logo, KV, freeze, video play/pause/stop/restart/loop, next/previous media, folders, playlist, fade, operator screen) or any other command typed in (`/api/proteus?cmd=…`). **Go to slide N** also works in Proteus mode; **hide slide** does not exist in Proteus (the app answers with a clear error).
- Feedbacks: **Proteus connected**, **disconnected / searching**, **Proteus mode off** (dimmed), **using the backup**, **main one responding / down**, **a backup is set up**, **backup responding / down**, **backup phase is…** (searching / following / took over), **automatic switch to the backup on**, **slot N on air / on standby / empty** and **Proteus video playing / paused**.
- **Presentation input: Mix | Proteus** (module 2.6.1, MixPresenter 1.3.1): with a Proteus chosen in the app, the fixed **Presentation** input can show the presentations opened in MixPresenter itself (**Mix**) or the capture of the Proteus in command (**Proteus**), the same selector as in the app. Keys **Presentation Mix | Proteus** (toggle; amber = Proteus, green = Mix, the variable `pres_origem` shows which), **Presentation Mix** and **Presentation Proteus**. Action **Presentation input: Mix / Proteus** (toggle / Mix / Proteus, command `/api/pres/origem?o=toggle|mix|proteus`). Switching to Proteus closes the local presentation. Feedbacks **Presentation input from Proteus**, **from Mix** and **no Proteus chosen in the app** (the keys go dimmed with "No Proteus").
- Variables: `proteus_ligado`, `proteus_conexao`, `proteus_comando` (who is in command), `proteus_principal`, `proteus_backup`, `proteus_usando_backup`, `proteus_principal_ok`, `proteus_backup_ok`, `proteus_backup_fase`, `proteus_troca_auto`, `proteus_apresentacao`, `proteus_slide`, `proteus_video_estado`, `proteus_video_nome`, `proteus_video_restante` and `proteus_slot_1` to `proteus_slot_12`.

Requirements: MixPresenter **1.3.0** for Proteus mode, the slides and the **Proteus: command** action; MixPresenter **1.3.1** for the backup takeover, the main/backup lamps, the backup phase, the slots and the NDI of the output windows. With Proteus mode off in the app the Proteus keys go dimmed with "Proteus off".

### Older MixPresenter versions

The module keeps working with MixPresenter 1.0.x, 1.1.x and 1.2.x. The 1.1.0 keys go dimmed with "Needs 1.1", the 1.2.0 keys with "Needs 1.2" and the Proteus / NDI keys with "Needs 1.3" or "Needs 1.3.1" (feedback **App without the feature**), their dropdowns stay empty and their variables stay blank (the meters stay at -60 dB). Actions sent anyway are answered "unknown command" and the log asks to update MixPresenter to the version that brought the command (1.1.0, 1.2.0, 1.3.0 or 1.3.1). With apps before 1.2.0 the module reads the state by polling, as in 2.2.

### Main variables

`program`, `preview`, `transicao`, `fade_ms`, `timer`, `timer_cue`, `slide`, `pres`, `pres_estado` (on Program / on Preview / off), `rot_no_ar`, `rot_seguinte`, `rot_bloco`, `rot_bloco_hora`, `rot_posicao`, `rot_blocos_total`, `rot_bloco_itens`, `video_nome`, `video_restante`, `video_decorrido`, `video_total` (and in seconds: `video_restante_seg` and so on), `meet`, `src_N`, `fontes_total`, `cena_N`, `bloco_N`, `apresentacao_N` and, for each row, `<list>_menu`, `<list>_pagina`, `<list>_bN`.

Status: `conexao`, `licenca` (OK / Trial / Test / No license), `licenca_tipo`, `licenca_dias`, `licenca_dias_texto`, `ultimo_erro` (last refused command), `versao` (app version) and `clique_app` (what a source click does inside the app: Preview or Program).

MixPresenter 1.1.0: for each audio output `<bus>` = `pgm`, `preview`, `remotos`, `busremotos`: `audio_<bus>_vol` (0 to 125), `audio_<bus>_db` ("-6.0 dB"), `audio_<bus>_pct`, `audio_<bus>_volume` (dB or % as in the setting), `audio_<bus>_mute`, `audio_<bus>_nivel_l` / `_nivel_r` (dBFS, -60 to 0), `audio_<bus>_nivel` (peak) and `audio_<bus>_nome`; `modo`, `vista`, `retorno_modo`, `retorno_efetivo`, `retorno_timer`, `lr_conexao`, `lr_mixminus`, `remotos_total`, `remotos_conectados`, `remotos_resumo`, `grupos_total`, `remoto_no_ar`, `remoto_no_ar_grupo`, `remoto_preview`, `tela_com`, `pedidos_total`, `pedido_nome`, `pedido_grupo`, and the row variables of `remotos_*` and `audio_*` (`audio_b1`… = audio sources playing).

MixPresenter 1.2.0: `transporte` (Events / Polling), `licenca_min`, `licenca_seg`, `licenca_tempo`; `led_ligados` and the `led_*` row variables; `saidas_total`, `saida_N` and `saida_N_on` (1 to 8); `output_pgm`, `output_preview`, `output_retorno` and `output_<bus>_tela`; `timerout`, `timerout_tela`, `timerout_ndi`; `nova_status`, `nova_preset`, `nova_online`, `nova_erro`; `playlist_nome`, `playlist_item`, `playlist_item_n`, `playlist_total`, `playlist_posicao`, `playlist_tocando`, `playlist_loop`; `video_loop`, `video_fim`, `video_fim_cena`, `video_in`, `video_out`; `comp_pgm` and `comp_camada_N` (1 to 8); `kv_nome`, `kv_key` and the `kvs_*` row variables; `fit_pgm`, `fit_preview`; `pres_tipo`, `pres_proximo`, `pres_oculto`, `pres_ocultos`; `meet_mostra`; `timer_modo`, `timer_cue_n`, `timer_cues_total` and the `cues_*` row variables; `passador_regra`, `passador_modo`, `passador_app`, `passador_bloqueado`, `passador_motivo`; `atalhos_total`.

MixPresenter 1.3.0 / 1.3.1: the `proteus_*` variables (see **Proteus**), `pres_origem` (Mix / Proteus) and `output_<bus>_ndi`.

### Main feedbacks

Besides tally and the row states: **MixPresenter without a license**, **Presentation on Program / on Preview**, **List: item N does not exist** and **In the app: source click goes straight to Program**.

MixPresenter 1.1.0: **License: trial or test**, **License: expires within N days**, **App without the feature**, the audio mute and value feedbacks, **Live mode**, **Mode is…**, **Live view is…**, **Return: chosen mode is… / effective mode is… / timer in the corner on**, **LiveRemote connected / disconnected**, **mix-minus on**, **Screen request waiting** (steady or blinking), **A remote is on Program / on Preview**, **Remote: state**, **Remotes: button N without signal** and **Group screen given**.

MixPresenter 1.2.0: **License: trial ending**, **LED: crop on**, **Video output on / position without output**, **Output window open**, **Timer output on**, **NovaStar: preset lit / sent / processor offline**, **Playlist on air / playing / paused / with loop**, **Video on air with loop / end action is… / has an IN / OUT point**, **Composition: layer visible / without the layer**, **A composition is on Program / on Preview**, **Chosen KV is this image**, **Aspect fit: bus mode is…**, **Presentation: current slide hidden**, **Timer: current cue is N**, **LiveRemote: clicker rule is… / locked / blocked now** and the new **Showing** option of **Meeting camera on**.

MixPresenter 1.3.0 / 1.3.1: the Proteus feedbacks (see **Proteus**) and **Output window with NDI on**. **App without the feature** has the new options **Proteus (1.3)**, **Proteus: backup, lamps and slots (1.3.1)**, **NDI of the output windows (1.3.1)** and **Presentation: Mix | Proteus selector (1.3.1)**.

### Ready-made pages

If you have the BroadTools page files `BroadTools-MixPresenter-Pack-StreamDeckXL.companionconfig` (Stream Deck XL: Scenes, Rundown, Sources, Presentations, Timer and Meeting) or `BroadTools-MixPresenter-Pack-StreamDeckMK2.companionconfig` (Stream Deck MK.2, compact version), import them with **Import / Export** in sequence. The bottom row navigates between the pages.

### Upgrading from module 2.5

Every action, feedback, variable and preset id of 2.5 is kept and works as before. Module 2.6.0 adds the **Proteus** preset section, the **NDI** keys of the output windows (in **Screens, LED and outputs**), the actions **Proteus: backup takes over / back to main**, **Proteus: command**, **Proteus: put presentation slot N on air** and **Output window: NDI**, the Proteus and NDI feedbacks and variables above, and the new options of **App without the feature**. The log now asks for the right version (1.3.0 / 1.3.1) when one of the new commands is sent to an older app. Module 2.6.1 adds the **Presentation input: Mix / Proteus** action, its three keys in the **Proteus** section, its feedbacks and the `pres_origem` variable.

### Upgrading from module 2.2

Every action, feedback, variable and preset id of 2.2 is kept and works as before; nothing needs to be changed on existing buttons. Module 2.3.0 adds: the event channel (with automatic fallback to polling), the trial countdown, the preset sections **LED crops**, **KV: choose the image** and **Timer · cues** (three new rotating rows `led`, `kvs` and `cues`, also offered in the **List** dropdowns), **Screens, LED and outputs**, **Playlist on air**, **Video on air · loop, end and IN/OUT**, **Compositions · layers**, **KV and aspect fit**, **Presentation · hidden slides**, **Timer · add time and mode**, **Remotes · clicker** and **App shortcuts**, a **NovaStar** status display and the new actions, feedbacks and variables above. Changes to existing items: the **NovaStar preset** keys and the **Meeting: camera = Program / Preview** keys light up with MixPresenter 1.2.0 (no change with older apps); the **License** key shows `licenca_tempo` (the days as before, or the trial countdown); the **Meeting camera on** feedback gained the optional **Showing** option (empty = as before). These features need MixPresenter 1.2.0; with older apps they stay dimmed with "Needs 1.2".

### Upgrading from module 2.1

Every action, feedback, variable and preset id of 2.1 is kept and works as before; nothing needs to be changed on existing buttons. Module 2.2.0 only adds: the new preset sections **Audio · outputs**, **Audio · sources (rotating row)**, **Remotes (rotating row)**, **Remotes · LiveRemote**, **Mode and view** and **Return**, a **License** display in **App and status**, two new rotating rows (`remotos` and `audio`, also offered in the **List** dropdowns of the row actions and feedbacks) and the **Audio volume on the keys** option (default dB). These features need MixPresenter 1.1.0; with older apps they stay dimmed. The license now comes from the app state when the app sends it (1.1.0), without the license probe; with older apps the HTTP 403 fallback of 2.1 is kept.

### Upgrading from module 2.0

Every action, feedback, variable and preset id of 2.0 is kept. Options added in 2.1.0 (such as "Choose by" name) default to the 2.0 behavior, so existing buttons keep working. The variable `estilo` reads `faixa` or `bloco`, following the **Button style** option.

### Upgrading from module 1.0

Actions, feedbacks and variables from 1.0 keep the same ids (`preview`, `program`, `take`, `cut`, `black`, `kv`, `freeze`, `transition`, `slide_next`, `slide_prev`, `timer_*`, `nova`, `meet`, `tally_program`, `tally_preview`, `timer`, `slide`, `src_N`), so existing buttons keep working.
