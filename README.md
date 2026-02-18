# Minesweeper — Multi-Tiling Edition

Play Minesweeper in different tilings of the plane!

Environment based on [urluur/minesweeper-js](https://github.com/urluur/minesweeper-js).

## Tiling modes

- **Triangle** — tiles alternate between upward (▲) and downward (▽) pointing triangles, each with 3 neighbors
- **Hexagon** — pointy-top hexagons in an offset grid, each with 6 neighbors

## How to play

- Click a tile to reveal it
- If the tile is empty, the number shown indicates how many neighboring tiles contain mines
- Right-click a tile to place or remove a flag
- Clear all non-mine tiles to win

## Difficulty

| Level        | Grid    | Mines |
| ------------ | ------- | ----- |
| Easy         | 9 × 9   | 10    |
| Intermediate | 16 × 16 | 40    |
| Expert       | 16 × 30 | 99    |

## Implementation

Pure HTML, CSS, and JavaScript — no dependencies. The game grid is rendered as an SVG, with polygon geometry and neighbor adjacency computed per tiling mode.
