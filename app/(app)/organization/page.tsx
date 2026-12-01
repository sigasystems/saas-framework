import { Organization } from "@/components/auth/organization/organization";

export default function OrganizationPage() {
  return (
    <div className="mx-auto w-full max-w-4xl">
      <Organization view="settings" />
    </div>
  );
}
