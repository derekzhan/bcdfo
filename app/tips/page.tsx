import type { Metadata } from "next";
import TipsGuide from "../TipsGuide";

export const metadata: Metadata = {
  title: "钓三文鱼之前 | BC Salmon Map",
  description: "Licence, species, river English and how to read the Vedder before you fish. Retention still comes from the DFO table.",
};

export default function TipsPage() {
  return <TipsGuide />;
}
