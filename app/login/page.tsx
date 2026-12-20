import {LoginForm} from "@/components/login-form";

export default function LoginPage() {
  return (
    <main className="dark bg-enamel text-foreground grid min-h-dvh place-items-center px-5 py-10">
      <div className="w-full max-w-sm">
        <p lang="gu" className="text-center text-2xl font-medium text-[#f0cd82]">
          શુભ લાભ
        </p>
        <div className="mt-4 rounded-xl border-t-[6px] border-[#e2b458] shadow-2xl">
          <div className="light bg-card text-foreground relative rounded-b-xl px-6 pt-10 pb-7 sm:px-8">
            {/* The latch of the peti, sitting across the lid line. */}
            <span
              aria-hidden
              className="absolute -top-4 left-1/2 h-9 w-8 -translate-x-1/2 rounded-[5px] bg-[#e2b458]"
            >
              <span className="bg-enamel absolute top-3.5 left-1/2 size-2 -translate-x-1/2 rounded-full" />
              <span className="bg-enamel absolute top-5 left-1/2 h-2 w-0.5 -translate-x-1/2" />
            </span>
            <LoginForm />
          </div>
        </div>
      </div>
    </main>
  );
}
