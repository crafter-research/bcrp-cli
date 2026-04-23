import { spawn } from "node:child_process";
import { platform } from "node:os";

export async function openUrl(url: string): Promise<void> {
	const command = platform() === "darwin" ? "open" : platform() === "win32" ? "cmd" : "xdg-open";
	const args = platform() === "win32" ? ["/c", "start", "", url] : [url];
	await new Promise<void>((resolve, reject) => {
		const child = spawn(command, args, { stdio: "ignore", detached: true });
		child.on("error", reject);
		child.on("spawn", resolve);
		child.unref();
	});
}
