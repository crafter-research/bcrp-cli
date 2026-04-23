import { color } from "./color.ts";

export const BCRP_LOGO = `
  ██████╗  ██████╗██████╗ ██████╗ 
  ██╔══██╗██╔════╝██╔══██╗██╔══██╗
  ██████╔╝██║     ██████╔╝██████╔╝
  ██╔══██╗██║     ██╔══██╗██╔═══╝ 
  ██████╔╝╚██████╗██║  ██║██║     
  ╚═════╝  ╚═════╝╚═╝  ╚═╝╚═╝     `;

export function tagline(version?: string): string {
	const prefix = version ? `v${version}  ·  ` : "";
	return color.dim(`${prefix}Official BCRPData macro series  ·  agent-first`);
}
