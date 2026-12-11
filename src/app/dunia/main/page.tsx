import { ActivityPlayer } from "@/components/activity-player";

export const metadata = { title: "Bermain" };

export default function Page() {
  return <ActivityPlayer />;
}

// Halaman khusus login, dirender di klien.
export const instant = false;
