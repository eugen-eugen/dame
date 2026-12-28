/*  Square helpers for the `a1`-`h8` Square notation of the Data Model:
    conversion between Square names and 1-based file/rank indices, and
    the dark-Square test with `a1` = (1, 1).  */

const FILES = "abcdefgh";

/*  The 1-based file and rank of a Square name.  */
export function toFileRank(square) {
   const file = square.charCodeAt(0) - "a".charCodeAt(0) + 1;
   const rank = Number(square[1]);
   return { file, rank };
}

/*  The Square name of a 1-based file and rank.  */
export function toSquare(file, rank) {
   return FILES[file - 1] + String(rank);
}

/*  True when the Square at the given file and rank is dark.  */
export function isDark(file, rank) {
   return (file + rank) % 2 === 0;
}
