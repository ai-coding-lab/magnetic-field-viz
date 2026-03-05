# Magnetic Field Visualization / 磁場可視化シミュレーション

An interactive web application that visualizes magnetic fields (magnetic field lines) created by magnets.

磁石が作る磁場（磁力線）をインタラクティブに可視化するWebアプリケーション。

## Features / 機能

- **Magnetic Field Lines** - Real-time visualization of field lines using magnetic dipole model
- **Drag & Drop Magnets** - Place and move magnets freely on the canvas
- **Rotation** - Double-click to rotate magnets
- **Multiple Magnets** - Add multiple magnets to see combined field effects
- **Flux Density Color Map** - Visualize field strength with color gradient
- **Iron Filing Simulation** - Particle-based visualization like real iron filings

## Quick Start / クイックスタート

```bash
docker compose up
```

Access: http://localhost:8888

## Controls / 操作方法

| Action | Method |
|--------|--------|
| Move magnet | Drag |
| Rotate magnet | Double-click |
| Delete magnet | Right-click |
| Add magnet | Click "追加" button |

## Tech Stack / 技術スタック

- HTML5 Canvas
- Vanilla JavaScript
- CSS3 (Flexbox, responsive design)
- Docker + nginx

## License

MIT
