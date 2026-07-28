import { ReactNode } from "react";
import type { PhoneAppearance } from "./iphoneMessageTheme";

interface IPhoneMockupProps {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  id?: string;
  appearance?: PhoneAppearance;
}

/**
 * Shared iPhone 17 Pro Max inspired shell used across landing experiences.
 */
const IPhoneMockup = ({
  children,
  className = "",
  contentClassName = "w-[296px] h-[646px] max-w-full sm:w-[332px] sm:h-[722px] lg:w-[346px] lg:h-[756px]",
  id,
  appearance = "light",
}: IPhoneMockupProps) => {
  const outerGlow =
    appearance === "dark"
      ? "radial-gradient(circle at 45% 30%, hsl(var(--cyan) / 0.24), transparent 54%), radial-gradient(circle at 62% 62%, hsl(var(--purple) / 0.24), transparent 58%)"
      : "radial-gradient(circle at 45% 30%, hsl(var(--cyan) / 0.2), transparent 54%), radial-gradient(circle at 62% 62%, hsl(var(--purple) / 0.18), transparent 58%)";
  const innerFrameBackground =
    appearance === "dark"
      ? "bg-[linear-gradient(160deg,#0b0e14_0%,#020408_100%)]"
      : "bg-[linear-gradient(160deg,#11141a_0%,#06070b_100%)]";
  const frameHighlight =
    appearance === "dark"
      ? "bg-[linear-gradient(180deg,rgba(255,255,255,0.14),rgba(255,255,255,0.02)_10%,rgba(0,0,0,0.24)_85%,rgba(255,255,255,0.08)_100%)] opacity-80"
      : "bg-[linear-gradient(180deg,rgba(255,255,255,0.3),rgba(255,255,255,0.02)_10%,rgba(0,0,0,0.08)_85%,rgba(255,255,255,0.14)_100%)] opacity-70";
  const screenShellBackground =
    appearance === "dark"
      ? "bg-[#0b0f16] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.04)]"
      : "bg-[#10131b] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.04)]";
  const homeIndicator =
    appearance === "dark"
      ? "bg-white/55 shadow-[0_0_12px_rgba(255,255,255,0.08)]"
      : "bg-white/75 shadow-[0_0_12px_rgba(255,255,255,0.12)]";

  return (
    <div id={id} className={`relative inline-block w-fit ${className}`}>
      <div
        className="absolute -inset-6 rounded-[4rem] blur-3xl sm:-inset-8 lg:-inset-10"
        style={{
          background: outerGlow,
        }}
      />

      <div className="pointer-events-none absolute -left-[4px] top-[17%] z-20 h-[7.5%] w-[4px] rounded-r-full bg-[linear-gradient(180deg,#747b88_0%,#a6aebd_45%,#5c6370_100%)] shadow-[1px_0_0_rgba(255,255,255,0.18)] sm:-left-[5px] sm:w-[5px]" />
      <div className="pointer-events-none absolute -left-[4px] top-[29%] z-20 h-[11%] w-[4px] rounded-r-full bg-[linear-gradient(180deg,#747b88_0%,#a6aebd_45%,#5c6370_100%)] shadow-[1px_0_0_rgba(255,255,255,0.18)] sm:-left-[5px] sm:w-[5px]" />
      <div className="pointer-events-none absolute -left-[4px] top-[42%] z-20 h-[11%] w-[4px] rounded-r-full bg-[linear-gradient(180deg,#747b88_0%,#a6aebd_45%,#5c6370_100%)] shadow-[1px_0_0_rgba(255,255,255,0.18)] sm:-left-[5px] sm:w-[5px]" />
      <div className="pointer-events-none absolute -right-[4px] top-[26%] z-20 h-[16%] w-[4px] rounded-l-full bg-[linear-gradient(180deg,#747b88_0%,#a6aebd_45%,#5c6370_100%)] shadow-[-1px_0_0_rgba(255,255,255,0.18)] sm:-right-[5px] sm:w-[5px]" />
      <div className="pointer-events-none absolute -right-[4px] top-[45%] z-20 h-[11%] w-[4px] rounded-l-full bg-[linear-gradient(180deg,#747b88_0%,#a6aebd_45%,#5c6370_100%)] shadow-[-1px_0_0_rgba(255,255,255,0.18)] sm:-right-[5px] sm:w-[5px]" />

      <div className="relative inline-block rounded-[3.45rem] bg-[linear-gradient(145deg,#7f8795_0%,#dfe4ea_18%,#8b93a3_31%,#434a56_46%,#151a21_58%,#6c7381_76%,#f2f4f7_100%)] p-[2px] shadow-[0_28px_72px_rgba(0,0,0,0.46)] sm:rounded-[3.7rem] lg:rounded-[3.9rem]">
        <div
          className={`absolute inset-[1px] rounded-[3.35rem] sm:rounded-[3.6rem] lg:rounded-[3.8rem] ${frameHighlight}`}
        />
        <div
          className={`relative rounded-[3.3rem] p-[8px] sm:rounded-[3.55rem] sm:p-[9px] lg:rounded-[3.75rem] ${innerFrameBackground}`}
        >
          <div
            className={`relative overflow-hidden rounded-[2.8rem] border border-white/10 sm:rounded-[3.05rem] lg:rounded-[3.2rem] ${screenShellBackground}`}
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-14 bg-[linear-gradient(180deg,rgba(255,255,255,0.04),transparent)] sm:h-16" />

            <div className="absolute left-1/2 top-[10px] z-20 flex h-[24px] w-[136px] -translate-x-1/2 items-center justify-center rounded-full bg-black shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:top-[11px] sm:h-[27px] sm:w-[150px] lg:w-[158px]">
              <div className="absolute left-1/2 top-1/2 h-[5px] w-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-800 shadow-[0_0_0_1px_rgba(255,255,255,0.04)] sm:h-[6px] sm:w-[6px]" />
              <div className="absolute right-3.5 top-1/2 h-[7px] w-[7px] -translate-y-1/2 rounded-full bg-zinc-950 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] sm:right-4 sm:h-[8px] sm:w-[8px]" />
            </div>

            <div className={`relative ${contentClassName}`}>{children}</div>

            <div className="pointer-events-none absolute bottom-2.5 left-1/2 z-20 -translate-x-1/2 sm:bottom-3">
              <div
                className={`h-1.5 w-[114px] rounded-full sm:w-[124px] lg:w-[130px] ${homeIndicator}`}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IPhoneMockup;
