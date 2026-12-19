"use client";

import { useState } from "react";
import { Camera } from "lucide-react";
import { BoothGallery } from "@/components/photobooth/BoothGallery";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Photobooth } from "@/components/photobooth/Photobooth";
import { photoboothLayout } from "@/lib/photobooth";
import { useHris } from "@/lib/store";

// Photobooth (Stage 1): 4 photos into the company's layout, to download or share.
export default function PhotoboothPage() {
  const { currentEmployee, currentUser, employees, isRealAccount } = useHris();
  const [reloadKey, setReloadKey] = useState(0);
  const layout = photoboothLayout();
  const who = currentEmployee ? `${currentEmployee.firstName}-${currentEmployee.lastName}`.replace(/[^A-Za-z0-9-]+/g, "-") : "photo";
  return (
    <div>
      <PageHeader title="Photobooth" subtitle="Strike a pose! 4 photos, put into the Shantahl layout." />
      {layout ? (
        <>
          <Photobooth layout={layout} filePrefix={`Shantahl-Photobooth-${who}`} employeeId={isRealAccount ? currentEmployee?.id : undefined} onUploaded={() => setReloadKey((k) => k + 1)} />
          {isRealAccount && <BoothGallery reloadKey={reloadKey} meId={currentEmployee?.id} isHr={!!currentUser?.roles.includes("hr_admin")} employees={employees} />}
        </>
      ) : (
        <EmptyState icon={Camera} title="No photobooth layout yet" description="Ask HR to set up the photobooth layout." />
      )}
    </div>
  );
}
