import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Sınıf birleştirici. `twMerge` çakışan Tailwind sınıflarını çözer — böylece
 * bir component'in varsayılanı (`px-5`) dışarıdan gelen `px-8` ile
 * ezilebilir; ikisi de sınıf listesinde kalıp CSS sırasına bağlı kalmaz.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
