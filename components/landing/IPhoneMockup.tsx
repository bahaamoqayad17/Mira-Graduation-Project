import { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface IPhoneMockupProps {
  children: ReactNode;
  className?: string;
}

/**
 * Clean, realistic iPhone mockup
 * Front-facing, grounded, real use case focus
 * Not abstract or sci-fi - realistic interaction
 */
const IPhoneMockup = ({ children, className = '' }: IPhoneMockupProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7, ease: "easeOut" }}
      className={`relative ${className}`}
    >
      {/* Soft shadow beneath phone */}
      <div 
        className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-[80%] h-16 rounded-full opacity-30"
        style={{
          background: 'radial-gradient(ellipse, hsl(var(--foreground) / 0.15), transparent 70%)',
          filter: 'blur(16px)',
        }}
      />
      
      {/* iPhone Frame */}
      <div className="relative">
        {/* Outer frame - titanium-like */}
        <div 
          className="relative rounded-[3.2rem] p-[2.5px]"
          style={{
            background: 'linear-gradient(145deg, hsl(var(--border)) 0%, hsl(var(--muted)) 50%, hsl(var(--border)) 100%)',
          }}
        >
          {/* Inner frame */}
          <div 
            className="rounded-[3rem] p-[1.5px]"
            style={{
              background: 'hsl(var(--muted))',
            }}
          >
            {/* Screen bezel */}
            <div className="bg-foreground/95 rounded-[2.8rem] p-2.5">
              {/* Screen content area */}
              <div className="relative bg-background rounded-[2.3rem] overflow-hidden">
                {/* Dynamic Island */}
                <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20">
                  <div 
                    className="flex items-center justify-center gap-2 px-5 py-1.5 rounded-full"
                    style={{
                      background: 'hsl(var(--foreground))',
                      minWidth: '100px',
                    }}
                  >
                    {/* Camera */}
                    <div className="w-2.5 h-2.5 rounded-full bg-foreground/70 flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-foreground/40" />
                    </div>
                  </div>
                </div>

                {/* Screen content */}
                <div className="relative w-[280px] min-h-[580px]">
                  {children}
                </div>

                {/* Home indicator */}
                <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2">
                  <div className="w-28 h-1 rounded-full bg-foreground/25" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Side buttons - subtle */}
        {/* Volume buttons */}
        <div className="absolute left-0 top-28 -translate-x-[1.5px]">
          <div className="w-[2px] h-5 rounded-l-sm bg-muted" />
        </div>
        <div className="absolute left-0 top-40 -translate-x-[1.5px] space-y-1">
          <div className="w-[2px] h-8 rounded-l-sm bg-muted" />
          <div className="w-[2px] h-8 rounded-l-sm bg-muted" />
        </div>

        {/* Power button */}
        <div className="absolute right-0 top-36 translate-x-[1.5px]">
          <div className="w-[2px] h-14 rounded-r-sm bg-muted" />
        </div>
      </div>
    </motion.div>
  );
};

export default IPhoneMockup;
