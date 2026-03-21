export function BlobBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden>
      {/* Grand blob vert en haut à gauche */}
      <div
        className="absolute -top-32 -left-32 w-[500px] h-[480px] opacity-30"
        style={{
          background: "radial-gradient(circle, #6ee7b7, #34d399)",
          borderRadius: "62% 38% 46% 54% / 60% 44% 56% 40%",
          filter: "blur(40px)",
        }}
      />
      {/* Blob rose en haut à droite */}
      <div
        className="absolute -top-20 -right-24 w-[420px] h-[400px] opacity-25"
        style={{
          background: "radial-gradient(circle, #f9a8d4, #f472b6)",
          borderRadius: "42% 58% 65% 35% / 55% 38% 62% 45%",
          filter: "blur(45px)",
        }}
      />
      {/* Blob jaune/pêche au centre gauche */}
      <div
        className="absolute top-[35%] -left-20 w-[360px] h-[320px] opacity-20"
        style={{
          background: "radial-gradient(circle, #fde68a, #fbbf24)",
          borderRadius: "68% 32% 40% 60% / 48% 65% 35% 52%",
          filter: "blur(50px)",
        }}
      />
      {/* Blob violet au centre droite */}
      <div
        className="absolute top-[30%] -right-16 w-[300px] h-[350px] opacity-20"
        style={{
          background: "radial-gradient(circle, #c4b5fd, #a78bfa)",
          borderRadius: "35% 65% 55% 45% / 62% 40% 60% 38%",
          filter: "blur(45px)",
        }}
      />
      {/* Blob bleu ciel en bas à gauche */}
      <div
        className="absolute -bottom-28 -left-16 w-[380px] h-[360px] opacity-25"
        style={{
          background: "radial-gradient(circle, #bae6fd, #38bdf8)",
          borderRadius: "55% 45% 38% 62% / 40% 68% 32% 60%",
          filter: "blur(40px)",
        }}
      />
      {/* Blob corail en bas à droite */}
      <div
        className="absolute -bottom-16 -right-20 w-[440px] h-[400px] opacity-22"
        style={{
          background: "radial-gradient(circle, #fca5a5, #f87171)",
          borderRadius: "48% 52% 62% 38% / 55% 45% 55% 45%",
          filter: "blur(50px)",
        }}
      />
      {/* Petit blob orange flottant au centre */}
      <div
        className="absolute top-[55%] left-[45%] w-[200px] h-[180px] opacity-15"
        style={{
          background: "radial-gradient(circle, #fed7aa, #fb923c)",
          borderRadius: "70% 30% 55% 45% / 40% 65% 35% 60%",
          filter: "blur(35px)",
        }}
      />
    </div>
  );
}
