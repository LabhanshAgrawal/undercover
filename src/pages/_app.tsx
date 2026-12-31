import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { Baloo_2, Mukta } from "next/font/google";
import { useEffect } from "react";
import "@/utils/install";

const mukta = Mukta({ subsets: ["latin"], weight: ["400", "500", "700"] });
const baloo = Baloo_2({ subsets: ["latin"], variable: "--font-display" });

export default function App({ Component, pageProps }: AppProps) {
  useEffect(() => {
    // Skipped in development, where saved files would hide code changes.
    if (process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker
      ?.register("/sw.js", { updateViaCache: "none" })
      .catch(() => {});
  }, []);

  return (
    <div className={`${mukta.className} ${baloo.variable}`}>
      <Component {...pageProps} />
    </div>
  );
}
