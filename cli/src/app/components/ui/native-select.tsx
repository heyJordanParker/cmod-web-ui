import { ChevronDownIcon } from "lucide-react";
import type * as React from "react";

import { cn } from "~/lib/utils";

type NativeSelectProps = Omit<React.ComponentProps<"select">, "size"> & {
  size?: "sm" | "default";
  unstyled?: boolean;
};

function NativeSelect({ className, size = "default", unstyled = false, ...props }: NativeSelectProps) {
  return (
    <span
      className={cn(
        "group/native-select relative inline-flex w-fit min-w-0 has-[select:disabled]:opacity-64",
        !unstyled && "rounded-lg border border-input bg-background not-dark:bg-clip-padding text-foreground shadow-xs/5 ring-ring/24 transition-shadow has-focus-visible:border-ring has-focus-visible:ring-[3px] has-focus-visible:ring-inset dark:bg-input/32",
        size === "sm" && !unstyled && "rounded-md",
        className,
      )}
      data-slot="native-select-wrapper"
    >
      <select
        className={cn(
          "w-full min-w-0 appearance-none rounded-[inherit] bg-transparent pe-8 text-base outline-none sm:text-[length:inherit]",
          !unstyled && (size === "sm" ? "h-7.5 ps-2.5 sm:h-6.5" : "h-8.5 ps-3 sm:h-7.5"),
          unstyled && "ps-0",
        )}
        data-size={size}
        data-slot="native-select"
        {...props}
      />
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none absolute end-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground opacity-80 sm:size-3.5"
        data-slot="native-select-icon"
      />
    </span>
  );
}

function NativeSelectOption(props: React.ComponentProps<"option">) {
  return <option data-slot="native-select-option" {...props} />;
}

export { NativeSelect, NativeSelectOption, type NativeSelectProps };
