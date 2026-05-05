// Decorative background — floating blurred accent blobs layered over the
// static body gradient set in globals.css. Positioned fixed so they
// don't scroll with content. Purely visual.

export function BgGradient() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Warm peach blob top-right */}
      <div className="absolute -top-32 -right-32 h-[560px] w-[560px] rounded-full bg-[#F9C8A7] opacity-45 blur-[120px]" />
      {/* Mint/emerald blob center-left */}
      <div className="absolute top-1/3 -left-40 h-[520px] w-[520px] rounded-full bg-[#B9E8D4] opacity-40 blur-[130px]" />
      {/* Lavender blob bottom-right */}
      <div className="absolute -bottom-40 right-1/4 h-[600px] w-[600px] rounded-full bg-[#CDB6FF] opacity-35 blur-[140px]" />
      {/* Soft amber blob bottom-left */}
      <div className="absolute bottom-0 -left-20 h-[380px] w-[380px] rounded-full bg-[#FFE8B8] opacity-35 blur-[110px]" />
    </div>
  );
}
