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

## Player names and ladder

Type a name for the 🐰 and 🥕 players above the board (remembered in localStorage). Every finished free-play game updates a ranked **ladder**:

- Everyone starts on 1000 Elo (K-factor 32); a win against a stronger player is worth more, and a draw counts as half a win.
- The ladder shows each player's rating and wins / losses / draws. Names are case-insensitive, trimmed and capped at 16 characters; names starting with "CPU (" are reserved for the computer. The ladder holds up to 200 players; when full, the lowest-rated others are dropped to make room.
- Against the computer you play the rabbit; the carrot is a fixed player named after its level (e.g. "CPU (easy)"), so you can see how you rank against each.
- Using the same name on both sides doesn't change any rating. Daily challenge games aren't rated.
- **Clear scores** resets both the ladder and the rabbit vs carrot tally.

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
src/leaderboard.js # rabbit vs carrot win tally (localStorage)
src/players.js # player names, per-player stats and Elo ladder (no DOM)
src/ai.js     # computer opponent: easy / medium / minimax (no DOM)
src/daily.js  # seeded daily puzzle and streak logic (no DOM)
src/ui.js     # DOM rendering and input handling
```
