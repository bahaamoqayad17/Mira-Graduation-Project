"use client";

import DemoResetButton from "@/components/demo/shared/DemoResetButton";

export default function DemoLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="mb-6 flex items-center justify-end">
        <DemoResetButton />
      </div>
      {children}
    </>
  );
}
