import { EarnArt, PaidArt, PriceArt } from "./welcome-art";
import type { WelcomeSlide } from "./welcome-screen";

/** Airgo Drive's welcome slides (shown once, the first time the app opens). */
export const PARTNER_SLIDES: WelcomeSlide[] = [
  {
    title: "Earn with Airgo",
    body: "Drive passengers, deliver packages or hire out your cars. Work when it suits you.",
    Art: EarnArt,
  },
  {
    title: "Name your price",
    body: "See requests near you and send your price. The customer picks the driver they want.",
    Art: PriceArt,
  },
  {
    title: "Get paid directly",
    body: "Customers pay you in cash or by transfer. Airgo's small commission comes from your wallet.",
    Art: PaidArt,
  },
];
