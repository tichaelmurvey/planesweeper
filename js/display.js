// Triangle tile dimensions
const TILE_W = 32  // full base width of each triangle
const TILE_H = 28  // height of each triangle

// Hexagon tile dimensions (pointy-top orientation)
const HEX_R = 18           // circumradius (center to corner)
const HEX_W = HEX_R * Math.sqrt(3)   // width between flat sides
const HEX_H = HEX_R * 2              // height between pointy tips
// Hex centers are spaced HEX_W apart horizontally, HEX_H*0.75 apart vertically

/**
 * Computes the six corner points of a pointy-top hexagonal tile.
 * Uses odd-row offset layout: odd rows are shifted right by HEX_W/2.
 * @param {int} row
 * @param {int} col
 * @returns {Array} array of [x, y] pairs for the 6 corners
 */
function hexTilePoints(row, col) {
    const cx = col * HEX_W + (row % 2 === 1 ? HEX_W / 2 : 0) + HEX_W / 2
    const cy = row * HEX_H * 0.75 + HEX_R
    const pts = []
    for (let i = 0; i < 6; i++) {
        const angle = Math.PI / 180 * (60 * i - 30)
        pts.push([cx + HEX_R * Math.cos(angle), cy + HEX_R * Math.sin(angle)])
    }
    return pts
}

/**
 * Computes the center of a hexagonal tile.
 * @param {int} row
 * @param {int} col
 * @returns {Array} [cx, cy]
 */
function hexTileCentroid(row, col) {
    const cx = col * HEX_W + (row % 2 === 1 ? HEX_W / 2 : 0) + HEX_W / 2
    const cy = row * HEX_H * 0.75 + HEX_R
    return [cx, cy]
}

/**
 * Computes the three corner points of a triangular tile.
 * Tiles alternate up (▲) and down (▽) based on (row+col) % 2.
 * @param {int} row
 * @param {int} col
 * @returns {Array} array of [x, y] pairs for the 3 corners
 */
function tilePoints(row, col) {
    const left = col * (TILE_W / 2)
    const top = row * TILE_H
    if ((row + col) % 2 === 0) {
        // Up-pointing triangle ▲
        return [
            [left + TILE_W / 2, top],          // apex
            [left,              top + TILE_H],  // bottom-left
            [left + TILE_W,     top + TILE_H],  // bottom-right
        ]
    } else {
        // Down-pointing triangle ▽
        return [
            [left,              top],            // top-left
            [left + TILE_W,     top],            // top-right
            [left + TILE_W / 2, top + TILE_H],  // bottom apex
        ]
    }
}

/**
 * Computes the centroid (visual center) of a triangular tile.
 * @param {int} row
 * @param {int} col
 * @returns {Array} [cx, cy]
 */
function tileCentroid(row, col) {
    const pts = tilePoints(row, col)
    return [
        (pts[0][0] + pts[1][0] + pts[2][0]) / 3,
        (pts[0][1] + pts[1][1] + pts[2][1]) / 3,
    ]
}

/**
 * Displays the game grid as an SVG of triangular tiles.
 * Should be called on every change in the grid.
 */
function displayGrid() {
    const svg = document.getElementById('grid')
    svg.innerHTML = ""

    let svgW, svgH
    if (tiling === 'hexagon') {
        svgW = difficulty.cols * HEX_W + HEX_W / 2 + 1
        svgH = difficulty.rows * HEX_H * 0.75 + HEX_H * 0.25 + 1
    } else {
        svgW = (difficulty.cols + 1) * (TILE_W / 2)
        svgH = difficulty.rows * TILE_H
    }
    svg.setAttribute("width", svgW)
    svg.setAttribute("height", svgH)
    svg.setAttribute("viewBox", "0 0 " + svgW + " " + svgH)

    const NS = "http://www.w3.org/2000/svg"

    for (let i = 0; i < difficulty.rows; i++) {
        for (let j = 0; j < difficulty.cols; j++) {
            const cell = grid[i][j]
            const pts = tiling === 'hexagon' ? hexTilePoints(i, j) : tilePoints(i, j)
            const pointsStr = pts.map(p => p[0] + "," + p[1]).join(" ")
            const [cx, cy] = tiling === 'hexagon' ? hexTileCentroid(i, j) : tileCentroid(i, j)

            // Create a group for this tile
            const g = document.createElementNS(NS, "g")

            // Draw the polygon
            const poly = document.createElementNS(NS, "polygon")
            poly.setAttribute("points", pointsStr)

            if (cell.isClicked) {
                if (cell.isMine) {
                    poly.setAttribute("class", cell.isExplodedMine ? "tile-exploded" : "tile-mine")
                } else {
                    poly.setAttribute("class", "tile-revealed")
                }
            } else if (cell.isFlagged) {
                poly.setAttribute("class", "tile-flagged")
            } else {
                poly.setAttribute("class", "tile-unrevealed")
            }

            // Set event handlers
            if (playing) {
                g.setAttribute("onclick", "clickButton(" + i + "," + j + ")")
                g.setAttribute("oncontextmenu", "flagButton(" + i + "," + j + "); return false;")
                g.setAttribute("onmousedown", 'smiley("img/wow.png")')
                g.setAttribute("onmouseup", 'smiley("img/ok.png")')
                g.style.cursor = "pointer"
            }

            g.appendChild(poly)

            // Add icon/number overlay
            if (cell.isClicked && cell.isMine) {
                // Mine icon
                const img = document.createElementNS(NS, "image")
                img.setAttribute("href", "img/mine.png")
                img.setAttribute("width", "14")
                img.setAttribute("height", "14")
                img.setAttribute("x", cx - 7)
                img.setAttribute("y", cy - 7)
                img.setAttribute("style", "pointer-events: none;")
                g.appendChild(img)
            } else if (cell.isFlagged && !cell.isClicked) {
                // Flag icon
                const img = document.createElementNS(NS, "image")
                img.setAttribute("href", "img/flag.png")
                img.setAttribute("width", "14")
                img.setAttribute("height", "14")
                img.setAttribute("x", cx - 7)
                img.setAttribute("y", cy - 7)
                img.setAttribute("style", "pointer-events: none;")
                g.appendChild(img)
            } else if (cell.isClicked && !cell.isMine && cell.numNeighborMines > 0) {
                // Number image
                const img = document.createElementNS(NS, "image")
                img.setAttribute("href", "img/num_of_neighbors/open" + cell.numNeighborMines + ".png")
                img.setAttribute("width", "16")
                img.setAttribute("height", "16")
                img.setAttribute("x", cx - 8)
                img.setAttribute("y", cy - 8)
                img.setAttribute("style", "pointer-events: none;")
                g.appendChild(img)
            }

            svg.appendChild(g)
        }
    }
}

/**
 * Hides or shows the game window
 */
function closeWindow() {
    resetGame()
    let window = document.getElementById("game_window")
    window.classList.toggle("hidden")
    difficulty = difficulty_presets.easy

    if (window.classList.contains("hidden")) {
        document.getElementById("start").src = "img/taskbar_left_inactive.png"
    } else {
        document.getElementById("start").src = "img/taskbar_left_active.png"
        startGame()
    }
}

/**
 * Change the picture of similey face
 * @param {string} img Path to image
 */
function smiley(img) {
    document.getElementById("smiley").src = img
}

/**
 * Updates the time in the bottom right corner
 * Called once on page load
 */
function displayTime() {
    const date = new Date()
    let h = ("0" + date.getHours()).slice(-2)
    let m = ("0" + date.getMinutes()).slice(-2)
    time = (h + ":" + m)
    document.getElementById("clock").innerHTML = time
    setTimeout(displayTime, 2000)
}

/**
 * Closes all dropdown menus except the given one
 * @param {Element} except dropdown element to leave untouched
 */
function closeOtherDropdowns(except) {
    let dropdowns = document.getElementsByClassName("dropdown-content")
    for (let i = 0; i < dropdowns.length; i++) {
        if (dropdowns[i] !== except) {
            dropdowns[i].classList.remove("show")
        }
    }
}

/**
 * Opens a dropdown for selecting difficulty
 */
function enableDropdown() {
    let dropdown = document.getElementById("difficulty_dropdown")
    closeOtherDropdowns(dropdown)
    dropdown.classList.toggle("show")
    let buttons = dropdown.querySelectorAll("button")
    for (const i in buttons) {
        if (Object.hasOwnProperty.call(buttons, i)) {
            const element = buttons[i]
            if (element.innerHTML == "Intermediate" && window.innerWidth < 375 || element.innerHTML == "Expert" && window.innerWidth < 684) {
                element.disabled = true
            }
            else {
                element.disabled = false
            }

            if (element.innerHTML == difficulty.name) {
                element.classList.add("checkmark")
            } else {
                element.classList.remove("checkmark")
            }
        }
    }
}

/**
 * Opens a dropdown for selecting the tiling mode
 */
function enableTilingDropdown() {
    let dropdown = document.getElementById("tiling_dropdown")
    closeOtherDropdowns(dropdown)
    dropdown.classList.toggle("show")
    let buttons = dropdown.querySelectorAll("button")
    for (const i in buttons) {
        if (Object.hasOwnProperty.call(buttons, i)) {
            const element = buttons[i]
            if (element.innerHTML.toLowerCase() == tiling) {
                element.classList.add("checkmark")
            } else {
                element.classList.remove("checkmark")
            }
        }
    }
}

/**
 * Sets the tiling mode and resets the game
 * @param {string} name tiling mode name (e.g. 'triangle')
 */
function setTiling(name) {
    tiling = name
    resetGame()
}

/**
 * Close the dropdown if the user clicks outside of it
 * Source: https://www.w3schools.com/howto/howto_js_dropdown.asp
 */
window.onclick = function (event) {
    if (!event.target.matches('#difficulty_button') && !event.target.matches('#tiling_button')) {
        let dropdowns = document.getElementsByClassName("dropdown-content")
        for (let i = 0; i < dropdowns.length; i++) {
            let openDropdown = dropdowns[i]
            if (openDropdown.classList.contains('show')) {
                openDropdown.classList.remove('show')
            }
        }
    }
}

/**
 * Changes to easier difficulty if the window is too small
 * Called automatically when the window is resized
 */
window.onresize = function () {
    if (window.innerWidth < difficulty.width) {
        switch (difficulty.name) {
            case "Intermediate":
                difficulty = difficulty_presets.easy
                break
            case "Expert":
                difficulty = difficulty_presets.intermediate
        }
        resetGame()
    }
}

/**
 * Pauses the game and hides the game window
 * Called when the user clicks the minimize button or taskbar icon
 */
function toggleWindowVisibility() {
    let window = document.getElementById("game_window")
    window.classList.toggle("hidden")
    if (window.classList.contains("hidden")) {
        document.getElementById("start").src = "img/taskbar_left_inactive.png"
        running = false
    } else {
        document.getElementById("start").src = "img/taskbar_left_active.png"
        if (playing && !firstClick) { // resumes the game if it was running before
            running = true
        } else if (playing && firstClick) { // ensures the window is correctly displayed after it is reopened
            resetGame()
        }
    }
}