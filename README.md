# cmod-web-ui

One browser app for cmod and our mods: every session of every machine, usage, Settings, the Log, and machines, at one address on every device.

Install it from inside Claude Code:

```text
/plugin marketplace add heyJordanParker/cmod-web-ui
/plugin install cmod-web-ui@cmod-web-ui
```

To work on it, run `cmod link` from this folder instead. It runs as a service of the computer, at the address `cmod-web-ui serve` prints, which `~/.local/share/cmod/instances/cmod-web-ui/cmod-web-ui.json` records, and on your tailnet when Tailscale serves HTTPS.
