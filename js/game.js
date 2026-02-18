let difficulty_presets = {
    easy: {
        rows: 9,
        cols: 9,
        mines: 10,
        name: "Easy",
        width: 220
    },
    intermediate: {
        rows: 16,
        cols: 16,
        mines: 40,
        name: "Intermediate",
        width: 375
    },
    expert: {
        rows: 16,
        cols: 30,
        mines: 99,
        name: "Expert",
        width: 684
    }
}

let difficulty = difficulty_presets.easy
let tiling = 'triangle'
let playing = true
let firstClick = true

/**
 * Sets difficulty of the game.
 * Presets: easy, intermediate, expert
 * @param {*} diff Must be one of presets (e.g. difficulty_presets.easy)
 */
function setDifficulty(diff) {
    switch (difficulty) {
        case difficulty_presets.intermediate:
            if (window.innerWidth < 375) {
                return
            }
            break
        case difficulty_presets.expert:
            if (window.innerWidth < 684) {
                return
            }
            break
    }
    difficulty = diff
    resetGame()
}

/**
 * Opens or closes the help window
 */
function toggleHelp() {
    document.getElementById("get_help").classList.toggle("hidden")
}

class Square {
    constructor() {
        this.isClicked = false
        this.isFlagged = false
        this.isMine = false
        this.isExplodedMine = false
        this.numNeighborMines = 0
    }
}

/**
 * Creates a grid of Squares at the start of the game
 */
function createGrid() {
    for (let i = 0; i < difficulty.rows; i++) {
        grid[i] = []
        for (let j = 0; j < difficulty.cols; j++) {
            grid[i][j] = new Square
        }
    }
}

/**
 * Places mines at random squares when the game starts
 */
function placeMines() {
    let placedMines = 0
    while (placedMines < difficulty.mines) {

        //source: https://www.w3schools.com/js/js_random.asp
        let x = Math.floor(Math.random() * difficulty.rows)
        let y = Math.floor(Math.random() * difficulty.cols)
        if (!grid[x][y].isMine) {
            grid[x][y].isMine = true
            placedMines++
        }
    }
}

/**
 * Returns the list of valid [row, col] neighbors for a triangular tile.
 * Tiles alternate between up-pointing (▲) and down-pointing (▽) triangles.
 * Up-triangle at (row, col): (row+col) % 2 === 0 — neighbors: left, right, below.
 * Down-triangle at (row, col): (row+col) % 2 === 1 — neighbors: left, right, above.
 * @param {int} row
 * @param {int} col
 */
function getNeighborsTriangle(row, col) {
    let neighbors = []
    if (col > 0) neighbors.push([row, col - 1])
    if (col < difficulty.cols - 1) neighbors.push([row, col + 1])
    if ((row + col) % 2 === 0) {
        if (row < difficulty.rows - 1) neighbors.push([row + 1, col])
    } else {
        if (row > 0) neighbors.push([row - 1, col])
    }
    return neighbors
}

/**
 * Returns the list of valid [row, col] neighbors for a hexagonal tile.
 * Uses odd-row offset layout: odd rows are shifted right by half a hex.
 * Each hex has up to 6 neighbors.
 * @param {int} row
 * @param {int} col
 */
function getNeighborsHex(row, col) {
    const oddRow = row % 2 === 1
    const candidates = [
        [row,     col - 1],                      // left
        [row,     col + 1],                      // right
        [row - 1, col + (oddRow ? 1 : 0)],       // upper-right
        [row - 1, col + (oddRow ? 0 : -1)],      // upper-left
        [row + 1, col + (oddRow ? 1 : 0)],       // lower-right
        [row + 1, col + (oddRow ? 0 : -1)],      // lower-left
    ]
    return candidates.filter(([r, c]) =>
        r >= 0 && r < difficulty.rows && c >= 0 && c < difficulty.cols
    )
}

/**
 * Returns neighbors for the current tiling mode.
 * @param {int} row
 * @param {int} col
 */
function getNeighbors(row, col) {
    return tiling === 'hexagon'
        ? getNeighborsHex(row, col)
        : getNeighborsTriangle(row, col)
}

/**
 * Counts how many neighbors of a square are mines
 */
function countNeighborMines() {
    for (let i = 0; i < difficulty.rows; i++) {
        for (let j = 0; j < difficulty.cols; j++) {
            if (!grid[i][j].isMine) {
                grid[i][j].numNeighborMines = getNeighbors(i, j).filter(
                    ([r, c]) => grid[r][c].isMine
                ).length
            }
        }
    }
}

/**
 * Reveals what's under a square
 * @param {int} x row position of the square
 * @param {int} y col position of the square
 */
function clickSquare(x, y) {
    let square = grid[x][y]
    if (!square.isClicked && !square.isFlagged) {
        square.isClicked = true
        if (square.numNeighborMines === 0 && !square.isMine) {
            for (let [nx, ny] of getNeighbors(x, y)) {
                clickSquare(nx, ny)
            }
        }
    }
}

/**
 * Called when any square is clicked
 * @param {int} x horizontal position of the button
 * @param {int} y vertical position of the button
 */
function clickButton(x, y) {
    if (firstClick) {
        countNeighborMines()
        updateFlagCounter()
        displayGrid()
        firstClick = false
    }
    if (!grid[x][y].isFlagged) {
        running = true
        clickSquare(x, y)
        checkLose(x, y)
        checkWin()
        displayGrid()
    }
}

/**
 * Checks if clicked square is a mine and ends the game
 * @param {int} x horizontal position of the square
 * @param {int} y vertical position of the square
 */
function checkLose(x, y) {
    if (grid[x][y].isMine) {
        grid[x][y].isExplodedMine = true
        document.getElementById("smiley").src = "img/dead.png"
        // reveal all mines
        for (let i = 0; i < difficulty.rows; i++) {
            for (let j = 0; j < difficulty.cols; j++) {
                if (grid[i][j].isMine) {
                    grid[i][j].isFlagged = false
                    grid[i][j].isClicked = true
                }
            }
        }
        playing = false
        stopTimer()
    }
}

/**
 * Checks the winning condition
 */
function checkWin() {
    if (playing && noTilesLeft()) {
        document.getElementById("smiley").src = "img/win.png"
        for (let i = 0; i < difficulty.rows; i++) {
            for (let j = 0; j < difficulty.cols; j++) {
                let el = grid[i][j]
                if (el.isMine) {
                    el.isFlagged = true
                }
            }
        }
        playing = false
        stopTimer()
    }
}

/**
 * Checks if there is no mines left to click and ends the game
 * @returns true if you won or false if game isn't finished yet
 */
function noTilesLeft() {
    for (let i = 0; i < difficulty.rows; i++) {
        for (let j = 0; j < difficulty.cols; j++) {
            let el = grid[i][j]
            if (!el.isMine && !el.isClicked) {
                return false
            }
        }
    }
    return true
}

/**
 * Adds or removes flag from a square
 * @param {int} x horizontal position of the square
 * @param {int} y vertical position of the square
 */
function flagButton(x, y) {
    if (!grid[x][y].isClicked) {
        grid[x][y].isFlagged = !grid[x][y].isFlagged
        displayGrid()
    }
    updateFlagCounter()
}

/**
 * Updates the counter to number of unflaged mines
 */
function updateFlagCounter() {
    let mines_unflagged = difficulty.mines
    for (let i = 0; i < difficulty.rows; i++) {
        for (let j = 0; j < difficulty.cols; j++) {
            if (grid[i][j].isFlagged) {
                mines_unflagged--
            }
        }
    }
    let str = mines_unflagged.toString()

    let mines = ["0", "0", "0"]
    switch (str.length) {
        case 1:
            mines[2] = str
            break
        case 2:
            mines[1] = str[0]
            mines[2] = str[1]
            break
        case 3:
            mines[0] = str[0]
            mines[1] = str[1]
            mines[2] = str[2]
            break
        case 4: // minus symbol is lost, but thats the best we can do
            mines[0] = str[1]
            mines[1] = str[2]
            mines[2] = str[3]
    }

    for (let i = 0; i < 3; i++) {
        document.getElementById("flags" + i).src = "img/digits/digit" + mines[i] + ".png"
    }
}

/**
 * Starts the game
 */
function startGame() {
    playing = true
    firstClick = true
    createGrid()
    placeMines()
    countNeighborMines()
    updateFlagCounter()
    displayGrid()
}

/**
 * Resets the game
 */
function resetGame() {
    resetTimer()
    document.getElementById("smiley").src = "img/ok.png"
    startGame()
}

startGame()