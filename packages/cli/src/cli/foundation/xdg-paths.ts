import { mkdirSync } from "node:fs";
import { homedir, platform } from "node:os";
import { join } from "node:path";

export type AppPaths = {
	config: string;
	state: string;
	cache: string;
	home: string;
	audit: string;
	sessions: string;
	tmp: string;
};

export function getAppPaths(appName: string): AppPaths {
	const envKey = `${appName.toUpperCase().replace(/-/g, "_")}_HOME`;
	const override = process.env[envKey];
	if (override) return buildPaths(override);
	const home = homedir();
	if (platform() === "darwin") {
		const appSupport = join(home, "Library", "Application Support", appName);
		return {
			config: appSupport,
			state: appSupport,
			cache: join(home, "Library", "Caches", appName),
			home: appSupport,
			audit: join(appSupport, "audit"),
			sessions: join(appSupport, "sessions"),
			tmp: join(appSupport, "tmp"),
		};
	}
	const config = join(process.env.XDG_CONFIG_HOME || join(home, ".config"), appName);
	const state = join(process.env.XDG_STATE_HOME || join(home, ".local", "state"), appName);
	const cache = join(process.env.XDG_CACHE_HOME || join(home, ".cache"), appName);
	return {
		config,
		state,
		cache,
		home: config,
		audit: join(state, "audit"),
		sessions: join(config, "sessions"),
		tmp: join(cache, "tmp"),
	};
}

export function ensureHome(paths: AppPaths): void {
	for (const dir of [
		paths.config,
		paths.state,
		paths.cache,
		paths.audit,
		paths.tmp,
		paths.sessions,
	]) {
		mkdirSync(dir, { recursive: true });
	}
}

function buildPaths(root: string): AppPaths {
	return {
		config: root,
		state: root,
		cache: join(root, "cache"),
		home: root,
		audit: join(root, "audit"),
		sessions: join(root, "sessions"),
		tmp: join(root, "tmp"),
	};
}
