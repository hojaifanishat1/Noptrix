import type { HTMLAttributes } from "react";

export type PageContainerProps = HTMLAttributes<HTMLDivElement>;

export function PageContainer({
  children,
  className = "",
  ...props
}: PageContainerProps) {
  return (
    <div
      className={`mx-auto w-full min-w-0 max-w-[1500px] px-4 py-5 sm:px-6 sm:py-6 lg:px-8 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
