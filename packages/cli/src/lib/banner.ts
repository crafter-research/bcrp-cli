import { gradientV } from "./output.ts";
import { BCRP_LOGO, tagline } from "./ui/logo.ts";

const AQUA = "#2AE1EE";
const BLUE = "#4D58ED";

export function printBanner(version?: string): void {
	if (!process.stdout.isTTY || process.env.NO_COLOR) return;
	process.stdout.write(`${gradientV(AQUA, BLUE)(BCRP_LOGO)}\n\n  ${tagline(version)}\n\n`);
}
