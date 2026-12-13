export function LiquidBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden liquid-backdrop-light"
    >
      {/* Desktop-only subtle compositor-promoted refraction orbs (hidden on small phones for zero GPU overhead) */}
      <div
        className="hidden md:block orb-desktop-a absolute -top-24 -left-20 h-[440px] w-[440px] rounded-full opacity-70"
        style={{
          background:
            "radial-gradient(circle, rgba(139, 124, 255, 0.28) 0%, rgba(139, 124, 255, 0) 68%)",
        }}
      />
      <div
        className="hidden md:block orb-desktop-b absolute top-10 -right-24 h-[420px] w-[420px] rounded-full opacity-70"
        style={{
          background:
            "radial-gradient(circle, rgba(56, 226, 200, 0.24) 0%, rgba(56, 226, 200, 0) 68%)",
        }}
      />
    </div>
  );
}
