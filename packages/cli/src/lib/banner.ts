import { gradientV } from "./output.ts";
import { BCRP_LOGO, tagline } from "./ui/logo.ts";

const PRIMARY = "#090947";
const ACCENT = "#73D4D7";

export function printBanner(version?: string, force = false): void {
	if (!force && !process.stdout.isTTY) return;
	process.stdout.write(`${gradientV(PRIMARY, ACCENT)(BCRP_LOGO)}\n\n  ${tagline(version)}\n\n`);
}
