import Image from "next/image";
import { Pill } from "lucide-react";
import { cn } from "@/lib/utils";
export function ProductImage({ src, alt, className, sizes = "(max-width:768px) 50vw, 25vw", priority }: { src: string | null; alt: string; className?: string; sizes?: string; priority?: boolean }) {
  return (
    <div className={cn("relative aspect-square overflow-hidden bg-surface", className)}>
      {src ? <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-contain p-3" />
        : <div className="grid h-full place-items-center text-secondary/40" role="img" aria-label={alt}><Pill className="h-1/3 w-1/3" aria-hidden /></div>}
    </div>
  );
}
