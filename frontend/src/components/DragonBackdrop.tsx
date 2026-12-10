export function DragonBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <img
        src="/bg-dragon.jpg"
        alt=""
        className="h-full w-full scale-105 object-cover object-center opacity-50 saturate-[0.9]"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 32%, rgba(245, 158, 11, 0.08) 0%, rgba(12, 12, 16, 0.72) 55%, rgba(7, 7, 9, 0.94) 100%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(7, 7, 9, 0.55) 0%, transparent 22%, transparent 78%, rgba(7, 7, 9, 0.88) 100%)',
        }}
      />
    </div>
  );
}
