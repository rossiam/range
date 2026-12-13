/**
 * Builds the npm package from the same source that goes to JSR.
 *
 * `deno.json` stays the single source of truth for the name, version,
 * description, and license, so a release only ever bumps one file.
 *
 * ```sh
 * deno run -A scripts/build_npm.ts
 * cd npm && npm publish --dry-run
 * ```
 */

import { build, emptyDir } from '@deno/dnt'
import denoConfig from '../deno.json' with { type: 'json' }


const outDir = './npm'

await emptyDir(outDir)

await build({
	entryPoints: ['./mod.ts'],
	outDir,
	// zero runtime dependencies and nothing Deno-specific, so no shims needed
	shims: {},
	// the real suite needs Deno.test; CI covers Node with smoke.ts instead
	test: false,
	// ESM only; every supported Node version can import it
	scriptModule: false,
	typeCheck: 'single',
	compilerOptions: {
		lib: ['ES2022'],
		target: 'ES2022',
	},
	package: {
		name: denoConfig.name,
		version: denoConfig.version,
		description: denoConfig.description,
		license: denoConfig.license,
		keywords: ['range', 'iterator', 'iterable', 'lazy', 'step', 'sequence'],
		homepage: 'https://jsr.io/@rossiam/range',
		repository: {
			type: 'git',
			url: 'git+https://github.com/rossiam/range.git',
		},
		bugs: {
			url: 'https://github.com/rossiam/range/issues',
		},
		engines: {
			node: '>=22',
		},
		// scoped packages are private by default
		publishConfig: {
			access: 'public',
		},
	},
	postBuild() {
		Deno.copyFileSync('LICENSE', `${outDir}/LICENSE`)
		Deno.copyFileSync('README.md', `${outDir}/README.md`)
	},
})
