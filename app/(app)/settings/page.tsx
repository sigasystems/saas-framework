import { Settings } from "@/components/auth/settings/settings";

export default function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <Settings view="account" />
    </div>
  );
}
