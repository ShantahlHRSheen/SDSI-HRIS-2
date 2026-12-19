"use client";

import { useState } from "react";
import { Camera } from "lucide-react";
import { BoothGallery } from "@/components/photobooth/BoothGallery";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Photobooth } from "@/components/photobooth/Photobooth";
import { photoboothLayouts } from "@/lib/photobooth";
import { LayoutPicker } from "@/components/photobooth/LayoutPicker";
import { useHris } from "@/lib/store";

// Photobooth: choose a layout, take 4 photos, then upload (shared for 2 days),
// download or share.
export default function PhotoboothPage() {
  const { currentEmployee, currentUser, employees, isRealAccount } = useHris();
  const [reloadKey, setReloadKey] = useState(0);
  const layouts = photoboothLayouts();
  const [layoutId, setLayoutId] = useState(layouts[0]?.id ?? "");
  const layout = layouts.find((l) => l.id === layoutId) ?? layouts[0] ?? null;
  const who = currentEmployee ? `${currentEmployee.firstName}-${currentEmployee.lastName}`.replace(/[^A-Za-z0-9-]+/g, "-") : "photo";
  return (
    <div>
      <PageHeader title="Photobooth" subtitle="Strike a pose! Choose a layout, then take 4 photos." />
      {layout ? (
        <>
          <LayoutPicker layouts={layouts} value={layout.id} onChange={setLayoutId} />
          <Photobooth key={layout.id} layout={layout} filePrefix={`Shantahl-Photobooth-${who}`} employeeId={isRealAccount ? currentEmployee?.id : undefined} onUploaded={() => setReloadKey((k) => k + 1)} />
          {isRealAccount && <BoothGallery reloadKey={reloadKey} meId={currentEmployee?.id} isHr={!!currentUser?.roles.includes("hr_admin")} employees={employees} />}
        </>
      ) : (
        <EmptyState icon={Camera} title="No photobooth layout yet" description="Ask HR to set up the photobooth layout." />
      )}
    </div>
  );
}
