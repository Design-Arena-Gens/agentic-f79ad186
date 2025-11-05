"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

const Game = dynamic(() => import("../components/Game"), { ssr: false });

export default function Page() {
  const [locked, setLocked] = useState(false);
  return (
    <main className="fullscreen">
      {!locked && (
        <div className="overlay">
          <div className="panel">
            <div style={{ fontWeight: 600, marginBottom: 6 }}>Minecraft 3D (Web)</div>
            <div>Click "Start" then click the screen to lock pointer.</div>
            <div style={{ marginTop: 6 }}>WASD: Move ? Space: Up ? Shift: Down</div>
            <div>Left Click: Remove block ? Right Click: Place block</div>
            <div style={{ marginTop: 10, textAlign: "right" }}>
              <button
                onClick={() => setLocked(true)}
                style={{ padding: "6px 12px", borderRadius: 6, border: 0, cursor: "pointer" }}
              >Start</button>
            </div>
          </div>
        </div>
      )}
      {locked && <div className="crosshair" />}
      <Game locked={locked} />
      <div className="hud">Blocks: Left = remove ? Right = place</div>
    </main>
  );
}
