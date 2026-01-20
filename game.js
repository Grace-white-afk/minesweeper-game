class Minesweeper {
    constructor() {
        this.difficulties = {
            easy: { rows: 9, cols: 9, mines: 10 },
            medium: { rows: 16, cols: 16, mines: 40 },
            hard: { rows: 16, cols: 30, mines: 99 }
        };

        this.currentDifficulty = 'easy';
        this.board = [];
        this.revealed = [];
        this.flagged = [];
        this.gameStarted = false;
        this.gameOver = false;
        this.paused = false;
        this.timer = 0;
        this.timerInterval = null;
        this.minesRemaining = 0;
        this.firstClick = true;

        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadBestScores();
        this.loadTheme();
        this.startNewGame();
    }

    setupEventListeners() {
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const difficulty = e.target.dataset.difficulty;
                this.changeDifficulty(difficulty);
            });
        });

        document.getElementById('pause-btn').addEventListener('click', () => this.togglePause());
        document.getElementById('reset-btn').addEventListener('click', () => this.startNewGame());

        document.querySelectorAll('.theme-dot').forEach(dot => {
            dot.addEventListener('click', (e) => {
                const theme = e.target.dataset.theme;
                this.changeTheme(theme);
            });
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'M' && e.ctrlKey && e.shiftKey) {
                e.preventDefault();
                this.debugBoard();
            }
        });
    }

    changeDifficulty(difficulty) {
        this.currentDifficulty = difficulty;
        
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.difficulty === difficulty) {
                btn.classList.add('active');
            }
        });

        this.startNewGame();
    }

    startNewGame() {
        this.stopTimer();
        this.timer = 0;
        this.gameStarted = false;
        this.gameOver = false;
        this.paused = false;
        this.firstClick = true;

        const config = this.difficulties[this.currentDifficulty];
        this.rows = config.rows;
        this.cols = config.cols;
        this.minesRemaining = config.mines;

        this.board = Array(this.rows).fill(null).map(() => Array(this.cols).fill(0));
        this.revealed = Array(this.rows).fill(null).map(() => Array(this.cols).fill(false));
        this.flagged = Array(this.rows).fill(null).map(() => Array(this.cols).fill(false));

        this.updateDisplay();
        this.renderBoard();
        this.updateGameStatus('');
        document.getElementById('pause-btn').textContent = '暂停';
    }

    placeMines(excludeRow, excludeCol) {
        const config = this.difficulties[this.currentDifficulty];
        let minesPlaced = 0;

        while (minesPlaced < config.mines) {
            const row = Math.floor(Math.random() * this.rows);
            const col = Math.floor(Math.random() * this.cols);

            if (this.board[row][col] !== -1 && 
                !(row === excludeRow && col === excludeCol) &&
                !(Math.abs(row - excludeRow) <= 1 && Math.abs(col - excludeCol) <= 1)) {
                this.board[row][col] = -1;
                minesPlaced++;
            }
        }

        this.calculateNumbers();
        this.verifyBoard();
    }

    calculateNumbers() {
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (this.board[row][col] === -1) continue;

                let count = 0;
                for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        const newRow = row + dr;
                        const newCol = col + dc;
                        if (newRow >= 0 && newRow < this.rows && 
                            newCol >= 0 && newCol < this.cols && 
                            this.board[newRow][newCol] === -1) {
                            count++;
                        }
                    }
                }
                this.board[row][col] = count;
            }
        }
    }

    verifyBoard() {
        let totalMines = 0;
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (this.board[row][col] === -1) {
                    totalMines++;
                }
            }
        }
        const config = this.difficulties[this.currentDifficulty];
        if (totalMines !== config.mines) {
            console.error(`地雷数量错误: 期望 ${config.mines}, 实际 ${totalMines}`);
        }

        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (this.board[row][col] !== -1) {
                    let actualCount = 0;
                    for (let dr = -1; dr <= 1; dr++) {
                        for (let dc = -1; dc <= 1; dc++) {
                            const newRow = row + dr;
                            const newCol = col + dc;
                            if (newRow >= 0 && newRow < this.rows && 
                                newCol >= 0 && newCol < this.cols && 
                                this.board[newRow][newCol] === -1) {
                                actualCount++;
                            }
                        }
                    }
                    if (this.board[row][col] !== actualCount) {
                        console.error(`数字计算错误: 位置 (${row}, ${col}), 显示 ${this.board[row][col]}, 实际 ${actualCount}`);
                    }
                }
            }
        }
    }

    debugBoard() {
        console.log('=== 地雷分布调试信息 ===');
        console.log(`难度: ${this.currentDifficulty}, 行: ${this.rows}, 列: ${this.cols}, 地雷数: ${this.difficulties[this.currentDifficulty].mines}`);
        console.log('');
        
        for (let row = 0; row < this.rows; row++) {
            let rowStr = `行 ${row}: `;
            for (let col = 0; col < this.cols; col++) {
                if (this.board[row][col] === -1) {
                    rowStr += '💣 ';
                } else {
                    rowStr += `${this.board[row][col]} `;
                }
            }
            console.log(rowStr);
        }
        console.log('');
    }

    renderBoard() {
        const gameBoard = document.getElementById('game-board');
        gameBoard.innerHTML = '';
        
        let cellSize;
        if (this.currentDifficulty === 'hard') {
            cellSize = '28px';
        } else if (this.currentDifficulty === 'medium') {
            cellSize = '32px';
        } else {
            cellSize = '35px';
        }
        
        gameBoard.style.gridTemplateColumns = `repeat(${this.cols}, ${cellSize})`;

        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.row = row;
                cell.dataset.col = col;
                
                if (this.currentDifficulty === 'hard') {
                    cell.style.width = cellSize;
                    cell.style.height = cellSize;
                    cell.style.fontSize = '14px';
                } else if (this.currentDifficulty === 'medium') {
                    cell.style.width = cellSize;
                    cell.style.height = cellSize;
                    cell.style.fontSize = '16px';
                } else {
                    cell.style.width = cellSize;
                    cell.style.height = cellSize;
                    cell.style.fontSize = '18px';
                }

                cell.addEventListener('click', () => this.handleClick(row, col));
                cell.addEventListener('contextmenu', (e) => {
                    e.preventDefault();
                    this.handleRightClick(row, col);
                });

                cell.addEventListener('touchstart', (e) => {
                    this.touchStartTime = Date.now();
                    this.touchStartX = e.touches[0].clientX;
                    this.touchStartY = e.touches[0].clientY;
                });

                cell.addEventListener('touchend', (e) => {
                    const touchDuration = Date.now() - this.touchStartTime;
                    const touchEndX = e.changedTouches[0].clientX;
                    const touchEndY = e.changedTouches[0].clientY;
                    const moveDistance = Math.sqrt(
                        Math.pow(touchEndX - this.touchStartX, 2) + 
                        Math.pow(touchEndY - this.touchStartY, 2)
                    );

                    if (moveDistance < 10) {
                        if (touchDuration > 500) {
                            e.preventDefault();
                            this.handleRightClick(row, col);
                        } else {
                            this.handleClick(row, col);
                        }
                    }
                });

                gameBoard.appendChild(cell);
            }
        }
    }

    handleClick(row, col) {
        if (this.gameOver || this.paused) {
            return;
        }

        if (this.revealed[row][col]) {
            if (this.board[row][col] > 0) {
                this.handleChord(row, col);
            }
            return;
        }

        if (this.flagged[row][col]) {
            return;
        }

        if (this.firstClick) {
            this.placeMines(row, col);
            this.firstClick = false;
            this.startTimer();
        }

        this.revealCell(row, col);
        this.checkWin();
    }

    handleRightClick(row, col) {
        if (this.gameOver || this.paused || this.revealed[row][col]) {
            return;
        }

        if (!this.gameStarted && this.firstClick) {
            this.startTimer();
            this.firstClick = false;
        }

        this.flagged[row][col] = !this.flagged[row][col];
        this.minesRemaining += this.flagged[row][col] ? -1 : 1;
        this.updateDisplay();
        this.updateCell(row, col);
    }

    handleChord(row, col) {
        const number = this.board[row][col];
        if (number <= 0) {
            return;
        }

        let flaggedCount = 0;
        let actualMineCount = 0;
        const neighbors = [];

        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                
                const newRow = row + dr;
                const newCol = col + dc;
                
                if (newRow >= 0 && newRow < this.rows && 
                    newCol >= 0 && newCol < this.cols) {
                    neighbors.push({ row: newRow, col: newCol });
                    
                    if (this.flagged[newRow][newCol]) {
                        flaggedCount++;
                    }
                    
                    if (this.board[newRow][newCol] === -1) {
                        actualMineCount++;
                    }
                }
            }
        }

        console.log(`=== 数字调试信息 (${row}, ${col}) ===`);
        console.log(`显示数字: ${number}`);
        console.log(`标记的旗帜数: ${flaggedCount}`);
        console.log(`实际地雷数: ${actualMineCount}`);
        console.log(`周围方格:`, neighbors.map(n => `(${n.row},${n.col})`));
        
        if (flaggedCount !== actualMineCount) {
            console.warn(`⚠️ 标记错误！标记了 ${flaggedCount} 个旗帜，但实际有 ${actualMineCount} 个地雷`);
        }

        if (flaggedCount === number) {
            console.log('✓ 触发双击展开');
            for (const neighbor of neighbors) {
                if (!this.revealed[neighbor.row][neighbor.col] && 
                    !this.flagged[neighbor.row][neighbor.col]) {
                    this.revealCell(neighbor.row, neighbor.col);
                }
            }
            this.checkWin();
        } else {
            console.log(`✗ 未触发展开（需要标记 ${number} 个旗帜，当前标记 ${flaggedCount} 个）`);
        }
        console.log('');
    }

    revealCell(row, col) {
        if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
            return;
        }

        if (this.revealed[row][col] || this.flagged[row][col]) {
            return;
        }

        this.revealed[row][col] = true;

        if (this.board[row][col] === -1) {
            this.gameOver = true;
            this.stopTimer();
            this.revealAllMines();
            this.updateGameStatus('游戏结束！', 'lose');
            return;
        }

        if (this.board[row][col] === 0) {
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    this.revealCell(row + dr, col + dc);
                }
            }
        }

        this.updateCell(row, col);
    }

    revealAllMines() {
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (this.board[row][col] === -1) {
                    this.revealed[row][col] = true;
                    this.updateCell(row, col);
                }
            }
        }
    }

    updateCell(row, col) {
        const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        
        if (this.revealed[row][col]) {
            cell.classList.add('revealed');
            
            if (this.board[row][col] === -1) {
                cell.classList.add('mine');
                cell.textContent = '💣';
            } else if (this.board[row][col] > 0) {
                cell.textContent = this.board[row][col];
                cell.classList.add(`number-${this.board[row][col]}`);
            } else {
                cell.textContent = '';
            }
        } else if (this.flagged[row][col]) {
            cell.classList.add('flagged');
            cell.textContent = '🚩';
        } else {
            cell.classList.remove('flagged');
            cell.textContent = '';
        }
    }

    checkWin() {
        let unrevealedSafeCells = 0;
        
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (!this.revealed[row][col] && this.board[row][col] !== -1) {
                    unrevealedSafeCells++;
                }
            }
        }

        if (unrevealedSafeCells === 0) {
            this.gameOver = true;
            this.stopTimer();
            this.updateGameStatus('恭喜通关！', 'win');
            this.saveBestScore();
        }
    }

    startTimer() {
        this.gameStarted = true;
        this.timerInterval = setInterval(() => {
            this.timer++;
            this.updateDisplay();
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    togglePause() {
        if (this.gameOver || !this.gameStarted) {
            return;
        }

        this.paused = !this.paused;
        const pauseBtn = document.getElementById('pause-btn');
        
        if (this.paused) {
            this.stopTimer();
            pauseBtn.textContent = '继续';
            this.updateGameStatus('游戏已暂停', 'paused');
        } else {
            this.startTimer();
            pauseBtn.textContent = '暂停';
            this.updateGameStatus('');
        }
    }

    updateDisplay() {
        document.getElementById('mine-count').textContent = this.minesRemaining;
        document.getElementById('timer').textContent = String(this.timer).padStart(3, '0');
    }

    updateGameStatus(message, className = '') {
        const statusElement = document.getElementById('game-status');
        statusElement.textContent = message;
        statusElement.className = 'game-status ' + className;
    }

    saveBestScore() {
        const scores = this.getBestScores();
        const currentScore = this.timer;

        if (!scores[this.currentDifficulty] || currentScore < scores[this.currentDifficulty]) {
            scores[this.currentDifficulty] = currentScore;
            localStorage.setItem('minesweeperScores', JSON.stringify(scores));
            this.loadBestScores();
        }
    }

    getBestScores() {
        const scores = localStorage.getItem('minesweeperScores');
        return scores ? JSON.parse(scores) : {};
    }

    loadBestScores() {
        const scores = this.getBestScores();
        const difficultyNames = { easy: 'best-easy', medium: 'best-medium', hard: 'best-hard' };

        for (const difficulty in difficultyNames) {
            const elementId = difficultyNames[difficulty];
            const score = scores[difficulty];
            document.getElementById(elementId).textContent = score ? `${score}秒` : '--';
        }
    }

    changeTheme(theme) {
        document.body.className = theme;
        this.saveTheme(theme);
        this.updateThemeDots(theme);
    }

    saveTheme(theme) {
        localStorage.setItem('minesweeperTheme', theme);
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('minesweeperTheme');
        if (savedTheme) {
            this.changeTheme(savedTheme);
        } else {
            this.updateThemeDots('default');
        }
    }

    updateThemeDots(activeTheme) {
        document.querySelectorAll('.theme-dot').forEach(dot => {
            dot.classList.remove('active');
            if (dot.dataset.theme === activeTheme) {
                dot.classList.add('active');
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new Minesweeper();
});