# snow-pile

A Claude Code plugin: calm snow falls while you work, piles up where it lands, and melts when you want it to. It keeps your colour theme and adds no background picture.

![Desktop app: small white flakes and a drift along the foot of the window](docs/desktop-drift.png)

## Features

### Desktop app

- Small white flakes that sway as they fall.
- A rolling drift along the foot of the window that grows in fine steps.
- **Click the bare background** near the drift to melt it, with a splash.
- No snow behind the chat column, so the text stays easy to read.
- The drift starts from bare ground each time the app connects.

![Desktop app: a melted gap in the drift with droplets thrown up](docs/desktop-melt.png)

### Terminal

Needs fullscreen mode and mouse support.

- Flakes fall in the blank space behind the interface.
- A four-row drift above the prompt that grows only where a flake lands.
- Steep towers roll downhill into natural hills.
- **Hover the drift** to melt it: the snow at and above the pointer goes at once, with splashes.
- The drift starts empty in each new session.

![Terminal: hills of snow above the prompt](docs/terminal-drift.png)

![Terminal: a melted gap with splashes](docs/terminal-melt.png)

The pictures are previews drawn from the plugin's drawing code with a made-up chat. Your app's layout will differ.

## Install

In the terminal:

```
claude plugin install snow-pile --marketplace calsch03/claude-snow-pile
```

In the desktop app: **Plugins → Add marketplace**, enter `calsch03/claude-snow-pile`, then install **snow-pile**.

## Use

`/snowfall` turns the snow off and on.

On desktop, `/snowfall sidebar` switches between an open and a closed sidebar, so the cleared area stays behind the chat. It starts set to open.

### Keeping the desktop snow moving

The desktop app pauses background animation while its window is not focused. To get around that, the plugin draws the snow again every 20 seconds, which can show as a very small jump.

| Command | What it does |
| --- | --- |
| `/snowfall redraw` | Shows the current setting |
| `/snowfall redraw 15` | Redraws every 15 seconds (5 to 300) |
| `/snowfall redraw off` | Stops redrawing; the snow may pause when unfocused |
| `/snowfall redraw default` | Goes back to 20 seconds |

Your setting is remembered. Above roughly 20 seconds, the snow may freeze between redraws.

With reduced motion turned on in your system or app, the snow holds still.

## License

[MIT](LICENSE)
