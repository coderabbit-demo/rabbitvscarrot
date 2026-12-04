# rabbitvscarrot

A tiny browser game of Tic-Tac-Toe where the two players are a rabbit 🐰 and a carrot 🥕.

No build step, no dependencies. Just open the page and play.

## Play

Open `index.html` in any modern browser.

## Rules

- The board is a 3×3 grid.
- Rabbit 🐰 always moves first, then players alternate.
- The first player to line up three of their marks in a row, column, or diagonal wins.
- If the board fills up with no winner, it's a draw.
- Press **Reset** to start a new game.

## Play vs computer

Use the **Opponent** menu to play the carrot 🥕 against the computer (you are the rabbit 🐰, who moves first):

- **Easy**: picks a random free cell.
- **Medium**: wins or blocks when it can, otherwise random.
- **Unbeatable**: minimax, so the best you can do is draw.

Your choice is remembered in localStorage. Wins still count towards the leaderboard. The daily challenge always uses its own carrot.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:4fade1b3a9fcc82e63f2929a9032b9d69b5d786f55ccb93b15bd49c663b2941b -->

## Adaptive opponent

Choose **Computer: adaptive** in free play. It starts on medium and keeps the displayed difficulty for the entire game. After every four completed games at that level, three or more wins move up one level and three or more losses move down one level; otherwise the level stays the same. Draws count. Abandoned games do not count.

Progress is stored on this device by player name. Use **Reset adaptive progress** to restart at medium for the current player; this does not clear ladder scores. If storage is unavailable, progress lasts only in the current tab. When another tab changes the level, an already started game still uses its original level and does not count toward a block at a different level.

Adaptive games use the corresponding computer's normal ladder identity. The daily challenge and two-player games do not affect adaptive progress. The game does not collect usage analytics.

<!-- /coderabbit-ai-generated:v1 -->

## Player names and Elo ladder

Type a name for the 🐰 player (and the 🥕 player in two-player mode). Finished free-play games update a ranked **ladder**:

- Everyone starts on **1000 Elo** (K-factor 32). Beat a higher-rated player to gain more.
- Each row shows rank, name, W/L/D record and rating. Names are case-insensitive and capped at 16 characters.
- Against the computer, the carrot is a rated bot per level (e.g. "Computer (hard)"). If both sides use the same name the game is unrated.
- Ladder, names and the raw species tally are stored in localStorage; **Clear scores** resets the ladder.

## Daily challenge

Switch to **Daily challenge** for a new puzzle every day (the same one all day, reset at local midnight):

- The board starts part-filled and it's the rabbit's move. Win within **2 of your moves**; the carrot replies automatically.
- Solving the day's challenge extends your 🔥 **streak**. Retry as often as you like.
- Miss a day and the streak resets, unless you have a ❄️ **streak freeze**. You start with one, earn another every 7 days of streak, and can hold two.
- Challenge games don't count towards the Rabbit vs Carrot leaderboard.

## Project layout

```
index.html    # markup and entry point
styles.css    # board styling
src/game.js   # pure game logic (no DOM)
src/ladder.js # player names, Elo and ranking logic (no DOM)
src/leaderboard.js # ladder rendering and rabbit vs carrot tally (localStorage)
src/ai.js     # computer opponent: easy / medium / minimax (no DOM)
src/daily.js  # seeded daily puzzle and streak logic (no DOM)
src/ui.js     # DOM rendering and input handling
```
