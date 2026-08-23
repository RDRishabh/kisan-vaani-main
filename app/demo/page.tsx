import type { Metadata } from "next";
import DemoClient from "@/components/DemoClient";

export const metadata: Metadata = {
  title: "Farmer Helpline — KisanVaani",
  description: "Live farmer experience: Conversational AI voice helpline, IVR phone call, SMS advisory, and crop disease diagnosis.",
};

export default function DemoPage() {
  return <DemoClient />;
}
