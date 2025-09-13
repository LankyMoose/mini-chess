import { ElementProps } from "kiru"

export function Cell({ children, className, ...props }: ElementProps<"div">) {
  return (
    <div
      className={`w-16 h-16 flex items-center justify-center ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
