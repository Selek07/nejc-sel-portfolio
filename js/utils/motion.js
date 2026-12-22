// true if the visitor asked their system for less motion
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; // export lets other files import it