// src/app/games/battleship/[room]/page.js
import OnlineGame from "@/games/battleship/OnlineGame";

export const metadata = { title: "Battleship Online" };

export default async function Page({ params }) {
  const { room } = await params;
  return <OnlineGame code={String(room || "").toUpperCase()} />;
}
