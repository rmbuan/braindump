import * as React from "react";
import { cn } from "@/lib/utils";

function TooltipProvider({
  delayDuration = 0,
  ...props
}: React.ComponentProps<typeof import("@radix-ui/react-tooltip").TooltipProvider>) {
  return (
    <import("@radix-ui/react-tooltip").TooltipProvider
      data-slot="tooltip-provider"
      delayDuration={delayDuration}
      {...props}
    />
  );
}

function Tooltip({ ...props }: React.ComponentProps<typeof import("@radix-ui/react-tooltip").Tooltip>) {
  return (
    <import("@radix-ui/react-tooltip").Tooltip data-slot="tooltip" {...props} />
  );
}

function TooltipTrigger({ ...props }: React.ComponentProps<typeof import("@radix-ui/react-tooltip").TooltipTrigger>) {
  return (
    <import("@radix-ui/react-tooltip").TooltipTrigger data-slot="tooltip-trigger" {...props} />
  );
}

function TooltipContent({
  className,
  sideOffset = 0,
  ...props
}: React.ComponentProps<typeof import("@radix-ui/react-tooltip").TooltipContent>) {
  return (
    <import("@radix-ui/react-tooltip").TooltipPortal>
      <import("@radix-ui/react-tooltip").TooltipContent
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        className={cn(
          "rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
          className
        )}
        {...props}
      />
    </import("@radix-ui/react-tooltip").TooltipPortal>
  );
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
