import { AdSlot } from "./AdSlot";

// Content column with the two future ad rails on wide screens.
export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[1560px] justify-center gap-8 px-4 py-8 sm:px-6">
      <AdSlot position="left" />
      <main id="content" className="w-full min-w-0 max-w-[1100px]">{children}</main>
      <AdSlot position="right" />
    </div>
  );
}
