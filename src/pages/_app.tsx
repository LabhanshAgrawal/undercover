import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { Baloo_2, Mukta } from "next/font/google";

const mukta = Mukta({ subsets: ["latin"], weight: ["400", "500", "700"] });
const baloo = Baloo_2({ subsets: ["latin"], variable: "--font-display" });

export default function App({ Component, pageProps }: AppProps) {
  return (
    <div className={`${mukta.className} ${baloo.variable}`}>
      <Component {...pageProps} />
    </div>
  );
}
