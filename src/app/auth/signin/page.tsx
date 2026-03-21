import { SignInForm } from "@/components/shared/SignInForm";
import { BlobBackground } from "@/components/shared/BlobBackground";

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: "#fef9f0" }}>
      <BlobBackground />
      <div
        className="relative rounded-3xl shadow-xl p-8 w-full max-w-md border border-white/60"
        style={{ background: "rgba(255,255,255,0.75)", backdropFilter: "blur(20px)" }}
      >
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🍽️</div>
          <h1 className="text-3xl font-bold mb-2"
            style={{ background: "linear-gradient(135deg, #10b981, #ec4899, #8b5cf6)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}
          >
            PrepMyMeal
          </h1>
          <p className="text-gray-500 text-sm">
            Planifiez vos repas et sorties en couple
          </p>
        </div>
        <SignInForm />
      </div>
    </div>
  );
}
