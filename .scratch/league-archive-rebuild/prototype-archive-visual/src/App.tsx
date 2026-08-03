/**
 * PROTOTYPE — three variants of the league-archive visual language
 * (home / championship storytelling, season standings, Owner career),
 * switchable via ?variant=A|B|C on this throwaway Vite app.
 */
import { useEffect, useState } from "react";
import { PrototypeSwitcher } from "./PrototypeSwitcher";
import { VariantA } from "./variants/VariantA";
import { VariantB } from "./variants/VariantB";
import { VariantC } from "./variants/VariantC";

function readVariant(): string {
  const v = new URLSearchParams(window.location.search).get("variant");
  return v === "B" || v === "C" ? v : "A";
}

export function App() {
  const [variant, setVariant] = useState(readVariant);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("variant", variant);
    window.history.replaceState({}, "", url);
  }, [variant]);

  return (
    <>
      {variant === "A" && <VariantA />}
      {variant === "B" && <VariantB />}
      {variant === "C" && <VariantC />}
      <PrototypeSwitcher current={variant} onChange={setVariant} />
    </>
  );
}
