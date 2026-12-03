/** "1:05" for 65 seconds — video timestamps on guide pages and in the admin. */
export const fmtSec = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
